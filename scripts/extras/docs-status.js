import fs from "node:fs";
import path from "node:path";
import { loadGameVersion } from "../../utils/gameVersion.js";
import { REPO_URL, isSteamUrl, loadImages, localFile } from "../../utils/images.js";
import { isStaticCdnUrl } from "../../utils/staticCdn.js";

const STATUS_DATA = "public/docs/status-data.js";

const getUrlType = url => {
    if (!isSteamUrl(url)) return "raw";
    return isStaticCdnUrl(url) ? "static" : "economy";
};

const categories = {};
const waiting = {};
for (const [image, url] of Object.entries(loadImages())) {
    if (url === null) continue;
    const [root, folder, ...rest] = image.split("/");
    const category = rest.length ? `${root}/${folder}` : root;
    categories[category] ??= { economy: 0, static: 0, raw: 0 };
    categories[category][getUrlType(url)]++;

    if (!isSteamUrl(url)) {
        const group = path.posix.dirname(image).replace("econ/", "");
        waiting[group] ??= [];
        waiting[group].push([path.posix.basename(image), `/${localFile(image)}`]);
    }
}

const status = { ...loadGameVersion(), rawBase: REPO_URL, categories, waiting };
fs.writeFileSync(STATUS_DATA, `window.STATUS = ${JSON.stringify(status)};\n`);
console.log(`Saved ${STATUS_DATA}, ${Object.values(waiting).flat().length} images waiting for a Steam URL`);
