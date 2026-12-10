// Pulls hourly perp funding from Hyperliquid's public API (no key, answers from
// the US) and writes daily averages, annualized, to public/data/funding.json.
// Run with: bun run scripts/fetch-funding.ts

const COINS = ['BTC', 'ETH', 'SOL'];
const DAYS = 120;
const API = 'https://api.hyperliquid.xyz/info';

type Row = { coin: string; fundingRate: string; time: number };

async function history(coin: string, start: number): Promise<Row[]> {
  const out: Row[] = [];
  let from = start;
  for (;;) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'fundingHistory', coin, startTime: from }),
    });
    if (!res.ok) throw new Error(`${coin}: HTTP ${res.status}`);
    const page = (await res.json()) as Row[];
    if (page.length === 0) break;
    out.push(...page);
    const last = page[page.length - 1].time;
    if (page.length < 500 || last <= from) break;
    from = last + 1;
  }
  return out;
}

const day = 86_400_000;
const today = Math.floor(Date.now() / day) * day; // midnight UTC; today is partial, so it is dropped
const start = today - DAYS * day;

const series = [];
for (const coin of COINS) {
  const rows = await history(coin, start);
  const byDay = new Map<number, number[]>();
  for (const r of rows) {
    const d = Math.floor(r.time / day) * day;
    if (d >= today) continue;
    (byDay.get(d) ?? byDay.set(d, []).get(d)!).push(Number(r.fundingRate));
  }
  for (const [d, rates] of [...byDay].sort((a, b) => a[0] - b[0])) {
    if (rates.length < 20) continue; // skip days with missing hours
    const hourly = rates.reduce((a, b) => a + b, 0) / rates.length;
    series.push({ coin, date: new Date(d).toISOString().slice(0, 10), apr: +(hourly * 24 * 365 * 100).toFixed(3) });
  }
}

const out = {
  source: 'Hyperliquid public API, fundingHistory',
  note: 'Daily mean of hourly funding rates, annualized (× 24 × 365). Days in UTC.',
  fetched: new Date().toISOString(),
  rows: series,
};
await Bun.write('public/data/funding.json', JSON.stringify(out));
console.log(`wrote ${series.length} rows`, COINS.map((c) => `${c}:${series.filter((s) => s.coin === c).length}`).join(' '));
