# Embervale — Open World

[![Make the best open world game](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000) [![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/lljjyy26/makefun-open-world/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000) [![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/lljjyy26/makefun-open-world/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

A complete, original open-world game in one continuous map, playable offline in a
desktop browser from static files — no build step, no network requests, no libraries.

![Willow Town](screenshots/1-willow-town.jpg)

## The world

Cross **Embervale** on foot or ride your horse **Comet** between eight landmarks:
Willow Town, the Forest Shrine, Moon Bridge over the Moon River, Aurora Castle,
the Frost Peaks, Sunmill Hill, Beacon Shore lighthouse and the Ember Ruins in the
desert. Roads and a gold quest route connect them all; the minimap and full world
map (`M`) always show where you are and where the story leads next.

## Play

- **WASD / arrows** — move &nbsp;·&nbsp; **Shift / Space** — sprint / gallop
- **E** — mount or dismount Comet &nbsp;·&nbsp; **F** — talk / interact
- **Mouse click** — set a route and walk or ride there &nbsp;·&nbsp; **Wheel** — zoom
- **M** — world map &nbsp;·&nbsp; **Esc** — close map

Follow the six-quest story from Mayor Mira to the Ember Heart, collect the 12 star
shards scattered across every biome, light the beacon, and free-roam when you win.

Open `game/index.html` in Chrome, or serve the folder with any static server.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`/output` and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game at `?shot=1` … `?shot=4` (1280×480).

## Layout

- `game/index.html` — the page
- `game/src/world.js` — map, landmarks, roads, quests, NPCs, seeded decoration
- `game/src/render.js` — terrain, landmarks, characters, HUD, minimap, world map
- `game/src/main.js` — input, movement, horseback travel, quest logic, game loop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
