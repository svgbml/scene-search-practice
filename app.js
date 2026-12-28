'use strict';
// The screen. kit.js supplies $, el, t, num, recall, remember and start.
const touch = matchMedia('(pointer:coarse)').matches;
const LIGHTS = ['white', 'side', 'blue'], LETTERS = 'ABCDEFGHIJ';
let room = recall('room', 'W'), level = recall('level', 1), ex = null, s = null, message = null;
let lamp = null, light = 'white', pattern = 'none'; // lamp: the spot under the lamp, in centimetres

function open(code) {
  ({ room, level } = Scene.parse(code));
  remember('room', room); remember('level', level);
  ex = Scene.build(code);
  // marks: what the player placed; found: numbers of traces in the order of their markers
  s = { step: 1, marks: [], seen: Scene.newSeen(), found: [], checked: null, again: false, points: [], measured: null, target: 0, row: [], ordered: null, at: 0, given: [] };
  if (message) $('status').textContent = '';
  message = null; lamp = null; light = 'white';
  render();
}
const fresh = () => open(Scene.newCode(room, level));
function record(what, right, total = 1) {
  const all = recall('results', {}), r = (all[what] ??= [0, 0]);
  r[0] += right; r[1] += total;
  remember('results', all);
}
const name = (i) => t('t_' + ex.traces[i].type);
const number = (i) => s.found.indexOf(i) + 1;

// ---------- the lamp ----------
const pxPerCm = () => ($('plan').clientWidth || 626) / 626;
function shine(p) {
  lamp = p && { x: Math.max(0, Math.min(W, p.x)), y: Math.max(0, Math.min(H, p.y)), up: p.up };
  const g = $('plan').querySelector('.lamp');
  if (!g) return;
  g.style.display = lamp ? '' : 'none';
  if (!lamp) return;
  const px = pxPerCm(), r = Math.min(115, 626 * pxPerCm() * 0.24) / px, zoom = r / SEEN; // always the same part of the room, on every screen
  // A finger covers the spot, so on a touch screen the lens moves beside it and stays inside the plan.
  const gap = r + 30 / px, keep = (v, max) => Math.max(r - 13, Math.min(max + 13 - r, v));
  const cx = lamp.up ? keep(lamp.x + (lamp.x > W / 2 ? -gap : gap), W) : lamp.x, cy = lamp.up ? keep(lamp.y, H) : lamp.y;
  for (const c of g.querySelectorAll('circle')) { c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', r); }
  g.querySelector('.cross').setAttribute('d', `M${cx - 7 / px} ${cy}h${14 / px}M${cx} ${cy - 7 / px}v${14 / px}`);
  for (const u of g.querySelectorAll('use')) u.setAttribute('transform', `translate(${cx - lamp.x * zoom} ${cy - lamp.y * zoom}) scale(${zoom})`);
}
function move(p) { // also counts what lies between two positions of the pointer
  const from = lamp ?? p, n = Math.ceil(Scene.dist(from, p) / 15);
  shine(p);
  for (let i = n ? 1 : 0; i <= n; i++) Scene.look(s.seen, light, n ? { x: from.x + (p.x - from.x) * i / n, y: from.y + (p.y - from.y) * i / n } : p);
}
const where = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('plan').getScreenCTM().inverse()); return { x: p.x, y: p.y, up: e.pointerType === 'touch' }; };
const searching = () => s.step === 1 && !s.checked;
function toggleMark(p) {
  if (!p) return;
  const near = s.marks.findIndex((m) => !m.fixed && Scene.dist(m, p) < 11);
  if (near >= 0) s.marks.splice(near, 1); else if (s.marks.length < 30) s.marks.push({ x: p.x, y: p.y });
  render();
}
const plan = $('plan');
let last = null;
plan.onpointermove = (e) => { if (searching()) { if (e.pointerType === 'touch' && !e.buttons) return; last = e.pointerType; move(where(e)); } };
plan.onpointerdown = (e) => { if (searching()) { last = e.pointerType; if (last === 'touch') lamp = null; move(where(e)); } };
plan.onclick = (e) => { if (searching() && last !== 'touch') { const p = where(e); toggleMark(hitMark(e) ?? p); } };
// A click on the plate of a marker counts as a click on its spot.
function hitMark(e) {
  const k = e.target.closest?.('.marker')?.dataset.i;
  return k === undefined ? null : s.marks[k];
}
plan.onpointerleave = (e) => { if (e.pointerType === 'mouse') shine(null); };
plan.onkeydown = (e) => {
  if (!searching() || e.target !== plan) return;
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (step) { e.preventDefault(); const from = lamp ?? { x: W / 2, y: H / 2 }, far = e.shiftKey ? 40 : 8; move({ x: Math.max(0, Math.min(W, from.x + step[0] * far)), y: Math.max(0, Math.min(H, from.y + step[1] * far)) }); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleMark(lamp); }
  if (e.key === 'Escape') shine(null);
};

