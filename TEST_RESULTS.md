# Test results — Pump.fun 6H Paper Sprint (Dec 16), entry e6

Board state being answered (server board, 2026-12-17 ~05:55Z):
our e3 at rank 11, **+85.483 SOL**, 2,707 fills, 110 mints;
paid-10 cutoff **+90.130 SOL**, 907 fills, 48 mints; gap
**-4.647 SOL**. e5 is accepted but not yet on the board.
Every number below is local sim, an iteration tool only.
None of it is board evidence, and no local number here
closes the board gap on paper. The final is a fresh 6h
window, so the screen weights rolling 6h windows and
multi-key stability over the single dev path. Submission
rule is Force_Last: e6 replaces e5 as the live entry, so e6
had to beat e5 on dev mean, dev worst key, and rolling
medians before shipping, not just on one path.

Method: the kit pilot local engine (`tools/sim.ts` in the kit
baselines), reproduced first against e5's published screen:
worst dev key +81.951 and rolling key-33 median +2.25 / q3
+10.11 match e5's TEST_RESULTS exactly. Dev scored as the
mean over 8 failed-tx keys (official seed plus keys
11/22/33/44/55/66/77), plus thirteen rolling 6h windows cut
from the dev tape (54,000 slots each, 27,000 step, fresh
10 SOL, only mints created inside the window): median, q3,
worst, guardrail pass (20+ distinct round-tripped mints,
drawdown at most 50%).

## Diagnosis

The cutoff structure is concentrated: 907 fills / 48 mints
against our 2,707 / 110, at 0.099 SOL per fill against our
0.032. On the dev tape e5's PnL is already concentrated by
outcome: top 3 mints +40.26 SOL, top 10 +76.50 of +84.89
official-key net, 70 negative mints summing to -5.69 SOL.
The dilute tail does not lose much directly; it occupies
slots, batches, and the compounding sequence. The question
screened was which tail cuts raise net instead of just
cutting counts.

## What shipped

Three parameter changes inside e5's engine, nothing else:

- `waveExtra` 5 -> 0: no second breadth wave at 30+ SOL
  equity. Breadth stays at 10 seed mints.
- `flowExit` -8 -> -3.5: exit a position under 85% of peak
  price once decayed flow passes -3.5 SOL. Cliff screened:
  -2.5 collapses dev mean to +57.96; -3, -3.5, and -4 sit
  on one plateau (+86.79 / +86.75 / +85.86 mean with the
  wave off), and -3.5 keeps distance from the cliff.
- `guardTarget` 22 -> 21: one fewer guardrail round trip,
  keeping trips at 21+ in every rolling window screened.
  Target 20 screened equal on dev but leaves exactly 20
  trips in 5 of 13 windows, zero margin on a fresh tape.

| Entry | Dev mean | Dev worst | Official | Fills/mints | Roll med k11/22/33/44 | Pass |
|---|---|---|---|---|---|---|
| e5 | +85.60 | +81.95 | +84.89 | 2,647 / 111 | 2.80/1.66/2.25/2.66 | 12/11/12/12 |
| **e6 shipped** | **+86.75** | **+86.03** | **+87.39** | **2,469 / 107** | **2.68/2.61/2.68/2.68** | **12/11/12/12** |

e6 dev nets by key: 87.4/86.7/87.3/86.2/86.7/86.3/86.0/87.5.
No key collapses; e5's worst key was +81.95 and several
screened combinations produced a +30 SOL key, which is why
single-knob winners were not stacked blindly.

## Screened and rejected

Dev figures are 8-key means unless stated; e5 base +85.60.

- **Sniper lane off / gated harder** (`snipEquityMin` 90):
  70-72 mints, ~2,000 fills, the closest structure to the
  cutoff's 48 mints, but dev mean +83.15 to +84.71 in every
  combination. The sniper tail pays for itself on this tape
  and never triggers inside a 6h window (equity stays under
  60), so cutting it only loses board-tape net.
- **Breadth target 6 / 8**: dev mean +61.54 / +81.28. The
  seed ladder is the compounding engine; fewer seeds starve
  it.
- **Sell chunks 1 / 2** (from 6): fills 1,630 / 1,832, dev
  mean +82.70 / +84.28. Chunked sells earn their fills.
- **Skim off / slowed, bank fraction 0.25, bank marks
  raised**: dev mean +77.73 / +75.99 / +73.86 / +65.54,
  worst keys collapse to +28.54-55.14. Banking earlier and
  oftener is what keeps the runner sequence alive.
- **Reserve floor 12 SOL, big-mint only**: 34 mints, 929
  fills, dev mean +41.86, rolling pass 7/13. The cutoff's
  48 mints are not reached by refusing small mints.
- **Stop 0.58, tier targets up, seed fraction up, pyramid
  adds, deployment lane**: each either collapsed one dev
  key to ~+30 SOL or lost mean outright; e5's screen had
  already rejected the structural versions.
- **Guard target 20**: dev mean +86.77, equal to shipped,
  rejected only on guardrail margin (exactly 20 trips in
  5 of 13 rolling windows).
