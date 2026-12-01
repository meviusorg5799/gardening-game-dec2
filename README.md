[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/meviusorg5799/gardening-game-dec2/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/meviusorg5799/gardening-game-dec2/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sunpatch Hollow

Entry for [make.fun bounty best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) — "Make the best gardening game".

**Hook:** One small garden, one short season, one market basket to fill. Tend 24 beds through a 28-day spring, earn 300 coins before winter closes the gate.

**Scope:** 24 beds (6×4) · 6 crops that ripen on different schedules (2–6 damp days) · 5 visible growth stages per crop · soil moisture that carries between days · 3 weathers (rain waters every bed free) · a 28-day season calendar · seed pouch + harvest basket + market stall · 4 tools (plant, watering can, harvest basket, clear) · a well to refill the can · generated WebAudio sounds · title → play → season-end summary → restart.

**How to play:** Open `game/index.html` in desktop Chrome (fully offline, no network). Mouse: click a bed to use the held tool; click the well to refill the watering can. Keyboard: 1–4 tools, Q/E choose seed, WASD/arrows walk, Space use tool, N end day, P pause, M mute, Enter start/restart.

**Hand-in:** `node main.ts` copies `game/` + `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored make.fun library.
