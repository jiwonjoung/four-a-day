// The small characters: one per game, each built from that game's own piece. Colours come from style.css.
const svg = (inner) => `<svg class="art" viewBox="0 0 80 80" aria-hidden="true">${inner}</svg>`;
const eyes = (x, y, gap, r) => `<circle class="eye" cx="${x - gap}" cy="${y}" r="${r}"/><circle class="eye" cx="${x + gap}" cy="${y}" r="${r}"/>`;
const smile = (x, y, w) => `<path class="mouth" d="M${x - w} ${y}q${w} ${w} ${w * 2} 0"/>`;

export const art = {
  // The rule keeper, with its two answers.
  falsify: svg(
    `<rect class="body" x="15" y="20" width="48" height="48" rx="15"/>${eyes(39, 42, 9, 3.4)}${smile(39, 50, 5)}` +
    '<circle class="white" cx="62" cy="19" r="12"/><path class="tick" d="M56.5 19.5l4 4l7-8.5"/>' +
    '<circle class="white" cx="16" cy="64" r="10"/><path class="cross" d="M12.5 60.5l7 7m0-7l-7 7"/>'),
  // Nine cells, and the one in the middle is awake.
  nine: svg(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect class="${i === 4 ? 'body' : 'white'}" x="${8 + (i % 3) * 22}" y="${8 + Math.floor(i / 3) * 22}" width="20" height="20" rx="6"/>`).join('') +
    eyes(40, 38, 4, 2.2) + smile(40, 42.5, 3)),
  // A jug, and the water looks back.
  pour: svg(
    '<path class="white" d="M21 14v38a16 16 0 0 0 16 16h6a16 16 0 0 0 16-16V14z"/>' +
    '<path class="body" d="M21 37q9.5-6 19 0t19 0v15a16 16 0 0 1-16 16h-6a16 16 0 0 1-16-16z"/>' +
    '<path class="glass" d="M21 14v38a16 16 0 0 0 16 16h6a16 16 0 0 0 16-16V14"/>' +
    eyes(40, 50, 7, 3) + smile(40, 56, 4) +
    '<path class="body" d="M68 9c3.5 5 5 7.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-5 5-10z"/>'),
  // The circle is heavier than the square.
  scales: svg(
    '<path class="body" d="M40 46l13 22H27z"/>' +
    '<g transform="rotate(-12 40 44)"><path class="beam" d="M8 44h64"/>' +
    `<circle class="pink" cx="19" cy="29" r="12"/>${eyes(19, 28, 4.2, 2.2)}` +
    `<rect class="sky" x="50" y="20" width="21" height="21" rx="5"/>${eyes(60.5, 29, 4.2, 2.2)}</g>`),
};

// Four squares, one in each game's colour.
export const logo =
  '<svg class="logo" viewBox="0 0 36 36" aria-hidden="true">' +
  '<rect class="pink" x="1" y="1" width="16" height="16" rx="5"/><rect class="mint" x="19" y="1" width="16" height="16" rx="5"/>' +
  '<rect class="sky" x="1" y="19" width="16" height="16" rx="5"/><rect class="amber" x="19" y="19" width="16" height="16" rx="5"/></svg>';
