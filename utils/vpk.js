import fs from "node:fs";
import path from "node:path";

const HEADER_SIZE = 28;
const IN_DIR_FILE = 0x7fff;

/** Reads the index of a VPK (pak01_dir.vpk) and gives access to its files. */
export const openVpk = dirFile => {
    const index = fs.readFileSync(dirFile);
    const treeSize = index.readUInt32LE(8);
    const files = new Map();
    let position = HEADER_SIZE;

    const readString = () => {
        const end = index.indexOf(0, position);
        const text = index.toString("utf8", position, end);
        position = end + 1;
        return text;
    };

    // The index is a tree: extensions, then folders, then names
    for (let extension = readString(); extension; extension = readString()) {
        for (let folder = readString(); folder; folder = readString()) {
            for (let name = readString(); name; name = readString()) {
                const preloadSize = index.readUInt16LE(position + 4);
                const file = {
                    crc: index.readUInt32LE(position),
                    archive: index.readUInt16LE(position + 6),
                    offset: index.readUInt32LE(position + 8),
                    size: index.readUInt32LE(position + 12),
                    preload: index.subarray(position + 18, position + 18 + preloadSize),
                };
                position += 18 + preloadSize;
                files.set(`${folder === " " ? "" : `${folder}/`}${name}.${extension}`, file);
            }
        }
    }

    const archiveName = number => path.basename(dirFile).replace("_dir", `_${String(number).padStart(3, "0")}`);

    const archives = new Map();
    const openArchive = number => {
        if (!archives.has(number)) {
            archives.set(number, fs.openSync(path.join(path.dirname(dirFile), archiveName(number))));
        }
        return archives.get(number);
    };

    const has = name => files.has(name);

    /** The CRC32 of the file, it changes when the file does. */
    const crcOf = name => files.get(name)?.crc ?? null;

    /** Name of the archive with the file (pak01_000.vpk...), or null if it's in pak01_dir.vpk. */
    const archiveOf = name => {
        const { archive } = files.get(name);
        return archive === IN_DIR_FILE ? null : archiveName(archive);
    };

    const read = name => {
        const file = files.get(name);
        if (!file) return null;
        if (file.archive === IN_DIR_FILE) {
            const start = HEADER_SIZE + treeSize + file.offset;
            return Buffer.concat([file.preload, index.subarray(start, start + file.size)]);
        }
        const data = Buffer.alloc(file.size);
        if (file.size) fs.readSync(openArchive(file.archive), data, 0, file.size, file.offset);
        return Buffer.concat([file.preload, data]);
    };

    const close = () => {
        archives.forEach(archive => fs.closeSync(archive));
        archives.clear();
    };

    return { has, crcOf, archiveOf, read, close };
};
