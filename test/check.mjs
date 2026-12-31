// Generates every game for many days and checks each puzzle against an independent solver.
// Run: node test/check.mjs [days]

import { rng, hashSeed, tierOf, tierIndex } from '../js/rng.js';
import { makeFalsify, RULES } from '../js/gen/falsify.js';
import { makeNine, countGrids, passesToSolve, brokenClues } from '../js/gen/nine.js';
import { makePour } from '../js/gen/pour.js';
import { makeScales, universe, fits, orderOf, possibleOrders } from '../js/gen/scales.js';

const DAYS = Number(process.argv[2] || 365);
const fails = [];
const fail = (game, day, msg) => fails.push(`${game} day ${day}: ${msg}`);
const seedFor = (game, day) => rng(hashSeed(`${game}:${day}`));
const time = {};
const timed = (game, fn) => { const t = performance.now(); const out = fn(); const ms = performance.now() - t; time[game] = Math.max(time[game] || 0, ms); return out; };

// Controls: each checker must reject a puzzle that is known to be bad.
{
  const loose = [{ test: () => true }];
  if (countGrids(loose) !== 2) throw new Error('control failed: Nine checker accepted a clue set with many answers');
  if (passesToSolve(loose) !== 0) throw new Error('control failed: no-guess solver claimed to solve a puzzle with no real clues');
  const pics = [{ left: [0], right: [1], rel: -1 }];
  if (ordersIn(pics, 3, 9).size < 2) throw new Error('control failed: Scales checker saw one order where several fit');
  // circle < square alone leaves the triangle free: three orders. Adding square < triangle leaves one.
  if (possibleOrders(pics, 3).length !== 3) throw new Error('control failed: exact Scales solver miscounted an open puzzle');
  if (possibleOrders([...pics, { left: [1], right: [2], rel: -1 }], 3).length !== 1) throw new Error('control failed: exact Scales solver miscounted a chain');
  // Two circles balance a square, and the square is lighter than a circle: impossible.
  if (possibleOrders([{ left: [0, 0], right: [1], rel: 0 }, { left: [1], right: [0], rel: -1 }], 2).length !== 0) throw new Error('control failed: exact Scales solver accepted a contradiction');
  if (bfsBest([8, 5, 3], 4) !== 6) throw new Error('control failed: Pour solver disagrees with the known answer of 6');
}

function ordersIn(pics, n, max) {
  const orders = new Set();
  for (const w of universe(n, max)) if (pics.every((p) => fits(p, w))) orders.add(orderOf(w).join(''));
  return orders;
}

// A second breadth-first search, written apart from the generator's.
function bfsBest(caps, target) {
  let frontier = [[caps[0], 0, 0]];
  const seen = new Set([frontier[0].join()]);
  for (let d = 0; frontier.length; d++) {
    if (frontier.some((s) => s.includes(target))) return d;
    const next = [];
    for (const s of frontier) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (i === j) continue;
      const m = Math.min(s[i], caps[j] - s[j]);
      if (!m) continue;
      const t = [...s]; t[i] -= m; t[j] += m;
      if (!seen.has(t.join())) { seen.add(t.join()); next.push(t); }
    }
    frontier = next;
  }
  return -1;
}

// Rules other than the real one that fit the starting triple and would score 5 out of 5 on the exam.
function passingLookalikes(ruleId, seed, exam) {
  return RULES.filter((x) => x.id !== ruleId && x.test(...seed) && exam.every((q) => x.test(...q.triple) === q.accepts));
}
// Control: five triples that go up in even steps cannot tell "going up" from "all even", and the check must say so.
{
  const lazy = [[4, 6, 8], [10, 20, 30], [0, 2, 4], [6, 8, 10], [3, 2, 1]].map((triple) => ({ triple, accepts: triple[0] < triple[1] }));
  if (!passingLookalikes('asc', [2, 4, 6], lazy).some((x) => x.id === 'even')) throw new Error('control failed: the look-alike check passed a lazy Falsify exam');
}

