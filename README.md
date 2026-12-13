# Dawncatch — The Quiet Pier Ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sina22331/dawncatch-pier/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sina22331/dawncatch-pier/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**12 species · 4 spots · 6 lures · 30-day season + endless**

You are the pier-keeper's kid, keeper of the harbour ledger. Fish four spots
around a small harbour — the Quiet Pier, Reed Cove, the Lighthouse Rocks and
the Deep Channel — across dawn, noon, dusk and night, in calm, breeze, rain
and fog. Every catch is written in the ledger and paid in coins; three
harbour folk pin a fresh order to the board each morning; the tackle shop
sells rods, lines and lures that genuinely change how far you cast, how deep
you fish, and who comes looking. There is no way to lose the harbour: a
snapped line only loses that fish, and an empty day still turns the page.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server pointed at `game/` works too. The game makes no
network requests: every pixel is canvas, every sound is WebAudio.

## Controls

- **Hold mouse / Space, release** — charge and throw the cast. Rod and lure set the reach.
- **Click / Space on the deep dip** — strike. Nibbles only tease; striking at one scares the fish off for a while.
- **Hold to wind, release to give line** — keep the tension needle in the green to tire the fish. When it shakes its head, a surge is coming: let go, or the line snaps.
- **S** — spots, hours, weather and the species almanac.
- **L** — the catch ledger, orders board and tackle shop.
- **H** help · **M** mute · **P** pause.

## How a day works

Each landed (or lost) fish moves the hour on: dawn → noon → dusk → night,
then the ledger closes with the day's worth and a new morning brings new
weather and three new orders. Species keep their own depths and favourite
hours — mackerel run at noon off the rocks, cod and midnight catfish wait in
the deep channel after dark, and the Dawnfish only rises at first light.
Thirty days make a season; after that the harbour just keeps going. Progress
(coins, ledger, gear) is kept in the browser between visits.

## Layout

- `game/index.html` — the page; everything else is ES modules under `game/src/`.
- `game/src/species-data.js` — the twelve species, six lures, rods and lines.
- `game/src/spots-and-weather.js` — four spots, four hours, four weathers, and the bite odds.
- `game/src/cast-and-reel.js` — charge, cast, read the bobber, strike, tension and surges.
- `game/src/orders.js` — the daily orders board.
- `game/src/render-sky-water.js` — sky, lighthouse, boats, pier, animated water, underwater cross-section.
- `game/src/render-angler-fish.js` — the keeper's kid and twelve fish that look like themselves.
- `game/src/ledger-and-shop.js` — ledger, orders, tackle shop, spot chart, almanac, help.
- `game/src/audio-ambience.js` — synthesised water, gulls, plucks and chimes.
- `game/src/input.js` — mouse and keyboard as plain game verbs.
- `game/src/main.js` — boot, the day, the fishing screen, screenshot staging.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` out and writes `dossier.json`.
- `screenshots/` — four real renders: cover fight, landed catch, ledger/shop/orders, spots/almanac.

MIT licensed; see `LICENSE`.
