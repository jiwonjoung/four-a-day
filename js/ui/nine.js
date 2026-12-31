import { h, plural } from '../dom.js';
import { makeNine, brokenClues } from '../gen/nine.js';

export const make = (r, tier) => makeNine(r, tier);
// placed[cell] is 0 or the digit the player put there. Nothing is checked until they ask.
// checks counts presses of "Check grid". broken lists the clues the last failed check found broken.
export const fresh = (puzzle) => ({
  placed: new Array(9).fill(0), notes: Array.from({ length: 9 }, () => []),
  struck: puzzle.clues.map(() => false), seconds: 0, checks: 0, broken: [], done: false,
});
const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const outcome = (s) => (s.checks <= 1 ? 'Solved on the first check' : `Solved on check ${s.checks}`);
export const status = (s) => (s.done ? outcome(s) : s.placed.some(Boolean) || s.seconds > 0 ? 'In progress' : null);

const shareText = (s, label) => `Nine ${label}\n${clock(s.seconds)}, ${outcome(s).toLowerCase()} ${'🟥'.repeat(Math.max(0, s.checks - 1))}🟩`;

export function mount(el, ctx) {
  const { puzzle, state: s } = ctx;
  // Progress saved by the first version of this game has no check count.
  s.checks ??= s.done ? 1 : 0;
  s.broken ??= [];
  if (s.struck.length !== puzzle.clues.length) s.struck = puzzle.clues.map(() => false);

  let sel = s.done ? null : Math.max(0, s.placed.findIndex((d) => !d));
  let notesMode = false;
  let message = '';
  let shake = false;
  let tally = null;

  const timer = setInterval(() => {
    if (s.done || document.hidden) return;
    s.seconds++;
    if (tally) tally.textContent = clock(s.seconds);
    if (s.seconds % 5 === 0) ctx.save();
  }, 1000);
  ctx.onLeave(() => { clearInterval(timer); document.removeEventListener('keydown', onKey); ctx.save(); });

  // Any change to the grid makes the last check's verdict stale.
  function edited() { s.broken = []; message = ''; ctx.save(); render(); }

  function press(d) {
    if (s.done || sel == null) return;
    if (notesMode) {
      if (s.placed[sel]) return;
      const n = s.notes[sel];
      s.notes[sel] = n.includes(d) ? n.filter((x) => x !== d) : [...n, d].sort();
      return edited();
    }
    if (s.placed[sel] === d) { s.placed[sel] = 0; return edited(); }
    // A digit can sit in one cell only, so placing it again moves it.
    const old = s.placed.indexOf(d);
    if (old >= 0) s.placed[old] = 0;
    s.placed[sel] = d;
    s.notes[sel] = [];
    const next = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => (sel + k) % 9).find((i) => !s.placed[i]);
    if (next != null) sel = next;
    edited();
  }

  function erase() {
    if (s.done || sel == null) return;
    s.placed[sel] = 0;
    s.notes[sel] = [];
    edited();
  }

  function check() {
    s.checks++;
    s.broken = brokenClues(puzzle.tests, s.placed);
    if (!s.broken.length) { s.done = true; sel = null; message = ''; }
    else { message = `Not yet. ${plural(s.broken.length, 'clue')} ${s.broken.length === 1 ? 'is' : 'are'} broken, marked with ✗.`; shake = true; }
    ctx.save();
    render();
  }

  function onKey(e) {
    if (s.done || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { press(Number(e.key)); e.preventDefault(); return; }
    if (e.key === 'Backspace' || e.key === 'Delete') { erase(); e.preventDefault(); return; }
    if (e.key === 'n' || e.key === 'N') { notesMode = !notesMode; render(); return; }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
    if (!step || sel == null) return;
    const next = sel + step;
    if (next < 0 || next > 8 || (Math.abs(step) === 1 && Math.floor(next / 3) !== Math.floor(sel / 3))) return;
    sel = next;
    e.preventDefault();
    render();
  }
  document.addEventListener('keydown', onKey);

  function render() {
    const full = s.placed.every(Boolean);
    const grid = h('div', { class: 'grid9' + (shake ? ' miss' : ''), role: 'group', 'aria-label': 'The grid' }, s.placed.map((d, i) => {
      const cls = 'cell' + (d ? ' set' : '') + (i === sel ? ' sel' : '');
      const label = `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}, ${d ? d : 'empty'}`;
      const inner = d ? d : s.notes[i].length ? h('span', { class: 'notes' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('span', null, s.notes[i].includes(n) ? n : '\u00a0'))) : '';
      return h('button', { class: cls, type: 'button', 'aria-label': label, disabled: s.done, onclick: () => { sel = i; render(); } }, inner);
    }));
    shake = false;

    const pad = h('div', { class: 'pad' },
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('button', { class: 'btn' + (s.placed.includes(d) ? ' used' : ''), type: 'button', disabled: s.done, 'aria-label': (notesMode ? 'Note ' : 'Place ') + d + (s.placed.includes(d) ? ', already in the grid' : ''), onclick: () => press(d) }, d)),
      h('button', { class: 'btn word', type: 'button', disabled: s.done, onclick: erase }, 'Erase'));
    const actions = h('div', { class: 'row pad-actions' },
      h('button', { class: 'btn', type: 'button', 'aria-pressed': String(notesMode), disabled: s.done, onclick: () => { notesMode = !notesMode; render(); } }, 'Notes'),
      h('button', { class: 'btn primary', type: 'button', disabled: s.done || !full, onclick: check }, 'Check grid'));

    tally = h('span', null, clock(s.seconds));
    const clues = h('ul', { class: 'clues', 'aria-label': 'Clues' }, puzzle.clues.map((text, i) => {
      const broken = s.broken.includes(i);
      return h('li', null, h('button', { class: 'clue' + (s.struck[i] ? ' struck' : '') + (broken ? ' broken' : ''), type: 'button', 'aria-pressed': String(s.struck[i]), onclick: () => { s.struck[i] = !s.struck[i]; ctx.save(); render(); } }, broken ? '✗ ' : '', text));
    }));

    const parts = [
      h('div', { class: 'nine-board' },
        h('div', null, grid, pad, actions, h('p', { class: 'msg bad', role: 'status' }, message)),
        h('div', null, clues,
          h('p', { class: 'tally small muted' }, tally, s.checks ? `, ${plural(s.checks, 'check')}` : ''),
          s.done ? null : h('p', { class: 'small muted' }, 'Nothing is checked until you fill the grid and press Check grid. Tap a clue to cross it off.'))),
    ];
    if (s.done) parts.push(ctx.result(outcome(s), `It took ${clock(s.seconds)}.`, shareText(s, ctx.label)));
    el.replaceChildren(...parts);
  }
  render();
}