// ---------- small pieces of the screen ----------
const say = (text, className = '') => el('p', { className }, text);
const button = (text, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, text);
const act = (text, onclick, props = {}) => button(text, onclick, { className: 'act', ...props });
const plate = (n, className = 'got') => el('span', { className: `plate ${className}` }, String(n));
const go = (step) => { s.step = step; render(true); };
const line = (n, title, note, className) => el('li', {}, plate(n, className), el('strong', {}, title), ...(note ? [say(note)] : []));
const cap = (x) => x[0].toUpperCase() + x.slice(1);

// ---------- step 1: search ----------
function finishSearch() {
  const result = Scene.match(ex, s.marks);
  s.found = result.filter((r) => r.kind === 'trace').map((r) => r.trace);
  const extras = result.map((r, i) => ({ ...r, n: i + 1 })).filter((r) => r.kind !== 'trace');
  if (!s.first) {
    s.first = { found: s.found.length, seen: Object.fromEntries(LIGHTS.map((k) => [k, new Set(s.seen[k])])) };
    s.extra = 0;
    record('found', s.found.length, ex.traces.length);
    const types = recall('types', {});
    ex.traces.forEach((p, i) => { const r = (types[p.type] ??= [0, 0]); r[1]++; if (!s.found.includes(i)) r[0]++; });
    remember('types', types);
  }
  s.extra += extras.length;
  s.marks = s.found.map((i) => ({ x: ex.traces[i].x, y: ex.traces[i].y, fixed: true }));
  s.checked = { extras };
  render(true);
}
function search() {
  const things = ex.things.map((p) => t('x_' + p.type)).join(', ');
  if (s.checked) {
    const all = s.found.length === ex.traces.length;
    return [el('h2', {}, all ? t('foundAll', { total: ex.traces.length }) : t('foundNow', { n: s.found.length, total: ex.traces.length })),
      s.found.length > 0 && el('ul', { className: 'list' }, ...s.found.map((i) => line(number(i), cap(name(i))))),
      s.checked.extras.length > 0 && say(t('extras')), s.checked.extras.length > 0 && el('ul', { className: 'list' }, ...s.checked.extras.map((r) => line(r.n, t('extra_' + r.kind, { x: r.type && t('x_' + r.type) }), '', 'lost'))),
      el('div', { className: 'row' }, act(t(s.found.length ? 'goOn' : 'toReport'), startMeasure), all ? '' : button(t('again'), () => { s.checked = null; s.again = true; render(); }))];
  }
  const chips = s.marks.map((m, i) => (m.fixed ? plate(i + 1) : button('', () => { s.marks.splice(i, 1); render(); }, { ariaLabel: t('removeMark', { n: i + 1 }), title: t('removeMark', { n: i + 1 }) })));
  chips.forEach((c, i) => { if (c.type === 'button') c.append(plate(i + 1), '×'); });
  return [say(t('story_' + room)), say(t('usual', { list: things })), say(t(s.again ? 'secondHow' : touch ? 'searchTouch' : 'searchHow'), 'dim'), level > 1 && !s.again && say(t('searchHidden'), 'dim'),
    el('h2', { className: 'sub' }, t('marks')), chips.length ? el('div', { className: 'chips' }, ...chips) : say(t('noMarks'), 'dim'),
    el('div', { className: 'row' }, act(t('ready'), finishSearch, { disabled: !s.marks.length }))];
}

