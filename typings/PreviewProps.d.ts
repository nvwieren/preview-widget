/**
 * This file was generated from Preview.xml
 * WARNING: All changes made to this file will be overwritten
 * @author Mendix Widgets Framework Team
 */
import { DynamicValue, FileValue } from "mendix";
import { CSSProperties } from "react";

export type PreviewTypeEnum = "auto" | "image" | "pdf";

export type InitialZoomEnum = "fitWidth" | "fitPage" | "actualSize";

export type HeightUnitEnum = "pixels" | "percentageOfParent" | "percentageOfView";

export interface PreviewContainerProps {
    name: string;
    class: string;
    style?: CSSProperties;
    tabIndex?: number;
    file: DynamicValue<FileValue>;
    previewType: PreviewTypeEnum;
    emptyMessage?: DynamicValue<string>;
    initialZoom: InitialZoomEnum;
    showToolbar: boolean;
    allowDownload: boolean;
    heightUnit: HeightUnitEnum;
    height: number;
}

export interface PreviewPreviewProps {
    /**
     * @deprecated Deprecated since version 9.18.0. Please use class property instead.
     */
    className: string;
    class: string;
    style: string;
    styleObject?: CSSProperties;
    readOnly: boolean;
    renderMode: "design" | "xray" | "structure";
    translate: (text: string) => string;
    file: string;
    previewType: PreviewTypeEnum;
    emptyMessage: string;
    initialZoom: InitialZoomEnum;
    showToolbar: boolean;
    allowDownload: boolean;
    heightUnit: HeightUnitEnum;
    height: number | null;
}
