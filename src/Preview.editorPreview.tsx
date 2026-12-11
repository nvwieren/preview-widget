import classNames from "classnames";
import { ReactElement } from "react";
import { PreviewPreviewProps } from "../typings/PreviewProps";
import { FileIcon, DownloadIcon, ZoomInIcon, ZoomOutIcon } from "./components/Icons";

/** Studio Pro design-mode placeholder; the real file is only available at runtime. */
export function preview(props: PreviewPreviewProps): ReactElement {
    const height = props.heightUnit === "pixels" && props.height ? Math.min(props.height, 400) : 240;
    return (
        <div className={classNames("widget-preview", props.class)} style={{ ...props.styleObject, height }}>
            {props.showToolbar && (
                <div className="widget-preview__toolbar">
                    <div className="widget-preview__toolbar-group">
                        <span className="widget-preview__button">
                            <ZoomOutIcon />
                        </span>
                        <span className="widget-preview__button">
                            <ZoomInIcon />
                        </span>
                    </div>
                    {props.allowDownload && (
                        <div className="widget-preview__toolbar-group widget-preview__toolbar-group--end">
                            <span className="widget-preview__button">
                                <DownloadIcon />
                            </span>
                        </div>
                    )}
                </div>
            )}
            <div className="widget-preview__message">
                <FileIcon />
                <span className="widget-preview__message-text">
                    Preview{props.file ? `: ${props.file}` : " (no file configured)"}
                </span>
            </div>
        </div>
    );
}

export function getPreviewCss(): string {
    return require("./ui/Preview.css");
}
