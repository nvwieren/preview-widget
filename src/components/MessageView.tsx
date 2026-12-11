import classNames from "classnames";
import { ReactElement } from "react";
import { FileIcon } from "./Icons";

export interface MessageViewProps {
    message: string;
    loading?: boolean;
    /** Offers the file as a download, e.g. for unsupported types or when rendering failed. */
    download?: { url: string; fileName?: string };
}

export function MessageView({ message, loading, download }: MessageViewProps): ReactElement {
    return (
        <div
            className={classNames("widget-preview__message", { "widget-preview__message--loading": loading })}
            role={loading ? "status" : undefined}
        >
            {loading ? <span className="widget-preview__spinner" aria-hidden="true" /> : <FileIcon />}
            <span className="widget-preview__message-text">{message}</span>
            {download && (
                <a className="widget-preview__link" href={download.url} download={download.fileName ?? true}>
                    Download {download.fileName ?? "file"}
                </a>
            )}
        </div>
    );
}
