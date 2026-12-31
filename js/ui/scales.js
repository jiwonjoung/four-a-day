import { h } from '../dom.js';
import { makeScales, SHAPES } from '../gen/scales.js';

export const make = (r, tier) => makeScales(r, tier);
// slots: one entry per place, lightest first. Each holds a shape number, or null while the place is empty.
export const fresh = (puzzle) => ({ slots: Array(puzzle.n).fill(null), tries: 0, done: false });
export const status = (s) => (s.done ? (s.tries === 1 ? 'Solved first try' : `Solved on try ${s.tries}`) : s.tries || s.slots.some((x) => x != null) ? 'In progress' : null);

const shareText = (s, label) => `Scales ${label}\n${s.tries === 1 ? 'Solved first try' : 'Solved on try ' + s.tries} ${'🟥'.repeat(s.tries - 1)}🟩`;

// Where the eyes sit on each shape, as fractions of r: half the gap between them, and how far below centre.
const EYES = { circle: [0.32, -0.05], square: [0.32, -0.05], triangle: [0.27, 0.32], diamond: [0.24, 0], cross: [0.2, 0] };

// One shape as SVG, centred on (cx, cy) and about 2r across.
function shape(i, cx, cy, r) {
  const f = (n) => n.toFixed(1);
  const name = SHAPES[i];
  const body = {
    circle: () => `<circle class="body" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>`,
    square: () => `<rect class="body" x="${f(cx - r * 0.88)}" y="${f(cy - r * 0.88)}" width="${f(r * 1.76)}" height="${f(r * 1.76)}"/>`,
    triangle: () => `<polygon class="body" points="${f(cx)},${f(cy - r)} ${f(cx + r * 1.05)},${f(cy + r * 0.85)} ${f(cx - r * 1.05)},${f(cy + r * 0.85)}"/>`,
    diamond: () => `<polygon class="body" points="${f(cx)},${f(cy - r * 1.1)} ${f(cx + r * 0.8)},${f(cy)} ${f(cx)},${f(cy + r * 1.1)} ${f(cx - r * 0.8)},${f(cy)}"/>`,
    cross: () => `<path class="body" d="M${f(cx - r * 0.33)} ${f(cy - r)}h${f(r * 0.66)}v${f(r * 0.67)}h${f(r * 0.67)}v${f(r * 0.66)}h${f(-r * 0.67)}v${f(r * 0.67)}h${f(-r * 0.66)}v${f(-r * 0.67)}h${f(-r * 0.67)}v${f(-r * 0.66)}h${f(r * 0.67)}z"/>`,
  }[name]();
  const [gap, down] = EYES[name];
  const eye = (side) => `<circle class="eye" cx="${f(cx + side * gap * r)}" cy="${f(cy + down * r)}" r="${f(r * 0.14)}"/>`;
  return `<g class="toy t-${name}">${body}${eye(-1)}${eye(1)}</g>`;
}
const icon = (i) => `<svg viewBox="0 0 30 30" aria-hidden="true">${shape(i, 15, 15, 11)}</svg>`;
const names = (side) => (side.length === 2 && side[0] === side[1] ? `two ${SHAPES[side[0]]}s` : side.map((i) => 'a ' + SHAPES[i]).join(' and '));

// A balance. rel 1 tips it to the left, -1 to the right, 0 leaves it level.
function balance(pic) {
  const drop = 13 * pic.rel;
  const ends = [{ x: 42, y: 38 + drop, side: pic.left }, { x: 198, y: 38 - drop, side: pic.right }];
  const pans = ends.map(({ x, y, side }) => {
    const pan = y + 50;
    const shapes = side.map((s, k) => shape(s, x + (k - (side.length - 1) / 2) * 26, pan - 12.5, 10)).join('');
    return `<path class="frame" d="M${x - 38} ${pan}L${x} ${y}L${x + 38} ${pan}M${x - 40} ${pan}H${x + 40}"/>${shapes}`;
  }).join('');
  const verb = pic.rel === 0 ? 'balances' : pic.rel > 0 ? 'is heavier than' : 'is lighter than';
  return h('li', { class: 'pic', html:
    `<svg viewBox="0 0 240 124" role="img" aria-label="${names(pic.left)} ${verb} ${names(pic.right)}">` +
    `<path class="frame" d="M120 38V116M96 116H144M${ends[0].x} ${ends[0].y}L${ends[1].x} ${ends[1].y}"/>` +
    `<circle cx="120" cy="38" r="3.5" class="frame"/>${pans}</svg>` });
}

