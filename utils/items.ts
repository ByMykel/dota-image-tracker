interface Item {
    prefab?: string;
    image_inventory?: string;
    tool?: { type?: string };
}

export interface ItemsGame {
    items_game: { items: Record<string, Item> };
}

// Photos and logos of teams and casters, more than 1 GB
const SKIPPED = ["talentcontent/", "teamfancontent/"];

// Bundles and treasures that only have things left out of dota-api, like emoticons or pins
const EMPTY = new Set([
    "econ/bundles/ti2025_collectors_aegis_bundle",
    "econ/pins/series3/pin_pack_4",
    "econ/pins/series3/pin_pack_5",
    "econ/pins/series3/pin_pack_6",
    "econ/player_card/2014_playercard_pack",
    "econ/tools/dotakins_emoticon_treasure_1",
    "econ/tools/effigy_reforger_pack_ti5",
    "econ/tools/frostivus_2018_bundle",
    "econ/tools/international_companion",
    "econ/tools/nb_crimson_parcels",
    "econ/tools/new_bloom_2019_bundle",
    "econ/tools/ti10_consumables_bundle",
]);

// Same prefabs as dota-api
const PREFABS = new Set([
    "wearable",
    "treasure_chest",
    "retired_treasure_chest",
    "bundle",
    "courier",
    "ward",
    "taunt",
    "loading_screen",
    "hud_skin",
    "announcer",
    "music",
    "cursor_pack",
    "terrain",
    "emblem",
    "weather",
    "versus_screen",
    "teleport_effect",
    "blink_effect",
    "streak_effect",
    "kill_effect",
    "death_effect",
    "head_effect",
    "courier_effect",
    "map_effect",
]);

/** Gifts are tools, but they are treasures in dota-api. Gem packs are gifts too, and those are left out. */
const isTreasure = (item: Item) => item.tool?.type === "gift" && !JSON.stringify(item).includes('"gem_conversion_');

/** Icons of the items that are in dota-api. */
export const itemImages = ({ items_game }: ItemsGame) => {
    const images = new Set<string>();
    for (const item of Object.values(items_game.items)) {
        const image = item.image_inventory?.toLowerCase();
        if (!image || EMPTY.has(image) || SKIPPED.some(folder => image.startsWith(folder))) continue;
        if (PREFABS.has(item.prefab!) || isTreasure(item)) images.add(image);
    }
    return [...images].sort();
};
