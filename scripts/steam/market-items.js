/**
 * Replaces the URLs of this repo in images.json with Steam Market ones.
 *
 * Gets the marketable items from dota-api and asks the market for each one without a Steam URL.
 * It can also find icons that aren't in the game files.
 *
 * Some items are only on the market with their quality in the name ("Genuine Entropic Shield").
 * All the qualities have the same icon, so any of them is fine.
 *
 * Some items are on the market without an image, mostly tournament bundles. Those are saved as
 * null in images.json, so the next runs skip them.
 *
 * It's one request per name, so it's slow, but it saves every 25 items and on Ctrl+C. When it
 * stops, it prints the --start to continue from there. If Steam answers with 429 (too many
 * requests), it waits and tries again.
 *
 * Usage: node scripts/steam/market-items.js [options]
 *
 *   --delay <ms>   Time between requests (default: 5000)
 *   --start <n>    Start from this position of the list (default: 1)
 */
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { cleanupLocalImages, isSteamUrl, loadImages, saveImages } from "../../utils/images.js";

const API_URL =
    process.env.DOTA_API_URL ?? "https://raw.githubusercontent.com/ByMykel/dota-api/main/public/api";
const MARKET_URL = "https://steamcommunity.com/market/actions";
const IMAGE_URL = "https://community.akamai.steamstatic.com/economy/image";
const APP_ID = 570;
const ATTEMPTS = 5;
const RETRY_DELAY = 60 * 1000;
const SAVE_EVERY = 25;
const QUALITIES = ["Genuine", "Autographed", "Inscribed", "Heroic", "Corrupted", "Unusual"];
const TYPES_WITH_QUALITY = ["cosmetic", "courier", "ward"];

const { values: options } = parseArgs({
    options: {
        delay: { type: "string", default: "5000" },
        start: { type: "string", default: "1" },
    },
});

// The market has one image per name, so names shared by items with different images are left out
const loadItems = async () => {
    const res = await fetch(`${API_URL}/en/all.json`);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}: ${res.url}`);

    const items = new Map();
    for (const { id, market_hash_name: name, original } of Object.values(await res.json())) {
        const key = original?.image_inventory?.toLowerCase();
        if (!name || !key) continue;
        const isShared = items.has(name) && items.get(name)?.key !== key;
        const hasQuality = TYPES_WITH_QUALITY.includes(id.split("-")[0]);
        items.set(name, isShared ? null : { key, hasQuality });
    }
    return new Map([...items].filter(([, item]) => item));
};

// Returns null when the market doesn't have the item, and an empty string when it has no image
const fetchIcon = async (name, attempt = 1) => {
    const params = new URLSearchParams({ q: "QueryDescription", qp: JSON.stringify([APP_ID, name]) });
    try {
        const res = await fetch(`${MARKET_URL}?${params}`, {
            headers: { "User-Agent": "Mozilla/5.0", "x-valve-action-type": "queryAction" },
            signal: AbortSignal.timeout(30000),
        });
        if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();
        if (!body || !("data" in body)) throw new Error("Unexpected response");
        return body.data ? (body.data.icon_url ?? "") : null;
    } catch (error) {
        if (attempt === ATTEMPTS) throw error;
        const wait = RETRY_DELAY * attempt;
        console.log(`${error.message} for ${name}, waiting ${wait / 1000}s (${attempt}/${ATTEMPTS})`);
        await delay(wait);
        return fetchIcon(name, attempt + 1);
    }
};

const findIcon = async (name, hasQuality) => {
    const marketNames = [name, ...(hasQuality ? QUALITIES.map(quality => `${quality} ${name}`) : [])];
    for (const marketName of marketNames) {
        const icon = await fetchIcon(marketName);
        await delay(Number(options.delay));
        if (icon !== null) return icon;
    }
    return null;
};

const images = loadImages();
const items = await loadItems();
const isPending = name => {
    const url = images[items.get(name).key];
    return url !== null && !isSteamUrl(url);
};
const names = [...items.keys()].filter(isPending);
let position = Number(options.start) - 1;
let found = 0;

// Items that are done aren't in the list of the next run, so the position changes
const stop = () => {
    saveImages(images);
    console.log(`Continue with --start ${names.slice(0, position).filter(isPending).length + 1}`);
};
process.on("SIGINT", () => {
    stop();
    process.exit(130);
});

try {
    for (; position < names.length; position++) {
        const name = names[position];
        // Another item with the same image was already found
        if (!isPending(name)) continue;

        const { key, hasQuality } = items.get(name);
        const icon = await findIcon(name, hasQuality);
        if (icon) {
            images[key] = `${IMAGE_URL}/${icon}`;
            found++;
        } else if (icon === "") {
            images[key] ??= null;
        }
        const result = icon ? "Found" : icon === "" ? "Has no image" : "Not on the market";
        console.log(`${position + 1}/${names.length} ${result}: ${name}`);
        if ((position + 1) % SAVE_EVERY === 0) saveImages(images);
    }
} catch (error) {
    stop();
    throw error;
}

saveImages(images);
console.log(`${found} images found`);
cleanupLocalImages(images);
