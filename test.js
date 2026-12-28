// node --test    (only invented data)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
for (const f of ['kit-text', 'kit', 'art', 'scene', 'draw', 'text']) require(`./${f}.js`);
const read = (f) => fs.readFileSync(`${__dirname}/${f}`, 'utf8');

const codes = (room, level, n) => Array.from({ length: n }, (_, i) => `${room}${level}-${String(i).padStart(4, '0')}`);
const every = (n) => [...'WKHG'].flatMap((room) => [1, 2, 3].flatMap((level) => codes(room, level, n)));
const T = Scene.TYPES;

test('every scene is complete: the right number of traces, apart from each other and on a surface that fits', () => {
  const seen = {};
  for (const code of every(150)) {
    const ex = Scene.build(code), all = [...ex.traces, ...ex.things];
    assert.equal(ex.traces.length, [0, 5, 7, 9][ex.level], code);
    assert.equal(ex.things.length, [0, 2, 4, 6][ex.level], code);
    assert.equal(new Set(all.map((p) => p.type)).size, all.length, `${code}: something twice`);
    for (const p of all) {
      seen[p.type] = (seen[p.type] ?? 0) + 1;
      assert.ok(p.x > 4 && p.x < W - 4 && p.y > 4 && p.y < H - 4, `${code} ${p.type}: outside the room`);
      for (const q of all) if (p !== q) assert.ok(Scene.dist(p, q) >= 46, `${code}: ${p.type} and ${q.type} too close`);
      // Which piece of furniture is on top at this spot?
      const x = ex.flip ? W - p.x : p.x, under = ex.furniture.filter((f) => x > f.x && x < f.x + f.w && p.y > f.y && p.y < f.y + f.h).at(-1);
      const on = p.thing ? ['floor', 'hard'] : T[p.type].on;
      const fits = !under || under.k === 'rug' ? on.some((k) => ['floor', 'window'].includes(k) || (k === 'bare' && !under)) : under.k === 'scorch' ? on.includes('scorch') : under.on?.some((k) => on.includes(k));
      assert.ok(fits, `${code}: ${p.type} on ${under?.k ?? 'the floor'}`);
    }
    if (ex.level === 1) assert.ok(ex.traces.every((p) => !T[p.type].light), `${code}: hidden trace on level 1`);
    else assert.ok(ex.traces.some((p) => T[p.type].light), `${code}: nothing hidden`);
    assert.ok(ex.traces.some((p) => T[p.type].rank === 1), `${code}: nothing that is easily lost`);
  }
  for (const k of [...Object.keys(T), ...Object.keys(Scene.THINGS)]) assert.ok(seen[k] > 10, `${k}: ${seen[k]}`);
});

test('every trace, answer and thing has a drawing, a text and a source', () => {
  for (const [k, v] of Object.entries(T)) {
    assert.ok(Art.items[k] && TEXT.nl['t_' + k] && TEXT.nl['why_' + k], k);
    assert.ok(v.src.length && v.src.every((s) => /^https:/.test(SOURCES[s])), k);
    assert.ok(v.how.length && v.how.every((x) => Scene.HOW.includes(x)) && v.pack.length && v.pack.every((x) => Scene.PACK.includes(x)), k);
  }
  for (const k of Object.keys(Scene.THINGS)) assert.ok(Art.items[k] && TEXT.nl['x_' + k], k);
  for (const k of [...Scene.HOW.map((x) => 'how_' + x), ...Scene.PACK.map((x) => 'pack_' + x), ...Object.keys(Draw.PATTERNS).map((x) => 'pattern_' + x)]) assert.ok(TEXT.nl[k], k);
  for (const k of [...Scene.HOW]) assert.ok(Object.values(T).some((v) => v.how.includes(k)), `${k} is never right`);
  for (const k of [...Scene.PACK]) assert.ok(Object.values(T).some((v) => v.pack.includes(k)), `${k} is never right`);
  for (const code of every(3)) {
    const ex = Scene.build(code), svg = Draw.scene(ex);
    assert.doesNotMatch(svg, /undefined|NaN/, code);
    for (const p of ex.points) assert.ok(TEXT.nl['p_' + p.kind], p.kind);
  }
});

test('markers: right, twice, an ordinary thing and nothing', () => {
  const ex = Scene.build('W2-0007'), [a, b] = ex.traces, x = ex.things[0];
  const r = Scene.match(ex, [{ x: a.x + 5, y: a.y }, { x: b.x, y: b.y - 8 }, { x: a.x, y: a.y }, { x: x.x, y: x.y }, { x: -500, y: 0 }]);
  assert.deepEqual(r.map((m) => m.kind), ['trace', 'trace', 'double', 'thing', 'nothing']);
  assert.deepEqual([r[0].trace, r[1].trace, r[3].type], [0, 1, x.type]);
});

