---
title: Quick start
description: Item icons from the Dota 2 game files.
---

```stats
Images: {{images}}
On Steam: {{coverage}}
```

## Get the file {#get-the-file}

```txt URL
https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main/public/api/images.json
```

It has the URL of every image. Most URLs are from Steam. The images that Steam doesn't have, or that haven't been found there yet, are in this repo.

## Keys {#keys}

Each key is the `image_inventory` of the item in the game files, in lower case.

```json images.json
{
    "econ/heroes/visage/visage_head": "https://cdn.steamstatic.com/apps/570/icons/econ/heroes/visage/visage_head.6094dba34e68ec56e0aa42006785d68d92a9dfd3.png"
}
```

Items without an icon in the game files aren't in the list. The [status page](status.html) has how many images are on Steam.

## Working with LLMs {#llms}

Everything in these docs is also in [llms.txt](llms.txt), so you can give it to your agent.
