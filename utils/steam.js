import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import SteamUser from "steam-user";

const APP_ID = 570;
// The first one has pak01_dir.vpk, so its manifest changes in every update.
// The numbered archives are split between all of them
const DEPOTS = [373301, 381451, 381452, 381453, 381454, 381455];
const ATTEMPTS = 3;
const RETRY_DELAY = 60 * 1000;

const logOn = (user, accountName, password) =>
    new Promise((resolve, reject) => {
        user.once("loggedOn", resolve);
        user.once("error", reject);
        user.logOn({ accountName, password });
    });

export const connect = async (username, password) => {
    const user = new SteamUser();
    await logOn(user, username, password);

    const { apps } = await user.getProductInfo([APP_ID], [], true);
    const { depots } = apps[APP_ID].appinfo;
    const manifests = new Map();

    const getFiles = async depot => {
        if (!manifests.has(depot)) {
            const { gid } = depots[depot].manifests.public;
            const { manifest } = await user.getManifest(APP_ID, depot, gid, "public");
            manifests.set(depot, manifest.files);
        }
        return manifests.get(depot);
    };

    const findFile = async name => {
        for (const depot of DEPOTS) {
            const file = (await getFiles(depot)).find(({ filename }) => filename === `game\\dota\\${name}`);
            if (file) return { depot, file };
        }
        throw new Error(`${name} isn't in the depots ${DEPOTS.join(", ")}`);
    };

    /** Returns the path of the downloaded file. */
    const download = async (name, folder) => {
        const { depot, file } = await findFile(name);
        const target = path.join(folder, name);
        for (let attempt = 1; ; attempt++) {
            try {
                console.log(`Downloading ${name}`);
                await user.downloadFile(APP_ID, depot, file, target);
                return target;
            } catch (error) {
                if (attempt === ATTEMPTS) throw error;
                const wait = RETRY_DELAY * 2 ** (attempt - 1);
                console.log(`${error.message}, waiting ${wait / 1000}s (${attempt}/${ATTEMPTS})`);
                await delay(wait);
            }
        }
    };

    return { manifestId: depots[DEPOTS[0]].manifests.public.gid, download };
};
