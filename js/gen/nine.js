// Nine: place 1-9 in a 3x3 grid from clues that are all true and leave exactly one answer.
// Cells are numbered 0-8, left to right, top to bottom.

const N = 362880;
let G = null; // G[p * 9 + cell] = digit in that cell, for permutation p
let P = null; // P[p * 9 + digit - 1] = cell holding that digit

function buildTable() {
  if (G) return;
  // One spare row after the last permutation holds a grid typed by the player (see brokenClues).
  G = new Uint8Array((N + 1) * 9);
  P = new Uint8Array((N + 1) * 9);
  const a = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const c = new Array(9).fill(0);
  let n = 0;
  const emit = () => {
    const o = n * 9;
    for (let i = 0; i < 9; i++) { G[o + i] = a[i]; P[o + a[i] - 1] = i; }
    n++;
  };
  emit();
  let i = 1;
  while (i < 9) {
    if (c[i] < i) {
      const k = i % 2 ? c[i] : 0;
      [a[k], a[i]] = [a[i], a[k]];
      emit();
      c[i]++;
      i = 1;
    } else { c[i] = 0; i++; }
  }
}

const ROWS = ['top row', 'middle row', 'bottom row'];
const COLS = ['left column', 'middle column', 'right column'];
const CELLS = ['top-left corner', 'top-middle cell', 'top-right corner', 'middle-left cell', 'centre',
  'middle-right cell', 'bottom-left corner', 'bottom-middle cell', 'bottom-right corner'];
const CORNERS = [0, 2, 6, 8];
const row = (cell) => (cell / 3) | 0;
const col = (cell) => cell % 3;
const touching = (x, y) => Math.abs(row(x) - row(y)) + Math.abs(col(x) - col(y)) === 1;

// Every clue of every kind that is true of this solution. test(o) checks the permutation at offset o.
function trueClues(sol) {
  const pos = [];
  sol.forEach((d, cell) => { pos[d] = cell; });
  const out = [];
  const add = (kind, text, test) => out.push({ kind, text, test });

  for (let cell = 0; cell < 9; cell++) {
    const d = sol[cell];
    add('cell', `The ${CELLS[cell]} is ${d}.`, (o) => G[o + cell] === d);
  }
  for (let d = 1; d <= 9; d++) {
    const p = pos[d], r = row(p), c = col(p);
    add('line', `${d} is in the ${ROWS[r]}.`, (o) => row(P[o + d - 1]) === r);
    add('line', `${d} is in the ${COLS[c]}.`, (o) => col(P[o + d - 1]) === c);
    if (CORNERS.includes(p)) add('spot', `${d} is in a corner.`, (o) => { const q = P[o + d - 1]; return q !== 4 && q % 2 === 0; });
    else if (p !== 4) add('spot', `${d} is in the middle of a side.`, (o) => P[o + d - 1] % 2 === 1);
  }
  for (let r = 0; r < 3; r++) {
    const s = sol[3 * r] + sol[3 * r + 1] + sol[3 * r + 2];
    add('sum', `The ${ROWS[r]} adds up to ${s}.`, (o) => G[o + 3 * r] + G[o + 3 * r + 1] + G[o + 3 * r + 2] === s);
    const t = sol[r] + sol[r + 3] + sol[r + 6];
    add('sum', `The ${COLS[r]} adds up to ${t}.`, (o) => G[o + r] + G[o + r + 3] + G[o + r + 6] === t);
  }
  const cs = sol[0] + sol[2] + sol[6] + sol[8];
  add('sum', `The four corners add up to ${cs}.`, (o) => G[o] + G[o + 2] + G[o + 6] + G[o + 8] === cs);

  for (let x = 1; x <= 9; x++) for (let y = 1; y <= 9; y++) {
    if (x === y) continue;
    const px = pos[x], py = pos[y];
    if (px + 3 === py) add('next', `${x} is directly above ${y}.`, (o) => P[o + x - 1] + 3 === P[o + y - 1]);
    if (col(px) < 2 && px + 1 === py) add('next', `${x} is directly left of ${y}.`, (o) => { const q = P[o + x - 1]; return q % 3 < 2 && q + 1 === P[o + y - 1]; });
    if (row(px) < row(py)) add('higher', `${x} is in a higher row than ${y}.`, (o) => row(P[o + x - 1]) < row(P[o + y - 1]));
    if (x < y) {
      if (touching(px, py)) add('touch', `${x} and ${y} are adjacent.`, (o) => touching(P[o + x - 1], P[o + y - 1]));
      else add('apart', `${x} and ${y} are not adjacent.`, (o) => !touching(P[o + x - 1], P[o + y - 1]));
      if (row(px) === row(py)) add('same', `${x} and ${y} are in the same row.`, (o) => row(P[o + x - 1]) === row(P[o + y - 1]));
      if (col(px) === col(py)) add('same', `${x} and ${y} are in the same column.`, (o) => col(P[o + x - 1]) === col(P[o + y - 1]));
    }
  }
  const lines = [
    ...ROWS.map((name, r) => ({ name, cells: [3 * r, 3 * r + 1, 3 * r + 2], along: 'from left to right' })),
    ...COLS.map((name, c) => ({ name, cells: [c, c + 3, c + 6], along: 'from top to bottom' })),
  ];
  for (const { name, cells: [i, j, k], along } of lines) {
    const [a, b, c] = [sol[i], sol[j], sol[k]];
    if (a % 2 && b % 2 && c % 2) add('parity', `The ${name} is all odd.`, (o) => (G[o + i] & G[o + j] & G[o + k] & 1) === 1);
    if (!(a % 2) && !(b % 2) && !(c % 2)) add('parity', `The ${name} is all even.`, (o) => ((G[o + i] | G[o + j] | G[o + k]) & 1) === 0);
    if (a < b && b < c) add('order', `The ${name} increases ${along}.`, (o) => G[o + i] < G[o + j] && G[o + j] < G[o + k]);
    if (a > b && b > c) add('order', `The ${name} decreases ${along}.`, (o) => G[o + i] > G[o + j] && G[o + j] > G[o + k]);
  }
  const odd = sol[4] % 2;
  add('centre', `The centre is ${odd ? 'odd' : 'even'}.`, (o) => G[o + 4] % 2 === odd);
  return out;
}

