// Northstar Macro: a low-variance diversified basket for MPPM(gamma=10).
//
// The score punishes variance steeply ((gamma/2) * sigma^2) and only pays
// above cash, so this bot holds a modest gross exposure (~31% of equity)
// in liquid index/large-cap names, scaled by a 20-day trend filter per
// symbol: full target weight when the trend is up, half when it is not.
// It rebalances once per run when a position drifts more than 1% of
// equity from target. Prices come from Stooq daily closes (the last close
// is only used for sizing; fills happen at predicted.gg's live paper
// prices). Every race order is tagged mf1.<commit8>.<n> with a counter
// persisted outside the repository.

import { readFileSync, writeFileSync } from 'node:fs';

const BASE = (process.env.PREDICTED_API_URL || 'https://api.predicted.gg').replace(/\/+$/, '');
const API_KEY = process.env.CT_API_KEY;
const COMMIT8 = (process.env.RACE_COMMIT8 || '').toLowerCase();
const SEQ_FILE = process.env.SEQ_FILE || '/home/hatch/.makefun/predicted-seq.json';

// Target weights at full trend; gross 0.31.
const TARGETS = { SPY: 0.12, QQQ: 0.08, AAPL: 0.04, MSFT: 0.04, NVDA: 0.03 };
const DRIFT_BAND = 0.01; // rebalance when off target by >1% of equity
const DRAWDOWN_GUARD = 0.02; // equity 2% under start: halve every target

if (!API_KEY) throw new Error('CT_API_KEY required');
if (!/^[0-9a-f]{8}$/.test(COMMIT8)) throw new Error('RACE_COMMIT8 must be 8 hex chars');

async function api(path, init = {}) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${API_KEY}`,
      ...(init.headers ?? {}),
    },
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${body.slice(0, 300)}`);
  return JSON.parse(body);
}

function nextSeq() {
  let seq = 0;
  try { seq = JSON.parse(readFileSync(SEQ_FILE, 'utf8')).seq || 0; } catch { /* first run */ }
  seq += 1;
  writeFileSync(SEQ_FILE, JSON.stringify({ seq }));
  return seq;
}

// Daily closes from Stooq (free, no key): symbol.us CSV, oldest first.
async function dailyCloses(symbol) {
  const url = `https://stooq.com/q/d/l/?s=${symbol.toLowerCase()}.us&i=d`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`stooq HTTP ${res.status} for ${symbol}`);
  const lines = (await res.text()).trim().split('\n').slice(1);
  return lines.map((l) => Number(l.split(',')[4])).filter((x) => x > 0);
}

function trendScale(closes) {
  if (closes.length < 21) return 0.5;
  const last = closes[closes.length - 1];
  const monthAgo = closes[closes.length - 21];
  return last >= monthAgo ? 1 : 0.5;
}

async function main() {
  const account = await api('/v1/account');
  const equity = Number(account.equity);
  const posList = await api('/v1/positions');
  const positions = new Map((posList.items ?? []).map((p) => [String(p.symbol), Number(p.qty ?? 0)]));
  const startEquity = Number(account.starting_cash ?? equity);
  const guardScale = equity < startEquity * (1 - DRAWDOWN_GUARD) ? 0.5 : 1;
  console.log(`equity ${equity} cash ${account.cash} guard ${guardScale}`);

  for (const [symbol, targetWeight] of Object.entries(TARGETS)) {
    const closes = await dailyCloses(symbol);
    const price = closes[closes.length - 1];
    const scale = trendScale(closes);
    const targetNotional = equity * targetWeight * scale * guardScale;
    const currentNotional = (positions.get(symbol) ?? 0) * price;
    const delta = targetNotional - currentNotional;
    console.log(`${symbol} price ${price} trend ${scale} target $${targetNotional.toFixed(0)} current $${currentNotional.toFixed(0)}`);
    if (Math.abs(delta) < equity * DRIFT_BAND) continue;

    const clientOrderId = `mf1.${COMMIT8}.${nextSeq()}`;
    const order = delta > 0
      ? { client_order_id: clientOrderId, symbol, asset_class: 'stock', side: 'buy', type: 'market', notional: delta.toFixed(2), time_in_force: 'day' }
      : { client_order_id: clientOrderId, symbol, asset_class: 'stock', side: 'sell', type: 'market', qty: Math.min(positions.get(symbol) ?? 0, Math.abs(delta) / price).toFixed(6), time_in_force: 'day' };
    if (order.side === 'sell' && !(Number(order.qty) > 0)) continue;
    const accepted = await api('/v1/orders', { method: 'POST', body: JSON.stringify(order) });
    console.log(`  ${order.side} ${symbol} ${order.notional ?? order.qty} id=${clientOrderId} status=${accepted.order?.status ?? 'accepted'}`);
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });
