// Pump.fun 6H Paper Sprint (Dec 16), entry e6.
//
// Board state this entry answers (server board, 2026-12-17
// ~05:55Z): our e3 at rank 11 with +85.483 SOL, 2,707 fills,
// 110 mints; paid-10 cutoff +90.130 SOL on 907 fills and 48
// mints. Gap -4.647 SOL. The cutoff entry earns its PnL on
// far fewer mints and fills than e3/e5, so e6 concentrates
// inside e5's four-lane engine instead of widening it again:
//   - waveExtra 5 -> 0: at 30+ SOL equity e5 opened a second
//     breadth wave of five extra seed mints. Those late,
//     dilute seeds are cut; breadth stays at 10 and the
//     compounding chain keeps its size in mints already
//     proven instead of spreading into fresh ones.
//   - flowExit -8 -> -3.5: a position whose decayed flow
//     collapses past -3.5 SOL while price sits under 85% of
//     peak is sold instead of held to the hard stop. Capital
//     leaves dead mints earlier and recycles into live legs.
//     Screened cliff: -2.5 collapses local dev to ~58 SOL,
//     -3.5 sits on the plateau with -3 and -4.
//   - guardTarget 22 -> 21: one fewer guardrail round trip
//     than e5, keeping a one-trip margin over the 20-trip
//     guardrail in every rolling 6h window screened.
// Local sim only, not board evidence (TEST_RESULTS.md):
// dev 8-key mean +86.75 SOL, worst key +86.03, official-key
// +87.39, 2,469 fills / 107 mints, against e5's +85.60 /
// +81.95 / +84.89 on 2,647 fills / 111 mints. Rolling 6h
// medians across fail keys 11/22/33/44: 2.68/2.61/2.68/2.68
// against e5's 2.80/1.66/2.25/2.66, guardrail pass
// 12/11/12/12 of 13 for both. Concentration structures that
// cut mints harder were screened and rejected on this tape:
// sniper lane off above 90 SOL equity (70 mints, dev mean
// -2.05), breadth target 6-8, sell chunks 1-2, skim off or
// slowed, bank fraction 0.25, reserve floor 12 SOL. Each
// lost local dev net; the shipped three changes are the
// combination that cut fills and mints while raising every
// dev key. Pyramid, deployment, proof-cap, and smart-wallet
// code inherited from e5 stays switched off by parameter.
//
// Harness terms: 10 SOL paper capital, at most 5 open
// positions, buys capped at 1% of real reserve per batch,
// 2-slot fill latency, fresh 6h final, guardrails of 20
// round-tripped coins and max drawdown at most 50%. No
// clock, environment, randomness, or network reads: batch
// slots and events only, so replays reproduce byte for byte.

import type { Batch, BotState, OrderInput } from './vendor/makefun-bot.ts';

export interface Params {
  rMin: number; rMax: number; minTrades: number; minBuyers: number;
  minBuyShare: number; flowMin: number; flowHalfLife: number;
  maxAge: number; dipMin: number; dipMax: number; ret200Min: number;
  maxPositions: number; reentryCooldown: number; cooldownWin: number;
  seedFrac: number; seedFloor: number;
  tierMarks: number[]; tierFracs: number[];
  addMaxMult: number; addFlowMin: number; addDipMax: number;
  cashReserveFrac: number; reserveCapMult: number;
  convictionK: number; convCap: number; convFloor: number;
  bankMarks: number[]; bankFrac: number;
  skimPct: number; skimArmMult: number; skimFrac: number; skimEvery: number;
  stopMult: number; trailArmMult: number; trailDrop: number;
  rExit: number; flowExit: number; staleSlots: number;
  timeStop: number; timeStopMult: number; dustExitSkip: number;
  breadthTarget: number; breadthFrac: number; breadthFlow: number;
  breadthTrades: number; breadthBuyers: number;
  breadthRMin: number; breadthRMax: number; breadthAge: number;
  waveExtra: number; waveEquity: number;
  guardTarget: number; guardCapFrac: number; guardTimeStop: number;
  guardStopMult: number; guardBankMult: number; guardSlots: number;
  guardRMin: number; guardTrades: number; guardBuyers: number;
  guardFlow: number; guardPromoteMult: number;
  snipTarget: number; snipCapFrac: number; snipRMin: number;
  snipRMax: number; snipTrades: number; snipBuyers: number;
  snipFlow: number; snipBankMult: number; snipStopMult: number;
  snipTimeStop: number; snipPromoteMult: number; snipAge: number;
  snipEquityMin: number; snipMaxCommitted: number;
  brakeDd1: number; brakeF1: number; brakeDd2: number; brakeF2: number;
  regimeEquity: number; regimeSlots: number; earlyBreadthTarget: number;
  earlyStopMult: number; earlySeedFrac: number; earlyAddVelMin: number;
  minBuyAmt: number; sellCapFrac: number; sellChunks: number;
  pyramidMult: number; pyramidFlow: number; pyramidMark: number;
  pyramidEvery: number; pyramidAddFrac: number; pyramidEquityMin: number;
  pyramidDipMin: number; pyramidDipMax: number;
  momOverride: number; laneExitCooldown: number; qualitySort: number;
  proofCapFrac: number; proofMark: number;
  deployLane: number; deployEquityMin: number; deployCapFrac: number;
  deployRMin: number; deployRMax: number; deployTrades: number;
  deployBuyers: number; deployFlow: number; deployRet200: number;
  deployDipMin: number; deployDipMax: number; deployAge: number;
  deployStopMult: number; deployBankMult: number;
  deployTimeStop: number; deployPromoteMult: number;
  deployMaxCommitted: number;
  creatorSkipDud: number; creatorSkipMom: number;
  smartBoost: number; smartMin: number; smartGate: number;
}

