export type FitMode = "fitWidth" | "fitPage" | "actualSize";

/** Either one of the fit modes (scale derived from the viewport) or a fixed scale chosen by the user. */
export type Zoom = { mode: FitMode } | { mode: "custom"; scale: number };

export interface Size {
    width: number;
    height: number;
}

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 5;
export const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const ZOOM_STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];

export function clampScale(scale: number): number {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/**
 * Scale that makes `content` fit `viewport` according to `mode`.
 * `gutter` is the horizontal/vertical space reserved around the content (padding, scrollbar).
 * `maxFitScale` caps fit modes, e.g. 1 for images so small images are not blown up.
 */
export function computeFitScale(
    mode: FitMode,
    content: Size,
    viewport: Size,
    gutter = 0,
    maxFitScale = Number.POSITIVE_INFINITY
): number {
    if (mode === "actualSize" || content.width <= 0 || content.height <= 0) {
        return 1;
    }
    const widthScale = (viewport.width - gutter) / content.width;
    const scale = mode === "fitWidth" ? widthScale : Math.min(widthScale, (viewport.height - gutter) / content.height);
    if (!Number.isFinite(scale) || scale <= 0) {
        return 1;
    }
    return clampScale(Math.min(scale, maxFitScale));
}

/** Next zoom step above (direction 1) or below (direction -1) the current scale. */
export function stepScale(current: number, direction: 1 | -1): number {
    const epsilon = 0.001;
    const next =
        direction === 1
            ? ZOOM_STEPS.find(step => step > current + epsilon)
            : [...ZOOM_STEPS].reverse().find(step => step < current - epsilon);
    return next ?? (direction === 1 ? MAX_SCALE : MIN_SCALE);
}

export function resolveScale(zoom: Zoom, fitScale: (mode: FitMode) => number): number {
    return zoom.mode === "custom" ? zoom.scale : fitScale(zoom.mode);
}

export function formatPercent(scale: number): string {
    return `${Math.round(scale * 100)}%`;
}
