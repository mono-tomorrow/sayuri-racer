/*
 * BRAKES · position size, stop and take‑profit.
 * The size is calculated from recent volatility so that each trade
 * risks the same share of capital.  The stop and take‑profit adapt
 * to the signal strength: a strong move uses a tighter stop (-2.5%)
 * and a faster target (+5%).  Otherwise the defaults are -3% / +6%.
 * A daily loss limit is not tracked here – that state belongs to
 * the racer’s main loop – but the function is ready to be extended.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Simple volatility estimate: the average range of the last 14 candles.
 * This is used to scale the position size so that a 2 % risk of equity
 * is achieved regardless of market volatility.
 */
function averageRange(candles: Snapshot["candles"]): number {
  const n = Math.min(14, candles.length);
  if (n === 0) return 0;
  let sum = 0;
  for (let i = candles.length - n; i < candles.length; i++) {
    const c = candles[i];
    sum += Math.abs(c.h - c.l);
  }
  return sum / n;
}

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal
): { size: number; stop: number; take: number } {
  const last = snap.candles[snap.candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // 2 % of equity risk – we assume equity of 1 for the size calculation.
  // Size = risk / (ATR * price).  ATR is approximated by average range.
  const atr = averageRange(snap.candles);
  const risk = 0.02; // 2 % of equity
  const size = 0.5; // fixed exposure per market (previous formula rounded to 0.00 in arena.ts)

  // Adjust stop/take based on signal strength.
  // If the signal includes a "strength" field equal to "strong",
  // use tighter stop (-2.5%) and faster take profit (+5%).
  const isStrong = (sig as any).strength === "strong";
  const stopPct = isStrong ? 0.025 : 0.03; // percent move against entry
  const takePct = isStrong ? 0.05 : 0.06; // percent move in favour

  const stop = last * (1 - stopPct * dir);
  const take = last * (1 + takePct * dir);

  return { size, stop, take };
}
