// Scales: pictures of balances over a few shapes. Exactly one lightest-to-heaviest order fits them all.

export const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'cross'];

// Every way to give n shapes different whole weights from 1 to max.
const universes = new Map();
export function universe(n, max) {
  const key = n + ':' + max;
  if (universes.has(key)) return universes.get(key);
  const out = [];
  const cur = [];
  const used = new Array(max + 1).fill(false);
  const go = () => {
    if (cur.length === n) { out.push([...cur]); return; }
    for (let v = 1; v <= max; v++) {
      if (used[v]) continue;
      used[v] = true; cur.push(v); go(); cur.pop(); used[v] = false;
    }
  };
  go();
  universes.set(key, out);
  return out;
}

const weigh = (side, w) => side.reduce((s, i) => s + w[i], 0);
const relation = (pic, w) => Math.sign(weigh(pic.left, w) - weigh(pic.right, w)); // 1 = left is heavier
export const fits = (pic, w) => relation(pic, w) === pic.rel;
export const orderOf = (w) => w.map((_, i) => i).sort((a, b) => w[a] - w[b]);

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const reduce = (row) => { const g = row.reduce(gcd, 0); return g > 1 ? row.map((v) => v / g) : row; };
const isZero = (row) => row.every((v) => v === 0);

// Is there any real g with eq . g = 0 for every equality and row . g > 0 for every inequality?
// Equalities are substituted away, then Fourier-Motzkin elimination removes the remaining variables.
function feasible(eqs, ins, vars) {
  const live = new Set(Array.from({ length: vars }, (_, i) => i));
  eqs = [...eqs];
  while (eqs.length) {
    const e = eqs.pop();
    const v = e.findIndex((x) => x !== 0);
    if (v < 0) continue;
    const a = Math.abs(e[v]);
    const sub = (row) => (row[v] ? reduce(row.map((x, i) => x * a - row[v] * Math.sign(e[v]) * e[i])) : row);
    eqs = eqs.map(sub);
    ins = ins.map(sub);
    live.delete(v);
  }
  if (ins.some(isZero)) return false;
  for (const v of live) {
    const pos = ins.filter((r) => r[v] > 0), neg = ins.filter((r) => r[v] < 0);
    const next = new Map(ins.filter((r) => r[v] === 0).map((r) => [r.join(), r]));
    for (const p of pos) for (const q of neg) {
      const row = reduce(p.map((x, i) => x * -q[v] + q[i] * p[v]));
      if (isZero(row)) return false;
      next.set(row.join(), row);
    }
    ins = [...next.values()];
  }
  return true;
}

const permutations = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));

// Every lightest-to-heaviest order that some set of positive, different weights can satisfy.
// Weights are written as gaps: the k-th lightest shape weighs g0 + ... + gk, with every gap above zero.
export function possibleOrders(pics, n) {
  const out = [];
  for (const order of permutations(Array.from({ length: n }, (_, i) => i))) {
    const coef = [];
    order.forEach((shape, k) => { coef[shape] = Array.from({ length: n }, (_, i) => (i <= k ? 1 : 0)); });
    const side = (xs) => xs.reduce((sum, s) => sum.map((v, i) => v + coef[s][i]), new Array(n).fill(0));
    const eqs = [], ins = Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, i) => (i === k ? 1 : 0)));
    for (const p of pics) {
      const l = side(p.left), r = side(p.right);
      const diff = l.map((v, i) => v - r[i]);
      if (p.rel === 0) eqs.push(diff);
      else ins.push(p.rel > 0 ? diff : diff.map((v) => -v));
    }
    if (feasible(eqs, ins, n)) out.push(order);
  }
  return out;
}

const COUNT = [4, 4, 5];
const MAX_SINGLES = [2, 1, 1];
const SIZE = { 4: [3, 5], 5: [4, 6] };
export const UNIVERSE_MAX = { 4: 16, 5: 12 };

export function makeScales(r, tier) {
  const n = COUNT[tier];
  const max = UNIVERSE_MAX[n];
  const all = universe(n, max);

  const sides = [];
  for (let i = 0; i < n; i++) sides.push([i]);
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) sides.push([i, j]);

  for (let attempt = 0; attempt < 300; attempt++) {
    const weights = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n);
    const pool = [];
    for (let a = 0; a < sides.length; a++) for (let b = a + 1; b < sides.length; b++) {
      if (sides[a].some((i) => sides[b].includes(i))) continue;
      // Two of one shape against two of another says no more than one against one.
      if (sides[a].length === 2 && sides[b].length === 2 && sides[a][0] === sides[a][1] && sides[b][0] === sides[b][1]) continue;
      const [left, right] = r() < 0.5 ? [sides[a], sides[b]] : [sides[b], sides[a]];
      const pic = { left, right, single: left.length === 1 && right.length === 1 };
      pic.rel = relation(pic, weights);
      pic.weight = (pic.rel === 0 ? 4 : 1) * (pic.single ? [3, 1, 0.5][tier] : 1);
      pool.push(pic);
    }

    let left = all;
    let pics = [];
    let singles = 0;
    const settled = () => { const k = orderOf(left[0]).join(''); return left.every((w) => orderOf(w).join('') === k); };
    for (let tries = 0; !settled() && tries < 200 && pics.length < 8; tries++) {
      const open = pool.filter((p) => !pics.includes(p) && !(p.single && singles >= MAX_SINGLES[tier]));
      if (!open.length) break;
      let roll = r() * open.reduce((s, p) => s + p.weight, 0);
      const pic = open.find((p) => (roll -= p.weight) < 0) || open[open.length - 1];
      const kept = left.filter((w) => fits(pic, w));
      if (kept.length > left.length * 0.85) continue;
      left = kept;
      pics.push(pic);
      if (pic.single) singles++;
    }
    // The whole-number search above only picks pictures. This exact test decides.
    if (!settled() || possibleOrders(pics, n).length !== 1) continue;

    for (const p of r.shuffle(pics)) {
      const rest = pics.filter((x) => x !== p);
      if (rest.length && possibleOrders(rest, n).length === 1) pics = rest;
    }
    const [lo, hi] = SIZE[n];
    if (pics.length < lo || pics.length > hi) continue;
    if (tier > 0 && pics.every((p) => p.single)) continue;
    return {
      n,
      pictures: r.shuffle(pics).map(({ left, right, rel }) => ({ left, right, rel })),
      order: orderOf(weights),
    };
  }
  throw new Error('Scales: no puzzle found');
}
