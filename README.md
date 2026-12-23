<div align="center">

# Dota 2 Image Tracker

A JSON file with the images of the Dota 2 items.

[Docs](https://bymykel.github.io/dota-image-tracker/) · [Status](https://bymykel.github.io/dota-image-tracker/status.html) · [Report an issue](https://github.com/ByMykel/dota-image-tracker/issues)

<img src="https://cdn.steamstatic.com/apps/570/icons/econ/items/pudge/pudge_skeleton_hook_body.7a44f0123f3a5c0a46ff556d854a58d8039fae95.png" width="150" alt=""> <img src="https://cdn.steamstatic.com/apps/570/icons/econ/items/phantom_assassin/manifold_paradox/arcana_pa.ec7fb97c69dd03316676794a1e037d663ca6537b.png" width="150" alt=""> <img src="https://cdn.steamstatic.com/apps/570/icons/econ/tools/welcome_chest.f18d879db9e87e4a6d7d6311e4d43f67b412b6b1.png" width="150" alt=""> <img src="https://cdn.steamstatic.com/apps/570/icons/econ/courier/baby_rosh/babyroshan.167ae7a78499d4a73897228ac177ab641c3bd02c.png" width="150" alt=""> <img src="https://cdn.steamstatic.com/apps/570/icons/econ/items/juggernaut/arcana/juggernaut_arcana_green.286ccde334cbd5c5104ef4ee5c9b41cc7c46884c.png" width="150" alt="">

</div>

## Get the file

```
https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main/public/api/images.json
```

```js
const res = await fetch("https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main/public/api/images.json");
const images = await res.json();

const url = images["econ/items/pudge/pudge_skeleton_hook_body"];
```

```python
import requests

images = requests.get("https://raw.githubusercontent.com/ByMykel/dota-image-tracker/main/public/api/images.json").json()

url = images["econ/items/pudge/pudge_skeleton_hook_body"]
```

The file is around 3 MB, so cache it instead of fetching it on every request.

## Keys

Each key is the item's `image_inventory` value from the game files, in lower case.

```json
{
    "econ/items/pudge/pudge_skeleton_hook_body": "https://...",
    "econ/tools/welcome_chest": "https://...",
    "econ/courier/baby_rosh/babyroshan": "https://..."
}
```

It only has the items that are in [dota-api](https://bymykel.github.io/dota-api/). Photos and logos of teams, players and casters aren't included. The value is `null` for the few items that don't have an image on Steam either.

## URLs

New images are hosted in this repo first, and their URL is replaced with the Steam one when it's available. The images are updated after each new version of the game, which [dota-file-tracker](https://github.com/ByMykel/dota-file-tracker) checks once a week, on Sunday morning. That's enough for now, as dota-api is still in development. The [status page](https://bymykel.github.io/dota-image-tracker/status.html) lists the ones still on GitHub, and [How it works](https://bymykel.github.io/dota-image-tracker/how-it-works.html) explains the process.

For the rest of the item data (names, rarities, heroes), see [dota-api](https://bymykel.github.io/dota-api/), which already includes these images.

## License

[MIT](LICENSE). Not affiliated with Valve. Dota 2 is a trademark of Valve Corporation. All game content, including names, images and data, belongs to Valve or its respective owners.
