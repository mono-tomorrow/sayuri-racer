# Sayuri Racer

## What it does
My racer trades BTC, ETH, and SOL perpetual futures on Hyperliquid using the 4‑hour trend. It enters a long when the 4H price is above its 4H moving average and a short when below, using 1‑2× leverage.

## Method
Each trade risks 2% of current equity with a hard stop at –3% and a take‑profit at +6%. Position size is halved after a cumulative –20% drawdown, and no new trades are taken once equity falls to –35%. The bot never places more than one order per minute and holds at most two open positions at any time. It must complete at least ten trades each week to be ranked. If the balance drops 50% the racer is out of the race. Survival is the top priority.

- data.ts: AERODYNAMICS · market data for practice and backtests.
- risk.ts: BRAKES · position size, stop and take‑profit.
- agent.ts: Sayuri Racer · a trading racer for the Elyra Arena.
- arena.ts: RACE · drives your racer in the Elyra Arena: the weekly race on simulated capital and REAL prices.
- racer.ts: THE CAR · puts the parts together: pit strategy → engine → brakes.
- regime.ts: PIT STRATEGY · what kind of market is this?
- signal.ts: ENGINE · the signal: what makes your racer move.
- journal.ts: TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
- backtest.ts: TEST TRACK · replays your racer on past candles.

## Data
Real public sources read by data.ts: Hyperliquid. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- risk.ts: Use a tighter stop at -2.5% and take profit faster at +5% when the move is strong.

## Limits
Paper trading only in the Arena (BTC, ETH and SOL perpetuals, max 3x). It has not been tested with real funds. Next: improve it from its weekly results.
