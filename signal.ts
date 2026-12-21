/*
 * ENGINE · the signal: what makes your racer move.
 * Implements the described 4‑hour trend strategy.
 * A long bias is generated when the latest close is above the 4‑hour simple moving average (SMA).
 * A short bias is generated when the latest close is below the SMA.
 * If the price is exactly on the SMA we stay flat.
 * The regime (bullish, bearish, neutral) is added to the reason for transparency.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/** simple moving average of an array of numbers */
const sma = (arr: number[], period: number): number => {
  if (arr.length < period) throw new Error(`Not enough data for SMA${period}`);
  const slice = arr.slice(-period);
  const sum = slice.reduce((a, b) => a + b, 0);
  return sum / period;
};

/**
 * Generate a trading signal based on the 4‑hour trend.
 * @param snap   Market snapshot containing candles.
 * @param regime Current market regime (e.g., "bull", "bear", "neutral").
 * @returns Signal with bias, strength and a human‑readable reason.
 */
export function signal(snap: Snapshot, regime: Regime): Signal {
  const closes = snap.candles.map(c => c.c);
  // Use a 20‑period SMA as the trend indicator (roughly 3‑4 days of 4h candles).
  const period = 20;
  const avg = sma(closes, period);
  const last = closes[closes.length - 1];

  if (last > avg) {
    return {
      bias: "long",
      strength: 1,
      reason: `Price ${last.toFixed(2)} > SMA${period} ${avg.toFixed(2)} – regime ${regime}.`
    };
  }
  if (last < avg) {
    return {
      bias: "short",
      strength: 1,
      reason: `Price ${last.toFixed(2)} < SMA${period} ${avg.toFixed(2)} – regime ${regime}.`
    };
  }
  return {
    bias: "flat",
    strength: 0,
    reason: `Price ${last.toFixed(2)} equals SMA${period} – no clear trend (${regime}).`
  };
}
