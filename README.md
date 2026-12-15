## Preview

Inline preview of images and PDF files in a Mendix application.

Compatible with **Mendix 10.24.24 and later**, including **11.12 LTS** (built against React 18 / Mendix 10.24 APIs).

## Features

-   PDF rendering inside the page with [pdf.js](https://mozilla.github.io/pdf.js/): continuous scrolling, lazy page rendering, page navigation, zoom (fit width, fit page, actual size, presets), download
-   Image preview with the same toolbar: JPG/JPEG, PNG, GIF (animated), WebP, AVIF, SVG, BMP, ICO
-   Download fallback for unsupported types (e.g. Office documents, TIFF)
-   Empty, loading and error states; password-protected PDFs are reported as such

## Usage

1. Place the widget in a data view (or list view / template grid) whose object is, or is associated with, a `System.FileDocument` specialization (including `System.Image`).
2. Select the **File** property.
3. Optionally set **File type** (automatic detection uses the file name extension), **Initial zoom**, **Height**, toolbar and download options.

Percentage-of-parent height requires the parent container to have a height.

## Development

Requires **Node.js ^22.18.0** (enforced by `@mendix/pluggable-widgets-tools` 10.24).

| Command             | Purpose                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| `npm install`       | Install dependencies                                                    |
| `npm start`         | Watch mode, deploys into `tests/testProject` (Mendix 10.24.24)          |
| `npm run build`     | Development build → `dist/<version>/disaemea.Preview.mpk` + test app   |
| `npm run deploy:11` | Copy the built mpk into `tests/testProject11/widgets` (Mendix 11.12.x)  |
| `npm run build:all` | Build and deploy to both test apps                                      |
| `npm test`          | Unit tests                                                              |
| `npm run lint`      | Lint                                                                    |
| `npm run release`   | Production (minified) mpk                                               |

### Test projects

`tests/testProject` (Mendix 10.24.24) and `tests/testProject11` (Mendix 11.12.x) are committed without the Preview widget itself. After cloning, run `npm install` and `npm run build:all` before opening either project in Studio Pro, otherwise the pages that use the widget will show errors.

### Version pins (do not bump without testing on the minimum Mendix version)

-   `react`, `react-dom`, `@types/react*`: `~18.2.0` — Mendix 10.24 ships React 18.2; Mendix 11 ships React 19, which runs React 18 code.
-   `mendix` typings: `10.24.119653` (= Studio Pro 10.24.24).
-   `@mendix/pluggable-widgets-tools`: `~10.24.1`.

### pdf.js assets

`rollup.config.mjs` copies the pdf.js worker, wasm decoders, CMaps, standard fonts and ICC profiles into the widget's assets folder (`disaemea/preview/assets/pdfjs/` in the .mpk). They have to be under `assets/`: the React client's bundler (Rollup or rspack) copies `assets/` to `dist/` as-is but drops other JavaScript files, such as the pdf.js worker. At runtime the React client serves them from `dist/disaemea/preview/assets/pdfjs/` and the Dojo client from `widgets/disaemea/preview/assets/pdfjs/`; `rollup.config.mjs` writes the right folder into each bundle and `src/utils/pdfjs.ts` builds the URL from it via `mx.remoteUrl`. Keep the folder names in both files in sync.

## License

[Apache-2.0](LICENSE) © 2026 - DISA EMEA
