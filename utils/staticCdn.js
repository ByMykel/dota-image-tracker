import crypto from "node:crypto";

const CDN_URL = "https://cdn.steamstatic.com/apps/570/icons";

const sha1 = png => crypto.createHash("sha1").update(png).digest("hex");

export const isStaticCdnUrl = url => url.startsWith(CDN_URL);

export const isImageOf = (url, png) => url.endsWith(`.${sha1(png)}.png`);

/** The URL has the SHA1 of the image. */
export const staticCdnUrl = (key, png) => `${CDN_URL}/${key}.${sha1(png)}.png`;
