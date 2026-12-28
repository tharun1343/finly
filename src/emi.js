import { round2 } from './util.js';

/* What each payment of an EMI costs. Most EMIs are the same every time and only have `amount`.
   Two optional extras exist only on entries that were set up with them:
     amounts: [15000, 10000, 8000]   one figure per EMI, for EMIs that change (null = paid before Finly knew it)
     procFee: 199                    a one-time fee, charged together with the first EMI */
export const paidCount = it => it.ongoing ? 0 : it.tenureTotal - it.tenureLeft;
const baseAt = (it, n) => it.amounts?.[n - 1] ?? it.amount;
/** The n-th EMI (1 = first), with the processing fee if it is the first. */
export const amountAt = (it, n) => round2(baseAt(it, n) + (n === 1 && !it.ongoing ? it.procFee || 0 : 0));
/** What has to be paid next. */
export const nextAmount = it => it.ongoing ? it.amount : amountAt(it, paidCount(it) + 1);
/** The same without the one-time fee: what this costs you as a monthly commitment. */
export const usualAmount = (it, ahead = 0) => it.ongoing ? it.amount : baseAt(it, Math.min(paidCount(it) + 1 + ahead, it.tenureTotal));
/** The fee, while the first EMI is still to come. */
export const feeDue = it => !it.ongoing && it.tenureLeft > 0 && paidCount(it) === 0 ? it.procFee || 0 : 0;
/** Everything still to pay. */
export function leftAmount(it){
  if(it.ongoing) return 0;
  if(!it.amounts) return round2(it.amount * it.tenureLeft + feeDue(it));
  let t = 0; for(let n = paidCount(it) + 1; n <= it.tenureTotal; n++) t += amountAt(it, n); return round2(t);
}
