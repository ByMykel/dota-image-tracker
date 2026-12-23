/**
 * Extracts the icons of the items from the game files and saves them in static/ as PNG.
 *
 * pak01_dir.vpk has the CRC of every file. The ones of the icons are saved in
 * data/image-crcs.json, so only new and changed icons are extracted. From Steam, it downloads
 * only the archives (pak01_000.vpk...) that have them, one at a time, and deletes each one
 * when it's done. The icons are spread over more than 400 archives, around 40 GB.
 *
 * images.json, the CRCs and the game version are only saved when everything worked.
 *
 * Usage:
 *   node scripts/game/update-images.js <username> <password> [--force]
 *   node scripts/game/update-images.js --game-dir "<steam library>/steamapps/common/dota 2 beta/game/dota" [--force]
 *
 *   --game-dir   Read an installed copy of the game instead of downloading it
 *   --force      Extract every icon again, also when the game version is the same
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { installedGameVersion, loadGameVersion, readVersionDate, saveGameVersion } from "../../utils/gameVersion.js";
import { isSteamUrl, loadImages, localFile, repoUrl, saveImages, withoutStyle } from "../../utils/images.js";
import { itemImages } from "../../utils/items.js";
import { isImageOf, isStaticCdnUrl } from "../../utils/staticCdn.js";
import { connect } from "../../utils/steam.js";
import { decodeTexture } from "../../utils/texture.js";
import { openVpk } from "../../utils/vpk.js";

const ITEMS_GAME = "scripts/items/items_game.txt";
const CRCS_JSON = "data/image-crcs.json";
const TEMP_DIR = "temp";

const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        "game-dir": { type: "string" },
        force: { type: "boolean", default: false },
    },
});

const textureFile = image => `panorama/images/${image}_png.vtex_c`;

const saveIfChanged = (file, data) => {
    if (fs.existsSync(file) && fs.readFileSync(file).equals(data)) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    return true;
};

const loadCrcs = () => (fs.existsSync(CRCS_JSON) ? JSON.parse(fs.readFileSync(CRCS_JSON, "utf8")) : {});

const saveCrcs = crcs => {
    const sorted = Object.fromEntries(Object.keys(crcs).sort().map(key => [key, crcs[key]]));
    fs.writeFileSync(CRCS_JSON, JSON.stringify(sorted, null, 4));
};

/** Where the game files come from: an installed game, or Steam. */
const openSource = async () => {
    const gameDir = options["game-dir"];
    if (gameDir) {
        return {
            dir: gameDir,
            version: installedGameVersion(gameDir),
            fetch: async () => {},
            release: () => {},
        };
    }

    const [username, password] = positionals;
    if (!username || !password) {
        console.error("Usage: node scripts/game/update-images.js <username> <password> [--force]");
        console.error("       node scripts/game/update-images.js --game-dir <folder of pak01_dir.vpk> [--force]");
        process.exit(1);
    }

    const steam = await connect(username, password);
    fs.mkdirSync(TEMP_DIR, { recursive: true });
    const steamInf = fs.readFileSync(await steam.download("steam.inf", TEMP_DIR), "utf8");
    return {
        dir: TEMP_DIR,
        version: { manifestId: steam.manifestId, date: readVersionDate(steamInf) },
        prepare: () => steam.download("pak01_dir.vpk", TEMP_DIR),
        fetch: archive => steam.download(archive, TEMP_DIR),
        release: archive => fs.rmSync(path.join(TEMP_DIR, archive)),
    };
};

const update = async () => {
    const source = await openSource();
    console.log(`Game version: ${source.version.manifestId} (${source.version.date})`);
    if (!options.force && source.version.manifestId === loadGameVersion().manifestId) {
        console.log("Already up to date");
        return;
    }
    await source.prepare?.();

    const vpk = openVpk(path.join(source.dir, "pak01_dir.vpk"));
    const itemsGameArchive = vpk.archiveOf(ITEMS_GAME);
    if (itemsGameArchive) await source.fetch(itemsGameArchive);
    const keys = itemImages(vpk.read(ITEMS_GAME).toString("utf8"));

    const previous = loadImages();
    const savedCrcs = options.force ? {} : loadCrcs();
    const images = {};
    const crcs = {};
    const missing = [];
    const pending = new Map();

    for (const image of keys) {
        const texture = [image, withoutStyle(image)].map(textureFile).find(vpk.has);
        if (!texture) {
            // The market can have icons that aren't in the game files, or tell that there is none (null)
            if (isSteamUrl(previous[image]) || previous[image] === null) images[image] = previous[image];
            else missing.push(image);
            continue;
        }

        crcs[image] = vpk.crcOf(texture);
        if (previous[image] && savedCrcs[image] === crcs[image]) {
            images[image] = previous[image];
            continue;
        }
        const archive = vpk.archiveOf(texture);
        if (!pending.has(archive)) pending.set(archive, []);
        pending.get(archive).push({ image, texture });
    }

    // The archive of items_game.txt is already here, so it goes first
    const archives = [...pending.keys()].sort((a, b) => (b === itemsGameArchive) - (a === itemsGameArchive));
    if (itemsGameArchive && !pending.has(itemsGameArchive)) {
        vpk.close();
        source.release(itemsGameArchive);
    }
    console.log(`${keys.length} icons, ${[...pending.values()].flat().length} new or changed in ${archives.length} archives`);

    let changed = 0;
    for (const archive of archives) {
        if (archive && archive !== itemsGameArchive) await source.fetch(archive);
        for (const { image, texture } of pending.get(archive)) {
            const png = decodeTexture(vpk.read(texture));
            const url = previous[image];
            const isHosted = isSteamUrl(url) && (!isStaticCdnUrl(url) || isImageOf(url, png));
            images[image] = isHosted ? url : repoUrl(image);
            if (!isHosted && saveIfChanged(localFile(image), png)) changed++;
        }
        vpk.close();
        if (archive) source.release(archive);
    }

    saveImages(images);
    saveCrcs(crcs);
    saveGameVersion(source.version);
    console.log(`${Object.keys(images).length} images, ${changed} local files new or changed`);
    if (missing.length) console.log(`${missing.length} not in the game files: ${missing.join(", ")}`);
};

try {
    await update();
    process.exit(0);
} catch (error) {
    console.error(error);
    process.exit(1);
}
