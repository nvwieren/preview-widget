import classNames from "classnames";
import { ReactElement, SyntheticEvent, useState } from "react";
import { useElementSize } from "../utils/hooks";
import { computeFitScale, resolveScale, Size, Zoom } from "../utils/zoom";
import { MessageView } from "./MessageView";
import type { ViewerProps } from "./PdfViewer";
import { Toolbar } from "./Toolbar";

/** Padding around the image (both sides, keep in sync with Preview.css) plus a scrollbar. */
const FIT_GUTTER = 12 * 2 + 16;
/** Used when an image (typically an SVG without width/height) reports no intrinsic size. */
const FALLBACK_SIZE: Size = { width: 300, height: 150 };

export function ImageViewer({
    url,
    fileName,
    initialZoom,
    showToolbar,
    allowDownload,
    tabIndex
}: ViewerProps): ReactElement {
    const [natural, setNatural] = useState<Size>();
    const [failed, setFailed] = useState(false);
    const [zoom, setZoom] = useState<Zoom>({ mode: initialZoom });
    const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
    const viewportSize = useElementSize(scroller);

    // Fit modes never enlarge an image beyond its natural size (maxFitScale = 1).
    const scale = resolveScale(zoom, mode =>
        natural && viewportSize.width > 0 ? computeFitScale(mode, natural, viewportSize, FIT_GUTTER, 1) : 1
    );
    const download = allowDownload ? { url, fileName } : undefined;

    const onLoad = (event: SyntheticEvent<HTMLImageElement>): void => {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        setNatural(
            naturalWidth > 0 && naturalHeight > 0 ? { width: naturalWidth, height: naturalHeight } : FALLBACK_SIZE
        );
    };

    if (failed) {
        return (
            <div className="widget-preview__viewer">
                <MessageView message="The image could not be displayed." download={download} />
            </div>
        );
    }

    return (
        <div className="widget-preview__viewer">
            {showToolbar && <Toolbar scale={scale} zoom={zoom} onZoomChange={setZoom} download={download} />}
            <div
                ref={setScroller}
                className="widget-preview__viewport widget-preview__viewport--image"
                tabIndex={tabIndex ?? 0}
            >
                {!natural && <MessageView loading message="Loading image…" />}
                <img
                    className={classNames("widget-preview__image", { "widget-preview__image--loading": !natural })}
                    src={url}
                    alt={fileName ?? ""}
                    draggable={false}
                    onLoad={onLoad}
                    onError={() => setFailed(true)}
                    style={
                        natural
                            ? { width: Math.round(natural.width * scale), height: Math.round(natural.height * scale) }
                            : undefined
                    }
                />
            </div>
        </div>
    );
}
