/**
 * Replaces the URLs of this repo in images.json with cdn.steamstatic.com ones.
 *
 * Those URLs have the SHA1 of the image, so they can be built from the local file and only
 * need a check. It works for the icons stored as PNG in the game. The compressed ones are
 * encoded again when they are extracted, so their SHA1 is different. market-items.js can find those.
 *
 * Usage: node scripts/steam/hash-lookup.js
 */
import fs from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import {
    cleanupLocalImages,
    isSteamUrl,
    loadImages,
    localFile,
    saveImages,
    withoutStyle,
} from "../../utils/images.js";
import { staticCdnUrl } from "../../utils/staticCdn.js";

const WORKERS = 20;
const ATTEMPTS = 3;
const SAVE_EVERY = 500;

const exists = async (url, attempt = 1) => {
    try {
        const { status } = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10000) });
        if (status === 200 || status === 404) return status === 200;
        throw new Error(`HTTP ${status}`);
    } catch (error) {
        if (attempt === ATTEMPTS) throw error;
        await delay(1000 * attempt);
        return exists(url, attempt + 1);
    }
};

const findUrl = async key => {
    const png = fs.readFileSync(localFile(key));
    for (const name of new Set([key, withoutStyle(key)])) {
        const url = staticCdnUrl(name, png);
        if (await exists(url)) return url;
    }
    return null;
};

const images = loadImages();
const pending = Object.keys(images).filter(key => !isSteamUrl(images[key]));
const total = pending.length;
console.log(`${total} images without a Steam URL`);

let found = 0;
let failed = 0;
const worker = async () => {
    while (pending.length) {
        const key = pending.pop();
        try {
            const url = await findUrl(key);
            if (!url) continue;
            images[key] = url;
            if (++found % SAVE_EVERY === 0) saveImages(images);
        } catch (error) {
            failed++;
            console.log(`${error.message} for ${key}`);
        }
    }
};
await Promise.all(Array.from({ length: WORKERS }, worker));

saveImages(images);
console.log(`${found} of ${total} found, ${failed} failed`);
cleanupLocalImages(images);
