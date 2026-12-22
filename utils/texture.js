import { encodePng, isPng } from "./png.js";

// Values of VTexFormat
const DXT5 = 2;
const PNG_FORMATS = [16, 18];
const BGRA8888 = 28;

// Extra data with the real size of an image stored in a bigger texture
const FILL_TO_POWER_OF_TWO = 3;

const readHeader = file => {
    const blocks = 8 + file.readUInt32LE(8);
    const blockCount = file.readUInt32LE(12);
    let data = null;
    for (let i = 0; i < blockCount; i++) {
        const block = blocks + i * 12;
        if (file.toString("latin1", block, block + 4) === "DATA")
            data = block + 4 + file.readUInt32LE(block + 4);
    }
    if (data === null) throw new Error("The texture has no DATA block");

    const header = {
        width: file.readUInt16LE(data + 20),
        height: file.readUInt16LE(data + 22),
        format: file[data + 26],
    };
    header.realWidth = header.width;
    header.realHeight = header.height;

    const extras = data + 32 + file.readUInt32LE(data + 32);
    const extraCount = file.readUInt32LE(data + 36);
    for (let i = 0; i < extraCount; i++) {
        const extra = extras + i * 12;
        if (file.readUInt32LE(extra) !== FILL_TO_POWER_OF_TWO) continue;
        const start = extra + 4 + file.readUInt32LE(extra + 4);
        header.realWidth = file.readUInt16LE(start + 2) || header.width;
        header.realHeight = file.readUInt16LE(start + 4) || header.height;
    }
    return header;
};

const from565 = color => [
    Math.round((((color >> 11) & 31) * 255) / 31),
    Math.round((((color >> 5) & 63) * 255) / 63),
    Math.round(((color & 31) * 255) / 31),
];

const mix = (a, b, weightA, weightB) => (a * weightA + b * weightB) / (weightA + weightB);

const alphaPalette = (a, b) => {
    if (a > b) return [a, b, ...[1, 2, 3, 4, 5, 6].map(i => mix(a, b, 7 - i, i))];
    return [a, b, ...[1, 2, 3, 4].map(i => mix(a, b, 5 - i, i)), 0, 255];
};

const colorPalette = (first, second) => {
    const [a, b] = [from565(first), from565(second)];
    return [a, b, a.map((value, i) => mix(value, b[i], 2, 1)), a.map((value, i) => mix(value, b[i], 1, 2))];
};

// With YCoCg the brightness is in the alpha channel, the image itself has no transparency
const fromYCoCg = ([r, g, b], alpha) => {
    const scale = (Math.round(b) >> 3) + 1;
    const co = (r - 128) / scale;
    const cg = (g - 128) / scale;
    return [alpha + co - cg, alpha + cg, alpha - co - cg, 255];
};

const decodeDxt5 = (blocks, { width, height, realWidth, realHeight }, isYCoCg) => {
    const pixels = Buffer.alloc(realWidth * realHeight * 4);
    const clamp = value => Math.max(0, Math.min(255, Math.round(value)));
    let position = 0;

    for (let blockY = 0; blockY < height; blockY += 4) {
        for (let blockX = 0; blockX < width; blockX += 4, position += 16) {
            const alphas = alphaPalette(blocks[position], blocks[position + 1]);
            const alphaBits = blocks.readUIntLE(position + 2, 6);
            const colors = colorPalette(
                blocks.readUInt16LE(position + 8),
                blocks.readUInt16LE(position + 10)
            );
            const colorBits = blocks.readUInt32LE(position + 12);

            for (let i = 0; i < 16; i++) {
                const x = blockX + (i % 4);
                const y = blockY + (i >> 2);
                if (x >= realWidth || y >= realHeight) continue;
                const alpha = alphas[Math.floor(alphaBits / 2 ** (3 * i)) % 8];
                const color = colors[(colorBits >>> (2 * i)) & 3];
                const pixel = isYCoCg ? fromYCoCg(color, alpha) : [...color, alpha];
                pixels.set(pixel.map(clamp), (y * realWidth + x) * 4);
            }
        }
    }
    return encodePng(pixels, realWidth, realHeight);
};

const decodeBgra = (data, { width, height }) => {
    const pixels = Buffer.from(data.subarray(0, width * height * 4));
    for (let i = 0; i < pixels.length; i += 4) {
        [pixels[i], pixels[i + 2]] = [pixels[i + 2], pixels[i]];
    }
    return encodePng(pixels, width, height);
};

/** Converts a .vtex_c file into a PNG. */
export const decodeTexture = file => {
    const header = readHeader(file);
    const data = file.subarray(file.readUInt32LE(0));

    if (PNG_FORMATS.includes(header.format) && isPng(data)) return data;
    if (header.format === BGRA8888) return decodeBgra(data, header);
    if (header.format === DXT5) return decodeDxt5(data, header, file.includes("YCoCg"));
    throw new Error(`Unknown texture format ${header.format}`);
};
