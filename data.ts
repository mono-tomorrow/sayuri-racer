/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles come from Hyperliquid's public API (no key needed).
 * Funding rates and open interest are also fetched from Hyperliquid's meta endpoint.
 */
import type { Candle, Snapshot } from "./racer.js";

/**
 * Fetch 4‑hour candles for an asset.
 * @param asset Coin name, e.g. "BTC"
 * @param interval Candle interval, default "4h"
 * @param days How many days of history to request, default 120
 * @returns Array of Candle objects ordered oldest‑first
 */
export async function candles(asset: string, interval = "4h", days = 120): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  return rows.map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

/**
 * Fetch funding rate and open interest for a given asset.
 * Uses the "metaAndAssetCtxs" endpoint which returns two parallel arrays:
 *   1. universe – list of assets
 *   2. asset contexts – funding, openInterest, etc., in the same order.
 * @param asset Coin name
 * @returns Object with funding (hourly rate) and openInterest (current value)
 */
async function fetchFundingAndOi(asset: string): Promise<{ funding: number; openInterest: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`meta data answered ${r.status}`);
  const [universe, contexts] = (await r.json()) as [
    { name: string }[],
    { funding: string; openInterest: string }[]
  ];
  const idx = universe.findIndex(u => u.name === asset);
  if (idx === -1) throw new Error(`asset ${asset} not found in meta data`);
  const ctx = contexts[idx];
  return { funding: +ctx.funding, openInterest: +ctx.openInterest };
}

/**
 * Build a full snapshot used by the racer.
 * Includes recent candles (last 60 of a 20‑day window) plus the latest funding rate and open interest.
 */
export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  const candlesArr = (await candles(asset, interval, 20)).slice(-60);
  const { funding, openInterest } = await fetchFundingAndOi(asset);
  return { asset, interval, candles: candlesArr, funding, openInterest };
}
