import { render, RenderResult, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { DynamicValue, FileValue, ValueStatus } from "mendix";

import { PreviewContainerProps } from "../../typings/PreviewProps";
import { Preview, toCssHeight } from "../Preview";

// pdf.js is ESM-only and needs a worker; the PDF viewer is covered by manual testing in the test apps.
jest.mock("../components/PdfViewer", () => ({
    PdfViewer: (props: { url: string }) => <div data-testid="pdf-viewer" data-url={props.url} />
}));

function fileValue(status: ValueStatus, value?: FileValue): DynamicValue<FileValue> {
    return { status, value } as DynamicValue<FileValue>;
}

function renderPreview(overrides: Partial<PreviewContainerProps> = {}): RenderResult {
    const props: PreviewContainerProps = {
        name: "preview1",
        class: "custom-class",
        file: fileValue(ValueStatus.Unavailable),
        previewType: "auto",
        initialZoom: "fitWidth",
        showToolbar: true,
        allowDownload: true,
        heightUnit: "pixels",
        height: 600,
        ...overrides
    };
    return render(<Preview {...props} />);
}

describe("Preview", () => {
    it("shows the default empty message when no file is available", () => {
        const { container } = renderPreview();
        expect(screen.getByText("No file to preview")).toBeInTheDocument();
        expect(container.firstChild).toHaveClass("widget-preview", "custom-class");
        expect(container.firstChild).toHaveStyle({ height: "600px" });
    });

    it("shows the configured empty message", () => {
        renderPreview({
            emptyMessage: { status: ValueStatus.Available, value: "Upload a file" } as DynamicValue<string>
        });
        expect(screen.getByText("Upload a file")).toBeInTheDocument();
    });

    it("shows a loading state while the file loads", () => {
        renderPreview({ file: fileValue(ValueStatus.Loading) });
        expect(screen.getByRole("status")).toHaveTextContent("Loading");
    });

    it("keeps showing the previous file while a new value loads", () => {
        renderPreview({ file: fileValue(ValueStatus.Loading, { uri: "/file?guid=1", name: "a.pdf" }) });
        expect(screen.getByTestId("pdf-viewer")).toBeInTheDocument();
    });

    it("renders PDFs with the PDF viewer", () => {
        const { container } = renderPreview({
            file: fileValue(ValueStatus.Available, { uri: "/file?guid=1", name: "report.PDF" })
        });
        expect(screen.getByTestId("pdf-viewer")).toHaveAttribute("data-url", "/file?guid=1");
        expect(container.firstChild).toHaveAttribute("data-preview-kind", "pdf");
    });

    it("renders images with the image viewer", () => {
        renderPreview({ file: fileValue(ValueStatus.Available, { uri: "/file?guid=2", name: "photo.jpg" }) });
        expect(screen.getByRole("img", { name: "photo.jpg" })).toHaveAttribute("src", "/file?guid=2");
        expect(screen.getByRole("toolbar")).toBeInTheDocument();
    });

    it("honours the file type override", () => {
        renderPreview({
            previewType: "pdf",
            file: fileValue(ValueStatus.Available, { uri: "/file?guid=3", name: "noextension" })
        });
        expect(screen.getByTestId("pdf-viewer")).toBeInTheDocument();
    });

    it("offers a download for unsupported files", () => {
        renderPreview({ file: fileValue(ValueStatus.Available, { uri: "/file?guid=4", name: "notes.docx" }) });
        expect(screen.getByText("No preview available for notes.docx.")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Download notes.docx" })).toHaveAttribute("href", "/file?guid=4");
    });

    it("omits the download when not allowed", () => {
        renderPreview({
            allowDownload: false,
            file: fileValue(ValueStatus.Available, { uri: "/file?guid=4", name: "notes.docx" })
        });
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("hides the image toolbar when configured", () => {
        renderPreview({
            showToolbar: false,
            file: fileValue(ValueStatus.Available, { uri: "/file?guid=2", name: "photo.png" })
        });
        expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    });
});

describe("toCssHeight", () => {
    it.each([
        ["pixels", "500px"],
        ["percentageOfParent", "500%"],
        ["percentageOfView", "500vh"]
    ] as const)("%s", (unit, expected) => {
        expect(toCssHeight(unit, 500)).toBe(expected);
    });
});