// How likely each kind of clue is, by tier, and how many of a kind one puzzle may hold.
const WEIGHT = {
  cell: [2, 1, 0], line: [3, 2, 1], spot: [2, 2, 1], sum: [2, 3, 3], next: [2, 3, 3], touch: [1, 2, 3],
  apart: [0, 1, 2], parity: [2, 2, 2], same: [1, 2, 2], order: [1, 2, 2], higher: [0, 1, 2], centre: [1, 1, 1],
};
const maxOfKind = (kind, tier) => (kind === 'cell' ? [2, 1, 0][tier] : kind === 'centre' ? 1 : 2);
const SIZE = [[4, 6], [4, 6], [4, 6]];

// Number of grids that satisfy every clue, counting no further than limit.
export function countGrids(clues, limit = 2) {
  buildTable();
  let n = 0;
  outer: for (let o = 0; o < N * 9; o += 9) {
    for (const c of clues) if (!c.test(o)) continue outer;
    if (++n >= limit) break;
  }
  return n;
}

// Can the grid be finished by taking one clue at a time, never guessing?
// Each cell keeps a set of digits still possible. A clue removes a digit from a cell when no grid
// that fits that clue and the current sets has the digit there. Repeat until nothing changes.
// Returns the number of passes over the clues it took, or 0 if the sets never narrow to one grid.
export function passesToSolve(clues) {
  buildTable();
  const lists = clues.map((c) => {
    const xs = [];
    for (let o = 0; o < N * 9; o += 9) if (c.test(o)) xs.push(o);
    return xs;
  });
  const cand = new Array(9).fill(511);
  for (let pass = 1; pass < 50; pass++) {
    let changed = false;
    for (const list of lists) {
      const next = new Array(9).fill(0);
      scan: for (const o of list) {
        for (let i = 0; i < 9; i++) if (!((cand[i] >> (G[o + i] - 1)) & 1)) continue scan;
        for (let i = 0; i < 9; i++) next[i] |= 1 << (G[o + i] - 1);
      }
      for (let i = 0; i < 9; i++) if (next[i] !== cand[i]) { cand[i] = next[i]; changed = true; }
    }
    if (cand.every((m) => m && (m & (m - 1)) === 0)) return pass;
    if (!changed) return 0;
  }
  return 0;
}

// Which clues does this grid (nine digits, each used once) break? Returns their positions.
export function brokenClues(clues, grid) {
  buildTable();
  const o = N * 9;
  grid.forEach((d, cell) => { G[o + cell] = d; P[o + d - 1] = cell; });
  return clues.map((c, i) => (c.test(o) ? -1 : i)).filter((i) => i >= 0);
}

export function makeNine(r, tier) {
  buildTable();
  for (let attempt = 0; attempt < 200; attempt++) {
    const solution = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const byKind = {};
    for (const c of r.shuffle(trueClues(solution))) (byKind[c.kind] ||= []).push(c);

    let left = null; // offsets of the grids still possible; null means all of them
    let count = N;
    let clues = [];
    const used = {};
    for (let tries = 0; count > 1 && tries < 300 && clues.length < 9; tries++) {
      const kinds = Object.keys(byKind).filter((k) => byKind[k].length && WEIGHT[k][tier] > 0 && (used[k] || 0) < maxOfKind(k, tier));
      if (!kinds.length) break;
      let roll = r() * kinds.reduce((s, k) => s + WEIGHT[k][tier], 0);
      const kind = kinds.find((k) => (roll -= WEIGHT[k][tier]) < 0) || kinds[kinds.length - 1];
      const clue = byKind[kind].pop();
      const kept = [];
      if (left) { for (const o of left) if (clue.test(o)) kept.push(o); }
      else for (let o = 0; o < N * 9; o += 9) if (clue.test(o)) kept.push(o);
      // A clue has to rule out a fair share of what is left, or it is filler.
      if (kept.length > count * 0.8 && kept.length > 1) continue;
      left = kept; count = kept.length;
      clues.push(clue);
      used[kind] = (used[kind] || 0) + 1;
    }
    if (count !== 1) continue;

    for (const c of r.shuffle(clues)) {
      const rest = clues.filter((x) => x !== c);
      if (countGrids(rest) === 1) clues = rest;
    }
    const [lo, hi] = SIZE[tier];
    if (clues.length < lo || clues.length > hi) continue;
    // Keep only puzzles a player can finish one clue at a time, with no guessing.
    if (!passesToSolve(clues)) continue;
    clues = r.shuffle(clues);
    return { solution, clues: clues.map((c) => c.text), tests: clues };
  }
  throw new Error('Nine: no puzzle found');
}
