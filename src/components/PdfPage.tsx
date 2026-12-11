import { memo, ReactElement, useEffect, useRef, useState } from "react";
import { useInView } from "../utils/hooks";
import { isRenderingCancelled, PDF_TO_CSS_UNITS, PDFDocumentProxy, RenderTask } from "../utils/pdfjs";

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
                return task.promise.then(() => {
                    if (!cancelled) {
                        holder.replaceChildren(canvas);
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
        };
    }, [doc, pageNumber, scale, inView]);

    return (
        <div
            ref={pageRef}
            className="widget-preview__page"
            data-page={pageNumber}
            style={{ width, height }}
            aria-label={`Page ${pageNumber}`}
            role="img"
        >
            <div ref={canvasHolderRef} className="widget-preview__canvas-holder" />
            {!rendered && <span className="widget-preview__spinner widget-preview__page-spinner" aria-hidden="true" />}
        </div>
    );
});