export const DEFAULT_PARAMS: Params = {
  rMin: 4, rMax: 60, minTrades: 15, minBuyers: 10, minBuyShare: 0.5,
  flowMin: 0.8, flowHalfLife: 250, maxAge: 3000,
  dipMin: 0.85, dipMax: 0.92, ret200Min: 1.2,
  maxPositions: 5, reentryCooldown: 400, cooldownWin: 400,
  seedFrac: 0.25, seedFloor: 2.4,
  tierMarks: [1.4, 2.0, 3.0, 4.5], tierFracs: [0.12, 0.35, 0.9, 1.8],
  addMaxMult: 1.4, addFlowMin: 2, addDipMax: 0.7,
  cashReserveFrac: 0.03, reserveCapMult: 0.6,
  convictionK: 0.3, convCap: 1.3, convFloor: 0.7,
  bankMarks: [1.5, 2, 3, 5, 8], bankFrac: 0.4,
  skimPct: 0.1, skimArmMult: 1.8, skimFrac: 0.2, skimEvery: 4,
  stopMult: 0.62, trailArmMult: 1.8, trailDrop: 0.25,
  rExit: 1.2, flowExit: -3.5, staleSlots: 3000,
  timeStop: 800, timeStopMult: 1.05, dustExitSkip: 0.005,
  breadthTarget: 10, breadthFrac: 0.005, breadthFlow: 2.5,
  breadthTrades: 15, breadthBuyers: 10,
  breadthRMin: 4, breadthRMax: 60, breadthAge: 3000,
  waveExtra: 0, waveEquity: 30,
  guardTarget: 21, guardCapFrac: 0.03, guardTimeStop: 90,
  guardStopMult: 0.85, guardBankMult: 1.06, guardSlots: 3,
  guardRMin: 4, guardTrades: 15, guardBuyers: 10,
  guardFlow: 1, guardPromoteMult: 1.3,
  snipTarget: 120, snipCapFrac: 0.01, snipRMin: 0.5, snipRMax: 6,
  snipTrades: 3, snipBuyers: 3, snipFlow: 0.2, snipBankMult: 1.08,
  snipStopMult: 0.7, snipTimeStop: 120, snipPromoteMult: 1.8,
  snipAge: 600, snipEquityMin: 60, snipMaxCommitted: 5,
  brakeDd1: 0.2, brakeF1: 0.4, brakeDd2: 0.32, brakeF2: 0.2,
  regimeEquity: 21, regimeSlots: 33585, earlyBreadthTarget: 5,
  earlyStopMult: 0.66, earlySeedFrac: 0.36, earlyAddVelMin: -0.2,
  minBuyAmt: 0.03, sellCapFrac: 0.92, sellChunks: 6,
  pyramidMult: 0, pyramidFlow: 5, pyramidMark: 2,
  pyramidEvery: 100, pyramidAddFrac: 0.02, pyramidEquityMin: 15,
  pyramidDipMin: 0.95, pyramidDipMax: 1.01,
  momOverride: 0, laneExitCooldown: 1, qualitySort: 1,
  proofCapFrac: 0, proofMark: 1.35,
  deployLane: 0, deployEquityMin: 25, deployCapFrac: 0.12,
  deployRMin: 12, deployRMax: 65, deployTrades: 40,
  deployBuyers: 25, deployFlow: 4, deployRet200: 0.6,
  deployDipMin: 0.78, deployDipMax: 0.97, deployAge: 6000,
  deployStopMult: 0.72, deployBankMult: 1.3,
  deployTimeStop: 500, deployPromoteMult: 1.6,
  deployMaxCommitted: 3,
  creatorSkipDud: 0, creatorSkipMom: 0,
  smartBoost: 1, smartMin: 4, smartGate: 0,
};

