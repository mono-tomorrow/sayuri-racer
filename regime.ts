/*
 * PIT STRATEGY · what kind of market is this?
 * The function classifies a 4‑hour candle series into one of three regimes:
 *   - trending: the latest close is far from the short‑term moving average
 *   - volatile: the recent candles have a large high‑low range
 *   - ranging: everything else
 * This is a very simple rule‑based approach that works with the public Hyperliquid data.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/**
 * Simple regime detector.
 * @param snap snapshot containing at least 20 4‑hour candles
 * @returns one of the Regime values
 */
export function regimeOf(snap: Snapshot): Regime {
  const candles = snap.candles;
  if (candles.length < 20) return "unknown"; // not enough data

  // 1. compute 20‑period simple moving average of close prices
  const sum = candles.slice(-20).reduce((acc, c) => acc + c.c, 0);
  const sma = sum / 20;
  const lastClose = candles[candles.length - 1].c;

  // 2. compute recent volatility: average high‑low range over last 10 candles
  const volSum = candles.slice(-10).reduce((acc, c) => acc + (c.h - c.l), 0);
  const avgRange = volSum / 10;
  const priceRangePercent = (avgRange / lastClose) * 100;

  // 3. thresholds (tuned for 4‑hour candles)
  const trendThreshold = 5; // percent difference from SMA
  const volThreshold = 10; // percent of price

  const diffPercent = ((lastClose - sma) / sma) * 100;

  if (Math.abs(diffPercent) > trendThreshold) {
    return "trending";
  }
  if (priceRangePercent > volThreshold) {
    return "volatile";
  }
  return "ranging";
}