export function mount(el, ctx) {
  const { puzzle, state: s } = ctx;
  // Progress saved before places could be filled in any order was a shorter list, packed from the left.
  while (s.slots.length < puzzle.n) s.slots.push(null);
  let message = '';
  let shake = false;
  let dragged = false; // true just after a drag, so the click that ends it is not also read as a tap

  function change(fn) {
    fn();
    message = '';
    ctx.save();
    render();
  }

  function check() {
    s.tries++;
    if (s.slots.join() === puzzle.order.join()) { s.done = true; message = ''; }
    else { message = 'That order contradicts at least one balance. Move some shapes and check again.'; shake = true; }
    ctx.save();
    render();
  }

  // Where a dragged shape would land: a place number, 'tray', or null for anywhere else.
  function targetAt(x, y) {
    const inside = (node, pad) => { const b = node.getBoundingClientRect(); return x >= b.left - pad && x <= b.right + pad && y >= b.top - pad && y <= b.bottom + pad; };
    const slot = [...el.querySelectorAll('[data-slot]')].find((node) => inside(node, 4));
    if (slot) return Number(slot.dataset.slot);
    return inside(el.querySelector('.tray'), 8) ? 'tray' : null;
  }

  // from: the place the shape was picked up from, or null when it came from the tray.
  function drop(shapeId, from, to) {
    if (typeof to === 'number') {
      if (to === from) return;
      change(() => {
        if (from != null) s.slots[from] = s.slots[to]; // two placed shapes swap; a shape from the tray sends the old one back
        s.slots[to] = shapeId;
      });
    } else if (from != null) {
      change(() => { s.slots[from] = null; }); // a placed shape let go anywhere else returns to the tray
    }
  }

  // Pointer events cover mouse, touch and pen alike. A press that never moves stays a tap and is left to onclick.
  function startDrag(e, shapeId, from) {
    if (s.done || e.button > 0) return;
    const src = e.currentTarget, x0 = e.clientX, y0 = e.clientY;
    let ghost = null, over = null;
    const mark = (node) => { over?.classList.remove('over'); over = node; over?.classList.add('over'); };
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        ghost = src.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.setAttribute('aria-hidden', 'true');
        el.append(ghost);
        src.classList.add('lifted');
      }
      ghost.style.left = ev.clientX - src.offsetWidth / 2 + 'px';
      ghost.style.top = ev.clientY - src.offsetHeight / 2 + 'px';
      const to = targetAt(ev.clientX, ev.clientY);
      mark(typeof to === 'number' ? el.querySelector(`[data-slot="${to}"]`) : null);
    };
    const end = (ev) => {
      for (const [type, fn] of listeners) window.removeEventListener(type, fn);
      if (!ghost) return;
      ghost.remove();
      mark(null);
      src.classList.remove('lifted');
      dragged = true;
      setTimeout(() => { dragged = false; }, 0);
      if (ev.type === 'pointerup') drop(shapeId, from, targetAt(ev.clientX, ev.clientY));
    };
    // Listening on the window keeps the drag alive when the pointer leaves the shape.
    const listeners = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];
    for (const [type, fn] of listeners) window.addEventListener(type, fn);
  }

  function render() {
    const shapeButton = (i, attrs) => h('button', { class: 'shape-btn', type: 'button', html: icon(i), ...attrs });
    const tap = (fn) => () => { if (!dragged) change(fn); };
    const tray = h('div', { class: 'tray', role: 'group', 'aria-label': 'Shapes to place' },
      Array.from({ length: puzzle.n }, (_, i) => shapeButton(i, {
        'aria-label': `Put the ${SHAPES[i]} in the first empty place`, disabled: s.done || s.slots.includes(i),
        onpointerdown: (e) => startDrag(e, i, null),
        onclick: tap(() => { s.slots[s.slots.indexOf(null)] = i; }),
      })));
    const slots = h('div', { class: 'slots' + (shake ? ' miss' : ''), role: 'group', 'aria-label': 'Your order' },
      h('span', { class: 'end' }, 'Lightest'),
      s.slots.map((i, k) => (i != null
        ? shapeButton(i, {
          'data-slot': k, 'aria-label': `Take the ${SHAPES[i]} out of place ${k + 1}`, disabled: s.done,
          onpointerdown: (e) => startDrag(e, i, k),
          onclick: tap(() => { s.slots[k] = null; }),
        })
        : h('span', { class: 'shape-btn empty', 'data-slot': k, role: 'img', 'aria-label': `Place ${k + 1}, empty` }))),
      h('span', { class: 'end' }, 'Heaviest'));
    shake = false;

    const parts = [
      h('ul', { class: 'pics' }, puzzle.pictures.map(balance)),
      s.done ? null : h('p', { class: 'small muted' }, 'Drag the shapes into order, lightest on the left. You can also tap a shape to place it or take it back.'),
      s.done ? null : tray,
      slots,
    ];
    if (s.done) {
      parts.push(ctx.result(s.tries === 1 ? 'Right order, first try' : `Right order on try ${s.tries}`, null, shareText(s, ctx.label)));
    } else {
      parts.push(
        h('p', { class: 'msg bad', role: 'status' }, message),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', disabled: s.slots.includes(null), onclick: check }, 'Check order'),
          s.tries ? h('span', { class: 'small muted' }, `${s.tries} wrong ${s.tries === 1 ? 'try' : 'tries'} so far`) : null));
    }
    el.replaceChildren(...parts.filter(Boolean));
  }
  render();
}
