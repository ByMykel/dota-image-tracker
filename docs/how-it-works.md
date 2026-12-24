---
title: How it works
description: How the icons get from the game to this repo.
---

## Finding the icons {#icons}

Every item in `items_game.txt` has an `image_inventory`. The icon is in `pak01_dir.vpk`, with the same path:

```txt Game file
panorama/images/econ/announcer/announcer_axe_png.vtex_c
```

## Saving them {#decoding}

The icons are compiled, so they can't be opened as they are. [`steam-game-files`](https://bymykel.com/steam-game-files/images.html) downloads them from Steam and converts them to PNG.

## Updates {#updates}

A workflow runs it when [dota-file-tracker](https://bymykel.com/dota-file-tracker/) finds a new version of the game. The game has a checksum of each icon, and the ones of the last version are in [`images-checksums.json`](https://github.com/ByMykel/dota-image-tracker/blob/main/static/images-checksums.json). So only the icons that are new or changed are downloaded.

> [!NOTE]
> dota-file-tracker looks for new versions once a week, on Sunday morning. That's enough for now, as dota-api is still in development, but it can change later.

## Finding the Steam URLs {#steam-urls}

Static CDN URLs have the SHA1 of the image. `hash-lookup.js` builds the URL from the local file, checks if it exists, and replaces the URL of this repo with it. It only works for the icons stored as PNG in the game. The compressed ones have to be encoded again, so their SHA1 is different.

```txt Static CDN URL
https://cdn.steamstatic.com/apps/570/icons/{key}.{sha1}.png
```

The other Steam URLs are added later. Once an image has one, its file is deleted, so the repo only keeps the images without one. It isn't downloaded again unless Valve changes it.

## Skipped images {#skipped}

The photos and logos of teams, players and casters aren't here, and dota-api doesn't have those items either. They're in `talentcontent` and `teamfancontent`, and they'd add more than 1 GB.

## Other repos {#other-repos}

[dota-api](/dota-api/) has the data of every item, with these images.
