import { ReactElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useElementSize } from "../utils/hooks";
import { describePdfError, loadPdfDocument, PDF_TO_CSS_UNITS, PDFDocumentProxy, PDFPageProxy } from "../utils/pdfjs";
import { computeFitScale, FitMode, resolveScale, Size, Zoom } from "../utils/zoom";
import { MessageView } from "./MessageView";
import { PdfPage } from "./PdfPage";
import { Toolbar } from "./Toolbar";

/** Gap between pages and around the page column; keep in sync with Preview.css. */
const PAGE_GAP = 12;
/** Space reserved next to the page when fitting: padding on both sides plus a scrollbar. */
const FIT_GUTTER = PAGE_GAP * 2 + 16;

export interface ViewerProps {
    url: string;
    fileName?: string;
    initialZoom: FitMode;
    showToolbar: boolean;
    allowDownload: boolean;
    tabIndex?: number;
}

/** Remembers where the user is reading, so zooming keeps that spot in view. */
interface ScrollAnchor {
    page: number;
    /** Position within the page, as a fraction of its height. */
    offset: number;
}

function cssSize(page: PDFPageProxy): Size {
    const { width, height } = page.getViewport({ scale: PDF_TO_CSS_UNITS });
    return { width, height };
}

function findPage(scroller: HTMLElement, pageNumber: number): HTMLElement | null {
    return scroller.querySelector<HTMLElement>(`[data-page="${pageNumber}"]`);
}

export function PdfViewer({
    url,
    fileName,
    initialZoom,
    showToolbar,
    allowDownload,
    tabIndex
}: ViewerProps): ReactElement {
    const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
    const [error, setError] = useState<string>();
    const [pageSizes, setPageSizes] = useState<Size[]>([]);
    const [zoom, setZoom] = useState<Zoom>({ mode: initialZoom });
    const [currentPage, setCurrentPage] = useState(1);
    // The scroll container is kept as state (observers re-attach when it mounts) and as a ref (to scroll it).
    const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
    const scrollerRef = useRef<HTMLDivElement | null>(null);
    const attachScroller = useCallback((element: HTMLDivElement | null) => {
        scrollerRef.current = element;
        setScroller(element);
    }, []);
    const viewportSize = useElementSize(scroller);
    const anchor = useRef<ScrollAnchor | null>(null);

    useEffect(() => {
        let active = true;
        const task = loadPdfDocument(url);
        task.promise
            .then(async loaded => {
                const firstSize = cssSize(await loaded.getPage(1));
                if (!active) {
                    return;
                }
                setPageSizes(Array.from({ length: loaded.numPages }, () => firstSize));
                setDoc(loaded);
                // Documents can mix page sizes; resolve the real sizes in the background.
                const sizes = await Promise.all(
                    Array.from({ length: loaded.numPages }, (_, i) => loaded.getPage(i + 1).then(cssSize))
                );
                if (active) {
                    setPageSizes(sizes);
                }
            })
            .catch(loadError => {
                if (active) {
                    console.error("Preview: failed to load PDF", loadError);
                    setError(describePdfError(loadError));
                }
            });
        return () => {
            active = false;
            task.destroy();
        };
    }, [url]);

    const measured = viewportSize.width > 0;
    const scale = resolveScale(zoom, mode =>
        measured && pageSizes.length > 0 ? computeFitScale(mode, pageSizes[0], viewportSize, FIT_GUTTER) : 1
    );

    const onScroll = useCallback(() => {
        const container = scrollerRef.current;
        if (!container) {
            return;
        }
        const pages = container.querySelectorAll<HTMLElement>("[data-page]");
        const probe = container.scrollTop + container.clientHeight / 3;
        let index = 0;
        for (let i = 0; i < pages.length && pages[i].offsetTop <= probe; i++) {
            index = i;
        }
        const element = pages[index];
        if (!element) {
            return;
        }
        setCurrentPage(index + 1);
        anchor.current = {
            page: index + 1,
            offset: (container.scrollTop - element.offsetTop) / element.offsetHeight
        };
    }, []);

    // After a zoom change, scroll so the anchored spot stays at the top of the viewport.
    useLayoutEffect(() => {
        const container = scrollerRef.current;
        const target = anchor.current;
        const element = container && target ? findPage(container, target.page) : null;
        if (container && target && element) {
            container.scrollTop = element.offsetTop + target.offset * element.offsetHeight;
        }
    }, [scale]);

    const goToPage = useCallback((pageNumber: number) => {
        const container = scrollerRef.current;
        const element = container ? findPage(container, pageNumber) : null;
        if (container && element) {
            container.scrollTop = element.offsetTop - PAGE_GAP;
        }
        setCurrentPage(pageNumber);
    }, []);

    const download = allowDownload ? { url, fileName } : undefined;

    let content: ReactElement | null;
    if (error) {
        content = <MessageView message={error} download={download} />;
    } else if (!doc) {
        content = <MessageView loading message="Loading PDF…" />;
    } else if (!measured) {
        content = null;
    } else {
        content = (
            <div className="widget-preview__pages">
                {pageSizes.map((size, index) => (
                    <PdfPage
                        key={index}
                        doc={doc}
                        pageNumber={index + 1}
                        scale={scale}
                        width={Math.floor(size.width * scale)}
                        height={Math.floor(size.height * scale)}
                        root={scroller}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="widget-preview__viewer">
            {showToolbar && doc && (
                <Toolbar
                    page={{ current: currentPage, count: doc.numPages, onChange: goToPage }}
                    scale={scale}
                    zoom={zoom}
                    onZoomChange={setZoom}
                    download={download}
                />
            )}
            <div
                ref={attachScroller}
                className="widget-preview__viewport widget-preview__viewport--pdf"
                onScroll={onScroll}
                tabIndex={tabIndex ?? 0}
            >
                {content}
            </div>
        </div>
    );
}
