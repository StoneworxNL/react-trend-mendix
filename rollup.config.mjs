import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// The widget tools copy LICENSE into the .mpk with a glob built from an absolute
// path. On Windows that path has backslashes, fast-glob matches nothing, and the
// copy is skipped without a word, so a release built on Windows ships without
// LICENSE (and without the react-trend notice in it). Linux builds, including CI,
// are fine. Copy it ourselves. The plugin sits ahead of the Mendix plugins, so its
// writeBundle runs, synchronously, before theirs zips the folder into the .mpk. It
// fails the build rather than skip the copy, and `postrelease`
// (scripts/check-mpk.mjs) checks the .mpk too.
const WIDGET_OUT_DIR = join(process.cwd(), "dist", "tmp", "widgets");

function copyLicenseIntoWidget() {
    return {
        name: "copy-license-into-widget",

        writeBundle() {
            if (!existsSync(WIDGET_OUT_DIR)) {
                this.error(`${WIDGET_OUT_DIR} does not exist, so LICENSE cannot be copied into the .mpk.`);
            }
            const source = join(process.cwd(), "LICENSE");
            if (!existsSync(source)) {
                this.error(`LICENSE not found at ${source}; the .mpk must ship it.`);
            }
            copyFileSync(source, join(WIDGET_OUT_DIR, "LICENSE"));
        }
    };
}

export default args =>
    args.configDefaultConfig.map(config => ({
        ...config,
        plugins: [copyLicenseIntoWidget(), ...(config.plugins || [])]
    }));
