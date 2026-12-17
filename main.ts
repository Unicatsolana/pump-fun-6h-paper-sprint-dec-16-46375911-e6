// Pump.fun 6H Paper Sprint (Dec 16), entry e6.
//
// Wiring only. All trading decisions live in strategy.ts; this
// file hands the strategy to the kit SDK shim in
// vendor/makefun-bot.ts and does nothing else.
//
// Board state (server board, 2026-12-17 ~05:55Z): our e3 at
// rank 11 with +85.483 SOL on 2,707 fills / 110 mints, paid-10
// cutoff +90.130 SOL on 907 fills / 48 mints, gap -4.647 SOL.
// e6 concentrates inside e5's four-lane engine: the extra
// breadth wave at 30+ SOL equity is off (waveExtra 0), dead
// positions exit on flow collapse at -3.5 SOL decayed flow
// instead of -8, and the guardrail lane targets 21 round
// trips instead of 22. Local sim only, not board evidence:
// dev 8-key mean +86.75 SOL (worst key +86.03), 2,469 fills /
// 107 mints, against e5's +85.60 mean (worst +81.95) on
// 2,647 fills / 111 mints; rolling 6h medians 2.68/2.61/
// 2.68/2.68 across fail keys 11/22/33/44 against e5's
// 2.80/1.66/2.25/2.66. TEST_RESULTS.md has the full screen,
// including the harder concentration structures rejected
// for losing local dev net.
//
// Harness terms: 10 SOL paper capital, at most 5 open
// positions, buys capped at 1% of a coin's real reserve per
// batch, 2-slot fill latency, guardrails of 20 round-tripped
// coins and max drawdown at most 50%. No clock, environment,
// randomness, or network reads anywhere in the entry.

import { runBot } from './vendor/makefun-bot.ts';
import { createStrategy, DEFAULT_PARAMS, type Params } from './strategy.ts';

// Seed floor pinned at 2.4 SOL in the entrypoint, the centre
// of the plateau measured for e3 (2.30-2.48 grade alike on
// the dev tape; 2.55 falls off a cliff), so a later edit to
// the strategy defaults cannot silently move the shipped
// floor onto the edge. The three e6 concentration changes
// are pinned the same way, after the local grader reproduced
// the shipped screen exactly with the dead lanes deleted
// from strategy.ts (official-key net +87.386 SOL, 2,469
// fills, 107 mints, two runs identical): waveExtra 0 kills
// the second breadth wave, flowExit -3.5 exits dead flow,
// guardTarget 21 keeps one trip of guardrail margin.
const PARAMS: Params = {
  ...DEFAULT_PARAMS,
  seedFloor: 2.4,
  waveExtra: 0,
  flowExit: -3.5,
  guardTarget: 21,
};

await runBot({ onBatch: createStrategy(PARAMS) });
