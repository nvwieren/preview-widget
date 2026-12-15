// Extends the default pluggable-widgets-tools build: ships the pdf.js worker and its runtime
// assets (wasm decoders, CMaps, standard fonts, ICC profiles) in the widget's assets folder, so
// they end up in the .mpk under disaemea/preview/assets/pdfjs/ and are served by the Mendix runtime.
//
// They must live under assets/: the React client's bundler (Rollup or rspack, Mendix 10 and 11)
// copies everything under **/assets/** to dist/ as-is, but drops other *.js/*.mjs files such as
// the pdf.js worker. The Dojo client serves the widgets/ folder directly.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pdfjsRoot = dirname(require.resolve("pdfjs-dist/package.json"));

/** Folder inside the widget output dir; must match PDFJS_ASSET_DIR in src/utils/pdfjs.ts. */
const TARGET_DIR = "assets/pdfjs";

/** Placeholder in src/utils/pdfjs.ts for the folder the Mendix client serves widget files from. */
const CLIENT_ROOT_PLACEHOLDER = "__PREVIEW_CLIENT_ROOT__";

const assets = [
    { from: join(pdfjsRoot, "legacy/build/pdf.worker.min.mjs"), to: "pdf.worker.min.mjs" },
    ...listFiles(join(pdfjsRoot, "wasm"), "wasm"),
    ...listFiles(join(pdfjsRoot, "cmaps"), "cmaps"),
    ...listFiles(join(pdfjsRoot, "standard_fonts"), "standard_fonts"),
    ...listFiles(join(pdfjsRoot, "iccs"), "iccs")
];

function listFiles(dir, prefix) {
    return readdirSync(dir).flatMap(name => {
        const full = join(dir, name);
        return statSync(full).isDirectory()
            ? listFiles(full, `${prefix}/${name}`)
            : [{ from: full, to: `${prefix}/${name}` }];
    });
}

function pdfjsAssets() {
    return {
        name: "pdfjs-assets",
        buildStart() {
            this.addWatchFile(assets[0].from);
        },
        generateBundle() {
            for (const asset of assets) {
                this.emitFile({ type: "asset", fileName: `${TARGET_DIR}/${asset.to}`, source: readFileSync(asset.from) });
            }
        }
    };
}

/**
 * Fills in where the Mendix client serves this bundle's widget files, like the url plugin of
 * pluggable-widgets-tools does for imported images: Preview.mjs runs in the React client, which
 * serves them from dist/; Preview.js runs in the Dojo client, which serves them from widgets/.
 */
function clientRoot(format) {
    const root = format === "es" ? "dist/" : "widgets/";
    let replaced = false;
    return {
        name: "preview-client-root",
        transform(code) {
            if (!code.includes(CLIENT_ROOT_PLACEHOLDER)) {
                return null;
            }
            replaced = true;
            // Same-line replacement that moves no code, so the existing source map stays valid.
            return { code: code.replaceAll(CLIENT_ROOT_PLACEHOLDER, root), map: null };
        },
        buildEnd(error) {
            if (!error && !replaced) {
                this.error(`${CLIENT_ROOT_PLACEHOLDER} not found; keep it in sync with src/utils/pdfjs.ts`);
            }
        }
    };
}

/** Only the runtime widget bundles (Preview.js for Dojo, Preview.mjs for the React client) get the assets. */
function isWidgetBundle(config) {
    return [config.output]
        .flat()
        .some(output => output && /[\\/]disaemea[\\/]preview[\\/]Preview\.m?js$/.test(output.file ?? ""));
}

export default args =>
    args.configDefaultConfig.map(config =>
        isWidgetBundle(config)
            ? { ...config, plugins: [...config.plugins, pdfjsAssets(), clientRoot(config.output.format)] }
            : config
    );
