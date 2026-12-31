// Three jugs, the largest one full. Find a target amount whose fewest pours fits the day's tier.

export function pourMoves(levels, caps) {
  const out = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === j || !levels[i] || levels[j] === caps[j]) continue;
    const m = Math.min(levels[i], caps[j] - levels[j]);
    const next = [...levels];
    next[i] -= m; next[j] += m;
    out.push({ from: i, to: j, levels: next });
  }
  return out;
}

// Fewest pours needed to get each amount into any jug.
export function fewestPours(caps) {
  const start = [caps[0], 0, 0];
  const dist = new Map([[start.join(), 0]]);
  const best = new Map();
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const s = queue[q], d = dist.get(s.join());
    for (const v of s) if (!best.has(v)) best.set(v, d);
    for (const mv of pourMoves(s, caps)) {
      const k = mv.levels.join();
      if (!dist.has(k)) { dist.set(k, d + 1); queue.push(mv.levels); }
    }
  }
  return best;
}

const RANGE = [[3, 4], [5, 6], [7, 9]];

export function makePour(r, tier) {
  const [lo, hi] = RANGE[tier];
  for (let attempt = 0; attempt < 2000; attempt++) {
    const a = 7 + r.int(8);
    const b = 3 + r.int(a - 3);
    const c = 2 + r.int(b - 2);
    if (b >= a || c >= b) continue;
    const caps = [a, b, c];
    const targets = [...fewestPours(caps)].filter(([v, d]) => v > 0 && d >= lo && d <= hi);
    if (!targets.length) continue;
    const [target, best] = r.pick(targets);
    return { caps, target, best };
  }
  return { caps: [8, 5, 3], target: 4, best: 6 };
}