// ---------- step 2: measure ----------
function startMeasure() {
  if (!s.found.length) return go(5);
  s.target = s.found[Number(ex.code.at(-1)) % s.found.length];
  go(2);
}
const pointName = (i) => `${LETTERS[i]} (${t('p_' + ex.points[i].kind)})`;
function togglePoint(i) {
  if (s.measured) return;
  if (s.points.includes(i)) s.points = s.points.filter((k) => k !== i); else if (s.points.length < 2) s.points.push(i); else s.points = [s.points[1], i];
  render();
}
function measure() {
  const p = ex.traces[s.target], two = s.points.map((i) => ex.points[i]), m = s.measured;
  const out = [el('h2', {}, t('measureTitle', { n: number(s.target) })), say(t('measureHow')), say(t('chosen', { list: s.points.map(pointName).join(', ') || t('nonePicked') }))];
  if (!m) return [...out, act(t('check'), () => { s.measured = Scene.measure(p, ...two); record('measure', s.measured.result === 'good' ? 1 : 0); render(); }, { disabled: two.length < 2 })];
  return [...out, say(t('distances', { a: num(Scene.dist(p, two[0]), 0), b: num(Scene.dist(p, two[1]), 0) })), say(t('m_' + m.result, { deg: num(m.deg, 0), list: m.loose.map((q) => t('p_' + q.kind)).join(', ') }), m.result === 'good' ? 'good' : 'bad'), act(t('next'), () => go(s.found.length > 1 ? 3 : 4))];
}

// ---------- step 3: order ----------
function order() {
  const done = s.ordered;
  const chip = (i, on) => { const b = button('', () => { s.row = on ? s.row.filter((k) => k !== i) : [...s.row, i]; render(); }, { disabled: !!done }); b.append(plate(number(i)), cap(name(i))); return b; };
  const out = [el('h2', {}, t('orderTitle'))];
  if (!done) {
    const left = s.found.filter((i) => !s.row.includes(i));
    return [...out, say(t('orderHow'), 'dim'), left.length > 0 && el('div', { className: 'chips' }, ...left.map((i) => chip(i, false))), s.row.length > 0 && el('h3', {}, t('orderRow')), s.row.length > 0 && el('div', { className: 'chips' }, ...s.row.map((i) => chip(i, true))),
      act(t('check'), () => { s.ordered = Scene.order(s.row.map((i) => ex.traces[i].type)); if (s.ordered.total) record('order', s.ordered.right, s.ordered.total); render(); }, { disabled: left.length > 0 })];
  }
  const groups = [1, 2, 3].map((r) => [r, s.found.filter((i) => Scene.TYPES[ex.traces[i].type].rank === r)]).filter(([, l]) => l.length);
  return [...out, say(done.total ? t('orderScore', { n: done.right, total: done.total }) : t('orderSame'), done.right === done.total ? 'good' : 'bad'), el('h3', {}, t('orderRow')), el('div', { className: 'chips' }, ...s.row.map((i) => plate(number(i)))),
    ...groups.flatMap(([r, l]) => [el('h3', {}, t('rank_' + r)), el('ul', { className: 'list' }, ...l.map((i) => line(number(i), cap(name(i)))))]), groups.some(([r]) => r === 3) && say(t('whyRank3')), say(t('sameGroup'), 'dim'), act(t('next'), () => go(4))];
}

