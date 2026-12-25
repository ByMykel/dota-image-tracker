---
title: How it works
description: How an image gets from the game files to images.json.
subtitle: How an image gets from the game files to `images.json`.
---

## New versions {#new-versions}

[dota-file-tracker](https://bymykel.com/dota-file-tracker/) looks for new versions of the game. Each version has a manifest ID, and when it changes it starts the [workflow](https://github.com/ByMykel/dota-image-tracker/blob/main/.github/workflows/update.yml) in this repo.

> [!NOTE]
> It runs once a week, on Sunday morning. That's enough for now, as dota-api is still in development, but it can change later.

## Downloading the images {#downloading}

Every item in `items_game.txt` has an `image_inventory`, which is the path of its icon in the game. The icons are compiled, so they can't be opened as they are. [`steam-game-files`](https://bymykel.com/steam-game-files/images.html) downloads them from Steam and converts them to PNG.

The game has a checksum of each image, and the ones of the last version are in [`images-checksums.json`](https://github.com/ByMykel/dota-image-tracker/blob/main/static/images-checksums.json). So only the images that are new or changed are downloaded.

The photos and logos of teams, players and casters aren't downloaded, and dota-api doesn't have those items either. They're in `talentcontent` and `teamfancontent`, and they'd add more than 1 GB.

## Adding them to images.json {#adding-them}

The key is the `image_inventory`, in lower case. New images get a GitHub URL:

```sh Example
# Game file
panorama/images/econ/announcer/announcer_axe_png.vtex_c

# Saved image
static/panorama/images/econ/announcer/announcer_axe.png

# Key
econ/announcer/announcer_axe
```

## Finding the Steam URLs {#steam-urls}

Static CDN URLs have the SHA1 of the image. [`hash-lookup.ts`](https://github.com/ByMykel/dota-image-tracker/blob/main/scripts/hash-lookup.ts) builds the URL from the local file, checks if it exists, and replaces the GitHub URL with it.

```txt Static CDN URL
https://cdn.steamstatic.com/apps/570/icons/{key}.{sha1}.png
```

It only works for the icons stored as PNG in the game. The compressed ones have to be encoded again, so their SHA1 is different.

Economy CDN URLs are added later. New items can take a while to get a Steam URL, and some images never get one.

Once an image has a Steam URL, its file is deleted, so the repo only keeps the images without one. If Valve changes the image, an Economy CDN URL stays, and a Static CDN one is replaced, as it has the SHA1 of the old image.

After that, the workflow commits the changes as `chore: update images (manifest <id>)`.

## Other repos {#other-repos}

If something changed, the workflow also starts the update of [dota-api](https://bymykel.com/dota-api/), which has the data of every item with these images.
