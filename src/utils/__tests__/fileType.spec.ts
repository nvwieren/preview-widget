import { detectFileType, getExtension } from "../fileType";

describe("getExtension", () => {
    it.each([
        ["report.pdf", "pdf"],
        ["Photo.JPEG", "jpeg"],
        ["archive.tar.gz", "gz"],
        ["  spaced.png  ", "png"],
        ["noextension", ""],
        [".hidden", ""],
        ["trailingdot.", ""],
        ["", ""],
        [undefined, ""]
    ])("%p -> %p", (name, expected) => {
        expect(getExtension(name)).toBe(expected);
    });
});

describe("detectFileType", () => {
    it("detects PDFs case-insensitively", () => {
        expect(detectFileType("Invoice.PDF")).toBe("pdf");
    });

    it.each(["a.jpg", "a.jpeg", "a.png", "a.gif", "a.webp", "a.svg", "a.bmp", "a.avif", "a.ico", "a.jfif"])(
        "detects %s as image",
        name => {
            expect(detectFileType(name)).toBe("image");
        }
    );

    it.each(["a.docx", "a.tiff", "a.heic", "a.txt", "noextension", undefined])("treats %p as unsupported", name => {
        expect(detectFileType(name)).toBe("unsupported");
    });

    it("lets an explicit type override the extension", () => {
        expect(detectFileType("scan.bin", "pdf")).toBe("pdf");
        expect(detectFileType("report.pdf", "image")).toBe("image");
        expect(detectFileType(undefined, "image")).toBe("image");
    });
});
