import { T, parseISO, toISO, dayNum, addMonths, round2 } from './util.js';

/* What the numbers mean over time. Everything here is worked out from the entries themselves:
   nothing is estimated beyond "each payment is made on its date". */

const monthOf = iso => iso.slice(0, 7);
export const monthEnd = key => { const [y, m] = key.split('-').map(Number); return toISO(new Date(y, m, 0)); };
export const shiftMonth = (key, n) => { const [y, m] = key.split('-').map(Number); return toISO(new Date(y, m - 1 + n, 1)).slice(0, 7); };
export const thisMonth = () => monthOf(T);

/**
 * h = { nextDue, roundDate, ev } from the app.
 * Every payment still to come on one entry, up to `until` (ISO date): [{ date, amount }].
 */
export function dues(it, until, h){
  const out = [], end = dayNum(until);
  if(it.kind === 'chit'){
    for(let r = it.roundsDone + 1; r <= it.members; r++){ const date = r === it.roundsDone + 1 ? h.nextDue(it) : h.roundDate(it, r); if(dayNum(date) > end) break; out.push({ date, amount:it.installment }); }
    return out;
  }
  let date = it.due, left = it.ongoing ? Infinity : it.tenureLeft;
  while(left > 0 && dayNum(date) <= end){ out.push({ date, amount:it.amount }); date = addMonths(date, h.ev(it), it.anchorDay); left--; }
  return out;
}

/** Last payment date, or null for ongoing bills. */
export function endDate(it, h){
  if(it.kind === 'chit') return h.roundDate(it, it.members);
  return it.ongoing || !it.tenureLeft ? null : addMonths(it.due, (it.tenureLeft - 1) * h.ev(it), it.anchorDay);
}

/** What counts as debt: fixed-tenure EMIs, and chits whose pot has been taken. */
const isDebt = it => it.kind === 'chit' ? !!it.taken : !it.ongoing;

/**
 * Debt left after each month until it reaches zero, thinned to at most `max` steps.
 * [{ key:'2026-12', left }] — the first is today, the last is the month it hits zero.
 */
export function debtPath(items, h, max = 13){
  const debts = items.filter(isDebt); if(!debts.length) return [];
  const last = debts.map(it => endDate(it, h)).filter(Boolean).sort().pop(); if(!last) return [];
  const all = debts.flatMap(it => dues(it, last, h)), total = all.reduce((t, d) => t + d.amount, 0); if(!(total > 0)) return [];
  const months = []; for(let k = thisMonth(); k <= monthOf(last) && months.length < 600; k = shiftMonth(k, 1)) months.push(k);
  const after = k => { const e = dayNum(monthEnd(k)); return round2(all.reduce((t, d) => t + (dayNum(d.date) > e ? d.amount : 0), 0)); };
  const n = Math.min(max - 1, months.length), out = [{ key:null, left:round2(total) }];
  for(let i = 1; i <= n; i++){ const key = months[Math.round(i * months.length / n) - 1]; out.push({ key, left:after(key) }); }
  return out;
}

/** This month in money: already paid, and what is still due (late ones included). */
export function monthSummary(items, h, key = thisMonth()){
  const end = monthEnd(key); let paid = 0, left = 0, count = 0;
  for(const it of items){
    for(const x of it.history || []) if(!x.opening && x.date && monthOf(x.date) === key) paid += it.kind === 'chit' ? x.paid : x.amount;
    if(it.status === 'active') for(const d of dues(it, end, h)){ left += d.amount; count++; }
  }
  return { paid:round2(paid), left:round2(left), count };
}

/** Months before and after this one: what was paid, what is planned. */
export function monthByMonth(items, h, before = 5, ahead = 6){
  const now = thisMonth(), out = [];
  for(let i = -before; i <= ahead; i++){
    const key = shiftMonth(now, i);
    if(i < 0) out.push({ key, kind:'past', value:monthSummary(items.map(it => ({ ...it, status:'x' })), h, key).paid });
    else if(i === 0){ const m = monthSummary(items, h, key); out.push({ key, kind:'now', value:round2(m.paid + m.left) }); }
    else { const from = dayNum(key + '-01'), end = monthEnd(key); let v = 0;
      for(const it of items) if(it.status === 'active') for(const d of dues(it, end, h)) if(dayNum(d.date) >= from) v += d.amount;
      out.push({ key, kind:'next', value:round2(v) }); }
  }
  // months before the first recorded payment say nothing: leave them out
  while(out.length && out[0].kind === 'past' && !out[0].value) out.shift();
  return out;
}

/** Entries with an end, soonest first, with how far along they are. */
export function endings(items, h){
  return items.map(it => ({ it, end:endDate(it, h) })).filter(x => x.end).sort((a, b) => dayNum(a.end) - dayNum(b.end))
    .map(x => ({ ...x, togo: x.it.kind === 'chit' ? x.it.members - x.it.roundsDone : x.it.tenureLeft,
      pct: x.it.kind === 'chit' ? Math.round(x.it.roundsDone / x.it.members * 100) : Math.round((x.it.tenureTotal - x.it.tenureLeft) / x.it.tenureTotal * 100),
      frees: x.it.kind === 'chit' ? x.it.installment / x.it.interval : x.it.amount / h.ev(x.it) }));
}

/** The next `n` days from today, each with what falls on it. `list` = [{ id, date, amount }] */
export function nextDays(list, n = 14){
  const by = new Map(); for(const x of list){ if(!by.has(x.date)) by.set(x.date, []); by.get(x.date).push(x); }
  return Array.from({ length:n }, (_, i) => { const d = parseISO(T); d.setDate(d.getDate() + i); const date = toISO(d); return { date, i, items:by.get(date) || [] }; });
}

/** ₹12.5k, ₹1.2L, ₹2.4Cr — for places where a full amount would not fit. */
export function fmtCompact(n){
  const v = Math.abs(n), f = (x, u) => { const r = x >= 100 ? Math.round(x) : Math.round(x * 10) / 10; return `₹${r}${u}`; };
  return v >= 1e7 ? f(v / 1e7, 'Cr') : v >= 1e5 ? f(v / 1e5, 'L') : v >= 1000 ? f(v / 1000, 'k') : `₹${Math.round(v)}`;
}
