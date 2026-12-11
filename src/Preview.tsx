import classNames from "classnames";
import { ValueStatus } from "mendix";
import { CSSProperties, ReactElement } from "react";

import { PreviewContainerProps } from "../typings/PreviewProps";
import { ImageViewer } from "./components/ImageViewer";
import { MessageView } from "./components/MessageView";
import { PdfViewer, ViewerProps } from "./components/PdfViewer";
import { detectFileType, FileKind } from "./utils/fileType";

import "./ui/Preview.css";

const DEFAULT_EMPTY_MESSAGE = "No file to preview";

export function toCssHeight(unit: PreviewContainerProps["heightUnit"], height: number): string {
    switch (unit) {
        case "percentageOfParent":
            return `${height}%`;
        case "percentageOfView":
            return `${height}vh`;
        default:
            return `${height}px`;
    }
}

export function Preview(props: PreviewContainerProps): ReactElement {
    const { file, previewType, emptyMessage, initialZoom, showToolbar, allowDownload, heightUnit, height } = props;
    const style: CSSProperties = { ...props.style, height: toCssHeight(heightUnit, height) };

    // While a new value is loading, Mendix keeps the previous value: keep showing it to avoid flicker.
    const value = file.status === ValueStatus.Unavailable ? undefined : file.value;
    let kind: FileKind | undefined;
    let content: ReactElement;

    if (value?.uri) {
        kind = detectFileType(value.name, previewType);
        const viewerProps: ViewerProps = {
            url: value.uri,
            fileName: value.name,
            initialZoom,
            showToolbar,
            allowDownload,
            tabIndex: props.tabIndex
        };
        if (kind === "pdf") {
            content = <PdfViewer key={value.uri} {...viewerProps} />;
        } else if (kind === "image") {
            content = <ImageViewer key={value.uri} {...viewerProps} />;
        } else {
            content = (
                <MessageView
                    message={`No preview available for ${value.name || "this file"}.`}
                    download={allowDownload ? { url: value.uri, fileName: value.name } : undefined}
                />
            );
        }
    } else if (file.status === ValueStatus.Loading) {
        content = <MessageView loading message="Loading…" />;
    } else {
        content = <MessageView message={emptyMessage?.value || DEFAULT_EMPTY_MESSAGE} />;
    }

    return (
        <div className={classNames("widget-preview", props.class)} style={style} data-preview-kind={kind}>
            {content}
        </div>
    );
}
