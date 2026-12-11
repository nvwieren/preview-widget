import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { PageControl, Toolbar, ToolbarProps } from "../Toolbar";

function renderToolbar(overrides: Partial<ToolbarProps> = {}): ToolbarProps {
    const props: ToolbarProps = {
        scale: 1,
        zoom: { mode: "fitWidth" },
        onZoomChange: jest.fn(),
        ...overrides
    };
    render(<Toolbar {...props} />);
    return props;
}

describe("Toolbar", () => {
    it("zooms in and out from the current scale", () => {
        const props = renderToolbar({ scale: 1 });
        fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
        fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
        expect(props.onZoomChange).toHaveBeenNthCalledWith(1, { mode: "custom", scale: 1.1 });
        expect(props.onZoomChange).toHaveBeenNthCalledWith(2, { mode: "custom", scale: 0.9 });
    });

    it("selects fit modes and presets", () => {
        const props = renderToolbar();
        const select = screen.getByRole("combobox", { name: "Zoom level" });
        expect(select).toHaveValue("fitWidth");
        fireEvent.change(select, { target: { value: "fitPage" } });
        fireEvent.change(select, { target: { value: "2" } });
        expect(props.onZoomChange).toHaveBeenNthCalledWith(1, { mode: "fitPage" });
        expect(props.onZoomChange).toHaveBeenNthCalledWith(2, { mode: "custom", scale: 2 });
    });

    it("shows a non-preset custom zoom as its own option", () => {
        renderToolbar({ scale: 1.1, zoom: { mode: "custom", scale: 1.1 } });
        expect(screen.getByRole("combobox", { name: "Zoom level" })).toHaveDisplayValue("110%");
    });

    it("hides page navigation and download unless provided", () => {
        renderToolbar();
        expect(screen.queryByRole("textbox", { name: "Page number" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Download" })).not.toBeInTheDocument();
    });

    it("renders a download link with the file name", () => {
        renderToolbar({ download: { url: "/file?guid=1", fileName: "a.pdf" } });
        const link = screen.getByRole("link", { name: "Download" });
        expect(link).toHaveAttribute("href", "/file?guid=1");
        expect(link).toHaveAttribute("download", "a.pdf");
    });

    describe("page navigation", () => {
        const page = (current: number): PageControl => ({ current, count: 5, onChange: jest.fn() });

        it("disables previous on the first page and next on the last", () => {
            renderToolbar({ page: page(1) });
            expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
            expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
        });

        it("navigates with the buttons", () => {
            const control = page(3);
            renderToolbar({ page: control });
            fireEvent.click(screen.getByRole("button", { name: "Next page" }));
            fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
            expect(control.onChange).toHaveBeenNthCalledWith(1, 4);
            expect(control.onChange).toHaveBeenNthCalledWith(2, 2);
        });

        it("clamps a typed page number on Enter", () => {
            const control = page(2);
            renderToolbar({ page: control });
            const input = screen.getByRole("textbox", { name: "Page number" });
            fireEvent.change(input, { target: { value: "99" } });
            fireEvent.keyDown(input, { key: "Enter" });
            expect(control.onChange).toHaveBeenCalledWith(5);
            expect(input).toHaveValue("5");
        });

        it("reverts invalid input", () => {
            const control = page(2);
            renderToolbar({ page: control });
            const input = screen.getByRole("textbox", { name: "Page number" });
            fireEvent.change(input, { target: { value: "abc" } });
            fireEvent.blur(input);
            expect(control.onChange).not.toHaveBeenCalled();
            expect(input).toHaveValue("2");
        });
    });
});
