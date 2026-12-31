// Seeded random numbers, so every player gets the same puzzle on the same day.

export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (arr) => arr[next.int(arr.length)];
  next.shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = next.int(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return next;
}

// Day 1 is Monday 28 December 2026, so a day's weekday is day % 7 (0 = Sunday).
export const weekdayOf = (day) => ((day % 7) + 7) % 7;

// 0 = gentle (Mon, Tue), 1 = medium (Wed, Thu), 2 = hard (Fri, Sat, Sun).
export const tierOf = (day) => [2, 0, 0, 1, 1, 2, 2][weekdayOf(day)];

// How many earlier days shared this day's tier. Falsify uses it to walk its rule list without repeats.
export function tierIndex(day) {
  const tier = tierOf(day);
  let n = 0;
  for (let d = 1; d < day; d++) if (tierOf(d) === tier) n++;
  return n;
}
