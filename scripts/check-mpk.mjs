// Fails when the release .mpk is missing LICENSE or dependencies.txt, or when its LICENSE lacks the
// react-trend (Unsplash) notice. Runs as `postrelease`, so every `npm run release` checks it, on Windows too.
// Node only, no dependencies: it reads the zip's central directory itself.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const REQUIRED = ["LICENSE", "dependencies.txt"];
const LICENSE_MUST_MENTION = "Copyright (c) 2017-present Unsplash.";
const EOCD_SIGNATURE = 0x06054b50;
const ENTRY_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function zipEntries(buffer) {
    // The end-of-central-directory record is in the last 22 bytes plus an optional comment of up to 64 KiB.
    let eocd = -1;
    for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 0xffff); i--) {
        if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
            eocd = i;
            break;
        }
    }
    if (eocd < 0) {
        throw new Error("not a zip file (no end-of-central-directory record)");
    }
    const count = buffer.readUInt16LE(eocd + 10);
    let offset = buffer.readUInt32LE(eocd + 16);
    const entries = new Map();
    for (let n = 0; n < count; n++) {
        if (buffer.readUInt32LE(offset) !== ENTRY_SIGNATURE) {
            throw new Error(`corrupt central directory at entry ${n}`);
        }
        const method = buffer.readUInt16LE(offset + 10);
        const compressedSize = buffer.readUInt32LE(offset + 20);
        const nameLength = buffer.readUInt16LE(offset + 28);
        const extraLength = buffer.readUInt16LE(offset + 30);
        const commentLength = buffer.readUInt16LE(offset + 32);
        const localOffset = buffer.readUInt32LE(offset + 42);
        const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
        entries.set(name, { method, compressedSize, localOffset });
        offset += 46 + nameLength + extraLength + commentLength;
    }
    return entries;
}

function readEntry(buffer, { method, compressedSize, localOffset }) {
    if (buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
        throw new Error("corrupt local file header");
    }
    const start = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
    const data = buffer.subarray(start, start + compressedSize);
    if (method === 0) {
        return data.toString("utf8");
    }
    if (method === 8) {
        return inflateRawSync(data).toString("utf8");
    }
    throw new Error(`unsupported compression method ${method}`);
}

// Only the folder of the version being released: an .mpk left in another
// dist/<version>/ by an older build must not fail (or pass) this one.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const releaseDir = join(root, "dist", version);

const mpks = existsSync(releaseDir)
    ? readdirSync(releaseDir)
          .filter(file => file.endsWith(".mpk"))
          .map(file => join(releaseDir, file))
    : [];
if (mpks.length === 0) {
    console.error(`check-mpk: no .mpk found in ${releaseDir}`);
    process.exit(1);
}

let failed = false;
for (const mpk of mpks) {
    const buffer = readFileSync(mpk);
    const entries = zipEntries(buffer);
    const missing = REQUIRED.filter(file => !entries.has(file));
    if (missing.length > 0) {
        failed = true;
        console.error(`check-mpk: ${mpk} is missing ${missing.join(", ")}`);
        continue;
    }
    if (!readEntry(buffer, entries.get("LICENSE")).includes(LICENSE_MUST_MENTION)) {
        failed = true;
        console.error(`check-mpk: the LICENSE in ${mpk} has no react-trend (Unsplash) notice`);
        continue;
    }
    console.log(`check-mpk: ${mpk} ships ${REQUIRED.join(", ")} with the third-party notice`);
}
process.exit(failed ? 1 : 0);
