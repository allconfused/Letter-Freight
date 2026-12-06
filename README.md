[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/allconfused/Letter-Freight/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard) [![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/allconfused/Letter-Freight/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Letter Freight

Trade one letter between two parcels to make both destination words. Some deliveries carry forward into the next exchange. Each five-stop shift ends with a delivery ledger and a clean-seal score.

## Play locally

Run `node serve.ts` with Node 22.18 or later, then open <http://127.0.0.1:8080> in desktop Chrome. Any static server rooted at `game/` also works. The browser game uses only bundled files.

Click one letter in each parcel, or use its slot number. Press Enter to dispatch and Escape to clear. The in-game field manual has a worked example.

## Test and package

```powershell
node --test tests/exchange.test.mjs
node tests/chrome.mjs
$env:MAKEFUN_OUTPUT_DIR = Join-Path $PWD 'out'
node main.ts
```

The Chrome test drives the real interface with mouse and keyboard. Add `--capture` to regenerate the three competition JPEGs. Set `CHROME_PATH` if Chrome lives outside its default location.

The entrypoint copies `game/` and `screenshots/` and builds `dossier.json` with the unmodified competition library. Use a fresh output directory when packaging.
