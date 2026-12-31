import { h, plural } from '../dom.js';
import { makeFalsify } from '../gen/falsify.js';

const MAX_TESTS = 8;

export const make = (r, tier, index) => makeFalsify(r, tier, index);
// tests: [a, b, c, accepted, note]. phase: 'test' -> 'exam' -> 'done'. answers: true means "accepts".
// puzzle: which rule and exam this progress belongs to.
export const fresh = (puzzle) => ({ puzzle: puzzle.id, tests: [], phase: 'test', answers: [null, null, null, null, null], score: null, done: false });
export const status = (s) => (s.done ? `Exam ${s.score}/5` : s.tests.length || s.phase === 'exam' ? 'In progress' : null);

function shareText(s, label) {
  const marks = s.tests.map((t) => (t[3] ? '✓' : '✗')).join('');
  return `Falsify ${label}\nExam ${s.score}/5 ${s.results.map((ok) => (ok ? '🟩' : '🟥')).join('')}\n${plural(s.tests.length, 'test')}${marks ? ': ' + marks : ''}`;
}

const numbers = (triple) => h('span', { class: 'nums' }, triple.map((n) => h('span', { class: 'num' }, n)));

export function mount(el, ctx) {
  const { puzzle, state: s } = ctx;
  // Progress saved before the rules changed belongs to a different puzzle: start this one clean.
  if (s.puzzle !== puzzle.id) {
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, fresh(puzzle));
    ctx.save();
  }

  function runTest(e) {
    e.preventDefault();
    const values = ['a', 'b', 'c'].map((k) => el.querySelector('#falsify-' + k).value.trim());
    const triple = values.map(Number);
    if (values.some((v) => v === '') || triple.some((n) => !Number.isInteger(n) || n < 0 || n > 99)) {
      // Set the text in place: a full redraw would wipe what the player typed.
      el.querySelector('.msg').textContent = 'Enter three whole numbers from 0 to 99.';
      return;
    }
    s.tests.push([...triple, puzzle.test(...triple), el.querySelector('#falsify-note').value.trim()]);
    ctx.save();
    render();
    el.querySelector('#falsify-a')?.focus();
  }

  function handIn() {
    s.results = puzzle.exam.map((q, i) => s.answers[i] === q.accepts);
    s.score = s.results.filter(Boolean).length;
    s.phase = 'done';
    s.done = true;
    ctx.save();
    render();
  }

  function render() {
    const left = MAX_TESTS - s.tests.length;
    const ledger = h('ol', { class: 'ledger', 'aria-label': 'Triples tested so far' },
      h('li', { class: 'triple yes' }, numbers(puzzle.seed), h('span', { class: 'mark' }, '✓ accepted'), h('span', { class: 'note' }, 'given to start you off')),
      s.tests.map((t, i) => h('li', { class: 'triple ' + (t[3] ? 'yes' : 'no') }, numbers(t.slice(0, 3)), h('span', { class: 'mark' }, t[3] ? '✓ accepted' : '✗ rejected'),
        // The note stays editable until the exam is handed in, so the player can add what the result told them.
        s.phase === 'done'
          ? (t[4] ? h('span', { class: 'note' }, t[4]) : null)
          : h('input', { class: 'note-in', value: t[4] || '', maxlength: 80, autocomplete: 'off', placeholder: 'Add a note', 'aria-label': `Note for test ${i + 1}`, oninput: (e) => { t[4] = e.target.value; ctx.save(); } }))));
    const parts = [ledger];

    if (s.phase === 'test') {
      parts.push(
        h('form', { class: 'row', onsubmit: runTest },
          ['a', 'b', 'c'].map((k, i) => h('input', { id: 'falsify-' + k, class: 'num-in', inputmode: 'numeric', autocomplete: 'off', maxlength: 2, 'aria-label': ['First', 'Second', 'Third'][i] + ' number', disabled: left === 0 })),
          h('input', { id: 'falsify-note', class: 'note-in', maxlength: 80, autocomplete: 'off', placeholder: 'Note: what are you testing?', 'aria-label': 'Note for this test, optional', disabled: left === 0 }),
          h('button', { class: 'btn primary', type: 'submit', disabled: left === 0 }, 'Test this triple'),
          h('span', { class: 'small muted' }, left ? `${plural(left, 'test')} left` : 'No tests left')),
        h('p', { class: 'msg bad', role: 'status' }),
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', onclick: () => { s.phase = 'exam'; ctx.save(); render(); } }, 'Start the exam'),
          h('span', { class: 'small muted' }, 'Testing stops once the exam starts.')));
    } else {
      const done = s.phase === 'done';
      parts.push(
        h('p', null, done ? 'Your exam, marked.' : 'Does the rule accept each of these?'),
        h('ol', { class: 'ledger' }, puzzle.exam.map((q, i) => {
          if (done) {
            return h('li', { class: 'triple ' + (s.results[i] ? 'yes' : 'no') }, numbers(q.triple),
              h('span', { class: 'mark' }, s.results[i] ? '✓ right' : '✗ wrong'),
              h('span', { class: 'note' }, q.accepts ? 'the rule accepts it' : 'the rule rejects it'));
          }
          const choice = (value, text) => h('button', { class: 'btn', type: 'button', 'aria-pressed': String(s.answers[i] === value), onclick: () => { s.answers[i] = value; ctx.save(); render(); } }, text);
          return h('li', { class: 'triple' }, numbers(q.triple), h('span', { class: 'choices' }, choice(true, 'Accepts'), choice(false, 'Rejects')));
        })));
      if (!done) {
        parts.push(h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', disabled: s.answers.includes(null), onclick: handIn }, 'Hand in answers')));
      } else {
        parts.push(
          h('p', { class: 'rule-reveal' }, 'The rule: ' + puzzle.ruleText),
          ctx.result(`${s.score} of 5 on the exam`, `You ran ${plural(s.tests.length, 'test')}, and ${s.tests.filter((t) => !t[3]).length} of them came back rejected.`, shareText(s, ctx.label)));
      }
    }
    el.replaceChildren(...parts);
  }
  render();
}
