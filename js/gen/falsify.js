import { rng } from '../rng.js';

const rule = (id, tier, text, seeds, test, make) => ({ id, tier, text, seeds, test, make });

// Every rule is about three whole numbers from 0 to 99.
// A starting triple should fit the rule without giving it away: 2 4 6 fits most of these,
// and the tempting reading of it ("even", "going up") is wrong.
export const RULES = [
  rule('up1', 0, 'The second number is larger than the first.', [[2, 4, 6], [3, 8, 1]], (a, b) => b > a),
  rule('firsteven', 0, 'The first number is even.', [[2, 4, 6], [4, 7, 1]], (a) => a % 2 === 0),
  rule('lastodd', 0, 'The last number is odd.', [[1, 3, 5], [6, 2, 9]], (a, b, c) => c % 2 === 1),
  rule('lastmax', 0, 'The last number is larger than both of the others.', [[2, 4, 6], [5, 1, 9]], (a, b, c) => c > a && c > b),
  rule('firstmin', 0, 'The first number is smaller than both of the others.', [[2, 4, 6], [1, 9, 5]], (a, b, c) => a < b && a < c),
  rule('midmax', 0, 'The second number is larger than both of the others.', [[2, 9, 4], [1, 7, 3]], (a, b, c) => b > a && b > c),
  rule('add', 0, 'The third number is the first two added together.', [[2, 4, 6], [3, 5, 8]], (a, b, c) => a + b === c,
    (r) => { const a = r.int(20), b = r.int(20); return [a, b, a + b]; }),
  rule('steps', 0, 'The second number is exactly halfway between the other two.', [[2, 4, 6], [10, 20, 30]], (a, b, c) => b - a === c - b,
    (r) => { const b = 10 + r.int(40), d = r.int(21) - 10; return [b - d, b, b + d]; }),
  rule('mono', 0, 'Each number is larger than the one before, or each is smaller than the one before.', [[2, 4, 6], [1, 5, 9]], (a, b, c) => (a < b && b < c) || (a > b && b > c)),

  rule('sumeven', 1, 'The three numbers add up to an even number.', [[2, 4, 6], [1, 3, 8]], (a, b, c) => (a + b + c) % 2 === 0),
  rule('distinct', 1, 'No number appears twice.', [[2, 4, 6], [5, 1, 9]], (a, b, c) => a !== b && b !== c && a !== c),
  rule('anyeven', 1, 'At least one number is even.', [[2, 4, 6], [3, 4, 5]], (a, b, c) => a % 2 === 0 || b % 2 === 0 || c % 2 === 0),
  rule('sum3', 1, 'The three numbers add up to a multiple of 3.', [[2, 4, 6], [1, 2, 3]], (a, b, c) => (a + b + c) % 3 === 0),
  rule('nondesc', 1, 'No number is smaller than the one before it.', [[2, 4, 6], [1, 3, 5]], (a, b, c) => a <= b && b <= c),
  rule('sum30', 1, 'The three numbers add up to less than 30.', [[2, 4, 6], [10, 5, 8]], (a, b, c) => a + b + c < 30),
  rule('anysum', 1, 'One of the numbers is the other two added together.', [[2, 4, 6], [9, 4, 5]], (a, b, c) => a + b === c || a + c === b || b + c === a,
    (r) => { const a = r.int(20), b = r.int(20); return r.shuffle([a, b, a + b]); }),
  rule('firstlast', 1, 'The first number is smaller than the last.', [[2, 4, 6], [3, 1, 8]], (a, b, c) => a < c),
  rule('maxeven', 1, 'The largest number is even.', [[2, 4, 6], [3, 8, 5]], (a, b, c) => Math.max(a, b, c) % 2 === 0),

  rule('ends', 2, 'The first and last numbers are both even or both odd.', [[2, 4, 6], [3, 8, 5]], (a, b, c) => a % 2 === c % 2),
  rule('range', 2, 'The largest and smallest numbers are less than 10 apart.', [[2, 4, 6], [11, 15, 13]], (a, b, c) => Math.max(a, b, c) - Math.min(a, b, c) < 10,
    (r) => { const a = r.int(80); return [a + r.int(10), a + r.int(10), a + r.int(10)]; }),
  rule('digit', 2, 'All three numbers end in the same digit.', [[5, 15, 45], [20, 10, 30]], (a, b, c) => a % 10 === b % 10 && b % 10 === c % 10,
    (r) => { const d = r.int(10); return [d + 10 * r.int(10), d + 10 * r.int(10), d + 10 * r.int(10)]; }),
  rule('oneodd', 2, 'Exactly one of the numbers is odd.', [[2, 5, 8], [4, 6, 9]], (a, b, c) => (a % 2) + (b % 2) + (c % 2) === 1),
  rule('gap2', 2, 'Each number is at least 2 more than the one before.', [[2, 4, 6], [1, 5, 9]], (a, b, c) => b >= a + 2 && c >= b + 2),
  rule('big', 2, 'The largest number is more than the other two added together.', [[1, 2, 6], [3, 10, 4]], (a, b, c) => 2 * Math.max(a, b, c) > a + b + c),
  rule('tri', 2, 'The first two numbers add up to more than the third.', [[3, 4, 6], [5, 9, 2]], (a, b, c) => a + b > c),
  rule('nonadj', 2, 'No two of the numbers are exactly 1 apart.', [[2, 4, 6], [9, 3, 6]], (a, b, c) => Math.abs(a - b) !== 1 && Math.abs(b - c) !== 1 && Math.abs(a - c) !== 1),
  rule('double', 2, 'The second number is at least twice the first.', [[2, 4, 6], [3, 8, 1]], (a, b) => b >= 2 * a),
  rule('notmid', 2, 'The second number is smaller than at least one of the others.', [[2, 4, 6], [7, 1, 4]], (a, b, c) => b < a || b < c),
  rule('minodd', 2, 'The smallest number is odd.', [[1, 3, 5], [7, 3, 8]], (a, b, c) => Math.min(a, b, c) % 2 === 1),
  rule('closer', 2, 'The first two numbers are closer together than the last two.', [[1, 3, 9], [6, 4, 10]], (a, b, c) => Math.abs(a - b) < Math.abs(b - c)),

  // Tier null: the first thing a player guesses, so no longer set as the day's rule.
  // They stay here as look-alikes that the exam has to tell apart from the real rule.
  rule('asc', null, 'Each number is larger than the one before.', [[2, 4, 6]], (a, b, c) => a < b && b < c),
  rule('desc', null, 'Each number is smaller than the one before.', [[9, 6, 3]], (a, b, c) => a > b && b > c),
  rule('even', null, 'All three numbers are even.', [[2, 4, 6]], (a, b, c) => a % 2 === 0 && b % 2 === 0 && c % 2 === 0),
  rule('odd', null, 'All three numbers are odd.', [[1, 3, 5]], (a, b, c) => a % 2 === 1 && b % 2 === 1 && c % 2 === 1),
  rule('small', null, 'All three numbers are less than 10.', [[2, 4, 6]], (a, b, c) => a < 10 && b < 10 && c < 10),
  rule('mult3', null, 'All three numbers are multiples of 3.', [[3, 6, 9]], (a, b, c) => a % 3 === 0 && b % 3 === 0 && c % 3 === 0),
  rule('mult5', null, 'All three numbers are multiples of 5.', [[5, 15, 45]], (a, b, c) => a % 5 === 0 && b % 5 === 0 && c % 5 === 0),
  rule('pair', null, 'At least two of the numbers are the same.', [[6, 6, 2]], (a, b, c) => a === b || b === c || a === c),
  rule('up2', null, 'Each number is exactly 2 more than the one before.', [[2, 4, 6]], (a, b, c) => b === a + 2 && c === b + 2),
];

