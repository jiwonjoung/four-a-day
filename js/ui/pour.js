import { h, plural } from '../dom.js';
import { makePour } from '../gen/pour.js';

export const make = (r, tier) => makePour(r, tier);
// own: the fewest pours this player has solved it in today. It survives "Try again".
export const fresh = (puzzle) => ({ levels: [puzzle.caps[0], 0, 0], history: [], own: null, done: false });
export const status = (s) => (s.own != null ? `Solved in ${plural(s.own, 'pour')}` : s.history.length ? 'In progress' : null);

const shareText = (puzzle, s, label) => `Pour ${label}\n${plural(s.own, 'pour')} (fewest possible: ${puzzle.best})`;

export function mount(el, ctx) {
  const { puzzle, state: s } = ctx;
  const { caps, target, best } = puzzle;
  const unit = Math.min(22, Math.floor(230 / caps[0]));
  let sel = null;
  let message = '';
  // solved: the jugs are showing a finished run, as opposed to a fresh attempt after "Try again".
  let solved = s.done && s.levels.includes(target);

  const jugs = caps.map((cap, i) => {
    const water = h('span', { class: 'water' }, h('span', { class: 'face' }));
    const button = h('button', { class: 'jug', type: 'button', style: `height:${cap * unit}px;--unit:${unit}px`, onclick: () => tap(i) }, water, h('span', { class: 'ticks' }));
    const level = h('span', { class: 'jug-level' });
    return { cap, water, button, level, wrap: h('div', { class: 'jug-wrap' }, button, level, h('span', { class: 'jug-cap' }, `holds ${cap}`)) };
  });
  const goal = h('p', null, `Get exactly ${target} into any jug. The largest jug starts full. It can be done in ${plural(best, 'pour')}.`);
  const count = h('p', { class: 'tally' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const undo = h('button', { class: 'btn', type: 'button', onclick: () => { s.levels = s.history.pop(); sel = null; message = ''; ctx.save(); update(); } }, 'Undo');
  const restart = h('button', { class: 'btn', type: 'button', onclick: reset }, 'Start over');
  const resultSlot = h('div', { class: 'result-slot' });
  el.replaceChildren(goal, h('div', { class: 'jugs' }, jugs.map((j) => j.wrap)), count, msg, h('div', { class: 'row' }, undo, restart), resultSlot);

  function reset() {
    s.levels = [caps[0], 0, 0];
    s.history = [];
    sel = null; message = ''; solved = false;
    ctx.save();
    update();
  }

  function tap(i) {
    if (solved) return;
    message = '';
    if (sel == null) {
      if (s.levels[i] === 0) message = 'That jug is empty. Choose one with water in it.';
      else sel = i;
    } else if (sel === i) {
      sel = null;
    } else if (s.levels[i] === caps[i]) {
      message = 'That jug is already full.';
    } else {
      const amount = Math.min(s.levels[sel], caps[i] - s.levels[i]);
      s.history.push([...s.levels]);
      s.levels[sel] -= amount;
      s.levels[i] += amount;
      sel = null;
      if (s.levels.includes(target)) {
        solved = true;
        s.done = true;
        s.own = s.own == null ? s.history.length : Math.min(s.own, s.history.length);
      }
      ctx.save();
    }
    update();
  }

  function update() {
    jugs.forEach((j, i) => {
      j.water.style.height = `${(s.levels[i] / j.cap) * 100}%`;
      j.level.textContent = s.levels[i];
      j.button.classList.toggle('sel', sel === i);
      j.button.classList.toggle('goal', solved && s.levels[i] === target);
      j.button.disabled = solved;
      j.button.setAttribute('aria-label', `Jug that holds ${j.cap}, now ${s.levels[i]}${sel === i ? ', selected to pour from' : ''}`);
    });
    count.textContent = `${plural(s.history.length, 'pour')} so far`;
    msg.textContent = message || (sel != null ? 'Now choose the jug to pour into.' : solved ? '' : 'Choose a jug to pour from.');
    undo.disabled = solved || !s.history.length;
    restart.disabled = solved || !s.history.length;
    if (solved) {
      const used = s.history.length;
      const headline = used === best ? `${target} measured in ${plural(used, 'pour')}, the fewest possible` : `${target} measured in ${plural(used, 'pour')}`;
      const detail = s.own === best ? null : `The fewest possible is ${best}. Your best today is ${s.own}.`;
      const again = s.own === best ? null : h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: reset }, 'Try again for fewer'));
      resultSlot.replaceChildren(ctx.result(headline, detail, shareText(puzzle, s, ctx.label)), ...(again ? [again] : []));
    } else resultSlot.replaceChildren();
  }
  update();
}
