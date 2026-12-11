export type FileKind = "image" | "pdf" | "unsupported";
export type FileTypeOverride = "auto" | "image" | "pdf";

/** Raster/vector formats every supported browser renders natively in an <img>. TIFF/HEIC are deliberately absent. */
const IMAGE_EXTENSIONS = new Set([
    "jpg",
    "jpeg",
    "jpe",
    "jfif",
    "pjpeg",
    "pjp",
    "png",
    "apng",
    "gif",
    "webp",
    "avif",
    "svg",
    "bmp",
    "ico"
]);

/** Lower-case extension without the dot, or "" when the name has none. */
export function getExtension(fileName: string | undefined): string {
    if (!fileName) {
        return "";
    }
    const name = fileName.trim();
    const dot = name.lastIndexOf(".");
    return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : "";
}

export function detectFileType(fileName: string | undefined, override: FileTypeOverride = "auto"): FileKind {
    if (override !== "auto") {
        return override;
    }
    const extension = getExtension(fileName);
    if (extension === "pdf") {
        return "pdf";
    }
    return IMAGE_EXTENSIONS.has(extension) ? "image" : "unsupported";
}