const usedRules = new Set();
const clueCounts = {}, picCounts = {}, pourBest = {};
for (let day = 1; day <= DAYS; day++) {
  const tier = tierOf(day);

  const f = timed('falsify', () => makeFalsify(seedFor('falsify', day), tier, tierIndex(day)));
  usedRules.add(f.ruleId);
  const yes = f.exam.filter((q) => q.accepts).length;
  if (f.exam.length !== 5) fail('falsify', day, `exam has ${f.exam.length} questions`);
  if (yes < 2 || yes > 3) fail('falsify', day, `exam has ${yes} accepted triples`);
  if (!f.test(...f.seed)) fail('falsify', day, 'the given triple does not pass the rule');
  if (new Set(f.exam.map((q) => q.triple.join())).size !== 5) fail('falsify', day, 'exam repeats a triple');
  if (f.exam.some((q) => q.triple.join() === f.seed.join())) fail('falsify', day, 'exam contains the given triple');
  if (f.exam.some((q) => q.triple.some((v) => !Number.isInteger(v) || v < 0 || v > 99))) fail('falsify', day, 'exam number out of range');
  // A player who settles on a look-alike rule (another rule the starting triple fits) must lose a mark.
  for (const x of passingLookalikes(f.ruleId, f.seed, f.exam)) fail('falsify', day, `the exam cannot tell the rule from "${x.text}"`);

  const n9 = timed('nine', () => makeNine(seedFor('nine', day), tier));
  if (countGrids(n9.tests, 3) !== 1) fail('nine', day, 'clues do not leave exactly one grid');
  if ([...n9.solution].sort().join('') !== '123456789') fail('nine', day, 'solution is not 1-9');
  for (const c of n9.tests) if (countGrids(n9.tests.filter((x) => x !== c)) === 1) fail('nine', day, `clue is not needed: ${c.text}`);
  if (!passesToSolve(n9.tests)) fail('nine', day, 'cannot be solved one clue at a time');
  if (brokenClues(n9.tests, n9.solution).length) fail('nine', day, 'the solution breaks one of its own clues');
  const wrong = [...n9.solution]; [wrong[0], wrong[8]] = [wrong[8], wrong[0]];
  if (!brokenClues(n9.tests, wrong).length) fail('nine', day, 'a wrong grid breaks no clue');
  (clueCounts[tier] ||= []).push(n9.clues.length);

  const p = timed('pour', () => makePour(seedFor('pour', day), tier));
  const best = bfsBest(p.caps, p.target);
  if (best !== p.best) fail('pour', day, `stated best ${p.best}, solver found ${best}`);
  (pourBest[tier] ||= []).push(p.best);

  const s = timed('scales', () => makeScales(seedFor('scales', day), tier));
  // Wider weight range than the generator used, to catch orders it could not see.
  const orders = ordersIn(s.pictures, s.n, s.n === 4 ? 24 : 16);
  if (orders.size !== 1) fail('scales', day, `${orders.size} orders fit the pictures`);
  else if (!orders.has(s.order.join(''))) fail('scales', day, 'stated order does not fit');
  (picCounts[tier] ||= []).push(s.pictures.length);
}

const range = (xs) => `${Math.min(...xs)}-${Math.max(...xs)}`;
console.log(`days checked: ${DAYS}`);
const daily = RULES.filter((x) => x.tier != null);
console.log(`falsify rules used: ${usedRules.size} of ${daily.length}`);
if (DAYS >= 60 && usedRules.size !== daily.length) fails.push('falsify: some daily rules are never used');
for (const t of [0, 1, 2]) console.log(`tier ${t}: nine clues ${range(clueCounts[t])}, pour best ${range(pourBest[t])}, scales pictures ${range(picCounts[t])}`);
console.log('slowest generation (ms):', Object.fromEntries(Object.entries(time).map(([k, v]) => [k, Math.round(v)])));
console.log(fails.length ? `FAILURES: ${fails.length}\n` + fails.slice(0, 20).join('\n') : 'all puzzles passed');

if (process.argv[3] === 'show') {
  const shapes = '●■▲◆✚';
  for (const day of [1, 3, 5]) {
    const tier = tierOf(day);
    const f = makeFalsify(seedFor('falsify', day), tier, tierIndex(day));
    const n9 = makeNine(seedFor('nine', day), tier);
    const p = makePour(seedFor('pour', day), tier);
    const s = makeScales(seedFor('scales', day), tier);
    console.log(`\n--- day ${day}, tier ${tier}`);
    console.log('falsify:', f.ruleText, 'given', f.seed.join(' '), '| exam', f.exam.map((q) => q.triple.join(' ') + (q.accepts ? ' yes' : ' no')).join('; '));
    console.log('nine:', n9.solution.join(''), '\n  ' + n9.clues.join('\n  '));
    console.log('pour:', p);
    console.log('scales:', s.pictures.map((x) => x.left.map((i) => shapes[i]).join('') + ' ' + '<=>'[x.rel + 1] + ' ' + x.right.map((i) => shapes[i]).join('')).join('   '), '| order', s.order.map((i) => shapes[i]).join(' '));
  }
}
process.exit(fails.length ? 1 : 0);
