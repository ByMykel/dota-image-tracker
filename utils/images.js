import fs from "node:fs";
import path from "node:path";

const IMAGES_JSON = "public/api/images.json";
export const REPO_URL = "https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main";

export const localFile = key => `static/panorama/images/${key}.png`;
export const repoUrl = key => `${REPO_URL}/${localFile(key)}`;
export const isRepoUrl = url => Boolean(url) && url.startsWith(REPO_URL);
export const isSteamUrl = url => Boolean(url) && !url.startsWith(REPO_URL);

/** A few items ask for the icon of their style 1, and only the normal one exists. */
export const withoutStyle = key => key.replace(/1$/, "");

// An image is null when the item is on Steam without one, so there is nothing left to look for
export const loadImages = () =>
    fs.existsSync(IMAGES_JSON) ? JSON.parse(fs.readFileSync(IMAGES_JSON, "utf8")) : {};

export const saveImages = images => {
    const sorted = Object.fromEntries(
        Object.keys(images)
            .sort()
            .map(key => [key, images[key]])
    );
    fs.mkdirSync(path.dirname(IMAGES_JSON), { recursive: true });
    fs.writeFileSync(IMAGES_JSON, JSON.stringify(sorted, null, 4));
};

/** Deletes the images that Steam already has and the ones that aren't in images.json anymore. */
export const cleanupLocalImages = images => {
    const needed = new Set(
        Object.keys(images)
            .filter(key => isRepoUrl(images[key]))
            .map(key => path.normalize(localFile(key)))
    );
    const files = fs
        .readdirSync("static", { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && entry.name.endsWith(".png"))
        .map(entry => path.join(entry.parentPath, entry.name));
    const unneeded = files.filter(file => !needed.has(file));
    for (const file of unneeded) fs.unlinkSync(file);
    console.log(`${unneeded.length} local images deleted, ${files.length - unneeded.length} left`);
};