test('the lamp: a missed trace gets the right reason', () => {
  const ex = Scene.build('H3-0003'), p = ex.traces.find((q) => T[q.type].light), other = T[p.type].light === 'side' ? 'blue' : 'side';
  const seen = Scene.newSeen();
  assert.equal(Scene.whyMissed(p, seen), 'place');
  Scene.look(seen, 'white', p); Scene.look(seen, other, p);
  assert.equal(Scene.whyMissed(p, seen), 'light_' + T[p.type].light);
  Scene.look(seen, T[p.type].light, p);
  assert.equal(Scene.whyMissed(p, seen), 'eye');
  for (const x of [0, W]) for (const y of [0, H]) { const s = Scene.newSeen(); Scene.look(s, 'white', { x, y }); assert.ok(s.white.has(Scene.cellOf({ x, y })), 'corner'); }
});

test('measuring: loose points, flat angles, and always a good choice', () => {
  const at = { x: 100, y: 100 }, fixed = (x, y) => ({ x, y, fixed: true });
  assert.equal(Scene.measure(at, fixed(0, 100), fixed(100, 0)).deg, 90);
  assert.equal(Scene.measure(at, fixed(0, 100), fixed(100, 0)).result, 'good');
  assert.equal(Scene.measure(at, fixed(0, 100), fixed(200, 100)).result, 'flat');
  assert.equal(Scene.measure(at, fixed(0, 100), { x: 100, y: 0, fixed: false }).result, 'loose');
  for (const code of every(40)) { const ex = Scene.build(code); for (const p of ex.traces) assert.ok(ex.points.some((a) => ex.points.some((b) => a !== b && Scene.measure(p, a, b).result === 'good')), code); }
});

test('order: only pairs from different groups count', () => {
  assert.deepEqual(Scene.order(['hair', 'knife', 'print']), { right: 3, total: 3 });
  assert.deepEqual(Scene.order(['print', 'knife', 'hair']), { right: 0, total: 3 });
  assert.deepEqual(Scene.order(['knife', 'butt']), { right: 0, total: 0 });
});

test('codes: the same code gives the same scene, a wrong code is refused', () => {
  assert.deepEqual(Scene.build('G3-0012'), Scene.build('G3-0012'));
  assert.equal(Scene.parse(' w2 4821 ').code, 'W2-4821');
  for (const bad of ['', null, 'W4-0001', 'Q1-0001', 'W1-001', 'W1-00010']) assert.equal(Scene.parse(bad), null);
});

// ---------- the same in every tool: keep these ----------

test('tables: separators, quotes and numbers', () => {
  assert.deepEqual(Kit.parseCsv('\uFEFFa;b\r\n"x;1";"say ""hi"""\r\n\r\n'), [['a', 'b'], ['x;1', 'say "hi"']]);
  assert.deepEqual(Kit.parseCsv('a,b\n1,\n'), [['a', 'b'], ['1', '']]);
  assert.deepEqual(['12,4', '1.234,5', '1,234.5', '1.234.567', '-0.5', '1e-3', 'A1', '', '1,2,3'].map(Kit.number), [12.4, 1234.5, 1234.5, 1234567, -0.5, 0.001, null, null, null]);
  assert.equal(Kit.toCsv([['a;b', 1.5, '=1+1', '-3', null]], 'nl'), `\uFEFF"a;b";1,5;'=1+1;-3;\r\n`);
  assert.ok(Kit.isNewer('1.10.0', '1.9.3') && !Kit.isNewer('1.0.0', '1.0.0') && !Kit.isNewer('0.9.9', '1.0.0'));
});

test('Dutch and English have the same texts, and every text that is used exists', () => {
  const gaps = (s) => [...JSON.stringify(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const T of [TEXT, KIT_TEXT]) {
    assert.deepEqual(Object.keys(T.nl).sort(), Object.keys(T.en).sort());
    for (const k of Object.keys(T.nl)) {
      assert.deepEqual(gaps(T.nl[k]), gaps(T.en[k]), k);
      assert.equal(Array.isArray(T.nl[k]) && T.nl[k].length, Array.isArray(T.en[k]) && T.en[k].length, k);
    }
  }
  const source = read('index.html') + read('app.js') + read('kit.js');
  for (const [, k] of source.matchAll(/(?:data-t="|\bt\(')(\w+)["']/g)) if (!k.endsWith('_')) assert.ok(k in TEXT.nl || k in KIT_TEXT.nl, k);
});

test('every element that the code asks for is on the page', () => {
  const html = read('index.html') + ['files', 'hint'].map((id) => ` id="${id}"`).join(''); // this tool opens no files, so it leaves those two out
  for (const [, id] of (read('app.js') + read('kit.js')).matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('the build is one file that loads nothing from elsewhere', () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const html = read(`dist/${TOOL.file}`);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import/);
});
