import crypto from "node:crypto";

const CDN_URL = "https://cdn.steamstatic.com/apps/570/icons";

const sha1 = (png: Buffer) => crypto.createHash("sha1").update(png).digest("hex");

export const isStaticCdnUrl = (url: string) => url.startsWith(CDN_URL);

export const isImageOf = (url: string, png: Buffer) => url.endsWith(`.${sha1(png)}.png`);

/** The URL has the SHA1 of the image. */
export const staticCdnUrl = (key: string, png: Buffer) => `${CDN_URL}/${key}.${sha1(png)}.png`;
