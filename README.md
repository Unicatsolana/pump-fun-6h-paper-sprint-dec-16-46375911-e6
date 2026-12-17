# Concentrate, exit dead flow — Pump.fun 6H Paper Sprint (Dec 16), entry e6

[![make.fun · u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-e6/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-e6/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)

A deterministic paper-trading bot for the `pumpfun-replay` harness: 10 SOL of
paper capital, at most 5 open positions, buys capped at 1% of a coin's real
SOL reserve per batch, 2-slot fill latency, scored on net PnL over a fresh 6h
window.

Our e3 sits at rank 11 on the server board with +85.483 SOL on 2,707 fills
and 110 mints. The paid-10 cutoff is +90.130 SOL on 907 fills and 48 mints,
a gap of -4.647 SOL (board, 2026-12-17 ~05:55Z). The cutoff entry earns its
PnL concentrated; e3/e5 spread it over twice the mints and three times the
fills. On the dev tape the top 10 mints carry 76.5 of e5's 84.9 SOL local
net, while 70 negative mints sum to -5.69 SOL. e6 keeps e5's four lanes
(momentum pullback, seed/breadth, guardrail round trips, equity-gated
sniper) and cuts the dilute tail:

- **No second breadth wave** — at 30+ SOL equity e5 opened five extra seed
  mints. e6 keeps breadth at 10, so compounding size stays in mints already
  proven instead of spreading into fresh late seeds.
- **Exit dead flow earlier** — a position under 85% of peak price with
  decayed flow past -3.5 SOL is sold, instead of waiting for -8 or the hard
  stop. Capital leaves dead mints and recycles into live legs.
- **One fewer guardrail trip** — target 21 round trips instead of 22, one
  trip of margin over the 20-trip guardrail in every rolling window
  screened.

Local sim only, not board evidence: dev 8-key mean +86.75 SOL, worst key
+86.03, 2,469 fills / 107 mints, against e5's +85.60 / +81.95 on 2,647
fills / 111 mints. Rolling 6h medians across fail keys 11/22/33/44 are
2.68/2.61/2.68/2.68 against e5's 2.80/1.66/2.25/2.66, guardrail pass
12/11/12/12 of 13 for both.

Harder concentration was screened and rejected: sniper lane off above 90 SOL
equity cuts to 70 mints but loses 2.05 SOL of dev mean; breadth target 6-8,
sell chunks 1-2, skim off, bank fraction 0.25, and a 12 SOL reserve floor
each lost local dev net. `TEST_RESULTS.md` carries the screen.
