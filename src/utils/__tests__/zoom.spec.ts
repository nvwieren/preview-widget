import { clampScale, computeFitScale, formatPercent, MAX_SCALE, MIN_SCALE, resolveScale, stepScale } from "../zoom";

const page = { width: 800, height: 1000 };

describe("computeFitScale", () => {
    it("fits the width minus the gutter", () => {
        expect(computeFitScale("fitWidth", page, { width: 440, height: 100 }, 40)).toBeCloseTo(0.5);
    });

    it("fits the whole page using the smaller dimension", () => {
        expect(computeFitScale("fitPage", page, { width: 1640, height: 540 }, 40)).toBeCloseTo(0.5);
        expect(computeFitScale("fitPage", page, { width: 440, height: 5000 }, 40)).toBeCloseTo(0.5);
    });

    it("uses 1 for actual size", () => {
        expect(computeFitScale("actualSize", page, { width: 100, height: 100 })).toBe(1);
    });

    it("respects the maximum fit scale (images are not enlarged)", () => {
        expect(computeFitScale("fitWidth", { width: 100, height: 100 }, { width: 1000, height: 1000 }, 0, 1)).toBe(1);
    });

    it("falls back to 1 for unusable sizes", () => {
        expect(computeFitScale("fitWidth", { width: 0, height: 0 }, { width: 500, height: 500 })).toBe(1);
        expect(computeFitScale("fitWidth", page, { width: 10, height: 10 }, 40)).toBe(1);
    });

    it("clamps to the supported range", () => {
        expect(computeFitScale("fitWidth", { width: 10, height: 10 }, { width: 10000, height: 10 })).toBe(MAX_SCALE);
        expect(computeFitScale("fitWidth", { width: 100000, height: 10 }, { width: 100, height: 10 })).toBe(MIN_SCALE);
    });
});

describe("stepScale", () => {
    it("moves to the next step up and down", () => {
        expect(stepScale(1, 1)).toBe(1.1);
        expect(stepScale(1, -1)).toBe(0.9);
    });

    it("snaps from in-between values", () => {
        expect(stepScale(0.62, 1)).toBe(0.67);
        expect(stepScale(0.62, -1)).toBe(0.5);
    });

    it("stops at the limits", () => {
        expect(stepScale(MAX_SCALE, 1)).toBe(MAX_SCALE);
        expect(stepScale(MIN_SCALE, -1)).toBe(MIN_SCALE);
    });
});

describe("helpers", () => {
    it("resolves custom and fit zoom", () => {
        expect(resolveScale({ mode: "custom", scale: 2 }, () => 0.3)).toBe(2);
        expect(resolveScale({ mode: "fitPage" }, mode => (mode === "fitPage" ? 0.3 : 0))).toBe(0.3);
    });

    it("clamps and formats", () => {
        expect(clampScale(100)).toBe(MAX_SCALE);
        expect(clampScale(0)).toBe(MIN_SCALE);
        expect(formatPercent(1.25)).toBe("125%");
    });
});