// Triples that separate the common wrong guesses from each other.
const PROBES = [
  [1, 2, 3], [3, 2, 1], [5, 5, 5], [1, 3, 5], [6, 4, 2], [10, 20, 30], [2, 4, 7], [4, 2, 6], [2, 6, 4],
  [7, 3, 5], [1, 1, 2], [0, 0, 0], [9, 9, 8], [12, 22, 32], [3, 6, 9], [8, 4, 2], [5, 7, 6], [1, 10, 99],
  [20, 10, 30], [2, 2, 4], [4, 8, 12], [11, 13, 15], [6, 6, 7], [30, 20, 10], [0, 5, 10], [7, 8, 15],
  [40, 41, 42], [3, 4, 8], [8, 8, 8], [2, 3, 4], [50, 60, 70], [9, 1, 5],
];

const randomTriple = (r) => [0, 1, 2].map(() => (r() < 0.7 ? r.int(13) : r.int(100)));

// index: which rule of the tier's fixed order to use. Leave it out for a random rule (practice).
export function makeFalsify(r, tier, index = null) {
  const pool = RULES.filter((x) => x.tier === tier);
  const chosen = index == null ? r.pick(pool) : rng(1000 + tier).shuffle(pool)[index % pool.length];
  const seed = r.pick(chosen.seeds);
  const key = (t) => t.join(',');

  // Look-alikes: other rules the starting triple also fits. A player who settles on one of them
  // should lose marks, so each exam question is picked for how many look-alikes it catches out.
  const alikes = RULES.filter((x) => x !== chosen && x.test(...seed));

  const triples = r.shuffle(PROBES);
  if (chosen.make) for (let i = 0; i < 6; i++) triples.splice(r.int(triples.length), 0, chosen.make(r));
  for (let i = 0; i < 400; i++) triples.push(randomTriple(r));

  const candidates = [], seen = new Set([key(seed)]);
  for (const triple of triples) {
    if (seen.has(key(triple))) continue;
    seen.add(key(triple));
    const accepts = chosen.test(...triple);
    candidates.push({ triple, accepts, catches: alikes.filter((x) => x.test(...triple) !== accepts) });
  }

  // Greedy pick: each question is the one that catches the most look-alikes not caught yet.
  // noise loosens the greedy order for another attempt when one pass leaves a look-alike uncaught.
  const pick = (nYes, noise) => {
    const want = { true: nYes, false: 5 - nYes };
    const left = [...candidates], caught = new Set(), exam = [];
    while (exam.length < 5) {
      let best = null, bestScore = -1;
      for (const c of left) {
        if (!want[c.accepts]) continue;
        const score = c.catches.filter((x) => !caught.has(x)).length + c.catches.length / 100 + noise * r();
        if (score > bestScore) { best = c; bestScore = score; }
      }
      if (!best) break;
      left.splice(left.indexOf(best), 1);
      want[best.accepts]--;
      best.catches.forEach((x) => caught.add(x));
      exam.push({ triple: best.triple, accepts: best.accepts });
    }
    return { exam, missed: alikes.length - caught.size };
  };
  const nYes = 2 + r.int(2);
  let { exam, missed } = pick(nYes, 0);
  for (let i = 1; missed && i <= 40; i++) {
    const again = pick(i % 2 ? 5 - nYes : nYes, 1 + i / 8);
    if (again.exam.length === 5 && again.missed < missed) ({ exam, missed } = again);
  }
  // id changes whenever the rule or its exam does, so progress saved for an older puzzle is not reused.
  const id = chosen.id + ':' + exam.map((q) => q.triple.join(' ')).join('|');
  return { id, ruleId: chosen.id, ruleText: chosen.text, seed, exam: r.shuffle(exam), test: chosen.test };
}