const LAMPORTS = 1e9;
const NEVER = -1e9;

// Lane ids: 1 momentum, 2 seed, 3 guardrail, 4 sniper.
interface Track {
  bornSlot: number; launchPx: number; tradeCount: number; buyCount: number;
  buyers: Set<string>; flowSol: number; flowAtSlot: number;
  peakPx: number; lastTradeAt: number; enteredAt: number;
  lastBuyAt: number; lastSkimAt: number; exitedAt: number; lastPyrAt: number;
  heldBefore: boolean; lane: number; bestMarkMult: number;
  bankedRungs: Set<number>; conv: number;
  creator: string; creatorPrior: number; peakReserve: number;
  earlyBuyers: Set<string>;
  pxHist: { slot: number; price: number }[]; histStart: number;
}

function freshTrack(slot: number): Track {
  return {
    bornSlot: slot, launchPx: 0, tradeCount: 0, buyCount: 0,
    buyers: new Set(), flowSol: 0, flowAtSlot: slot, peakPx: 0,
    lastTradeAt: slot, enteredAt: -1, lastBuyAt: NEVER,
    lastSkimAt: NEVER, exitedAt: NEVER, lastPyrAt: NEVER, heldBefore: false, lane: 0,
    bestMarkMult: 0, bankedRungs: new Set(), conv: 1,
    creator: '', creatorPrior: -1, peakReserve: 0,
    earlyBuyers: new Set(),
    pxHist: [], histStart: 0,
  };
}

