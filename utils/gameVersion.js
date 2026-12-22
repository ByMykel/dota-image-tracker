import fs from "node:fs";
import path from "node:path";

const VERSION_JSON = "data/game-version.json";
// Depot with pak01_dir.vpk. Dota has more depots, each one with its own manifest
const DEPOT = "373301";

export const loadGameVersion = () =>
    fs.existsSync(VERSION_JSON) ? JSON.parse(fs.readFileSync(VERSION_JSON, "utf8")) : {};

export const saveGameVersion = version => {
    fs.mkdirSync(path.dirname(VERSION_JSON), { recursive: true });
    fs.writeFileSync(VERSION_JSON, JSON.stringify(version, null, 4));
};

/** The date of the game version, from steam.inf. */
export const readVersionDate = steamInf => {
    const versionDate = steamInf.match(/^VersionDate=(.+)/m)[1];
    return new Date(`${versionDate.trim()} UTC`).toISOString().slice(0, 10);
};

/** Steam saves the manifests of the installed game in steamapps, four folders above gameDir. */
export const installedGameVersion = gameDir => {
    const appManifest = fs.readFileSync(path.resolve(gameDir, "../../../../appmanifest_570.acf"), "utf8");
    return {
        manifestId: appManifest.match(new RegExp(`"${DEPOT}"\\s*\\{\\s*"manifest"\\s+"(\\d+)"`))[1],
        date: readVersionDate(fs.readFileSync(path.join(gameDir, "steam.inf"), "utf8")),
    };
};