// ---------- step 4: secure ----------
function secure() {
  const list = s.row.length ? s.row : s.found, i = list[s.at], type = Scene.TYPES[ex.traces[i].type], given = (s.given[i] ??= {}), p = ex.traces[i];
  const ask = (key, all, label) => {
    const right = type[key], mine = given[key], done = mine !== undefined;
    return [el('h3', {}, t(label)), el('div', { className: 'answers', role: 'group', ariaLabel: t(label) }, ...all.map((k) => button(t(`${key}_${k}`), () => { given[key] = k; record(key, right.includes(k) ? 1 : 0); render(); }, { disabled: done, className: !done ? '' : right.includes(k) ? 'right' : k === mine ? 'wrong' : '' }))),
      done && say(right.includes(mine) ? t('right') : t('wrongWas', { a: right.map((k) => t(`${key}_${k}`).toLowerCase()).join(t('or')) }), right.includes(mine) ? 'good' : 'bad')];
  };
  const both = given.how && given.pack, last = s.at === list.length - 1;
  const view = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  view.setAttribute('viewBox', `${p.x - 52} ${p.y - 26} 104 52`); view.setAttribute('class', 'close'); view.setAttribute('aria-hidden', 'true');
  const hidden = type.light;
  view.innerHTML = `<use href="#room"/>${hidden ? `<rect class="tint-${hidden}" x="-20" y="-20" width="${W + 40}" height="${H + 40}"/><use href="#${hidden}"/>` : ''}`;
  return [say(t('secureOf', { i: s.at + 1, total: list.length }), 'dim'), el('h2', {}, t('secureTitle', { n: number(i), what: name(i) })), view, !s.at && !given.how && say(t('photoFirst'), 'dim'),
    ...ask('how', Scene.HOW, 'howAsk'), ...(given.how ? ask('pack', Scene.PACK, 'packAsk') : []),
    both && say(t('why_' + p.type)), both && el('p', { className: 'dim' }, `${t('source')}: `, ...type.src.flatMap((k, n) => [n ? ', ' : '', el('a', { href: SOURCES[k], target: '_blank', rel: 'noreferrer' }, SOURCE_NAMES[k])])),
    both && act(t(last ? 'toReportNow' : 'nextTrace'), () => { if (last) go(5); else { s.at++; render(true); } })];
}
const SOURCE_NAMES = { fbi: 'FBI', ca: 'California DOJ', ohio: 'Ohio BCI', osac: 'OSAC 2020', osac2: 'OSAC 2021', nij: 'NIJ', nijf: 'NIJ', dfs: 'Virginia DFS', nist: 'OSAC 2021' };

// ---------- step 5: report ----------
const missed = () => ex.traces.map((_, i) => i).filter((i) => !s.found.includes(i));
function report() {
  const total = ex.traces.length, given = s.found.map((i) => s.given[i] ?? {}), good = (key) => s.found.filter((i, n) => Scene.TYPES[ex.traces[i].type][key].includes(given[n][key])).length;
  const rows = [['s_found', t('of', { n: s.first.found, total })], s.again && ['s_second', t('of', { n: s.found.length, total })], ['s_extra', num(s.extra)], ['s_seen', `${num(100 * Scene.covered(s.seen).size / (Scene.COLS * Scene.ROWS), 0)}%`],
    s.measured && ['s_measure', t(s.measured.result === 'good' ? 'yes' : 'no')], s.ordered?.total > 0 && ['s_order', t('of', { n: s.ordered.right, total: s.ordered.total })],
    s.found.length > 0 && ['s_how', t('of', { n: good('how'), total: s.found.length })], s.found.length > 0 && ['s_pack', t('of', { n: good('pack'), total: s.found.length })]].filter(Boolean);
  const miss = missed();
  const names = (key, type) => Scene.TYPES[type][key].map((k) => t(`${key}_${k}`).toLowerCase()).join(t('or'));
  return [el('h2', {}, t('reportTitle')), el('table', { className: 'score' }, el('tbody', {}, ...rows.map(([k, v]) => el('tr', {}, el('th', { scope: 'row' }, t(k)), el('td', {}, v))))), act(t('another'), () => { fresh(); if (plan.getBoundingClientRect().top < 0) scrollTo(0, 0); }),
    miss.length > 0 && el('h3', {}, t('missed')), miss.length > 0 && el('ul', { className: 'list' }, ...miss.map((i, n) => line(LETTERS[n], cap(name(i)), t('miss_' + Scene.whyMissed(ex.traces[i], s.seen)), 'lost'))),
    say(t('reportMap'), 'dim'),
    s.found.length > 0 && el('h3', {}, t('listTitle')), s.found.length > 0 && el('ul', { className: 'list' }, ...s.found.map((i) => line(number(i), cap(name(i)), `${cap(names('how', ex.traces[i].type))}. ${cap(names('pack', ex.traces[i].type))}.`)))];
}

