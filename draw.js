'use strict';
// Puts a scene together as SVG layers. The lamp shows #room again, larger, with #side or #blue on top of it.
const Draw = (() => {
  const place = (f) => ({ 0: `translate(${f.x} ${f.y})`, 90: `translate(${f.x + f.w} ${f.y}) rotate(90)`, 180: `translate(${f.x + f.w} ${f.y + f.h}) rotate(180)`, 270: `translate(${f.x} ${f.y + f.h}) rotate(270)` })[f.a ?? 0];
  const piece = (f) => `<g transform="${place(f)}">${Art.furniture[f.k](...(f.a % 180 ? [f.h, f.w] : [f.w, f.h]))}</g>`;
  const item = (p) => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn})">${Art.items[p.type]()}</g>`;
  const T = 13; // thickness of the walls
  function opening([side, a, b], what) {
    const wall = { top: `translate(0 ${-T})`, bottom: `translate(0 ${H})`, left: 'translate(0 0) rotate(90)', right: `translate(${W + T} 0) rotate(90)` }[side], n = b - a;
    if (what === 'window') return `<g transform="${wall}"><rect x="${a}" y="0" width="${n}" height="${T}" fill="#dfeef3" stroke="#6d7c84"/><path d="M${a} ${T / 2}H${b}" stroke="#6d7c84" stroke-width="2"/></g>`;
    // the leaf of the door stands open, outside the room
    return `<g transform="${wall}"><rect x="${a}" y="-1" width="${n}" height="${T + 2}" fill="#c9b594"/><path d="M${a} 0V${T}M${b} 0V${T}" stroke="#5d4a30" stroke-width="3"/></g>`;
  }
  function scene(ex) {
    const light = (k) => ex.traces.filter((p) => (Scene.TYPES[p.type].light ?? 'white') === k).map(item).join('');
    const mirror = ex.flip ? ` transform="translate(${W} 0) scale(-1 1)"` : '';
    return `<g id="room"><g${mirror}><path d="M${-T} ${-T}H${W + T}V${H + T}H${-T}Z" fill="#4a5056"/>${Art.floor(ex.floor, W, H)}<path d="M0 ${H}V0H${W}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="10"/>${opening(ex.window, 'window')}${opening(ex.door, 'door')}${ex.furniture.map(piece).join('')}</g>${ex.things.map(item).join('')}${light('white')}</g>
      <g id="layers" style="display:none"><g id="side">${light('side')}</g><g id="blue">${light('blue')}${ex.traces.filter((p) => p.type === 'fibre').map((p) => `<g transform="translate(${p.x} ${p.y}) rotate(${p.turn})" class="lit">${Art.items.fibre()}</g>`).join('')}</g></g>`;
  }
  // A numbered marker that points at a spot. It stands beside the trace, like a real one.
  function marker(m, n, scale, className = '') {
    const up = m.y > 52 * scale;
    return `<g class="marker ${className}" transform="translate(${m.x} ${m.y}) scale(${scale})"><circle r="3"/><g transform="translate(0 ${up ? -36 : 8})"><path d="${up ? 'M-13 0H13L15 26H4L0 32L-4 26H-15Z' : 'M-15 6H-4L0 0L4 6H15L13 32H-13Z'}"/><text y="${up ? 20 : 26}">${n}</text></g></g>`;
  }
  const PATTERNS = { // paths a searcher can walk
    strips: () => Array.from({ length: 7 }, (_, i) => `${i ? 'L' : 'M'}${i % 2 ? W - 25 : 25} ${30 + i * 60}L${i % 2 ? 25 : W - 25} ${30 + i * 60}`).join(''),
    grid: () => PATTERNS.strips() + Array.from({ length: 10 }, (_, i) => `${i ? 'L' : 'M'}${30 + i * 60} ${i % 2 ? H - 25 : 25}L${30 + i * 60} ${i % 2 ? 25 : H - 25}`).join(''),
    zones: () => `M${W / 3} 0V${H}M${W * 2 / 3} 0V${H}M0 ${H / 2}H${W}`,
    spiral: () => { let d = `M28 ${H - 28}`; for (let m = 28; m < H / 2 - 10; m += 56) d += `V${m}H${W - m}V${H - m}H${m + 56}`; return d; },
  };
  const pattern = (k) => (PATTERNS[k] ? `<path class="pattern" d="${PATTERNS[k]()}"/>` : '');
  function unseen(seen) {
    const all = Scene.covered(seen);
    let d = '';
    for (let i = 0; i < Scene.COLS * Scene.ROWS; i++) if (!all.has(i)) d += `M${(i % Scene.COLS) * Scene.CELL} ${Math.floor(i / Scene.COLS) * Scene.CELL}h${Scene.CELL}v${Scene.CELL}h${-Scene.CELL}Z`;
    return `<path fill="url(#hatch)" d="${d}"/>`;
  }
  // The circles of the two measured distances cross at the trace.
  const arcs = (p, two) => two.map((q) => { const r = Scene.dist(p, q); return `<circle class="arc" cx="${q.x}" cy="${q.y}" r="${r}"/><path class="line" d="M${q.x} ${q.y}L${p.x} ${p.y}"/>`; }).join('');
  return { scene, marker, pattern, unseen, arcs, T, PATTERNS };
})();
globalThis.Draw = Draw;
