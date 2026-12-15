// Single entry point to pdf.js. The legacy build ships its own polyfills, so it runs on every browser
// Mendix supports without relying on the very latest JS built-ins.
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask } from "pdfjs-dist/legacy/build/pdf.mjs";

export { normalizeUnicode, TextLayer } from "pdfjs-dist/legacy/build/pdf.mjs";

export type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Path of the widget's files inside the app's deployment, as produced by rollup.config.mjs. */
const WIDGET_DIR = "widgets/disaemea/preview/";
/** Must match TARGET_DIR in rollup.config.mjs. */
const PDFJS_ASSET_DIR = "pdfjs/";

/** pdf.js renders PDF points; 100% zoom in pdf.js viewers means 96 CSS px per 72 PDF points. */
export const PDF_TO_CSS_UNITS = 96 / 72;

declare global {
    interface Window {
        mx?: { remoteUrl?: string };
    }
}

/** Absolute URL of the folder holding the pdf.js worker and assets. */
export function getAssetBaseUrl(): string {
    const appRoot = new URL(window.mx?.remoteUrl || "/", window.location.href);
    return new URL(WIDGET_DIR + PDFJS_ASSET_DIR, appRoot).href;
}

export function loadPdfDocument(url: string): PDFDocumentLoadingTask {
    const base = getAssetBaseUrl();
    if (!GlobalWorkerOptions.workerSrc) {
        GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
    }
    return getDocument({
        url,
        // Mendix file URLs are same-origin and authorised by the session cookie.
        withCredentials: true,
        cMapUrl: `${base}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${base}standard_fonts/`,
        wasmUrl: `${base}wasm/`,
        iccUrl: `${base}iccs/`
    });
}

/** True for the errors pdf.js raises when a canvas render or text layer is cancelled on purpose. */
export function isRenderingCancelled(error: unknown): boolean {
    const name = (error as { name?: string } | null)?.name;
    return name === "RenderingCancelledException" || name === "AbortException";
}

export function describePdfError(error: unknown): string {
    switch ((error as { name?: string } | null)?.name) {
        case "PasswordException":
            return "This PDF is password protected and cannot be previewed.";
        case "InvalidPDFException":
            return "This file is not a valid PDF document.";
        case "ResponseException":
        case "MissingPDFException":
            return "The PDF file could not be loaded.";
        default:
            return "The PDF could not be displayed.";
    }
}
