import { rng, hashSeed, tierOf, tierIndex } from './rng.js';
import { h } from './dom.js';
import { art, logo } from './art.js';
import * as falsify from './ui/falsify.js';
import * as nine from './ui/nine.js';
import * as pour from './ui/pour.js';
import * as scales from './ui/scales.js';

// tag: the game in one line, for the home page. how: the rules, shown above the puzzle.
const GAMES = [
  { id: 'falsify', name: 'Falsify', mod: falsify, tag: 'Work out the secret rule.', how: 'A secret rule accepts some triples of numbers and rejects others. Test triples of your own, then sit a five-question exam.' },
  { id: 'nine', name: 'Nine', mod: nine, tag: 'Fit 1 to 9 into the grid.', how: 'Place the digits 1 to 9 in the grid, each once. Every clue is true, and only one grid fits them all. Adjacent means next to each other across or down, not diagonally.' },
  { id: 'pour', name: 'Pour', mod: pour, tag: 'Measure it out with three jugs.', how: 'Pour water between three jugs until one of them holds exactly the amount asked for.' },
  { id: 'scales', name: 'Scales', mod: scales, tag: 'Line the shapes up by weight.', how: 'No two shapes weigh the same. Read the balances, then line the shapes up from lightest to heaviest.' },
];

// Puzzle No. 1 is Monday 28 December 2026, in the player's own time zone.
const EPOCH = new Date(2026, 11, 28);
function today() {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return { day: Math.round((date - EPOCH) / 864e5) + 1, date };
}

// Saved progress lives in this browser only. The page still works when storage is unavailable.
const KEY = 'four-a-day:v1';
let store = {};
try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* keep playing from memory */ } };
const saved = (game, day) => store[game]?.[day];

function streak(game, day) {
  let n = 0;
  for (let d = saved(game, day)?.done ? day : day - 1; saved(game, d)?.done; d--) n++;
  return n;
}

const app = document.getElementById('app');
let leave = [];

function home() {
  const { day, date } = today();
  app.removeAttribute('data-game');
  app.replaceChildren(
    h('header', { class: 'masthead' },
      h('h1', null, h('span', { html: logo }), 'Four a day'),
      h('p', { class: 'muted small' }, `No. ${day}, ${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`)),
    h('p', { class: 'intro' }, 'Four small logic puzzles. New ones arrive at midnight, gentle on Monday and harder by the weekend.'),
    h('ul', { class: 'games' }, GAMES.map((g) => {
      const state = saved(g.id, day);
      const status = (state && g.mod.status(state)) || 'Play';
      const run = streak(g.id, day);
      return h('li', { class: 'game-card', 'data-game': g.id },
        h('a', { href: '#' + g.id },
          h('span', { class: 'game-art', html: art[g.id] }),
          h('span', { class: 'game-name' }, g.name),
          h('span', { class: 'game-tag' }, g.tag),
          h('span', { class: 'game-status' + (state?.done ? ' done' : '') }, state?.done ? '\u2713 ' : '', status),
          run > 1 ? h('span', { class: 'game-run' }, `${run} days in a row`) : null));
    })),
    h('p', { class: 'foot' }, 'Your progress is kept in this browser only.'),
  );
}

function game(g, practice) {
  const { day, date } = today();
  const tier = practice ? Math.floor(Math.random() * 3) : tierOf(day);
  const seed = practice ? (Math.random() * 2 ** 32) >>> 0 : hashSeed(`${g.id}:${day}`);
  const puzzle = g.mod.make(rng(seed), tier, practice ? null : tierIndex(day));
  const state = (!practice && saved(g.id, day)) || g.mod.fresh(puzzle);
  const label = practice ? 'Practice' : `No. ${day}`;

  const ctx = {
    puzzle, state, practice, label,
    save() {
      if (practice) return;
      (store[g.id] ||= {})[day] = state;
      persist();
    },
    onLeave(fn) { leave.push(fn); },
    // The panel shown once a puzzle is finished: what happened, a result to copy, and where to go next.
    result(headline, detail, shareText) {
      const box = h('textarea', { class: 'share-box', readonly: true, hidden: true, 'aria-label': 'Your result' }, shareText);
      const copied = h('span', { class: 'small muted', role: 'status' });
      const copy = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(shareText); copied.textContent = 'Copied'; }
        catch { box.hidden = false; box.select(); copied.textContent = 'Select the text below and copy it.'; }
      } }, 'Copy result');
      return h('section', { class: 'result' },
        h('h2', null, headline),
        detail ? h('p', null, detail) : null,
        h('div', { class: 'row' }, copy,
          practice
            ? h('button', { class: 'btn', type: 'button', onclick: route }, 'Another practice puzzle')
            : h('a', { class: 'btn', href: `#${g.id}-practice` }, 'Play a practice puzzle'),
          copied),
        box,
        practice ? null : h('p', { class: 'small muted' }, 'The next puzzle arrives at midnight.'));
    },
  };

  const play = h('div', { class: 'play' });
  app.setAttribute('data-game', g.id);
  app.replaceChildren(
    h('a', { class: 'back', href: '#home' }, 'All four puzzles'),
    h('header', { class: 'game-head' },
      h('span', { class: 'game-art', html: art[g.id] }),
      h('div', null,
        h('h1', null, g.name),
        h('p', { class: 'game-meta' }, practice ? 'Practice puzzle, not saved' : `${label}, ${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`))),
    h('p', { class: 'game-how' }, g.how),
    play,
  );
  g.mod.mount(play, ctx);
}

function route() {
  leave.forEach((fn) => fn());
  leave = [];
  const name = location.hash.slice(1);
  const practice = name.endsWith('-practice');
  const g = GAMES.find((x) => x.id === (practice ? name.slice(0, -9) : name));
  if (g) game(g, practice); else home();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
