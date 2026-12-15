import { CSSProperties, memo, ReactElement, useEffect, useRef, useState } from "react";
import { useInView } from "../utils/hooks";
import {
    isRenderingCancelled,
    normalizeUnicode,
    PDF_TO_CSS_UNITS,
    PDFDocumentProxy,
    RenderTask,
    TextLayer
} from "../utils/pdfjs";

/** Largest canvas (in device pixels) all supported browsers can allocate; iOS Safari is the limit. */
const MAX_CANVAS_PIXELS = 16_777_216;
/** Pages within this distance of the visible area are rendered ahead of time; others are released. */
const RENDER_MARGIN = "50% 0px";

export interface PdfPageProps {
    doc: PDFDocumentProxy;
    pageNumber: number;
    scale: number;
    /** CSS size of the page box at `scale`, used as placeholder before the page is rendered. */
    width: number;
    height: number;
    /** Scroll container, used as IntersectionObserver root. */
    root: Element | null;
}

/**
 * Builds the transparent, selectable text that pdf.js lays over the canvas. Positions are relative to
 * the page and font sizes follow the page's --total-scale-factor, so the layer keeps lining up while
 * a zoom change is still rendering.
 */
function createTextLayerDiv(): HTMLDivElement {
    const div = document.createElement("div");
    div.className = "widget-preview__text-layer";
    // While dragging, .endOfContent covers the page, so moving over gaps between text runs
    // extends the selection smoothly instead of jumping to the end of the page.
    div.addEventListener("mousedown", () => {
        div.classList.add("selecting");
        document.addEventListener("pointerup", () => div.classList.remove("selecting"), { once: true });
    });
    // Text is extracted without normalization (to keep positions exact); normalize what gets copied.
    div.addEventListener("copy", event => {
        const text = document.getSelection()?.toString() ?? "";
        event.clipboardData?.setData("text/plain", normalizeUnicode(text).replace(/\0/g, ""));
        event.preventDefault();
    });
    return div;
}

export const PdfPage = memo(({ doc, pageNumber, scale, width, height, root }: PdfPageProps): ReactElement => {
    const pageRef = useRef<HTMLDivElement>(null);
    const canvasHolderRef = useRef<HTMLDivElement>(null);
    const inView = useInView(pageRef, root, RENDER_MARGIN);
    const [rendered, setRendered] = useState(false);

    useEffect(() => {
        const holder = canvasHolderRef.current;
        if (!holder) {
            return;
        }
        if (!inView) {
            // Free canvas memory for pages far outside the viewport.
            holder.replaceChildren();
            setRendered(false);
            return;
        }

        let cancelled = false;
        let task: RenderTask | undefined;
        let textLayer: TextLayer | undefined;

        doc.getPage(pageNumber)
            .then(page => {
                if (cancelled) {
                    return;
                }
                const viewport = page.getViewport({ scale: scale * PDF_TO_CSS_UNITS });
                let ratio = window.devicePixelRatio || 1;
                const pixels = viewport.width * viewport.height * ratio * ratio;
                if (pixels > MAX_CANVAS_PIXELS) {
                    ratio *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);
                }

                // Render off-DOM and swap when done, so zooming never shows a blank page.
                const canvas = document.createElement("canvas");
                canvas.className = "widget-preview__canvas";
                canvas.width = Math.floor(viewport.width * ratio);
                canvas.height = Math.floor(viewport.height * ratio);

                task = page.render({
                    canvas,
                    viewport,
                    transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0]
                });

                const textLayerDiv = createTextLayerDiv();
                textLayer = new TextLayer({
                    textContentSource: page.streamTextContent({
                        includeMarkedContent: true,
                        disableNormalization: true
                    }),
                    container: textLayerDiv,
                    viewport
                });
                const textRendered = textLayer.render().then(
                    () => {
                        const end = document.createElement("div");
                        end.className = "endOfContent";
                        textLayerDiv.append(end);
                        return true;
                    },
                    error => {
                        // A page whose text cannot be extracted is still shown, just without selection.
                        if (!cancelled && !isRenderingCancelled(error)) {
                            console.warn(`Preview: no selectable text for PDF page ${pageNumber}`, error);
                        }
                        return false;
                    }
                );

                return Promise.all([task.promise, textRendered]).then(([, hasText]) => {
                    if (!cancelled) {
                        holder.replaceChildren(...(hasText ? [canvas, textLayerDiv] : [canvas]));
                        setRendered(true);
                    }
                });
            })
            .catch(error => {
                if (!cancelled && !isRenderingCancelled(error)) {
                    console.error(`Preview: failed to render PDF page ${pageNumber}`, error);
                }
            });

        return () => {
            cancelled = true;
            task?.cancel();
            textLayer?.cancel();
        };
    }, [doc, pageNumber, scale, inView]);

    return (
        <div
            ref={pageRef}
            className="widget-preview__page"
            data-page={pageNumber}
            style={{ width, height, "--total-scale-factor": scale * PDF_TO_CSS_UNITS } as CSSProperties}
            aria-label={`Page ${pageNumber}`}
            role="group"
        >
            <div ref={canvasHolderRef} className="widget-preview__canvas-holder" />
            {!rendered && <span className="widget-preview__spinner widget-preview__page-spinner" aria-hidden="true" />}
        </div>
    );
});
