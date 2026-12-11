// Extends the default pluggable-widgets-tools build: ships the pdf.js worker and its runtime
// assets (wasm decoders, CMaps, standard fonts, ICC profiles) next to the widget bundle, so they
// end up in the .mpk under widgets/disaemea/preview/pdfjs/ and are served by the Mendix runtime.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pdfjsRoot = dirname(require.resolve("pdfjs-dist/package.json"));

/** Folder inside the widget output dir; must match PDFJS_ASSET_DIR in src/utils/pdfjs.ts. */
const TARGET_DIR = "pdfjs";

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

/** Only the runtime widget bundles (Preview.js for Dojo, Preview.mjs for the React client) get the assets. */
function isWidgetBundle(config) {
    return [config.output]
        .flat()
        .some(output => output && /[\\/]disaemea[\\/]preview[\\/]Preview\.m?js$/.test(output.file ?? ""));
}

export default args =>
    args.configDefaultConfig.map(config =>
        isWidgetBundle(config) ? { ...config, plugins: [...config.plugins, pdfjsAssets()] } : config
    );