function lookbackReturn(t: Track, slot: number, horizon: number, price: number): number {
  const target = slot - horizon;
  let lo = t.histStart;
  let hi = t.pxHist.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (t.pxHist[mid]!.slot <= target) { found = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (found < 0) return -9;
  const base = t.pxHist[found]!.price;
  return base > 0 ? price / base - 1 : -9;
}

export function createStrategy(p: Params) {
  const tracks = new Map<string, Track>();
  const roundTripped = new Set<string>();
  const guardTripped = new Set<string>();
  const snipTripped = new Set<string>();
  const deployTripped = new Set<string>();
  // Causal creator/smart-wallet memory, built only from events
  // already seen: creatorPeak is the best real reserve any of a
  // creator's mints has printed so far; walletBest is the best
  // peak reserve of a mint that wallet bought while its reserve
  // was under 10 SOL. On the dev tape a mint whose creator had
  // launched before and never printed 10 SOL reserve peaked at
  // 25+ only 1.8% of the time (first-time creators 11%), and a
  // mint with 6+ early buyers who had early-bought a 25+ runner
  // before peaked at 25+ 23% of the time (zero such buyers 7%).
  const creatorPeak = new Map<string, number>();
  const walletBest = new Map<string, { peak: number; mint: string }>();
  const smartCount = (mint: string, t: Track): number => {
    let n = 0;
    for (const w of t.earlyBuyers) {
      const b = walletBest.get(w);
      if (b && b.peak >= 25 && b.mint !== mint) n++;
    }
    return n;
  };
  let peakEquity = 10;
  let firstSlot = -1;

  const track = (mint: string, slot: number): Track => {
    let t = tracks.get(mint);
    if (!t) { t = freshTrack(slot); tracks.set(mint, t); }
    return t;
  };

  return (state: BotState, batch: Batch): OrderInput[] => {
    const slot = batch.slot;
    if (firstSlot < 0) firstSlot = slot;
    const orders: OrderInput[] = [];
    const txFee = Number(state.txFeeLamports()) / LAMPORTS;

    const tradedNow: string[] = [];
    for (const e of batch.events) {
      const t = track(e.mint, slot);
      if (e.event === 'CreateEvent') {
        t.bornSlot = slot;
        t.creator = e.creator;
        t.creatorPrior = creatorPeak.get(e.creator) ?? -1;
        const vt = Number(BigInt(e.virtual_token_reserves));
        t.launchPx = vt > 0 ? Number(BigInt(e.virtual_quote_reserves)) / vt : 0;
        continue;
      }
      if (e.event !== 'TradeEvent') continue;
      tradedNow.push(e.mint);
      const amt = Number(BigInt(e.quote_amount)) / LAMPORTS;
      t.flowSol =
        t.flowSol * Math.pow(0.5, (slot - t.flowAtSlot) / p.flowHalfLife) +
        (e.is_buy ? amt : -amt);
      t.flowAtSlot = slot;
      t.tradeCount += 1;
      if (e.is_buy) { t.buyCount += 1; t.buyers.add(e.user); }
      t.lastTradeAt = slot;
      const resNow = Number(BigInt(e.real_quote_reserves)) / LAMPORTS;
      if (e.is_buy && resNow < 10) t.earlyBuyers.add(e.user);
      if (resNow > t.peakReserve) {
        t.peakReserve = resNow;
        if (t.creator && resNow > (creatorPeak.get(t.creator) ?? 0)) {
          creatorPeak.set(t.creator, resNow);
        }
        for (const w of t.earlyBuyers) {
          const b = walletBest.get(w);
          if (!b || resNow > b.peak) walletBest.set(w, { peak: resNow, mint: e.mint });
        }
      }
      const vt = Number(BigInt(e.virtual_token_reserves));
      const px = vt > 0 ? Number(BigInt(e.virtual_quote_reserves)) / vt : 0;
      if (px > t.peakPx) t.peakPx = px;
      t.pxHist.push({ slot, price: px });
      while (t.histStart < t.pxHist.length && t.pxHist[t.histStart]!.slot < slot - 400) {
        t.histStart += 1;
      }
      if (t.histStart > 512) { t.pxHist.splice(0, t.histStart); t.histStart = 0; }
    }
    for (const f of batch.fills) {
      if (f.side === 'sell' && f.status === 'filled' && !state.positions.has(f.mint)) {
        roundTripped.add(f.mint);
        if (tracks.get(f.mint)?.lane === 3) guardTripped.add(f.mint);
        if (tracks.get(f.mint)?.lane === 4) snipTripped.add(f.mint);
        if (tracks.get(f.mint)?.lane === 5) deployTripped.add(f.mint);
      }
    }

    const priceOf = (mint: string): number => {
      const c = state.curves.get(mint);
      if (!c || c.virtual_token_reserves === 0n) return 0;
      return Number(c.virtual_quote_reserves) / Number(c.virtual_token_reserves);
    };
    const reserveOf = (mint: string): number => {
      const c = state.curves.get(mint);
      return c ? Number(c.real_quote_reserves) / LAMPORTS : 0;
    };
    const sellQuote = (mint: string, tokens: bigint): number => {
      const c = state.curves.get(mint);
      if (!c) return 0;
      const vq = Number(c.virtual_quote_reserves) / LAMPORTS;
      const vt = Number(c.virtual_token_reserves);
      const n = Number(tokens);
      if (vt <= 0 || n <= 0) return 0;
      return ((n * vq) / (vt + n)) * 0.9875;
    };
    const sellableTokens = (mint: string, tokens: bigint): bigint => {
      const c = state.curves.get(mint);
      if (!c) return tokens;
      const vq = Number(c.virtual_quote_reserves) / LAMPORTS;
      const vt = Number(c.virtual_token_reserves);
      const capQ = p.sellCapFrac * (Number(c.real_quote_reserves) / LAMPORTS);
      if (vq <= capQ) return tokens;
      const tMax = (capQ * vt) / (vq - capQ);
      return tMax >= Number(tokens) ? tokens : BigInt(Math.max(0, Math.floor(tMax)));
    };
    const flowAt = (t: Track): number =>
      t.flowSol * Math.pow(0.5, (slot - t.flowAtSlot) / p.flowHalfLife);

    let equity = Number(state.cash) / LAMPORTS;
    for (const [mint, h] of state.positions) equity += sellQuote(mint, h.token_amount);
    if (equity > peakEquity) peakEquity = equity;
    const dd = peakEquity > 0 ? 1 - equity / peakEquity : 0;
    const brake = dd > p.brakeDd2 ? p.brakeF2 : dd > p.brakeDd1 ? p.brakeF1 : 1;
    const earlyRegime = equity < p.regimeEquity || slot - firstSlot <= p.regimeSlots;
    const effBreadthTarget = earlyRegime ? p.earlyBreadthTarget : p.breadthTarget;
    const effStopMult = earlyRegime ? p.earlyStopMult : p.stopMult;
    const effSeedFrac = earlyRegime ? p.earlySeedFrac : p.seedFrac;

    let free = Number(state.freeCashLamports()) / LAMPORTS;
    const pendingBuySol = new Map<string, number>();
    const pendingSell = new Set<string>();
    for (const pend of state.pending.values()) {
      if (pend.order.side === 'buy') {
        pendingBuySol.set(
          pend.order.mint,
          (pendingBuySol.get(pend.order.mint) ?? 0) +
            Number(BigInt(pend.order.quote_lamports)) / LAMPORTS,
        );
      } else pendingSell.add(pend.order.mint);
    }
    const committed = new Set<string>([...state.positions.keys(), ...pendingBuySol.keys()]);

    const queueSell = (mint: string, tokens: bigint): boolean => {
      if (tokens <= 0n || orders.length >= 16) return false;
      const n = sellableTokens(mint, tokens);
      if (n <= 0n) return false;
      const chunks = Math.max(1, Math.min(p.sellChunks, 16 - orders.length));
      let left = n;
      for (let i = 0; i < chunks && left > 0n; i++) {
        const part = i === chunks - 1 ? left : n / BigInt(chunks);
        if (part <= 0n) break;
        orders.push({ side: 'sell', mint, token_amount: part, max_slippage_bps: 10_000 });
        left -= part;
      }
      pendingSell.add(mint);
      return true;
    };
    const queueBuy = (mint: string, wantSol: number, lane = 0): boolean => {
      if (orders.length >= 16) return false;
      const cap = Number(state.maxBuyLamports(mint)) / LAMPORTS;
      const amt = Math.min(wantSol, cap, free - txFee);
      if (amt < p.minBuyAmt) return false;
      orders.push({
        side: 'buy', mint,
        quote_lamports: BigInt(Math.floor(amt * LAMPORTS)),
        max_slippage_bps: 10_000,
      });
      free -= amt + txFee;
      const t = track(mint, slot);
      t.lastBuyAt = slot;
      if (!committed.has(mint)) {
        const fl = flowAt(t);
        t.conv = Math.max(p.convFloor,
          Math.min(p.convCap, 1 + p.convictionK * (fl / 8 - 1)));
        if (p.smartBoost !== 1 && smartCount(mint, t) >= p.smartMin) {
          t.conv = Math.min(2.2, t.conv * p.smartBoost);
        }
        t.enteredAt = slot;
        t.bestMarkMult = 0;
        t.bankedRungs.clear();
        if (lane !== 0) t.lane = lane;
      }
      t.heldBefore = true;
      committed.add(mint);
      return true;
    };

    for (const [mint, h] of state.positions) {
      const t = track(mint, slot);
      const c = state.curves.get(mint);
      if (!c || c.complete) continue;
      const price = priceOf(mint);
      const cost = Number(h.cost_lamports) / LAMPORTS;
      const mark = sellQuote(mint, h.token_amount);
      const markMult = cost > 0 ? mark / cost : 0;
      if (markMult > t.bestMarkMult) t.bestMarkMult = markMult;
      const avgPx = h.token_amount > 0n ? (cost * LAMPORTS) / Number(h.token_amount) : 0;
      const reserve = reserveOf(mint);
      const flow = flowAt(t);

      if (t.lane === 3 && markMult >= p.guardPromoteMult) t.lane = 2;
      if (t.lane === 4 && markMult >= p.snipPromoteMult) t.lane = 2;
      if (t.lane === 5 && markMult >= p.deployPromoteMult) t.lane = 2;
      // Momentum override: a breadth/guard/sniper/deploy probe
      // already sitting in a mint that now prints the momentum
      // signal (violent 200-slot return, 8-15% under peak, real
      // reserve and flow) is promoted to the momentum lane on
      // the spot, so its cost target jumps to the seed/tier
      // ladder while the leg is live. Without this the probe
      // either banks small or exits and the reentry cooldown
      // blocks the momentum lane for the whole move.
      if (p.momOverride > 0 && t.lane !== 1 && t.lane !== 0 &&
          reserve >= p.rMin && reserve <= p.rMax && flow >= p.flowMin &&
          t.peakPx > 0 && price <= t.peakPx * p.dipMax &&
          price >= t.peakPx * p.dipMin &&
          lookbackReturn(t, slot, 200, price) >= p.ret200Min) {
        t.lane = 1;
      }

      const trailHit =
        t.bestMarkMult >= p.trailArmMult &&
        t.peakPx > 0 &&
        price <= t.peakPx * (1 - p.trailDrop);
      const laneExit =
        (t.lane === 3 &&
          (markMult >= p.guardBankMult ||
            mark <= cost * p.guardStopMult ||
            (t.enteredAt > 0 && slot - t.enteredAt > p.guardTimeStop))) ||
        (t.lane === 4 &&
          (markMult >= p.snipBankMult ||
            mark <= cost * p.snipStopMult ||
            (t.enteredAt > 0 && slot - t.enteredAt > p.snipTimeStop))) ||
        (t.lane === 5 &&
          (markMult >= p.deployBankMult ||
            mark <= cost * p.deployStopMult ||
            (t.enteredAt > 0 && slot - t.enteredAt > p.deployTimeStop)));
      const shouldExit =
        laneExit ||
        mark <= cost * effStopMult ||
        trailHit ||
        reserve < p.rExit ||
        (flow < p.flowExit && price < t.peakPx * 0.85) ||
        slot - t.lastTradeAt > p.staleSlots ||
        (t.enteredAt > 0 &&
          slot - t.enteredAt > p.timeStop &&
          mark < cost * p.timeStopMult);
      if (shouldExit) {
        if (!pendingSell.has(mint) && reserve >= p.dustExitSkip &&
            queueSell(mint, h.token_amount)) {
          // A probe lane touching a mint must not start the
          // momentum reentry cooldown: only momentum/seed exits
          // cool the mint down (laneExitCooldown=1 restores the
          // old every-lane cooldown).
          if (p.laneExitCooldown > 0 || t.lane <= 2) t.exitedAt = slot;
          t.enteredAt = -1;
        }
        continue;
      }

      if (!pendingSell.has(mint)) {
        let banked = false;
        for (let i = 0; i < p.bankMarks.length; i++) {
          if (markMult >= p.bankMarks[i]! && !t.bankedRungs.has(i)) {
            const n = BigInt(Math.floor(Number(h.token_amount) * p.bankFrac));
            if (n > 0n && queueSell(mint, n)) {
              t.bankedRungs.add(i);
              t.lastSkimAt = slot;
              banked = true;
            }
            break;
          }
        }
        if (!banked && markMult >= p.skimArmMult &&
            mark >= cost * (1 + p.skimPct) &&
            slot - t.lastSkimAt >= p.skimEvery) {
          const n = BigInt(Math.floor(Number(h.token_amount) * p.skimFrac));
          if (n > 0n && sellQuote(mint, n) > 0.02 && queueSell(mint, n)) {
            t.lastSkimAt = slot;
          }
        }
      }

      let targetFrac = effSeedFrac;
      for (let i = 0; i < p.tierMarks.length; i++) {
        if (t.bestMarkMult >= p.tierMarks[i]!) targetFrac = p.tierFracs[i]!;
      }
      let target = Math.max(p.seedFloor, targetFrac * brake * equity);
      const fade = Math.max(0, Math.min(1, (30 - equity) / 15));
      target *= 1 + (t.conv - 1) * fade;
      if (t.lane === 3) target = Math.min(target, Math.max(0.05, p.guardCapFrac * equity));
      if (t.lane === 4) target = Math.min(target, Math.max(0.03, p.snipCapFrac * equity));
      if (t.lane === 5) target = Math.min(target, Math.max(0.05, p.deployCapFrac * equity));
      // Proof cap: a seed/breadth position that has not yet
      // printed proofMark stays a probe, so breadth can touch
      // many mints without each one drawing a full seed target
      // out of the compounding chain.
      if (p.proofCapFrac > 0 && t.lane === 2 && t.bestMarkMult < p.proofMark) {
        target = Math.min(target, Math.max(0.05, p.proofCapFrac * equity));
      }
      target = Math.min(target, p.reserveCapMult * reserve);
      const inFlight = pendingBuySol.get(mint) ?? 0;
      // Pyramid add: a proven runner (best mark >= pyramidMark,
      // equity past pyramidEquityMin so the seed chain is already
      // compounding) making a new high on strong flow may be
      // added to past the normal 1.4x-average-cost add cap, up
      // to pyramidMult times average cost, in small tranches
      // spaced pyramidEvery slots apart. The normal add rule
      // only averages into pullbacks, so a runner that never
      // dips stops being built exactly when its tier target is
      // largest; this is the compounding-into-strength leg.
      const pyrAdd =
        p.pyramidMult > 0 && equity >= p.pyramidEquityMin &&
        t.bestMarkMult >= p.pyramidMark && avgPx > 0 &&
        price <= avgPx * p.pyramidMult &&
        t.peakPx > 0 && price >= t.peakPx * p.pyramidDipMin &&
        price <= t.peakPx * p.pyramidDipMax && flow >= p.pyramidFlow;
      const pyrOnly = pyrAdd && price > avgPx * p.addMaxMult;
      if (
        cost + inFlight < target &&
        slot - t.lastBuyAt >= 1 &&
        (!pyrOnly || slot - t.lastPyrAt >= p.pyramidEvery) &&
        (flow >= p.addFlowMin || pyrAdd) &&
        (!earlyRegime || pyrAdd || lookbackReturn(t, slot, 50, price) >= p.earlyAddVelMin) &&
        (pyrAdd || avgPx === 0 || price <= avgPx * p.addMaxMult) &&
        (pyrAdd || t.peakPx === 0 || price >= t.peakPx * p.addDipMax) &&
        free > equity * p.cashReserveFrac
      ) {
        const wantAdd = pyrOnly
          ? Math.min(target - cost - inFlight, p.pyramidAddFrac * equity)
          : target - cost - inFlight;
        if (queueBuy(mint, wantAdd) && pyrOnly) t.lastPyrAt = slot;
      }
    }

    const seen = new Set<string>();
    const candidates: { mint: string; score: number; lane: number }[] = [];
    let committedNonGuard = 0;
    let committedDeploy = 0;
    for (const mint of committed) {
      const l = tracks.get(mint)?.lane ?? 0;
      if (l < 3) committedNonGuard++;
      if (l === 5) committedDeploy++;
    }
    // Quality inside a lane band: decayed flow and reserve, so
    // the best probe candidate in the batch wins the slot
    // instead of whichever mint traded first.
    const qual = (flow: number, reserve: number): number =>
      p.qualitySort > 0
        ? Math.min(0.4, Math.max(0, flow) / 40 + reserve / 400)
        : 0;
    const seedTrips =
      roundTripped.size - guardTripped.size - snipTripped.size - deployTripped.size;
    for (const mint of tradedNow) {
      if (seen.has(mint) || committed.has(mint)) continue;
      seen.add(mint);
      const t = tracks.get(mint)!;
      const c = state.curves.get(mint);
      if (!c || c.complete) continue;
      const reserve = reserveOf(mint);
      const price = priceOf(mint);
      const flow = flowAt(t);
      const ret200 = lookbackReturn(t, slot, 200, price);
      const dudCreator =
        t.creatorPrior >= 0 && t.creatorPrior < 10;
      const momentum =
        !(p.creatorSkipMom > 0 && dudCreator) &&
        reserve >= p.rMin && reserve <= p.rMax &&
        t.tradeCount >= p.minTrades &&
        t.buyers.size >= p.minBuyers &&
        t.tradeCount > 0 && t.buyCount / t.tradeCount >= p.minBuyShare &&
        flow >= p.flowMin &&
        slot - t.bornSlot <= p.maxAge &&
        (t.launchPx === 0 || price >= t.launchPx) &&
        (t.peakPx === 0 ||
          (price <= t.peakPx * p.dipMax && price >= t.peakPx * p.dipMin)) &&
        ret200 >= p.ret200Min &&
        slot - t.exitedAt > (t.bestMarkMult >= p.trailArmMult ? p.cooldownWin : p.reentryCooldown);
      if (momentum) {
        candidates.push({ mint, score: flow * Math.sqrt(reserve), lane: 1 });
      } else if (
        seedTrips + committedNonGuard <
          effBreadthTarget + (equity >= p.waveEquity ? p.waveExtra : 0) &&
        !(p.creatorSkipDud > 0 && dudCreator) &&
        (p.smartGate <= 0 || smartCount(mint, t) >= p.smartGate ||
          t.creatorPrior >= 10) &&
        !t.heldBefore &&
        reserve >= p.breadthRMin && reserve <= p.breadthRMax &&
        t.tradeCount >= p.breadthTrades &&
        t.buyers.size >= p.breadthBuyers &&
        flow >= p.breadthFlow &&
        slot - t.bornSlot <= p.breadthAge
      ) {
        candidates.push({ mint, score: -0.9 + qual(flow, reserve), lane: 2 });
      } else if (
        // Deployment lane: equity has compounded far past what
        // the seed ladder can deploy (buy cap is 1% of reserve
        // per batch, adds stop at 1.4x average cost), so idle
        // cash works a second set of already-proven mints:
        // reserve 12-65 SOL, 40+ trades, 25+ buyers, strong
        // decayed flow, up 60%+ over 200 slots, bought on a
        // pullback. Capped target, banked at 1.3x, promoted to
        // the seed ladder at 1.6x. Reentry allowed: a mint the
        // momentum lane already harvested can be worked again
        // once it re-proves flow, which is where the fills and
        // mint count of the entries above the cutoff come from.
        p.deployLane > 0 &&
        equity >= p.deployEquityMin &&
        committedDeploy < p.deployMaxCommitted &&
        reserve >= p.deployRMin && reserve <= p.deployRMax &&
        t.tradeCount >= p.deployTrades &&
        t.buyers.size >= p.deployBuyers &&
        flow >= p.deployFlow &&
        ret200 >= p.deployRet200 &&
        slot - t.bornSlot <= p.deployAge &&
        t.peakPx > 0 &&
        price <= t.peakPx * p.deployDipMax &&
        price >= t.peakPx * p.deployDipMin &&
        slot - t.exitedAt > 100
      ) {
        candidates.push({ mint, score: -1.7 + qual(flow, reserve), lane: 5 });
      } else if (
        roundTripped.size + committed.size < p.guardTarget &&
        committed.size < p.guardSlots &&
        !(p.creatorSkipDud > 0 && dudCreator) &&
        !t.heldBefore &&
        reserve >= p.guardRMin && reserve <= p.breadthRMax &&
        t.tradeCount >= p.guardTrades &&
        t.buyers.size >= p.guardBuyers &&
        flow >= p.guardFlow &&
        slot - t.bornSlot <= p.breadthAge
      ) {
        candidates.push({ mint, score: -2 + qual(flow, reserve), lane: 3 });
      } else if (
        snipTripped.size + committed.size < p.snipTarget &&
        equity >= p.snipEquityMin &&
        committed.size < p.snipMaxCommitted &&
        !t.heldBefore &&
        reserve >= p.snipRMin && reserve <= p.snipRMax &&
        t.tradeCount >= p.snipTrades &&
        t.buyers.size >= p.snipBuyers &&
        flow >= p.snipFlow &&
        slot - t.bornSlot <= p.snipAge
      ) {
        candidates.push({ mint, score: -3 + qual(flow, reserve), lane: 4 });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    for (const cand of candidates) {
      if (committed.size >= p.maxPositions) break;
      if (free <= equity * p.cashReserveFrac) break;
      const lane = cand.lane;
      const want =
        lane === 4 ? Math.max(0.03, p.snipCapFrac * equity)
        : lane === 3 ? Math.max(0.05, p.guardCapFrac * equity)
        : lane === 5 ? Math.max(0.05, p.deployCapFrac * equity)
        : lane === 2 ? Math.max(0.05, p.breadthFrac * equity)
        : Math.max(p.seedFloor, effSeedFrac * brake * equity);
      queueBuy(cand.mint, want, lane);
    }

    return orders;
  };
}