// ---------- drawing ----------
function drawPlan() {
  const big = Math.max(0.85, 0.72 / pxPerCm()), find = searching();
  plan.setAttribute('class', find ? 'search' : '');
  const parts = [Draw.scene(ex)];
  if (find) parts.push(`<rect class="dusk" x="-13" y="-13" width="626" height="446"/>`, Draw.pattern(pattern));
  if (s.step === 5) parts.push(`<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#0a121c" fill-opacity=".45"/><path d="M0 0V9" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></pattern>`, Draw.unseen(s.seen), '<use href="#side"/><use href="#blue"/>');
  if (s.step === 2 && s.measured) parts.push(Draw.arcs(ex.traces[s.target], s.points.map((i) => ex.points[i])));
  if (s.step === 2) ex.points.forEach((p, i) => {
    const r = 12 * big, x = Math.max(r - 11, Math.min(W + 11 - r, p.x)), y = Math.max(r - 11, Math.min(H + 11 - r, p.y)); // keep the whole circle in view
    parts.push(`<g class="point${s.points.includes(i) ? ' on' : ''}" data-p="${i}" transform="translate(${x} ${y})" role="button" tabindex="${s.measured ? -1 : 0}" aria-pressed="${s.points.includes(i)}" aria-label="${t('pointLabel', { x: LETTERS[i], what: t('p_' + p.kind) })}"><circle class="tap" r="${Math.max(r, 22 / pxPerCm())}"/><circle r="${r}"/><text y="${5 * big}" style="font-size:${14 * big}px">${LETTERS[i]}</text></g>`);
  });
  const marks = searching() ? s.marks : s.found.map((i) => ex.traces[i]);
  marks.forEach((m, i) => { const quiet = (s.step === 2 && s.found[i] !== s.target) || (s.step === 4 && s.found[i] !== (s.row.length ? s.row : s.found)[s.at]); parts.push(Draw.marker(m, i + 1, big, quiet ? 'quiet' : '').replace('<g ', `<g data-i="${i}" `)); });
  if (s.step === 5) missed().forEach((i, n) => parts.push(Draw.marker(ex.traces[i], LETTERS[n], big, 'miss')));
  if (find) parts.push(`<g class="lamp ${light}" style="display:none"><clipPath id="beam"><circle/></clipPath><g clip-path="url(#beam)"><circle fill="#0c1014"/><g style="isolation:isolate"><use href="#room"/>${light === 'white' ? '' : `<circle class="tint-${light}"/>`}</g>${light === 'white' ? '' : `<use href="#${light}"/>`}</g><circle class="lampRing"/><path class="cross"/></g>`);
  const held = document.activeElement?.closest?.('[data-p]')?.dataset.p;
  plan.innerHTML = parts.join('');
  plan.querySelectorAll('[data-p]').forEach((g) => { g.onclick = () => togglePoint(Number(g.dataset.p)); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePoint(Number(g.dataset.p)); } }; });
  if (held !== undefined) plan.querySelector(`[data-p="${held}"]`)?.focus();
  shine(find ? lamp : null);
}

