export type CashFlow = { date: string; amount: number };

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const MIN_SPAN_MS = 24 * 60 * 60 * 1000;

function npv(rate: number, flows: Array<{ time: number; amount: number }>) {
  const first = flows[0].time;
  return flows.reduce((s, f) => {
    const years = (f.time - first) / MS_PER_YEAR;
    const base = 1 + rate;
    if (base <= 0) return Number.NaN;
    const factor = Math.pow(base, years);
    if (factor === Number.POSITIVE_INFINITY && years > 0 && base > 1) {
      return s;
    }
    if (!Number.isFinite(factor) || factor === 0) {
      return years > 0 && base < 1 ? Number.POSITIVE_INFINITY * Math.sign(f.amount) : Number.NaN;
    }
    return s + f.amount / factor;
  }, 0);
}

export function xirr(flows: CashFlow[]) {
  const valid = flows
    .map((f) => ({ time: new Date(f.date).getTime(), amount: f.amount }))
    .filter((f) => Number.isFinite(f.time) && Number.isFinite(f.amount) && f.amount !== 0)
    .sort((a, b) => a.time - b.time);

  if (valid.length < 2) return null;
  const hasPositive = valid.some((f) => f.amount > 0);
  const hasNegative = valid.some((f) => f.amount < 0);
  if (!hasPositive || !hasNegative) return null;
  // Same-day / sub-24h intervals produce extreme annualized extrapolation distortion
  if (valid[valid.length - 1].time - valid[0].time < MIN_SPAN_MS) return null;

  // Non-conventional cash flows can have multiple roots. Search in log(1+r)
  // space and return no single rate when distinct roots are found.
  let signChanges = 0;
  for (let i = 1; i < valid.length; i++) {
    if (Math.sign(valid[i].amount) !== Math.sign(valid[i - 1].amount)) signChanges++;
  }
  if (signChanges > 1) {
    const roots: number[] = [];
    let left = Math.expm1(-12);
    let fLeft = npv(left, valid);
    for (let i = 1; i <= 256; i++) {
      const right = Math.expm1(-12 + (32 * i) / 256);
      const fRight = npv(right, valid);
      if (Number.isFinite(fLeft) && Number.isFinite(fRight) && (fLeft === 0 || fRight === 0 || Math.sign(fLeft) !== Math.sign(fRight))) {
        let a = left, b = right, fa = fLeft;
        for (let j = 0; j < 100 && b - a > 1e-12; j++) {
          const mid = (a + b) / 2;
          const fm = npv(mid, valid);
          if (!Number.isFinite(fm)) break;
          if (Math.abs(fm) < 1e-9) { a = b = mid; break; }
          if (Math.sign(fm) === Math.sign(fa)) { a = mid; fa = fm; } else b = mid;
        }
        const root = (a + b) / 2;
        if (!roots.some(r => Math.abs(r - root) < 1e-7)) roots.push(root);
        if (roots.length > 1) return null;
      }
      left = right;
      fLeft = fRight;
    }
    return roots.length === 1 ? roots[0] : null;
  }

  const lowCandidates = [-0.9999, -0.99, -0.95, -0.9, -0.5];
  let low = -0.9999;
  let fLow = npv(low, valid);
  for (const candidate of lowCandidates) {
    const val = npv(candidate, valid);
    if (Number.isFinite(val)) {
      low = candidate;
      fLow = val;
      break;
    }
  }

  let high = 10;
  let fHigh = npv(high, valid);

  let bracketSteps = 0;
  while (Number.isFinite(fLow) && Number.isFinite(fHigh) && fLow * fHigh > 0 && high < 1e9 && bracketSteps < 30) {
    high *= 2;
    fHigh = npv(high, valid);
    bracketSteps += 1;
  }
  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh) || fLow * fHigh > 0) return null;

  for (let i = 0; i < 120; i++) {
    const mid = (low + high) / 2;
    const value = npv(mid, valid);
    if (!Number.isFinite(value)) return null;
    if (Math.abs(value) < 0.000001 || high - low < 1e-12) return mid;
    if ((value > 0) === (fLow > 0)) {
      low = mid;
      fLow = value;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}
