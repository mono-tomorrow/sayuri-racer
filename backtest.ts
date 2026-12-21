/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * This version adds realistic trading fees, calculates the worst drawdown
 * and reports win rate, total return and the maximum drawdown.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

const asset = process.argv[2] ?? "BTC";
// 180 days of 4‑hour candles (≈720 candles)
const all = await candles(asset, "4h", 180);

let equity = 1;          // starting capital
let maxEquity = 1;        // peak equity for drawdown calculation
let worstDrawdown = 0;   // lowest equity relative to the peak
let wins = 0;
let trades = 0;

// use a 60‑candle look‑back window (≈10 days) to avoid look‑ahead bias
for (let i = 60; i < all.length - 1; i++) {
  const snap = { asset, interval: "4h", candles: all.slice(i - 60, i + 1) };
  const d = await decide(snap);
  if (d.action === "flat") continue;

  // price move from the close of the current candle to the next
  const priceMove = (all[i + 1].c - all[i].c) / all[i].c;
  const tradeReturn = priceMove * (d.action === "long" ? 1 : -1) * d.size;

  // apply a flat fee of 0.1% of the trade value (both sides of the trade)
  const fee = 0.001 * Math.abs(d.size * all[i].c);
  const netReturn = tradeReturn - fee / equity; // fee expressed as a fraction of equity

  equity *= 1 + netReturn;
  trades++;
  if (tradeReturn > 0) wins++;

  // update peak and worst drawdown
  if (equity > maxEquity) maxEquity = equity;
  const drawdown = (equity - maxEquity) / maxEquity;
  if (drawdown < worstDrawdown) worstDrawdown = drawdown;
}

const winRate = trades ? Math.round((wins / trades) * 100) : 0;
const totalReturn = ((equity - 1) * 100).toFixed(1);
const maxDDPercent = (worstDrawdown * 100).toFixed(1);

console.log(`${asset} · ${trades} trades · win rate ${winRate}% · return ${totalReturn}% · worst drawdown ${maxDDPercent}%`);
