/**
 * Sets the images of the items in public Steam inventories. Inventories also have the items that
 * can't be sold, so it can find images the market doesn't have.
 *
 * Items with a Steam Market URL are left as they are. The local and static CDN ones are replaced.
 * Images that aren't in the game files are added too.
 *
 * Every image found is added to logs/inventory.jsonl, one JSON object per line, so a run can be
 * checked later.
 *
 * Usage: node scripts/steam/inventory.js <steamid64> [<steamid64>...] [options]
 *
 * The ids can be separated by spaces or commas.
 *
 *   --friends      Check the inventories of the friends too
 *   --delay <ms>   Time between inventories (default: 10000)
 *   --start <n>    Start from this position of the list (default: 1)
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { cleanupLocalImages, loadImages, saveImages } from "../../utils/images.js";

const API_URL =
    process.env.DOTA_API_URL ?? "https://raw.githubusercontent.com/ByMykel/dota-api/main/public/api";
const PROFILE_URL = "https://steamcommunity.com/profiles";
const INVENTORY_URL = "https://steamcommunity.com/inventory";
const IMAGE_URL = "https://community.akamai.steamstatic.com/economy/image";
const APP_ID = 570;
const PAGE_SIZE = 2000;
const PAGE_DELAY = 5000;
const ATTEMPTS = 5;
const RETRY_DELAY = 60 * 1000;
const LOG_FILE = "logs/inventory.jsonl";
const QUALITY =
    /^(Genuine|Autographed|Inscribed|Heroic|Corrupted|Unusual|Auspicious|Cursed|Frozen|Infused|Exalted|Elder|Vintage|Favored|Ascendant|Legacy) /;

const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        friends: { type: "boolean", default: false },
        delay: { type: "string", default: "10000" },
        start: { type: "string", default: "1" },
    },
});

class RateLimitError extends Error {}

const request = async url => {
    for (let attempt = 1; ; attempt++) {
        const res = await fetch(url, {
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(60000),
        });
        if (res.ok) return res;
        if (res.status === 403) throw new Error("Private inventory");
        if (res.status !== 429) throw new Error(`HTTP ${res.status}`);
        if (attempt === ATTEMPTS) throw new RateLimitError(`Too many requests after ${ATTEMPTS} attempts`);
        const wait = RETRY_DELAY * attempt;
        console.log(`HTTP 429, waiting ${wait / 1000}s (${attempt}/${ATTEMPTS})`);
        await delay(wait);
    }
};

// The image of a name can only be known if every item with that name has the same one
const loadKeysByName = async () => {
    const res = await fetch(`${API_URL}/en/all.json`);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}: ${res.url}`);

    const keys = new Map();
    for (const { name, market_hash_name, original } of Object.values(await res.json())) {
        const key = original?.image_inventory?.toLowerCase();
        if (!key) continue;
        for (const itemName of new Set([name, market_hash_name])) {
            if (!itemName) continue;
            if (!keys.has(itemName)) keys.set(itemName, new Set());
            keys.get(itemName).add(key);
        }
    }
    return new Map([...keys].filter(([, itemKeys]) => itemKeys.size === 1).map(([name, [key]]) => [name, key]));
};

const findKey = (keysByName, name) => {
    for (let itemName = name; ; itemName = itemName.replace(QUALITY, "")) {
        if (keysByName.has(itemName)) return keysByName.get(itemName);
        if (!QUALITY.test(itemName)) return null;
    }
};

const fetchFriends = async steamId => {
    const html = await (await request(`${PROFILE_URL}/${steamId}/friends/`)).text();
    const friends = new Set([...html.matchAll(/data-steamid="(\d{17})"/g)].map(match => match[1]));
    friends.delete(steamId);
    return [...friends].sort();
};

// Name and image of every different item
const fetchInventory = async steamId => {
    const items = new Map();
    let start = null;
    do {
        const params = new URLSearchParams({ l: "english", count: PAGE_SIZE });
        if (start) {
            params.set("start_assetid", start);
            await delay(PAGE_DELAY);
        }
        const page = await (await request(`${INVENTORY_URL}/${steamId}/${APP_ID}/2?${params}`)).json();
        if (!page?.success) throw new Error("Unexpected response from the inventory");

        for (const item of page.descriptions ?? []) {
            const name = item.market_hash_name || item.name;
            if (name && item.icon_url) items.set(name, `${IMAGE_URL}/${item.icon_url}`);
        }
        start = page.more_items ? page.last_assetid : null;
    } while (start);
    return items;
};

const ids = [...new Set(positionals.flatMap(arg => arg.split(",")).filter(Boolean))];
const wait = Number(options.delay);
let position = Number(options.start);
if (ids.length === 0 || !ids.every(id => /^\d{17}$/.test(id))) {
    console.error("Usage: node scripts/steam/inventory.js <steamid64> [<steamid64>...] [--friends] [--delay <ms>] [--start <n>]");
    process.exit(1);
}

const steamIds = [...ids];
if (options.friends) {
    for (const id of ids) {
        const friends = await fetchFriends(id);
        console.log(`${id}: ${friends.length > 0 ? `${friends.length} friends` : "no friends found, the list can be private"}`);
        for (const friend of friends) if (!steamIds.includes(friend)) steamIds.push(friend);
    }
}

mkdirSync("logs", { recursive: true });
const keysByName = await loadKeysByName();
const images = loadImages();
let updated = 0;

const finish = () => {
    saveImages(images);
    console.log(`${updated} images updated`);
    cleanupLocalImages(images);
    if (position <= steamIds.length) console.log(`Continue with --start ${position}`);
};
process.on("SIGINT", () => {
    finish();
    process.exit(130);
});

try {
    for (; position <= steamIds.length; position++) {
        const label = `${position}/${steamIds.length} ${steamIds[position - 1]}`;
        try {
            const items = await fetchInventory(steamIds[position - 1]);
            let found = 0;
            for (const [name, url] of items) {
                const key = findKey(keysByName, name);
                if (!key || images[key]?.startsWith(IMAGE_URL)) continue;
                appendFileSync(
                    LOG_FILE,
                    `${JSON.stringify({ date: new Date().toISOString(), steam_id: steamIds[position - 1], name, key, url, previous: images[key] ?? null })}\n`
                );
                images[key] = url;
                found++;
                console.log(`  Image found: ${name}`);
            }
            updated += found;
            if (found > 0) saveImages(images);
            console.log(`${label}: ${items.size > 0 ? `${items.size} different items` : "no Dota 2 items"}`);
        } catch (error) {
            if (error instanceof RateLimitError) throw error;
            console.log(`${label}: ${error.message}`);
        }
        if (position < steamIds.length) await delay(wait);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    finish();
}
