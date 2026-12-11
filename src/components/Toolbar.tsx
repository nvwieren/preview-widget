import { ChangeEvent, KeyboardEvent, ReactElement, useState } from "react";
import { clampScale, formatPercent, MAX_SCALE, MIN_SCALE, stepScale, Zoom, ZOOM_PRESETS } from "../utils/zoom";
import { ChevronDownIcon, ChevronUpIcon, DownloadIcon, ZoomInIcon, ZoomOutIcon } from "./Icons";

export interface PageControl {
    current: number;
    count: number;
    onChange: (page: number) => void;
}

export interface ToolbarProps {
    /** Only for multi-page content (PDF). */
    page?: PageControl;
    /** The effective scale currently rendered. */
    scale: number;
    zoom: Zoom;
    onZoomChange: (zoom: Zoom) => void;
    /** Shows a download button when set. */
    download?: { url: string; fileName?: string };
}

const FIT_OPTIONS = [
    { value: "fitWidth", label: "Fit width" },
    { value: "fitPage", label: "Fit page" },
    { value: "actualSize", label: "Actual size" }
] as const;

export function Toolbar({ page, scale, zoom, onZoomChange, download }: ToolbarProps): ReactElement {
    const zoomValue = zoom.mode === "custom" ? String(zoom.scale) : zoom.mode;
    const showCustomOption = zoom.mode === "custom" && !ZOOM_PRESETS.includes(zoom.scale);

    const onSelectZoom = (event: ChangeEvent<HTMLSelectElement>): void => {
        const value = event.target.value;
        const fit = FIT_OPTIONS.find(option => option.value === value);
        onZoomChange(fit ? { mode: fit.value } : { mode: "custom", scale: clampScale(Number(value)) });
    };

    return (
        <div className="widget-preview__toolbar" role="toolbar" aria-label="Preview controls">
            {page && <PageNavigation {...page} />}
            <div className="widget-preview__toolbar-group">
                <button
                    type="button"
                    className="widget-preview__button"
                    title="Zoom out"
                    aria-label="Zoom out"
                    disabled={scale <= MIN_SCALE}
                    onClick={() => onZoomChange({ mode: "custom", scale: stepScale(scale, -1) })}
                >
                    <ZoomOutIcon />
                </button>
                <select
                    className="widget-preview__select"
                    aria-label="Zoom level"
                    value={zoomValue}
                    onChange={onSelectZoom}
                >
                    {FIT_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                    {showCustomOption && <option value={zoomValue}>{formatPercent(scale)}</option>}
                    {ZOOM_PRESETS.map(preset => (
                        <option key={preset} value={String(preset)}>
                            {formatPercent(preset)}
                        </option>
                    ))}
                </select>
                <button
                    type="button"
                    className="widget-preview__button"
                    title="Zoom in"
                    aria-label="Zoom in"
                    disabled={scale >= MAX_SCALE}
                    onClick={() => onZoomChange({ mode: "custom", scale: stepScale(scale, 1) })}
                >
                    <ZoomInIcon />
                </button>
            </div>
            {download && (
                <div className="widget-preview__toolbar-group widget-preview__toolbar-group--end">
                    <a
                        className="widget-preview__button"
                        href={download.url}
                        download={download.fileName ?? true}
                        title="Download"
                        aria-label="Download"
                    >
                        <DownloadIcon />
                    </a>
                </div>
            )}
        </div>
    );
}

function PageNavigation({ current, count, onChange }: PageControl): ReactElement {
    const [draft, setDraft] = useState(String(current));
    // Reset the typed value whenever the page changes by scrolling or the buttons.
    const [draftPage, setDraftPage] = useState(current);
    if (draftPage !== current) {
        setDraftPage(current);
        setDraft(String(current));
    }

    const commit = (): void => {
        const value = parseInt(draft, 10);
        if (Number.isNaN(value)) {
            setDraft(String(current));
            return;
        }
        const target = Math.min(count, Math.max(1, value));
        setDraft(String(target));
        if (target !== current) {
            onChange(target);
        }
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
        if (event.key === "Enter") {
            commit();
        } else if (event.key === "Escape") {
            setDraft(String(current));
        }
    };

    return (
        <div className="widget-preview__toolbar-group">
            <button
                type="button"
                className="widget-preview__button"
                title="Previous page"
                aria-label="Previous page"
                disabled={current <= 1}
                onClick={() => onChange(current - 1)}
            >
                <ChevronUpIcon />
            </button>
            <button
                type="button"
                className="widget-preview__button"
                title="Next page"
                aria-label="Next page"
                disabled={current >= count}
                onClick={() => onChange(current + 1)}
            >
                <ChevronDownIcon />
            </button>
            <input
                className="widget-preview__page-input"
                type="text"
                inputMode="numeric"
                aria-label="Page number"
                value={draft}
                onChange={event => setDraft(event.target.value)}
                onBlur={commit}
                onKeyDown={onKeyDown}
            />
            <span className="widget-preview__page-count">/ {count}</span>
        </div>
    );
}
