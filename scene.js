'use strict';
// Makes a scene from a code and judges the answers. No screen here. Everything is in centimetres.
const W = 600, H = 420, SEEN = 33; // SEEN: how far around the lamp you can see
const Scene = (() => {
  // How a trace is secured and packed. A list means that each of them is right.
  // rank: 1 = easily lost, so first; 2 = the rest; 3 = needs powder, so last.
  // light: what is needed to see it. on: where it can lie. r: how large it is.
  const TYPES = {
    bloodWet: { how: ['swab'], pack: ['envelope', 'paper'], rank: 1, on: ['floor', 'hard'], r: 16, src: ['fbi', 'ca'] },
    bloodDry: { how: ['swab'], pack: ['envelope', 'paper'], rank: 2, on: ['floor', 'hard'], r: 13, src: ['fbi', 'ca'] },
    shirt: { how: ['whole'], pack: ['paper'], rank: 2, on: ['floor'], r: 27, src: ['fbi', 'ca'] },
    hair: { how: ['tweezers', 'lift'], pack: ['fold', 'envelope'], rank: 1, on: ['soft', 'hard', 'floor'], r: 9, src: ['fbi', 'osac'] },
    fibre: { how: ['tweezers', 'lift'], pack: ['fold', 'envelope'], rank: 1, on: ['soft', 'hard'], r: 8, src: ['ohio', 'fbi'] },
    glass: { how: ['tweezers'], pack: ['box', 'tub', 'fold'], rank: 2, on: ['window'], r: 17, src: ['osac', 'fbi', 'ohio', 'ca'] },
    shoeDust: { how: ['lift'], pack: ['flat'], rank: 1, on: ['bare'], r: 17, light: 'side', src: ['ohio', 'fbi'] },
    print: { how: ['powder'], pack: ['flat'], rank: 3, on: ['smooth'], r: 10, light: 'side', src: ['nij'] },
    bottle: { how: ['whole'], pack: ['box', 'plastic'], rank: 2, on: ['floor', 'hard'], r: 16, src: ['fbi', 'osac2'] },
    butt: { how: ['tweezers'], pack: ['envelope', 'paper'], rank: 2, on: ['floor'], r: 6, src: ['fbi'] },
    casing: { how: ['tweezers', 'whole'], pack: ['box', 'envelope', 'paper'], rank: 2, on: ['floor'], r: 5, src: ['nijf', 'fbi'] },
    knife: { how: ['whole'], pack: ['box'], rank: 2, on: ['floor', 'hard'], r: 21, src: ['ca'] },
    driver: { how: ['whole'], pack: ['box'], rank: 2, on: ['floor'], r: 16, src: ['osac'] },
    phone: { how: ['isolate'], pack: ['faraday'], rank: 1, on: ['floor', 'soft', 'hard'], r: 10, src: ['dfs', 'nist'] },
    note: { how: ['whole'], pack: ['envelope', 'flat', 'paper', 'plastic'], rank: 2, on: ['hard', 'floor'], r: 13, src: ['fbi'] },
    powder: { how: ['whole'], pack: ['plastic'], rank: 2, on: ['hard'], r: 10, src: ['fbi', 'ca'] },
    tablets: { how: ['tweezers', 'whole', 'scoop'], pack: ['plastic', 'tub'], rank: 2, on: ['hard', 'floor'], r: 8, src: ['fbi', 'nij'] },
    soil: { how: ['scoop', 'tweezers', 'whole'], pack: ['tub'], rank: 2, on: ['floor'], r: 12, src: ['osac'] },
    debris: { how: ['scoop', 'whole'], pack: ['airtight'], rank: 1, on: ['scorch'], r: 17, src: ['fbi', 'osac'] },
    stain: { how: ['swab', 'whole'], pack: ['envelope', 'paper'], rank: 2, on: ['soft'], r: 14, light: 'blue', src: ['fbi', 'ca'] },
    glove: { how: ['whole'], pack: ['paper'], rank: 2, on: ['floor'], r: 17, src: ['ohio', 'osac'] },
  };
  const HOW = ['swab', 'tweezers', 'lift', 'powder', 'whole', 'scoop', 'isolate'];
  const PACK = ['paper', 'envelope', 'fold', 'flat', 'box', 'tub', 'airtight', 'plastic', 'faraday'];
  const THINGS = { pen: 8, coin: 5, book: 15, remote: 11, block: 14, leaf: 8, mug: 7, sock: 13, paper: 14, bolt: 5, rag: 15 };

  // Part of a piece of furniture where things can lie: distances from left, top, right and bottom, with the back at the top.
  const INSET = { sofa: [26, 28, 26, 6], armchair: [21, 24, 21, 5], bed: [8, 62, 8, 8], counter: [3, 4, 3, 7], bench: [4, 4, 46, 4] };
  // k: drawing; a: turned, so that the back is at the top (0), right (90), bottom (180) or left (270); on: kinds of surface; flat: lies on the floor
  const ROOMS = {
    W: { floor: 'oak', window: ['top', 220, 380], door: ['bottom', 470, 560],
      furniture: [
        { k: 'rug', x: 185, y: 145, w: 240, h: 150, flat: true }, { k: 'sofa', x: 200, y: 326, w: 210, h: 88, a: 180, on: ['soft'] }, { k: 'glassTable', x: 245, y: 188, w: 120, h: 66, on: ['hard', 'smooth'] },
        { k: 'armchair', x: 52, y: 172, w: 86, h: 88, a: 270, on: ['soft'] }, { k: 'tv', x: 560, y: 130, w: 36, h: 160, a: 90 }, { k: 'bookcase', x: 16, y: 4, w: 150, h: 32 }, { k: 'plant', x: 538, y: 14, w: 50, h: 50 }],
      must: ['glass'], pool: ['driver', 'soil', 'glove', 'fibre', 'hair', 'butt', 'bloodDry', 'phone', 'bottle', 'shoeDust', 'print', 'note'], things: ['book', 'remote', 'pen', 'block', 'mug', 'coin', 'sock'], loose: ['armchair', 'plant', 'glassTable'] },
    K: { floor: 'tile', window: ['top', 150, 250], door: ['left', 270, 360],
      furniture: [
        { k: 'counter', x: 4, y: 4, w: 440, h: 62, on: ['hard', 'smooth'] }, { k: 'sink', x: 165, y: 10, w: 74, h: 44 }, { k: 'stove', x: 330, y: 7, w: 62, h: 52 }, { k: 'fridge', x: 500, y: 4, w: 72, h: 68 },
        { k: 'chair', x: 258, y: 180, w: 44, h: 46 }, { k: 'chair', x: 330, y: 306, w: 44, h: 46, a: 180 }, { k: 'chair', x: 415, y: 246, w: 46, h: 44, a: 90 }, { k: 'woodTable', x: 225, y: 212, w: 180, h: 108, on: ['hard', 'smooth'] }, { k: 'plant', x: 540, y: 360, w: 48, h: 48 }],
      must: ['bloodWet', 'knife'], pool: ['shirt', 'bloodDry', 'hair', 'bottle', 'phone', 'fibre', 'butt', 'glove', 'shoeDust', 'print', 'note'], things: ['mug', 'coin', 'pen', 'paper', 'block', 'leaf'], loose: ['chair', 'plant', 'woodTable'] },
    H: { floor: 'carpet', window: ['right', 50, 150], door: ['bottom', 120, 210],
      furniture: [
        { k: 'bed', x: 210, y: 4, w: 180, h: 212, on: ['soft'] }, { k: 'cabinet', x: 152, y: 4, w: 52, h: 46, on: ['hard', 'smooth'] }, { k: 'cabinet', x: 396, y: 4, w: 52, h: 46, on: ['hard', 'smooth'] },
        { k: 'woodTable', x: 530, y: 185, w: 64, h: 150, on: ['hard', 'smooth'] }, { k: 'officeChair', x: 472, y: 236, w: 50, h: 50 }, { k: 'wardrobe', x: 4, y: 60, w: 58, h: 160, a: 270 }, { k: 'armchair', x: 330, y: 328, w: 84, h: 84, a: 180, on: ['soft'] }],
      must: ['powder'], pool: ['tablets', 'phone', 'note', 'casing', 'hair', 'butt', 'bottle', 'fibre', 'glove', 'stain', 'print', 'bloodDry'], things: ['pen', 'coin', 'paper', 'sock', 'book', 'remote'], loose: ['officeChair', 'armchair', 'woodTable'] },
    G: { floor: 'concrete', window: ['top', 400, 490], door: ['bottom', 185, 325],
      furniture: [
        { k: 'scorch', x: 240, y: 165, w: 120, h: 86, flat: true }, { k: 'bench', x: 60, y: 4, w: 270, h: 66, on: ['hard'] }, { k: 'shelving', x: 545, y: 90, w: 50, h: 200, a: 90 }, { k: 'tyres', x: 24, y: 344, w: 64, h: 64 }, { k: 'tyres', x: 96, y: 350, w: 58, h: 58 },
        { k: 'bike', x: 372, y: 350, w: 178, h: 52 }, { k: 'steel', x: 4, y: 130, w: 52, h: 124, a: 270, on: ['hard', 'smooth'] }],
      must: ['debris'], pool: ['bottle', 'glove', 'butt', 'driver', 'soil', 'hair', 'fibre', 'phone', 'shoeDust', 'print', 'bloodDry'], things: ['bolt', 'rag', 'leaf', 'pen', 'coin', 'paper'], loose: ['bike', 'tyres', 'steel'] },
  };
  const COUNT = { 1: [5, 2, 0], 2: [7, 4, 1], 3: [9, 6, 2] }; // traces, ordinary things, traces that need other light

  function random(text) { // the same text always gives the same numbers
    let a = 2166136261;
    for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function parse(text) {
    const m = /^\s*([WKHG])\s*([123])[\s-]*(\d{4})\s*$/i.exec(text ?? '');
    return m && { room: m[1].toUpperCase(), level: Number(m[2]), code: `${m[1].toUpperCase()}${m[2]}-${m[3]}` };
  }
  const newCode = (room, level) => `${room}${level}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function top(f) { // the part of a piece of furniture on which things can lie
    const [l, t, r, b] = INSET[f.k] ?? [4, 4, 4, 4], side = { 0: [l, t, r, b], 90: [b, l, t, r], 180: [r, b, l, t], 270: [t, r, b, l] }[f.a ?? 0];
    return { x: f.x + side[0], y: f.y + side[1], w: f.w - side[0] - side[2], h: f.h - side[1] - side[3] };
  }
  const inside = (p, b, r) => p.x > b.x + r && p.x < b.x + b.w - r && p.y > b.y + r && p.y < b.y + b.h - r;
  const touches = (p, b, r) => p.x > b.x - r && p.x < b.x + b.w + r && p.y > b.y - r && p.y < b.y + b.h + r;

  function build(code) {
    const { room, level } = parse(code), R = ROOMS[room], rnd = random(code);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const [count, extra, hidden] = COUNT[level], placed = [];
    // A free spot for something of size r on one of the surfaces, or null.
    function spot(on, r, gap) {
      for (let n = 0; n < 1500; n++) {
        const where = pick(on), p = { x: 0, y: 0 };
        if (['floor', 'bare', 'window', 'scorch'].includes(where)) {
          const box = where === 'scorch' ? R.furniture[0] : where === 'window' ? { x: R.window[1] - 10, y: 6, w: R.window[2] - R.window[1] + 20, h: 100 } : { x: 6, y: 6, w: W - 12, h: H - 12 };
          p.x = box.x + rnd() * box.w; p.y = box.y + rnd() * box.h;
          if (!inside(p, box, where === 'scorch' ? r + 6 : r)) continue;
          if (R.furniture.some((f) => (!f.flat || (where === 'bare') || (where === 'floor' && f.k === 'scorch')) && touches(p, f, r + 3))) continue;
        } else {
          const f = pick(R.furniture), box = top(f);
          if (!f.on?.includes(where)) continue;
          p.x = box.x + rnd() * box.w; p.y = box.y + rnd() * box.h;
          if (!inside(p, box, Math.min(r, box.w / 2 - 1, box.h / 2 - 1))) continue;
          if (R.furniture.slice(R.furniture.indexOf(f) + 1).some((g) => touches(p, g, r))) continue; // the sink in the counter
        }
        if (placed.every((q) => dist(p, q) > Math.max(gap, q.r + r + 8))) return p;
      }
      return null;
    }
    const add = (type, thing) => {
      const r = thing ? THINGS[type] : TYPES[type].r, p = spot(thing ? (type === 'leaf' || type === 'bolt' || type === 'sock' || type === 'block' ? ['floor'] : ['floor', 'hard']) : TYPES[type].on, r, 46);
      if (p) placed.push({ type, thing: !!thing, x: p.x, y: p.y, r, turn: Math.floor(rnd() * 360) });
      return !!p;
    };
    const dark = shuffle(R.pool.filter((k) => TYPES[k].light)), plain = shuffle(R.pool.filter((k) => !TYPES[k].light));
    if (!hidden) dark.length = 0;
    const first = plain.filter((k) => TYPES[k].rank === 1), rest = plain.filter((k) => k !== first[0]);
    const queue = [...R.must, ...dark.slice(0, hidden), ...(R.must.some((k) => TYPES[k].rank === 1) ? plain : [first[0], ...rest])]; // always something that is easily lost
    for (const k of queue) if (placed.length < count) add(k);
    const traces = placed.length;
    for (const k of shuffle(R.things)) if (placed.length < traces + extra) add(k, true);

    const flip = rnd() < 0.5, fx = (x) => (flip ? W - x : x);
    for (const p of placed) p.x = fx(p.x);
    const [ws, w1, w2] = R.window, [ds, d1, d2] = R.door;
    const onWall = (side, at) => ({ top: { x: at, y: 0 }, bottom: { x: at, y: H }, left: { x: 0, y: at }, right: { x: W, y: at } })[side];
    const loose = R.loose.map((k) => { const f = R.furniture.find((g) => g.k === k), round = ['plant', 'tyres', 'bike'].includes(k); return { kind: k, fixed: false, x: f.x + (round ? f.w / 2 : 7), y: f.y + (round ? f.h / 2 : 7) }; });
    const points = [...[[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => ({ kind: 'corner', fixed: true, x, y })), { kind: 'door', fixed: true, ...onWall(ds, d1) }, { kind: 'window', fixed: true, ...onWall(ws, w2) }, ...loose]
      .map((p) => ({ ...p, x: fx(p.x) }));
    return { code, room, level, flip, floor: R.floor, window: R.window, door: R.door, furniture: R.furniture, traces: placed.filter((p) => !p.thing), things: placed.filter((p) => p.thing), points: shuffle(points) };
  }

  // Which trace or thing does each marker point at? A second marker at the same trace counts as extra.
  function match(ex, marks) {
    const taken = new Set();
    return marks.map((m) => {
      const near = [...ex.traces, ...ex.things].filter((p) => dist(p, m) <= Math.max(16, p.r + 6)).sort((a, b) => dist(a, m) - dist(b, m))[0];
      if (!near) return { kind: 'nothing' };
      if (near.thing) return { kind: 'thing', type: near.type };
      const i = ex.traces.indexOf(near);
      if (taken.has(i)) return { kind: 'double', trace: i };
      taken.add(i);
      return { kind: 'trace', trace: i };
    });
  }

  // ---------- what the lamp has passed ----------
  const CELL = 20, COLS = W / CELL, ROWS = H / CELL;
  const newSeen = () => ({ white: new Set(), side: new Set(), blue: new Set() });
  function look(seen, light, p) {
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (dist(p, { x: (c + 0.5) * CELL, y: (r + 0.5) * CELL }) < SEEN - 5) seen[light].add(r * COLS + c);
  }
  const cellOf = (p) => Math.min(ROWS - 1, Math.floor(p.y / CELL)) * COLS + Math.min(COLS - 1, Math.floor(p.x / CELL));
  const covered = (seen) => new Set([...seen.white, ...seen.side, ...seen.blue]);
  // Why was a trace missed: never looked there, wrong light, or looked but not marked?
  function whyMissed(trace, seen) {
    const c = cellOf(trace), light = TYPES[trace.type].light;
    if (!covered(seen).has(c)) return 'place';
    return light && !seen[light].has(c) ? 'light_' + light : 'eye';
  }

  // ---------- measuring from two points ----------
  function angle(p, a, b) {
    const d = Math.abs(Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x)) * 180 / Math.PI;
    return d > 180 ? 360 - d : d;
  }
  function measure(p, a, b) {
    const deg = angle(p, a, b), loose = [a, b].filter((q) => !q.fixed);
    return { deg, loose, result: loose.length ? 'loose' : deg < 30 || deg > 150 ? 'flat' : 'good' };
  }
  // Pairs of traces with a different rank: how many are in the right order?
  function order(types) {
    let right = 0, total = 0;
    types.forEach((a, i) => types.slice(i + 1).forEach((b) => { const [x, y] = [TYPES[a].rank, TYPES[b].rank]; if (x !== y) { total++; if (x < y) right++; } }));
    return { right, total };
  }
  return { TYPES, HOW, PACK, THINGS, ROOMS, CELL, COLS, ROWS, parse, newCode, build, match, dist, newSeen, look, covered, cellOf, whyMissed, measure, order, top };
})();
Object.assign(globalThis, { Scene, W, H, SEEN });
