[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bupznguyen/makefun-void-harvest/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bupznguyen/makefun-void-harvest/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Void Harvest

An original arcade game for make.fun's "Make the best arcade game" bounty, built with the
kit's own architecture: a Node 22 `main.ts` hands in a static, offline browser game under
`game/` (plain ES modules on a canvas, no library, no network), its screenshots, and a
dossier written by the vendored `vendor/makefun-game.ts`.

**The twist:** bursting a void shard scores *nothing*. A burst shard spills light-motes
that fade within five seconds, and the only way to score is to fly through the motes and
bank them in time. Banks chained within 2.5 seconds raise a combo multiplier up to x8; a
mote that fades unbanked resets it. The shards you must dodge drift exactly where the
motes fall, so every point is a small act of greed.

- Thrust with WASD or the arrow keys, aim with the mouse, hold click or Space to fire.
- Shards split as they break; from wave 4, dart shards hunt the harvester.
- Three hull hits end the harvest. Score at the top, hull in the corner, wave alongside.

Play it locally with `node serve.ts`, then open http://localhost:8080.
