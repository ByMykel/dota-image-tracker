import fs from "node:fs";

// Written by scripts/extras/docs-status.js
const data = fs.readFileSync(new URL("status-data.js", import.meta.url), "utf8");
const { categories } = JSON.parse(data.replace(/^window\.STATUS = |;\s*$/g, ""));

const sum = types => Object.values(categories).reduce((n, c) => n + types.reduce((m, type) => m + c[type], 0), 0);
const steam = sum(["economy", "static"]);
const total = steam + sum(["raw"]);
const coverage = `${(Math.floor((steam / total) * 1000) / 10).toFixed(1)}%`;

export default {
    group: "Dota 2",
    name: "Image Tracker",
    title: "Dota 2 Image Tracker",
    url: "https://bymykel.com/dota-image-tracker/",
    repo: "https://github.com/ByMykel/dota-image-tracker",
    assets: ["favicon.svg", "llms.txt", "status-data.js", "status.css", "status.js"],
    nav: [{ title: "Overview", pages: ["index", "how-it-works", "status"] }],
    badges: { status: coverage },
    vars: { images: total.toLocaleString("en-US"), coverage },
    sites: [
        { group: "Dota 2", name: "API", url: "https://bymykel.com/dota-api/" },
        { group: "Dota 2", name: "File Tracker", url: "https://bymykel.com/dota-file-tracker/" },
        { group: "Dota 2", name: "Image Tracker", url: "https://bymykel.com/dota-image-tracker/" },
        { name: "Browse items", url: "https://bymykel.com/dota-items/", external: true },
    ],
    links: [{ label: "Privacy", url: "https://bymykel.com/privacy/", icon: "privacy-policy", sameTab: true }],
    footer: 'Not affiliated with Valve. Dota 2 is a trademark of Valve Corporation. All game content, including names, images and data, belongs to Valve or its respective owners. Source on <a href="https://github.com/ByMykel/dota-image-tracker">GitHub</a>.',
};
