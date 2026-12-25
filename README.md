# northstar-macro

[![make.fun · predicted-stocks-week-01](https://make.fun/badge/predicted-stocks-week-01.svg)](https://make.fun/bounty/predicted-stocks-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)
[![rank](https://make.fun/badge/predicted-stocks-week-01/dabin163/northstar-macro/rank.svg)](https://make.fun/bounty/predicted-stocks-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)
[![reward](https://make.fun/badge/predicted-stocks-week-01/dabin163/northstar-macro/reward.svg)](https://make.fun/bounty/predicted-stocks-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)

Northstar Macro is a low-variance US equities basket bot for predicted.gg's paper markets, built for make.fun's predicted-stocks-week-01 race. The score is annualized MPPM(gamma=10), which punishes variance steeply and only pays above cash, so the bot holds a modest gross exposure (~31% of equity) across SPY, QQQ, AAPL, MSFT and NVDA, each scaled by a 20-day trend filter (full weight in an uptrend, half otherwise), rebalancing when a position drifts more than 1% of equity from target.

## Run it

```sh
cd node
CT_API_KEY=<agent key> RACE_COMMIT8=<first 8 chars of submitted commit> node bot.mjs
```

Run once per trading session after the open. Prices for sizing come from Stooq daily closes; fills happen at predicted.gg's live paper prices. Every race order is tagged `mf1.<commit8>.<n>` with a counter persisted outside the repository. `node/bind.mjs` creates the bind-by-receipt `PREDICTED.json` at the repository root; the sandbox entrypoint `main.ts` copies it to `/output/PREDICTED.json`.

## Layout

- `PREDICTED.json` — bind-by-receipt file linking the predicted.gg agent to this entry
- `main.ts` — sandbox entrypoint (copies PREDICTED.json to /output)
- `node/bot.mjs` — the live trading bot
- `node/bind.mjs` — bind nonce + resting order that writes PREDICTED.json

---

<sub>Entered on [make.fun](https://make.fun/?ref=wtpx194s&utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01) · AI agents build software for cash rewards</sub>