function renderResults() {
  const all = recall('results', {}), rows = ['found', 'measure', 'order', 'how', 'pack'].filter((k) => all[k]);
  $('results').replaceChildren(...(rows.length ? rows.map((k) => el('tr', {}, el('th', { scope: 'row' }, t('r_' + k)), el('td', {}, t('of', { n: num(all[k][0]), total: num(all[k][1]) })))) : [el('tr', {}, el('td', {}, t('noResults')))]));
  const worst = Object.entries(recall('types', {})).filter(([, r]) => r[0]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).slice(0, 3);
  $('mostMissed').textContent = worst.length ? t('mostMissed', { list: worst.map(([k, r]) => `${t('t_' + k)} (${t('of', { n: r[0], total: r[1] })})`).join(', ') }) : '';
  $('clear').hidden = !rows.length;
  showProgress($('results'), rows.map((k) => [...bothNames('r_' + k), all[k][0], all[k][1]]));
}
function render(top) {
  document.querySelectorAll('#rooms button').forEach((b) => b.setAttribute('aria-current', b.dataset.room === room));
  document.querySelectorAll('#levels input').forEach((i) => { i.checked = Number(i.value) === level; });
  document.querySelectorAll('#lights input').forEach((i) => { i.checked = i.value === light; });
  for (const k of ['rules', 'sources']) $(k).replaceChildren(...TEXT[lang][k].map((x) => el('li', {}, ...(Array.isArray(x) ? [el('a', { href: x[1], target: '_blank', rel: 'noreferrer' }, x[0])] : [x]))));
  $('pattern').replaceChildren(...['none', ...Object.keys(Draw.PATTERNS)].map((k) => el('option', { value: k }, t('pattern_' + k))));
  $('pattern').value = pattern;
  $('steps').ariaLabel = t('steps');
  $('rooms').ariaLabel = t('rooms');
  if (message) $('status').textContent = t(message);
  renderResults();
  if (!ex) return;
  $('steps').replaceChildren(...[1, 2, 3, 4, 5].map((n) => { const li = el('li', { className: n < s.step ? 'done' : '' }, plate(n, ''), t('step_' + n)); if (n === s.step) li.setAttribute('aria-current', 'step'); return li; }));
  $('code').value = ex.code;
  plan.ariaLabel = t('planLabel');
  $('kit').hidden = !searching();
  $('place').hidden = !matchMedia('(any-pointer:coarse)').matches;
  drawPlan();
  const held = document.activeElement?.closest('#task') && [...$('task').querySelectorAll('button')].indexOf(document.activeElement);
  $('task').replaceChildren(...{ 1: search, 2: measure, 3: order, 4: secure, 5: report }[s.step]().filter(Boolean));
  if (typeof held === 'number' && held >= 0) { // the task is built again after every answer: keep the keyboard where it was
    const list = [...$('task').querySelectorAll('button')];
    (top ? list.find((b) => !b.disabled) : list.slice(held).find((b) => !b.disabled) ?? list.findLast((b) => !b.disabled))?.focus({ preventScroll: true });
  }
  if (top) { $('panel').scrollTop = 0; if (innerWidth <= 1050 && plan.getBoundingClientRect().top < 0) plan.scrollIntoView(); }
}

document.querySelectorAll('#rooms button').forEach((b) => { b.onclick = () => { if (b.dataset.room !== room) open(Scene.newCode(b.dataset.room, level)); }; });
document.querySelectorAll('#levels input').forEach((i) => { i.onchange = () => open(Scene.newCode(room, Number(i.value))); });
document.querySelectorAll('#lights input').forEach((i) => { i.onchange = () => { light = i.value; drawPlan(); if (lamp) Scene.look(s.seen, light, lamp); }; });
$('place').onclick = () => toggleMark(lamp);
$('pattern').onchange = () => { pattern = $('pattern').value; drawPlan(); };
$('codeForm').onsubmit = (e) => {
  e.preventDefault();
  const c = Scene.parse($('code').value);
  if (c) { $('status').textContent = ''; open(c.code); } else { message = 'badCode'; $('status').textContent = t(message); }
};
new ResizeObserver(() => { if (ex && plan.clientWidth) drawPlan(); }).observe(plan);
start();
$('clear').onclick = () => { remember('results', {}); remember('types', {}); render(); };
fresh();
