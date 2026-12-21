/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The file stores two kinds of entries in journal.jsonl:
 *   1. A decision line when the racer decides (action, size, stop, take, reason, asset, price, timestamp).
 *   2. An outcome line when the next snapshot for the same asset arrives. It contains the
 *      profit/loss percentage (pnlPct) compared to the entry price and the time elapsed.
 *
 * The implementation keeps a tiny pending file (pending.json) that holds the last decision
 * for each asset. When record() is called we first check if a pending decision exists for the
 * current asset. If it does, we compute the outcome using the new price, write an outcome
 * entry, and then replace the pending entry with the new decision.
 *
 * This approach works without a database and survives process restarts because the pending
 * file is written to disk after each call.
 */
import { appendFile, readFile, writeFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

const JOURNAL = "journal.jsonl";
const PENDING = "pending.json";

/**
 * Load pending decisions from disk. Returns an object keyed by asset.
 */
async function loadPending(): Promise<Record<string, any>> {
  try {
    const data = await readFile(PENDING, "utf-8");
    return JSON.parse(data);
  } catch {
    return {};
  }
}

/**
 * Save pending decisions to disk.
 */
async function savePending(pending: Record<string, any>) {
  await writeFile(PENDING, JSON.stringify(pending), "utf-8");
}

/**
 * Record a decision and, if a previous decision for the same asset exists, also record its outcome.
 * @param snap The market snapshot used for the decision.
 * @param d    The decision produced by the racer.
 */
export async function record(snap: Snapshot, d: Decision) {
  const price = snap.candles[snap.candles.length - 1]?.c ?? null;
  const timestamp = new Date().toISOString();

  // Load any pending decision for this asset.
  const pending = await loadPending();
  const prev = pending[snap.asset];

  // If there is a previous decision, compute its outcome.
  if (prev && prev.price != null && price != null) {
    const priceDiff = price - prev.price;
    const pnlPct = (priceDiff / prev.price) * 100 * (prev.action === "long" ? 1 : -1);
    const elapsedMs = new Date(timestamp).getTime() - new Date(prev.timestamp).getTime();
    const outcomeEntry = {
      at: timestamp,
      asset: snap.asset,
      type: "outcome",
      action: prev.action,
      entryPrice: prev.price,
      exitPrice: price,
      pnlPct: Number(pnlPct.toFixed(2)),
      elapsedSec: Math.round(elapsedMs / 1000),
    };
    await appendFile(JOURNAL, JSON.stringify(outcomeEntry) + "\n");
  }

  // Write the new decision entry.
  const decisionEntry = {
    at: timestamp,
    asset: snap.asset,
    type: "decision",
    price,
    ...d,
  };
  await appendFile(JOURNAL, JSON.stringify(decisionEntry) + "\n");

  // Store this decision as pending for the next round.
  pending[snap.asset] = {
    action: d.action,
    price,
    timestamp,
  };
  await savePending(pending);
}
