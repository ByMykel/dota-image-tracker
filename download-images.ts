/**
 * Saves the new and changed icons of the items in static/ as PNG, and updates images.json.
 *
 * steam-game-files downloads them from Steam. It keeps the version of the game in
 * static/manifestId.txt and a checksum of each icon in static/images-checksums.json, so an icon is
 * only downloaded again when it changes, also if its file isn't here anymore.
 *
 * Usage: node download-images.ts
 */
import fs from "node:fs";
import path from "node:path";
import { downloadFiles, downloadImages } from "steam-game-files";
import {
    cleanupLocalImages,
    isSteamUrl,
    loadImages,
    localFile,
    repoUrl,
    saveImages,
    withoutStyle,
    type Images,
} from "./utils/images.ts";
import { itemImages, type ItemsGame } from "./utils/items.ts";
import { isImageOf, isStaticCdnUrl } from "./utils/staticCdn.ts";

const OUTPUT = "static";
const CHECKSUMS = `${OUTPUT}/images-checksums.json`;
const TEMP_DIR = "temp";

const gameFile = (key: string) => path.posix.relative(OUTPUT, localFile(key));

/** An icon without a URL has to be downloaded, also if it hasn't changed. */
const forgetWithoutUrl = (keys: string[], images: Images) => {
    if (!fs.existsSync(CHECKSUMS)) return;
    const checksums = JSON.parse(fs.readFileSync(CHECKSUMS, "utf8"));
    for (const key of keys) {
        const file = gameFile(key);
        // It is null when the game doesn't have the icon, so there is nothing to download
        if (images[key] === undefined && checksums.images[file] !== null) delete checksums.images[file];
    }
    fs.writeFileSync(CHECKSUMS, JSON.stringify(checksums, null, 4));
};

await downloadFiles({ game: "dota", files: ["scripts/items/items_game.txt"], output: TEMP_DIR });
const itemsGame: ItemsGame = JSON.parse(fs.readFileSync(`${TEMP_DIR}/items_game.json`, "utf8"));
const keys = itemImages(itemsGame);
const previous = loadImages();
forgetWithoutUrl(keys, previous);

const result = await downloadImages({
    game: "dota",
    images: [...new Set(keys.flatMap(key => [key, withoutStyle(key)]))].map(gameFile),
    output: OUTPUT,
    versionFile: "manifestId.txt",
});

if (result.updated) {
    const changed = new Set(result.changed);
    const missing = new Set(result.missing);
    const images: Images = {};
    const notInGame: string[] = [];

    // The same image as before, or the one of this repo if it's new or changed
    const getUrl = (key: string, source: string) => {
        const url = previous[key];
        if (!changed.has(gameFile(source))) return url;
        const isHosted = isSteamUrl(url) && !isStaticCdnUrl(url);
        if (isHosted || (url && isImageOf(url, fs.readFileSync(localFile(source))))) return url;
        if (source !== key) fs.copyFileSync(localFile(source), localFile(key));
        return repoUrl(key);
    };

    for (const key of keys) {
        const source = [key, withoutStyle(key)].find(name => !missing.has(gameFile(name)));
        if (source) images[key] = getUrl(key, source);
        // The market can have icons that aren't in the game files, or tell that there is none (null)
        else if (isSteamUrl(previous[key]) || previous[key] === null) images[key] = previous[key];
        else notInGame.push(key);
    }

    saveImages(images);
    cleanupLocalImages(images);
    console.log(`${Object.keys(images).length} images`);
    if (notInGame.length) console.log(`${notInGame.length} not in the game files: ${notInGame.join(", ")}`);
}
process.exit();
