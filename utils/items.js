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

/** Icons of the items that are in dota-api. */
export const itemImages = itemsGame => {
    const images = new Set();
    // Every item is a block with two tabs, and its properties have three
    for (const item of itemsGame.replaceAll("\r", "").split(/\n\t\t"[^"]+"\n\t\t\{/)) {
        const property = name => item.match(new RegExp(`\\n\\t\\t\\t"${name}"\\s+"([^"]*)"`))?.[1];
        const image = property("image_inventory")?.toLowerCase();
        if (!image || EMPTY.has(image) || SKIPPED.some(folder => image.startsWith(folder))) continue;
        // Gifts are tools, but they are treasures in dota-api. Gem packs are gifts too, and those are left out
        const isGift = /\n\t\t\t\t"type"\s+"gift"/.test(item) && !item.includes(`"gem_conversion_`);
        if (isGift || PREFABS.has(property("prefab"))) images.add(image);
    }
    return [...images].sort();
};
