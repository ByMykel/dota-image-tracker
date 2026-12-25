---
title: Quick start
description: A JSON file with the images of the Dota 2 items.
---

## Get the file {#get-the-file}

```txt URL
https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main/public/api/images.json
```

The file is around 5 MB, so cache it instead of fetching it on every request.

## Keys {#keys}

Each key is the item's `image_inventory` value from the game files, in lower case.

```json images.json
{
    "econ/items/pudge/pudge_skeleton_hook_body": "https://...",
    "econ/tools/welcome_chest": "https://...",
    "econ/courier/baby_rosh/babyroshan": "https://..."
}
```

It only has the items that are in [dota-api](https://bymykel.com/dota-api/), and not the ones without an icon in the game files.

## URLs {#urls}

New images are hosted in this repo first, and their URL is replaced with the Steam one when it's available. [How it works](how-it-works.html) explains the process.

| Type | What it is |
| --- | --- |
| Economy CDN | Image used by the Steam Market. Preferred over the other two.<div class="shape">community.akamai.steamstatic.com/economy/image/...</div> |
| Static CDN | Steam icon URL, built from the hash of the game file.<div class="shape">cdn.steamstatic.com/apps/570/icons/...</div> |
| Raw GitHub | Image hosted in this repo.<div class="shape">raw.githubusercontent.com/ByMykel/...</div> |

The value is `null` for the few items that don't have an image on Steam either.

## Resizing {#resizing}

Add `/{width}x{height}` at the end of an Economy CDN URL to resize the image. You can use any size, it keeps the proportions. Some examples with a 256×170 image:

| Ending | Result | Notes |
| --- | --- | --- |
| `/64x64` | [64×43](https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttydbPaERSR0Wqmu7LAocGIC11EX_WeLRztnuMWmW4ll7y4z6417vVVL8lqnk7yNc4PyRY6pkJ_iHQWSf0-F4sd56RyC2mRlp6jnVnN2qeX7DPAIgC5MiR-cI4BPrxIXjP-rg4wbaiIsTxCj5ii1I6zErvbjabJi-1w/64x64) |  |
| `/128x128` | [128×85](https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttydbPaERSR0Wqmu7LAocGIC11EX_WeLRztnuMWmW4ll7y4z6417vVVL8lqnk7yNc4PyRY6pkJ_iHQWSf0-F4sd56RyC2mRlp6jnVnN2qeX7DPAIgC5MiR-cI4BPrxIXjP-rg4wbaiIsTxCj5ii1I6zErvbjabJi-1w/128x128) |  |
| `/1024x1024` | [256×170](https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttydbPaERSR0Wqmu7LAocGIC11EX_WeLRztnuMWmW4ll7y4z6417vVVL8lqnk7yNc4PyRY6pkJ_iHQWSf0-F4sd56RyC2mRlp6jnVnN2qeX7DPAIgC5MiR-cI4BPrxIXjP-rg4wbaiIsTxCj5ii1I6zErvbjabJi-1w/1024x1024) | Never gets bigger than the original |
| `/128fx128f` | [128×128](https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttydbPaERSR0Wqmu7LAocGIC11EX_WeLRztnuMWmW4ll7y4z6417vVVL8lqnk7yNc4PyRY6pkJ_iHQWSf0-F4sd56RyC2mRlp6jnVnN2qeX7DPAIgC5MiR-cI4BPrxIXjP-rg4wbaiIsTxCj5ii1I6zErvbjabJi-1w/128fx128f) | With `f` you get the exact size, with padding around the image |
| `/256fx256f` | [256×256](https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttydbPaERSR0Wqmu7LAocGIC11EX_WeLRztnuMWmW4ll7y4z6417vVVL8lqnk7yNc4PyRY6pkJ_iHQWSf0-F4sd56RyC2mRlp6jnVnN2qeX7DPAIgC5MiR-cI4BPrxIXjP-rg4wbaiIsTxCj5ii1I6zErvbjabJi-1w/256fx256f) |  |

This doesn't work with Static CDN or GitHub URLs.

For the rest of the item data (names, rarities, heroes), see [dota-api](https://bymykel.com/dota-api/), which already includes these images.

## Working with LLMs {#llms}

Everything in these docs is also in [llms.txt](llms.txt), so you can give it to your agent.
