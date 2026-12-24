---
title: How it works
description: How the icons get from the game to this repo.
---

## Finding the icons {#icons}

Every item in `items_game.txt` has an `image_inventory`. The icon is in `pak01_dir.vpk`, with the same path:

```txt Game file
panorama/images/econ/announcer/announcer_axe_png.vtex_c
```

## Decoding them {#decoding}

The icons are Source 2 textures. `update-images.js` decodes them and saves them as PNG.

## Updates {#updates}

The icons are spread over more than 400 archives of the game, around 40 GB. `pak01_dir.vpk` has a checksum of every file, and the ones of the icons are saved in `data/image-crcs.json`. So each update only extracts the icons that are new or changed, and only downloads the archives that have them, one at a time.

A workflow runs it when [dota-file-tracker](https://github.com/ByMykel/dota-file-tracker) finds a new version of the game. That one checks once a week, on Sunday morning, which is enough for now, as dota-api is still in development.

It can also read an installed copy of the game:

```sh Terminal
npm run update-images -- --game-dir "<steam library>/steamapps/common/dota 2 beta/game/dota"
```

## Finding the Steam URLs {#steam-urls}

Static CDN URLs have the SHA1 of the image. `hash-lookup.js` builds the URL from the local file, checks if it exists, and replaces the URL of this repo with it. It only works for the icons stored as PNG in the game. The compressed ones have to be encoded again, so their SHA1 is different.

```txt Static CDN URL
https://cdn.steamstatic.com/apps/570/icons/{key}.{sha1}.png
```

The other Steam URLs are added later. Once an image has one, the local file is deleted. The repo only keeps the images without one.

## Skipped images {#skipped}

The photos and logos of teams, players and casters aren't here, and dota-api doesn't have those items either. They're in `talentcontent` and `teamfancontent`, and they'd add more than 1 GB.

## Other repos {#other-repos}

[dota-api](/dota-api/) has the data of every item, with these images.
