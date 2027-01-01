'use strict';
/* More chores and adventures: the whole house, the endless room, the obstacle course, the lawn, the leaves, the laundry, the car, the snow, the dishes, the plants, washing hands, feeding the cat, making the bed, folding the laundry, making a pizza and getting ready for company.
   game.js calls Chores(api) once, with its drawing helpers, sounds and saved progress. Each job is one object:
   { hint, voice, start(), frame(dt), draw(g), down(), move(), up(), progress(), status() }. Nobody can lose any of them. */
self.Chores = api => {
const { $, rnd, pick, clamp, mixup, box, dot, poly, line, star, heart, vac, cat, tre, bit, duster, shade, scene, furniture, ROOMS, F, TAU, calm, save, keep, beep, voice, hum, SKINS, tick, onExit, onStar, wip, flags, played, hold: holdOn, sure } = api;
const { sofa, plant, table, blocks, cushion, shelf } = furniture, INK = '#2b1d3a';
const cv = $('jc'), g = cv.getContext('2d');
let W = 400, H = 600, S = 1, T = 0, job = null, key = '', sparks = [], ended = false, idle = 0, hintT = 0;
const cam = { x: 0, y: 0 }, ptr = { x: 0, y: 0, on: false, id: null, touch: true };
const lvl = () => save.lvl || 0;
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); return k; };
const say = t => { $('jhint').textContent = t; $('jhint').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $('jhint').hidden = true; }, 4200); };
const burst = (x, y, n, cols, k = 'star', v = 140) => { for (let i = 0; i < n; i++) sparks.push({ k, x, y, vx: rnd(-v, v), vy: rnd(-v, v * .4), g: 220, l: rnd(.5, 1), c: pick(cols) }); };
const GOLD = ['#ffd23f', '#fff', '#f0609a'];
const chime = l => l.forEach((f, i) => beep(f, i * .09, .25, .14));

/* ---------- shared parts ---------- */
const hitBox = (o, x, y, m) => x > o.x - m && x < o.x + o.w + m && y > o.y - m && y < o.y + o.h + m;
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return Math.hypot(px - ax - u * dx, py - ay - u * dy); };
// Something that follows the finger and slides along whatever is in the way
const mover = (x, y, m, free) => ({ x, y, r: m, free, px: x, py: y, a: -Math.PI / 2, moving: false,
  go(tx, ty, dt, sp) {
    this.px = this.x; this.py = this.y; const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), s = Math.min(d * (1 - Math.exp(-dt * 15)), sp * dt); this.moving = s > .3; if (d < 1) return;
    const n = Math.ceil(s / 6); for (let i = 0; i < n; i++) { const nx = this.x + dx / d * s / n, ny = this.y + dy / d * s / n; const okx = free(nx, this.y, m), oky = free(this.x, ny, m); if (okx) this.x = nx; if (free(this.x, ny, m)) this.y = ny;
      // caught on a corner: slip around it, so pushing straight ahead still works
      const st = s / n; if (!okx && Math.abs(dx) > Math.abs(dy)) { for (let e = 3; e <= 24; e += 3) { const k = [1, -1].find(k => free(nx, this.y + k * e, m) && free(this.x, this.y + k * Math.min(st, e), m)); if (k) { this.y += k * Math.min(st, e); break; } } }
      else if (!oky && Math.abs(dy) > Math.abs(dx)) { for (let e = 3; e <= 24; e += 3) { const k = [1, -1].find(k => free(this.x + k * e, ny, m) && free(this.x + k * Math.min(st, e), this.y, m)); if (k) { this.x += k * Math.min(st, e); break; } } } }
  } });
// Floor or grass that gets cleaned. Only spots that can really be reached count, so every job can be finished
const cover = (ww, wh, m, R, free, sx, sy, inArea = () => true) => {
  const q = 12, cols = Math.ceil(ww / q), rows = Math.ceil(wh / q), seen = new Uint8Array(cols * rows), stack = [[sx / q | 0, sy / q | 0]], c = 18, cc = Math.ceil(ww / c), cr = Math.ceil(wh / c), ok = new Uint8Array(cc * cr), k = Math.ceil(R / c);
  while (stack.length) { const [i, j] = stack.pop(); if (i < 0 || j < 0 || i >= cols || j >= rows || seen[j * cols + i]) continue; const x = i * q + 6, y = j * q + 6; if (!free(x, y, m)) continue; seen[j * cols + i] = 1; stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    const a = x / c | 0, b = y / c | 0; for (let v = Math.max(0, b - k); v <= Math.min(cr - 1, b + k); v++) for (let u = Math.max(0, a - k); u <= Math.min(cc - 1, a + k); u++) if (Math.hypot(u * c + 9 - x, v * c + 9 - y) < R - 3) ok[v * cc + u] = 1; }
  const cells = []; for (let v = 0; v < cr; v++) for (let u = 0; u < cc; u++) { const x = u * c + 9, y = v * c + 9; if (ok[v * cc + u] && inArea(x, y)) cells.push({ x, y, on: 1 }); }
  return { cells, n: 0, sweep(ax, ay, bx, by, r) { let hit = 0; const lx = Math.min(ax, bx) - r, hx = Math.max(ax, bx) + r, ly = Math.min(ay, by) - r, hy = Math.max(ay, by) + r; for (const p of cells) if (p.on && p.x > lx && p.x < hx && p.y > ly && p.y < hy && segD(p.x, p.y, ax, ay, bx, by) < r) { p.on = 0; hit++; } this.n += hit; return hit; }, get done() { return cells.length ? this.n / cells.length : 1; },
    near(x, y) { let b = null, bd = 1e9; for (const p of cells) if (p.on) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b; } };
};
// Jobs end at 95%, or at 88% once nothing new has been cleaned for 15 seconds, so nobody gets stuck on a last speck
// The camera waits while the vacuum is near the middle, so small careful moves don't shift the floor
const follow = (m, ww, wh, dt) => { const dx = m.x - cam.x - W / 2, dy = m.y - cam.y - H / 2, zx = W * .16, zy = H * .15; if (Math.abs(dx) > zx) cam.x += (dx - Math.sign(dx) * zx) * Math.min(1, dt * 2.6); if (Math.abs(dy) > zy) cam.y += (dy - Math.sign(dy) * zy) * Math.min(1, dt * 2.6); hold(ww, wh); };
const hold = (ww, wh) => { cam.x = ww < W ? (ww - W) / 2 : clamp(cam.x, 0, ww - W); cam.y = wh < H ? (wh - H) / 2 : clamp(cam.y, 0, wh - H); };
const center = (m, ww, wh) => { cam.x = m.x - W / 2; cam.y = m.y - H / 2; hold(ww, wh); };
const lift = () => ptr.touch ? 38 : 0, aim = () => [ptr.x + cam.x, ptr.y + cam.y - lift()];
// The vacuum with its hose and head
const rig = (m, can, R, bag, dt = 0) => {
  const dx = m.x - can.x, dy = m.y - can.y, d = Math.hypot(dx, dy) || 1; if (d > 74) { can.x = m.x - dx / d * 74; can.y = m.y - dy / d * 74; } else if (d < 52) { can.x = m.x - dx / d * 52; can.y = m.y - dy / d * 52; }
  const a = Math.atan2(m.y - can.y, m.x - can.x), ca = Math.cos(a), sa = Math.sin(a), hose = g => { g.moveTo(can.x + ca * 24, can.y + sa * 24); g.quadraticCurveTo((can.x + m.x) / 2 - sa * 9, (can.y + m.y) / 2 + ca * 9, m.x, m.y); };
  g.save(); g.translate(m.x, m.y); g.rotate(a); g.scale(1, R / 35); box(g, -12, -31, 24, 62, 9, SKINS[save.skin][2]); box(g, -12, -31, 17, 62, 8, SKINS[save.skin][1]); box(g, 7, -26, 5, 52, 2, INK); g.restore();
  line(g, INK, 13, hose); g.setLineDash([2, 9]); line(g, '#7d7391', 9, hose); g.setLineDash([]); const j = m.moving && !calm ? Math.sin(T * 60) * .9 : 0; g.save(); g.translate(can.x + j, can.y + j); vac(g, 0, 0, save.skin, bag, T); g.restore();
};
const arrow = (m, p) => { if (!p) return; const a = Math.atan2(p.y - m.y, p.x - m.x), d = Math.hypot(p.x - m.x, p.y - m.y); if (d < 110) return; const r = 78 + (calm ? 0 : Math.sin(T * 6) * 5); g.save(); g.translate(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r); g.rotate(a); poly(g, '#fff', 20, 0, -12, -17, -5, 0, -12, 17); poly(g, '#f0433a', 14, 0, -8, -11, -2, 0, -8, 11); g.restore(); };
const glint = c => { for (const p of c.cells) if (p.on && (p.x + p.y | 0) % 4 === 0 && p.x > cam.x - 9 && p.x < cam.x + W + 9 && p.y > cam.y - 9 && p.y < cam.y + H + 9) star(g, p.x, p.y, 4 + Math.sin(T * 6 + p.x) * 2, '#fff'); };
const inView = (x, y, m = 60) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;
const thaw = (f, l, on, r, colors) => { let n = 0; l.forEach((p, i) => { if (on[i] !== '0') return; p.on = 0; n++; if (colors) dot(f, p.x, p.y, r, colors(p)); }); if (!colors) { f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000'; f.beginPath(); for (const p of l) if (!p.on) { f.moveTo(p.x + r, p.y); f.arc(p.x, p.y, r, 0, TAU); } f.fill(); f.globalCompositeOperation = 'source-over'; } return n; };
const r2 = n => Math.round(n * 100) / 100;
const erase = (f, ax, ay, bx, by, r) => { f.globalCompositeOperation = 'destination-out'; f.lineCap = 'round'; f.lineWidth = r * 2; f.strokeStyle = '#000'; f.beginPath(); f.moveTo(ax, ay); f.lineTo(bx + .01, by); f.stroke(); f.globalCompositeOperation = 'source-over'; };
const suck = (bits, m, R, dt) => { let n = 0; for (const b of bits) { if (!b.q && segD(b.x, b.y, m.px, m.py, m.x, m.y) < R + 7) b.q = .01; if (b.q && b.q < 1) { b.q = Math.min(1, b.q + dt * 5); b.x += (m.x - b.x) * b.q * .5; b.y += (m.y - b.y) * b.q * .5; b.r += dt * 12; if (b.q >= 1) { n++; } } } if (n) beep(rnd(420, 760), 0, .07, .08, rnd(900, 1200)); return n; };
const bitAt = (x, y, cols) => { const h = Math.random(); return { k: h < .5 ? 'bit' : h < .8 ? 'fur' : 'bun', x, y, r: rnd(0, TAU), s: rnd(.8, 1.25), c: pick(cols), q: 0, h: Math.random() }; };
const bolt = (x, y) => { g.save(); g.translate(x, y); const z = calm ? 1 : 1 + Math.sin(T * 4) * .08; g.scale(z, z); dot(g, 0, 0, 28, '#ffe27a77'); box(g, -11, -15, 22, 32, 5, '#27a567'); box(g, -5, -20, 10, 6, 2, INK); poly(g, '#ffd23f', 3, -12, -8, 3, -1, 3, -3, 14, 8, -2, 1, -2); g.restore(); };
const BR = () => [35, 26, 21][lvl()];

const JOBS = {};
/* ---------- the whole house: six rooms, joined by doorways ---------- */
JOBS.house = (() => {
  const TW = 414, TH = 480, B = 14, PLAN = [[1, 5], [0, 3], [2, 4]], DOOR = { 0: 8, 3: 66, 2: 194, 4: 206 }; // where the door in each back wall is
  const ww = TW * 2 + B, wh = TH * 3 + B; let floor, film, f, solids, m, can, c, bits, got, bag, clean, mode = '', going, time, goal, late, rob, mine, grid;
  const bestKey = () => lvl() + '-house', mmss = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); }, share = n => Math.round(n / c.cells.length * 100);
  // the robot always heads for the nearest dirty spot it can drive to
  const GC = 18, gw = Math.ceil(ww / GC), gh = Math.ceil(wh / GC), RV = () => [42, 58, 82][lvl()];
  const route = () => { const s = Math.floor(rob.y / GC) * gw + Math.floor(rob.x / GC), from = new Int32Array(gw * gh).fill(-1), q = [s]; from[s] = s; for (let h = 0; h < q.length; h++) { const n = q[h], cell = grid.dirt[n]; if (cell && cell.on) { const p = []; for (let k = n; k !== s; k = from[k]) p.unshift(k); return p.length ? p : [n]; } for (const d of [1, -1, gw, -gw]) { const k = n + d; if (k >= 0 && k < from.length && from[k] < 0 && grid.walk[k]) { from[k] = n; q.push(k); } } } return []; };
  const free = (x, y, r) => x > r + B && x < ww - r - B && y > F + r && y < wh - r - B && !solids.some(o => hitBox(o, x, y, o.wall ? r : r - 3));
  const drive = dt => {
    let go = RV() * dt; while (go > .01) { if (!rob.path.length) { rob.path = route(); if (!rob.path.length) return; } const k = rob.path[0], tx = k % gw * GC + 9, ty = (k / gw | 0) * GC + 9, dx = tx - rob.x, dy = ty - rob.y, d = Math.hypot(dx, dy); if (d > .5) rob.a = Math.atan2(dy, dx); const st = Math.min(go, d), ox = rob.x, oy = rob.y; if (d > .01) { rob.x += dx / d * st; rob.y += dy / d * st; } go -= Math.max(st, .01); rob.n += c.sweep(ox, oy, rob.x, rob.y, 22); erase(f, ox, oy, rob.x, rob.y, 22); if (st >= d - .01) rob.path.shift(); }
    for (const b of bits) if (!b.q && Math.hypot(b.x - rob.x, b.y - rob.y) < 24) b.q = 1;
  };
  const robot = (x, y) => { dot(g, x + 3, y + 7, 25, '#0003', 22); dot(g, x, y, 25, '#2a5aa3'); dot(g, x, y - 1, 23, '#3a7bd5'); dot(g, x, y - 1, 16, '#cfe2fb'); const a = rob.a, ex = Math.cos(a) * 4, ey = Math.sin(a) * 3; [-1, 1].forEach(i => { dot(g, x + i * 6 + ex, y - 4 + ey, 4.6, '#fff'); dot(g, x + i * 6 + ex * 1.3, y - 4 + ey * 1.3, 2.8, INK); }); line(g, INK, 2.2, g => g.arc(x + ex, y + 3 + ey, 4.5, .3, Math.PI - .3)); line(g, '#2a5aa3', 3, g => { g.moveTo(x, y - 22); g.lineTo(x, y - 31); }); dot(g, x, y - 33, 4.5, !calm && going && T * 3 % 2 < 1 ? '#ff6b5e' : '#ffd23f'); };
  return { name: 'Whole house', get hint() { return mode === 'robot' ? 'Race the robot!' : mode === 'clock' ? 'Beat the clock!' : 'Vacuum every room. Go through the doors!'; }, get voice() { return mode === 'robot' ? 'racego' : mode === 'clock' ? 'clock' : 'jhouse'; }, ww, wh,
    get done() { if (mode === 'robot') { const a = share(mine), b = 100 - a; return a > b ? `You cleaned ${a}%, and the robot cleaned ${b}%!` : `Great teamwork! You cleaned ${a}%, and the robot ${b}%.`; } if (mode === 'clock') return late ? `All clean in ${mmss(time)}! The time to beat is ${mmss(goal)}.` : `You beat the clock: ${mmss(time)}!`; return 'The whole house is spotless!'; },
    get dv() { return ['dhouse', ...(mode === 'robot' ? [mine * 2 > c.cells.length ? 'rwin' : 'rlose'] : mode === 'clock' && !late ? ['beat'] : [])]; },
    get racing() { return !!mode; },
    // asked each time a new house is started
    ask(go) { const b = save.best[bestKey()]; holdOn('Whole house', b ? `Your best time is ${mmss(b / 10)}.` : 'Just clean, or make it a race?', [['Just clean', ''], ['Race the clock', 'clock'], ['Race the robot', 'robot']].map(([t, k]) => [t, () => { mode = k; go(); }])); voice(['racewhat']); },
    start() {
      solids = []; floor = canvas(ww, wh); const k = floor.getContext('2d'), fur = []; k.fillStyle = INK; k.fillRect(0, 0, ww, wh);
      PLAN.forEach((r, j) => r.forEach((id, i) => { const x = B + i * TW, y = j * TH, R = ROOMS[id]; k.save(); k.translate(x, y); k.beginPath(); k.rect(0, 0, 400, TH); k.clip(); scene(k, R, 400, TH); const it = R.items(400, TH); it.forEach(o => o.d(k, o)); k.restore();
        for (const o of it) solids.push({ x: x + o.x, y: y + o.y, w: o.w, h: o.h }); fur.push([id, x, y]);
        if (j) { const d = DOOR[id]; solids.push({ x: x - B, y, w: d + B, h: F, wall: 1 }, { x: x + d + 98, y, w: 400 - d - 98 + B, h: F, wall: 1 }); k.fillStyle = '#8a4f2a'; k.fillRect(x + d - 6, y, 110, F + 3); k.fillStyle = '#d99c5a'; k.fillRect(x + d, y, 98, F + 5); k.fillStyle = '#0002'; for (let q = 12; q < 98; q += 14) k.fillRect(x + d + q, y, 2, F + 5); } else solids.push({ x: x - B, y, w: TW + B, h: F, wall: 1 });
        if (i) { k.fillStyle = '#d99c5a'; k.fillRect(x - B, y + 372, B, 96); solids.push({ x: x - B, y, w: B, h: 372, wall: 1 }, { x: x - B, y: y + 468, w: B, h: TH - 468, wall: 1 }); } }));
      m = mover(B + 215, TH + 330, 13, free); can = { x: m.x, y: m.y + 60 }; const R = BR();
      const inRoom = (x, y) => (x - B) % TW < 398 && (x - B) % TW > 2 && y % TH > F + 2; c = cover(ww, wh, 13, R, free, m.x, m.y, inRoom);
      for (const p of c.cells) p.r = (p.y / TH | 0) * 2 + ((p.x - B) / TW | 0); clean = Array.from({ length: 6 }, () => [0, 0]); for (const p of c.cells) clean[p.r][1]++;
      film = canvas(ww, wh); f = film.getContext('2d'); f.fillStyle = 'rgba(112,92,74,.46)'; for (const p of c.cells) f.fillRect(p.x - 9, p.y - 9, 18, 18);
      bits = []; const n = c.cells.length / 9 * [.8, 1, 1.2][lvl()] | 0; for (let i = 0; i < n; i++) { const p = pick(c.cells), id = PLAN[p.r >> 1][p.r & 1]; bits.push(bitAt(p.x + rnd(-6, 6), p.y + rnd(-6, 6), ROOMS[id].bits)); }
      got = 0; bag = .05; center(m, ww, wh); going = late = false; time = mine = 0; goal = (save.best[bestKey()] || [3000, 3900, 4800][lvl()]) / 10;
      grid = { walk: new Uint8Array(gw * gh), dirt: [] }; for (let i = 0; i < gw * gh; i++) grid.walk[i] = free(i % gw * GC + 9, (i / gw | 0) * GC + 9, 13) ? 1 : 0; for (const p of c.cells) grid.dirt[Math.floor(p.y / GC) * gw + Math.floor(p.x / GC)] = p;
      rob = { x: B + TW + 9 * 18, y: TH * 2 + 9 * 18 + 90, a: 0, path: [], n: 0 }; for (let r = 0; r < 12 && !grid.walk[Math.floor(rob.y / GC) * gw + Math.floor(rob.x / GC)]; r++) rob.y += GC;
    },
    pack: () => c.n ? { race: mode, tm: r2(time), late: late ? 1 : 0, gl: goal, me: mine, rb: [r2(rob.x), r2(rob.y), rob.n], c: flags(c.cells), m: [r2(m.x), r2(m.y)], g: r2(bag), b: bits.filter(b => !b.q).map(b => [b.k, r2(b.x), r2(b.y), r2(b.r), r2(b.s), b.c, r2(b.h)]) } : null,
    revive(o) { if (o.c.length !== c.cells.length) return false; mode = o.race === 'clock' || o.race === 'robot' ? o.race : ''; time = +o.tm || 0; late = !!o.late; goal = +o.gl || goal; mine = +o.me || 0; if (o.rb && grid.walk[Math.floor(o.rb[1] / GC) * gw + Math.floor(o.rb[0] / GC)])[rob.x, rob.y, rob.n] = o.rb; c.n = thaw(f, c.cells, o.c, 15); bits = o.b.map(b => ({ k: b[0], x: b[1], y: b[2], r: b[3], s: b[4], c: b[5], h: b[6], q: 0 })); bag = o.g;[m.x, m.y] = o.m; can = { x: m.x, y: m.y + 60 }; for (const p of c.cells) if (!p.on) clean[p.r][0]++; clean.forEach(r => { if (r[0] >= r[1] * .94) r.ok = 1; }); center(m, ww, wh); return true; },
    left: () => { const n = clean.filter(r => r.ok).length; return n ? `You cleaned ${n} of 6 rooms.` : `You left the house ${Math.floor(c.done * 100)}% clean.`; },
    frame(dt) {
      if (ptr.on) going = true;
      if (going && !ended && mode === 'clock') { time += dt; if (!late && time > goal) { late = true; say('Time’s up, but you can still finish!'); voice(['late'], 2); } }
      if (going && !ended && mode === 'robot') drive(dt);
      if (ptr.on) { m.go(...aim(), dt, 560); const h = c.sweep(m.px, m.py, m.x, m.y, BR()); if (h) { mine += h; idle = 0; bag = Math.min(1, bag + h / c.cells.length); } erase(f, m.px, m.py, m.x, m.y, BR()); } else m.moving = false;
      got += suck(bits, ptr.on ? m : { ...m, px: -99, py: -99, x: m.x, y: m.y }, ptr.on ? BR() : -99, dt); hum(ptr.on);
      clean.forEach(r => { r[0] = 0; }); for (const p of c.cells) if (!p.on) clean[p.r][0]++; clean.forEach((r, i) => { if (!r.ok && r[0] >= r[1] * .94) { r.ok = 1; chime([659, 784, 1047]); say(ROOMS[PLAN[i >> 1][i & 1]].n + ' is clean!'); burst(m.x, m.y, 16, GOLD); } });
      follow(m, ww, wh, dt); if ((c.done >= .95 || c.done >= .88 && idle > 15) && !ended) { for (const b of bits) if (!b.q) b.q = .01; c.cells.forEach(p => { p.on = 0; }); c.n = c.cells.length; clean.forEach(r => { r.ok = 1; }); f.clearRect(0, 0, ww, wh); let plus = 0; if (mode === 'robot') { const all = c.cells.length, left = all - mine - rob.n; mine += Math.round(left * mine / Math.max(1, mine + rob.n)); rob.n = all - mine; plus = mine * 2 > all ? 1 : 0; } if (mode === 'clock') { plus = late ? 0 : 1; const b = save.best[bestKey()], t = Math.max(1, Math.round(time * 10)); if (!b || t < b) save.best[bestKey()] = t; } finish(plus); }
    },
    draw() { g.drawImage(floor, 0, 0); g.drawImage(film, 0, 0); for (const b of bits) if (b.q < 1 && inView(b.x, b.y)) bit(g, b); if (c.done > .8) glint(c); PLAN.flat().forEach((id, i) => { const [x, y] = ROOMS[id].cat(400, TH); if (i === 2) cat(g, B + (i % 2) * TW + x, (i >> 1) * TH + y, T, ended ? 'happy' : ''); }); if (mode === 'robot') robot(rob.x, rob.y); rig(m, can, BR(), bag); if (!ended && (c.done > .8 || idle > 6)) arrow(m, c.near(m.x, m.y)); },
    over() { if (mode) { const t = mode === 'clock' ? late ? 'Keep going!' : mmss(goal - time) + ' left' : ''; g.font = '700 17px Fredoka,sans-serif'; g.textAlign = 'left'; if (t) { box(g, 10, 9, g.measureText(t).width + 26, 34, 14, '#fff'); g.fillStyle = INK; g.fillText(t, 23, 32); } else { const a = share(mine), b = share(rob.n), w = 214; box(g, 10, 9, w, 38, 13, '#fff'); g.fillStyle = INK; g.fillText(`You ${a}%`, 21, 27); g.textAlign = 'right'; g.fillText(`Robot ${b}%`, 10 + w - 11, 27); box(g, 21, 33, w - 22, 8, 4, '#dcd6e4'); if (a) box(g, 21, 33, (w - 22) * a / 100, 8, 4, SKINS[save.skin][1]); if (b) box(g, 21 + (w - 22) * (1 - b / 100), 33, (w - 22) * b / 100, 8, 4, '#3a7bd5'); } }
      const z = 24, x = W - 2 * z - 14, y = 10; box(g, x - 5, y - 5, 2 * z + 10, 3 * z + 10, 8, '#fff'); clean.forEach((r, i) => { const q = r[0] / r[1], a = x + (i % 2) * z, b = y + (i >> 1) * z; box(g, a + 1, b + 1, z - 2, z - 2, 4, '#c9b39c'); if (r.ok) { box(g, a + 1, b + 1, z - 2, z - 2, 4, '#4cb944'); star(g, a + z / 2, b + z / 2, 8, '#ffd23f'); } else { g.fillStyle = '#8fd67f'; g.fillRect(a + 2, b + z - 2 - (z - 4) * q, z - 4, (z - 4) * q); } }); dot(g, x + (m.x - B) / TW * z, y + m.y / TH * z, 4.5, INK); dot(g, x + (m.x - B) / TW * z, y + m.y / TH * z, 3, SKINS[save.skin][1]); },
    progress: () => c.done / .95, status: () => `${clean.filter(r => r.ok).length} of 6 rooms`,
    bot: () => ({ m, near: c.near(m.x, m.y), c }) };
})();
/* ---------- the endless room ---------- */
JOBS.endless = (() => {
  let m, can, items, bits, bolts, top, start, power, bag, film, spare, off, best, got, dust, told, rx, ry; const FL = [['#e2a867', '#d99c5a'], ['#fff6e0', '#f7d67c'], ['#9fdcf5', '#8ed0ec'], ['#b9e6a5', '#a9db94'], ['#e6d9f2', '#d9c8ea']], CAP = [55, 48, 42];
  const free = (x, y, r) => x > r && x < W - r && y > cam.y + r && y < cam.y + H - r && !items.some(o => hitBox(o, x, y, r)), dirt = 'rgba(112,92,74,.4)';
  const grow = () => { while (top > cam.y - 260) { top -= 210; const n = Math.max(1, Math.round(W / 400 * (Math.random() < .3 + lvl() * .15 ? 2 : 1))); for (let i = 0; i < n; i++) { const make = pick([table, plant, blocks, cushion]), slot = W / n, o = make(Math.round(i * slot + rnd(6, Math.max(8, slot - make(0, 0).w - 6))), Math.round(top + rnd(10, 80))); if (n < 2 || o.w < slot - 110 || i % 2 === 0) { if (make === plant) o.dusty = 1; items.push(o); } }
      const spot = () => { for (let z = 0; z < 30; z++) { const x = rnd(26, W - 26), y = top + rnd(0, 205); if (!items.some(o => hitBox(o, x, y, 20))) return [x, y]; } return null; };
      for (let i = 0; i < 13 * W / 400; i++) { const p = spot(); if (p) bits.push(bitAt(...p, ['#8a5a33', '#54b3e8', '#f0433a'])); } if (Math.random() < .55) { const p = spot(); if (p) bolts.push({ x: p[0], y: p[1] }); } } };
  const feet = () => Math.max(0, Math.round((start - cam.y) / 30));
  // a finger that starts on a dusty plant dusts it, and the vacuum waits. A clean plant charges the battery.
  const RUB = () => [90, 160, 240][lvl()], on = (p, X, Y) => hitBox(p, X, Y + cam.y, 14);
  return { name: 'Endless room', hint: 'Keep going! Grab batteries to go farther.', voice: 'jendless', dv: 'dendless', get done() { return `You went ${feet()} feet!` + (best ? ' That’s your best!' : ` Your best is ${save.far} feet.`); },
    start() { cam.x = cam.y = 0; items = []; bits = []; bolts = []; dust = null; told = false; got = 0; best = false; start = 0; top = H * .45; power = CAP[lvl()]; bag = .05; m = mover(W / 2, H * .7, 15, free); can = { x: m.x, y: m.y + 60 }; film = canvas(W, H); spare = canvas(W, H); off = 0; const f = film.getContext('2d'); f.fillStyle = dirt; f.fillRect(0, 0, W, H); grow(); },
    frame(dt) {
      if (ended) { hum(false); return; } const f = film.getContext('2d');
      if (!told && items.some(o => o.dusty && o.y > cam.y && o.y < cam.y + H)) { told = true; say('Rub a plant to dust it!'); voice(['ndust'], 1); }
      if (!ptr.on) dust = null;
      if (dust) { const d = Math.hypot(ptr.x - rx, ptr.y - ry); rx = ptr.x; ry = ptr.y; if (on(dust, ptr.x, ptr.y) && d) { dust.rub = (dust.rub || 0) + d; if (dust.rub >= RUB()) { dust.dusty = 0; power += 10; chime([784, 988, 1175]); burst(dust.x + 23, dust.y + 30, 14, ['#ffd23f', '#fff']); say('Dusted! More power!'); dust = null; ptr.on = false; } } }
      if (ptr.on && !dust) { m.go(...aim(), dt, 520); erase(f, m.px, m.py - cam.y, m.x, m.y - cam.y, BR()); } else m.moving = false; hum(ptr.on && !dust);
      const n = suck(bits, m, ptr.on ? BR() : -99, dt); got += n; power += n * .3; bag = Math.min(1, bag + n * .01); if ((feet() || ptr.on || got) && !dust) power -= dt * (1 + feet() / 700);
      for (const b of bolts) if (!b.got && Math.hypot(b.x - m.x, b.y - m.y) < BR() + 18) { b.got = 1; power += 10; chime([523, 784, 1047]); burst(b.x, b.y, 14, ['#ffd23f']); say('More power!'); }
      power = Math.min(power, CAP[lvl()]); const line2 = cam.y + H * .56; if (!dust && m.y < line2) { off += (line2 - m.y) * Math.min(1, dt * 3); const d = Math.floor(off); if (d) { off -= d; cam.y -= d; const s = spare.getContext('2d'); s.clearRect(0, 0, W, H); s.drawImage(film, 0, d); s.fillStyle = dirt; s.fillRect(0, 0, W, d);[film, spare] = [spare, film]; } }
      if (m.y > cam.y + H - 16) m.y = cam.y + H - 16; grow(); items = items.filter(o => o.y < cam.y + H + 140); bits = bits.filter(b => b.q < 1 && b.y < cam.y + H + 40); bolts = bolts.filter(b => !b.got && b.y < cam.y + H + 40);
      // slid under something at the bottom edge: step to the nearest open floor
      if (!free(m.x, m.y, 12)) for (let r = 6; r < 260; r += 6) { const p = [[m.x - r, m.y], [m.x + r, m.y], [m.x, m.y - r]].find(p => free(p[0], p[1], 15)); if (p) { [m.x, m.y] = p; break; } }
      if (power <= 0) { const n = feet(); best = n > (save.far || 0); if (best) save.far = n; finish(best ? 1 : 0); }
    },
    draw() { const s = 40, y0 = Math.floor(cam.y / s) * s; for (let y = y0; y < cam.y + H; y += s) { const p = FL[((Math.floor(-y / 1600) % 5) + 5) % 5]; for (let x = 0, i = 0; x < W; x += s, i++) { g.fillStyle = p[Math.abs(i + Math.round(y / s)) % 2]; g.fillRect(x, y, s, s); } } g.drawImage(film, 0, cam.y); for (const b of bits) bit(g, b); for (const b of bolts) bolt(b.x, b.y); for (const o of items) { o.d(g, o); if (o.dusty) { [[8, 4], [34, 2], [22, 18], [6, 28], [40, 24]].forEach(([a, b]) => dot(g, o.x + a, o.y + b, 5, '#b9aea0')); ring([o.x + 23, o.y + 30], 38 + Math.sin(T * 4) * 2); if (o.rub) { box(g, o.x, o.y + 68, 46, 8, 4, '#0003'); box(g, o.x, o.y + 68, 46 * Math.min(1, o.rub / RUB()), 8, 4, '#ffd23f'); } } } rig(m, can, BR(), bag); if (dust) duster(g, ptr.x, ptr.y + cam.y, .25 + Math.sin(T * 22) * .15); },
    down() { dust = items.find(o => o.dusty && on(o, ptr.x, ptr.y)) || null; rx = ptr.x; ry = ptr.y; },
    spots: () => ({ plants: items.filter(o => o.dusty).map(o => [o.x + 23, o.y + 30 - cam.y]), power, at: [m.x, m.y - cam.y], cam: cam.y }),
    progress: () => clamp(power / CAP[lvl()], 0, 1), low: true, status: () => `${feet()} feet`, bot: () => ({ m, near: { x: W / 2, y: m.y - 200 } }) };
})();
/* ---------- the obstacle course: the cat rides the vacuum ---------- */
JOBS.ride = (() => {
  const TWD = 380; let x, y, sp, things, len, coins, total, air, bump, tx, base, said;
  const V = () => [165, 235, 295][lvl()];
  const puddle = (X, Y) => ({ x: X, y: Y, w: 74, h: 40, wet: 1, d(g, o) { dot(g, o.x + 37, o.y + 20, 37, '#54b3e8', 20); dot(g, o.x + 28, o.y + 14, 12, '#a5e3ff', 5); } });
  const cone = (X, Y) => ({ x: X, y: Y, w: 44, h: 50, d(g, o) { box(g, o.x, o.y + 40, 44, 10, 4, '#cf5a12'); poly(g, '#ff8a1f', o.x + 16, o.y, o.x + 28, o.y, o.x + 38, o.y + 42, o.x + 6, o.y + 42); poly(g, '#fff', o.x + 13, o.y + 14, o.x + 31, o.y + 14, o.x + 34, o.y + 26, o.x + 10, o.y + 26); } });
  return { name: 'Obstacle course', high: true, hint: 'Steer with your finger. Collect the coins!', voice: 'jride', dv: 'dride', get done() { return `You made it! ${coins} of ${total} coins.`; },
    start() {
      base = (W - TWD) / 2; x = tx = W / 2; y = 0; sp = 0; air = bump = coins = 0; said = false; things = []; len = V() * 42; let lane = 2; const LX = i => base + 45 + i * 72.5;
      for (let d = 420, i = 0; d < len - 260; d += 215, i++) { const ramp = i % 5 === 3, was = lane; lane = clamp(lane + pick([-2, -1, 1, 2]), 0, 4); if (lane === was) lane = was ? was - 1 : 1;
        if (ramp) { things.push({ k: 'ramp', x: LX(was), y: -d }); for (let n = 0; n < 4; n++) things.push({ k: 'coin', x: LX(was), y: -d - 60 - n * 38, hi: 1 }); things.push({ k: 'ob', o: puddle(LX(was) - 37, -d - 130) }); lane = was; }
        else { for (let n = 0; n < 4; n++) things.push({ k: 'coin', x: LX(was) + (LX(lane) - LX(was)) * (n + .5) / 4, y: -d - 20 - n * 38 }); const open = [lane, clamp(lane + (lane > 2 ? -1 : 1), 0, 4)], spots = mixup([0, 1, 2, 3, 4].filter(q => !open.includes(q))).slice(0, 1 + (Math.random() < .35 + lvl() * .25 ? 1 : 0)); for (const q of spots) { const make = pick([cone, cone, plant, puddle, blocks]), o = make(LX(q) - make(0, 0).w / 2, -d - 175); things.push({ k: 'ob', o }); } } }
      total = things.filter(t => t.k === 'coin').length; cam.x = 0; cam.y = -H * .74;
    },
    frame(dt) {
      if (ended) { hum(false); y -= sp * dt; sp *= .96; cam.y = y - H * .74; return; }
      if (ptr.on) tx = ptr.x; else if (!said && y < -30) said = true; tx = clamp(tx, base + 26, base + TWD - 26); const px = x; x += (tx - x) * Math.min(1, dt * 9); sp += (V() * (bump ? .4 : 1) - sp) * Math.min(1, dt * 3); y -= sp * dt; air = Math.max(0, air - dt); bump = Math.max(0, bump - dt); hum(true); cam.y = y - H * .74; this.lean = (x - px) / Math.max(dt, .01) / 900;
      for (const t of things) { if (t.got) continue; if (t.k === 'coin') { if (Math.hypot(t.x - x, t.y - y) < 34 && (!t.hi || air || lvl() === 0)) { t.got = 1; coins++; beep(988, 0, .08, .13); beep(1319, .07, .16, .13); burst(t.x, t.y, 5, ['#ffd23f'], 'star', 80); } }
        else if (t.k === 'ramp') { if (Math.abs(t.x - x) < 42 && Math.abs(t.y - y) < 20 && !air) { air = Math.max(.95, 185 / V()); t.got = 0; beep(330, 0, .4, .15, 990); } }
        else if (!air && !bump && hitBox(t.o, x, y, 14)) { bump = 1.1; t.got = t.o.wet ? 0 : 1; if (t.o.wet) { say('Splash!'); burst(x, y, 14, ['#54b3e8', '#a5e3ff'], 'dirt'); beep(500, 0, .3, .12, 160); } else { say('Bonk! Keep going!'); t.fly = 1; beep(200, 0, .2, .15, 90); } } }
      if (-y >= len) finish(coins >= total * .8 ? 1 : 0);
    },
    draw() {
      g.fillStyle = '#4cb944'; g.fillRect(0, cam.y, W, H); box(g, base - 10, cam.y - 20, TWD + 20, H + 40, 0, '#fff'); g.fillStyle = '#e2a867'; g.fillRect(base, cam.y, TWD, H); for (let q = Math.floor(cam.y / 52) * 52; q < cam.y + H; q += 52) { g.fillStyle = '#d99c5a'; g.fillRect(base, q, TWD, 26); } for (let q = Math.floor(cam.y / 60) * 60, i = q / 60; q < cam.y + H; q += 60, i++) { const k = i % 2 ? '#f0433a' : '#fff'; g.fillStyle = k; g.fillRect(base - 10, q, 10, 60); g.fillRect(base + TWD, q, 10, 60); }
      for (const Y of [-20, -len]) for (let i = 0; i < 19; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? INK : '#fff'; g.fillRect(base + i * 20, Y - 40 + j * 20, 20, 20); }
      for (const t of things) { const ty = t.o ? t.o.y : t.y; if (ty < cam.y - 90 || ty > cam.y + H + 40) continue; if (t.k === 'coin') { if (!t.got) { const w = calm ? 1 : Math.abs(Math.cos(T * 3 + t.y * .02)) * .7 + .3; if (t.hi) dot(g, t.x, t.y + 16, 10, '#0002', 4); g.save(); g.translate(t.x, t.y - (t.hi ? 10 : 0)); g.scale(w, 1); dot(g, 0, 0, 14, '#c98a00'); dot(g, 0, 0, 12, '#ffd23f'); star(g, 0, 0, 7, '#fff3c4'); g.restore(); } } else if (t.k === 'ramp') { box(g, t.x - 36, t.y - 22, 72, 44, 6, '#2f80ed'); [0, 1, 2].forEach(i => line(g, '#fff', 5, g => { g.moveTo(t.x - 14, t.y + 14 - i * 12); g.lineTo(t.x, t.y + 4 - i * 12); g.lineTo(t.x + 14, t.y + 14 - i * 12); })); } else if (!t.got) t.o.d(g, t.o); }
      const u = air ? Math.sin(Math.min(1, air / Math.max(.95, 185 / V())) * Math.PI) : 0, X = x, Y = y - u * 46; dot(g, x, y + 30, 32 - u * 8, '#0003', 9 - u * 2); g.save(); g.translate(X, Y); g.rotate(clamp(this.lean || 0, -.3, .3) + (bump && !calm ? Math.sin(T * 40) * .12 * bump : 0)); g.scale(1 + u * .15, 1 + u * .15); vac(g, 0, 0, save.skin, .4, T); cat(g, 0, -24, T, bump ? 'wary' : 'happy'); g.restore();
    },
    progress: () => clamp(-y / len, 0, 1), status: () => `${coins} ${coins === 1 ? 'coin' : 'coins'}`, bot: () => { const n = things.filter(t => t.k === 'coin' && !t.got && t.y < y).sort((a, b) => b.y - a.y)[0]; return { sx: n ? n.x : W / 2, sy: H * .8 }; } };
})();
/* ---------- the lawn ---------- */
JOBS.mow = (() => {
  let ww, wh, solids, m, c, tall, f, stripes, s, dir = 1;
  const free = (x, y, r) => x > r && x < ww - r && y > 46 + r && y < wh - r && !solids.some(o => hitBox(o, x, y, r)), MR = () => [36, 28, 23][lvl()];
  const bed = (x, y) => ({ x, y, w: 104, h: 62, d(k, o) { box(k, x - 3, y - 3, 110, 68, 28, '#b9a58c'); box(k, x + 4, y + 4, 96, 54, 23, '#6b4a2f'); for (let i = 0; i < 9; i++) { const a = x + 18 + (i % 5) * 17 + (i > 4 ? 8 : 0), b = y + 20 + (i > 4 ? 22 : 0), q = ['#f0433a', '#ffd23f', '#f0609a', '#8f63c4'][i % 4]; for (let j = 0; j < 5; j++) dot(k, a + Math.cos(j * 1.257) * 5, b + Math.sin(j * 1.257) * 5, 4.4, q); dot(k, a, b, 3.2, '#fff'); } } });
  const tree = (x, y) => ({ x, y, w: 84, h: 84, d(k) { dot(k, x + 48, y + 50, 46, '#0003'); [[42, 42, 42, '#2f7d46'], [30, 34, 27, '#3f9e4d'], [54, 40, 24, '#4cb058'], [40, 58, 20, '#3a9148']].forEach(q => dot(k, x + q[0], y + q[1], q[2], q[3])); [[26, 26], [58, 50], [40, 66]].forEach(q => dot(k, x + q[0], y + q[1], 5, '#f0433a')); } });
  const bath = (x, y) => ({ x, y, w: 56, h: 56, d(k) { dot(k, x + 32, y + 34, 28, '#0003'); dot(k, x + 28, y + 28, 28, '#c3cce2'); dot(k, x + 28, y + 28, 20, '#54b3e8'); dot(k, x + 22, y + 22, 6, '#a5e3ff', 3); dot(k, x + 36, y + 14, 8, '#ff9f1c', 6); dot(k, x + 43, y + 10, 5, '#ff9f1c'); } });
  return { name: 'Mow the lawn', hint: 'Mow the grass. Go around the flowers!', voice: 'jmow', done: 'What a beautiful lawn!', dv: 'dmow',
    start(o) {
      const z = [1, 1.3, 1.6][lvl()]; ww = Math.round(W * z); wh = Math.round(H * z); solids = []; const n = o ? 0 : Math.round([3, 5, 8][lvl()] * W / 400), kinds = [bed, tree, bed, bath], add = (i, x, y) => solids.push({ ...kinds[i](x, y), i }); if (o) { ww = o.w; wh = o.h; for (const q of o.s) add(...q); } for (let i = 0; i < n; i++) for (let t = 0; t < 80; t++) { const o = kinds[i % 4](0, 0), x = Math.round(rnd(62, ww - o.w - 62)), y = Math.round(rnd(110, wh - o.h - 62)), q = kinds[i % 4](x, y); if (Math.hypot(x + o.w / 2 - ww / 2, y + o.h / 2 - (wh - 70)) < 130 || solids.some(a => x < a.x + a.w + 66 && x + o.w + 66 > a.x && y < a.y + a.h + 66 && y + o.h + 66 > a.y)) continue; add(i % 4, x, y); break; }
      m = mover(ww / 2, wh - 60, 16, free); c = cover(ww, wh, 16, MR(), free, m.x, m.y, (x, y) => y > 48 && !solids.some(o => hitBox(o, x, y, 4)));
      stripes = canvas(ww, wh); s = stripes.getContext('2d'); s.fillStyle = '#7fd062'; s.fillRect(0, 0, ww, wh); tall = canvas(ww, wh); f = tall.getContext('2d'); f.fillStyle = '#3f9440'; for (const p of c.cells) f.fillRect(p.x - 9, p.y - 9, 18, 18); for (const p of c.cells) for (let i = 0; i < 3; i++) { const x = p.x + rnd(-9, 9), y = p.y + rnd(-6, 9), h = rnd(7, 14); line(f, pick(['#2f7f34', '#57ad4c', '#4aa045']), 2.4, k => { k.moveTo(x, y); k.quadraticCurveTo(x + 1, y - h * .6, x + rnd(-4, 4), y - h); }); } for (let i = 0; i < c.cells.length / 22; i++) { const p = pick(c.cells); dot(f, p.x, p.y, 4, pick(['#ffd23f', '#fff'])); }
      center(m, ww, wh);
    },
    pack: () => c.n ? { w: ww, h: wh, s: solids.map(o => [o.i, o.x, o.y]), c: flags(c.cells), m: [r2(m.x), r2(m.y)] } : null,
    revive(o) { if (o.c.length !== c.cells.length) return false; thaw(s, c.cells, o.c, 13, p => Math.floor(p.x / 54) % 2 ? '#97e077' : '#74c558'); c.n = thaw(f, c.cells, o.c, 15);[m.x, m.y] = o.m; center(m, ww, wh); return true; },
    left: () => `You left the lawn ${Math.floor(c.done / .95 * 100)}% mowed.`,
    frame(dt) {
      if (ptr.on && !ended) { m.go(...aim(), dt, 470); { const dx = m.x - m.px, dy = m.y - m.py; if (m.moving) m.a = Math.atan2(dy, dx); if (m.moving) dir = Math.abs(dy) > Math.abs(dx) ? dy < 0 : dx > 0; const h = c.sweep(m.px, m.py, m.x, m.y, MR()); erase(f, m.px, m.py, m.x, m.y, MR()); s.lineCap = 'round'; s.lineWidth = MR() * 2 - 3; s.strokeStyle = dir ? '#97e077' : '#74c558'; s.beginPath(); s.moveTo(m.px, m.py); s.lineTo(m.x + .01, m.y); s.stroke(); if (h) { idle = 0; if (Math.random() < .6) sparks.push({ k: 'dirt', x: m.x, y: m.y, vx: rnd(-90, 90), vy: rnd(-90, -20), g: 260, l: .5, c: pick(['#3f9440', '#57ad4c']) }); } } hum(true); } else { m.moving = false; hum(false); }
      follow(m, ww, wh, dt); if ((c.done >= .95 || c.done >= .88 && idle > 15) && !ended) { c.cells.forEach(p => { p.on = 0; }); c.n = c.cells.length; f.clearRect(0, 0, ww, wh); finish(); }
    },
    draw() { g.fillStyle = '#7fd062'; g.fillRect(cam.x, cam.y, W, H); g.drawImage(stripes, 0, 0); g.drawImage(tall, 0, 0); g.fillStyle = '#fff'; for (let x = 0; x < ww; x += 24) { box(g, x + 2, 2, 19, 44, 6, '#fff'); } g.fillStyle = '#e6d9c4'; g.fillRect(0, 14, ww, 6); g.fillRect(0, 32, ww, 6); for (const o of solids) o.d(g, o); if (c.done > .8) glint(c); mower(g, m.x, m.y, m.a, m.moving); if (!ended && (c.done > .8 || idle > 6)) arrow(m, c.near(m.x, m.y)); },
    progress: () => c.done / .95, status: () => `${Math.min(99, Math.floor(c.done / .95 * 100))}%`, bot: () => ({ m, near: c.near(m.x, m.y), c }) };
})();
const mower = (g, x, y, a, on) => { const [, k, d] = SKINS[save.skin], j = on && !calm ? Math.sin(T * 60) * .8 : 0; g.save(); g.translate(x, y + j); const bx = -Math.cos(a) * 62, by = -Math.sin(a) * 50 + 8; line(g, INK, 6, g => { g.moveTo(-15, 0); g.lineTo(bx - 14, by); g.lineTo(bx + 14, by); g.lineTo(15, 0); }); dot(g, 3, 24, 34, '#0003', 9); [-24, 24].forEach(q => { dot(g, q, 18, 10, INK); dot(g, q, 18, 4, '#cfd6e6'); dot(g, q, -14, 8, INK); }); box(g, -29, -22, 58, 44, 14, d); box(g, -29, -25, 58, 42, 14, k); box(g, -12, -36, 24, 14, 5, '#5a6b9a'); [-1, 1].forEach(i => { dot(g, i * 11, -8, 7.5, '#fff'); dot(g, i * 11, -7, 4, INK); dot(g, i * 11 + 1.5, -9, 1.4, '#fff'); }); line(g, INK, 2.6, g => g.arc(0, -1, 7, .35, Math.PI - .35)); g.restore(); };
/* ---------- the leaves ---------- */
const LEAF = ['#e0521b', '#f0902a', '#e8b923', '#b5382a', '#c96f1e'];
const leaf = (g, x, y, r, k, z = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(z, z); g.fillStyle = k; g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(10, -4, 0, 11); g.quadraticCurveTo(-10, -4, 0, -11); g.fill(); line(g, '#0003', 1.5, g => { g.moveTo(0, -8); g.lineTo(0, 14); }); g.restore(); };
JOBS.rake = (() => {
  let leaves, piles, m, phase, jump, bagged, jumps, a = 0;
  const RR = () => [54, 46, 38][lvl()];
  return { name: 'Rake the leaves', hint: 'Rake the leaves into the circle!', voice: 'jrake', done: 'The yard is all tidy!', dv: 'drake',
    start() { phase = 'rake'; jump = jumps = bagged = 0; cam.x = cam.y = 0; piles = lvl() === 2 ? [{ x: W * .3, y: H * .66 }, { x: W * .74, y: H * .4 }] : [{ x: W / 2, y: H * .58 }]; piles.forEach(p => { p.r = 74; p.n = 0; }); leaves = []; const n = Math.round([55, 80, 110][lvl()] * Math.min(1.25, W * H / 240000)); for (let i = 0; i < n; i++) for (let t = 0; t < 40; t++) { const x = rnd(24, W - 24), y = rnd(120, H - 26); if (piles.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 26)) continue; leaves.push({ x, y, r: rnd(0, TAU), c: pick(LEAF), z: rnd(.9, 1.35) }); break; } m = { x: W / 2, y: H - 60, px: W / 2, py: H - 60 }; buttons(); },
    down() { m.x = clamp(ptr.x, 14, W - 14); m.y = clamp(ptr.y - lift() * .7, 90, H - 14); }, // the rake is picked up and set down, so it never drags leaves the wrong way
    frame(dt) {
      m.px = m.x; m.py = m.y; if (phase === 'rake' && ptr.on) { const tx = clamp(ptr.x, 14, W - 14), ty = clamp(ptr.y - lift() * .7, 90, H - 14), k = 1 - Math.exp(-dt * 14), sp = Math.min(1, 700 * dt / (Math.hypot(tx - m.x, ty - m.y) * k || 1)); m.x += (tx - m.x) * k * sp; m.y += (ty - m.y) * k * sp; const dx = m.x - m.px, dy = m.y - m.py, d = Math.hypot(dx, dy); if (d > .3) { a = Math.atan2(dy, dx); let moved = 0; for (const l of leaves) { if (l.in) continue; const D = segD(l.x, l.y, m.px, m.py, m.x, m.y); if (D < RR()) { l.x = clamp(l.x + dx * 1.04 + rnd(-.5, .5), 12, W - 12); l.y = clamp(l.y + dy * 1.04 + rnd(-.5, .5), 100, H - 12); l.r += rnd(-.1, .1); moved = 1; } } if (moved) { idle = 0; if (Math.random() < .12) beep(rnd(180, 260), 0, .05, .05, 120); } } }
      if (phase === 'rake') { let left = 0; for (const l of leaves) { if (!l.in) { const p = piles.find(p => Math.hypot(p.x - l.x, p.y - l.y) < p.r); if (p) { l.in = p; p.n++; const q = Math.sqrt(Math.random()) * 58, b = rnd(0, TAU); l.tx = p.x + Math.cos(b) * q; l.ty = p.y + Math.sin(b) * q * .55 - Math.max(0, 58 - q) * .55; beep(rnd(500, 800), 0, .04, .05); } else left++; } } if (left <= leaves.length * .04) { for (const l of leaves) if (!l.in) { const p = piles[0]; l.in = p; l.tx = p.x + rnd(-40, 40); l.ty = p.y + rnd(-26, 14); } phase = 'pile'; ptr.on = false; chime([523, 659, 784, 1047]); say('What a pile! Jump in, or bag it up.'); voice(['jpile'], 1); buttons(['jump', 'Jump in!', () => { if (!jump && phase === 'pile') { jump = .001; jumps++; $('jhint').hidden = true; beep(400, 0, .4, .15, 900); } }], ['bag', 'Bag it up', () => { if (phase === 'pile' && !jump) { phase = 'bag'; buttons(); } }]); } }
      if (jump) { const was = jump; jump += dt / 1.9; if (was < .3 && jump >= .3) { for (const l of leaves) { l.fly = rnd(.7, 1.15); l.vx = rnd(-120, 120); l.vy = rnd(-330, -120); } beep(160, 0, .3, .2, 60); chime([784, 988, 1175]); } if (jump >= 1) jump = 0; }
      for (const l of leaves) { if (l.fly > 0) { l.fly -= dt; l.vy += 520 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += dt * 6; } else if (l.in && !l.out) { l.x += (l.tx - l.x) * Math.min(1, dt * 6); l.y += (l.ty - l.y) * Math.min(1, dt * 6); } }
      if (phase === 'bag') { bagged += dt; const bx = W / 2, by = H - 70; leaves.forEach((l, i) => { if (bagged > .4 + i / leaves.length * 1.6) { l.out = 1; l.x += (bx - l.x) * Math.min(1, dt * 7); l.y += (by - 40 - l.y) * Math.min(1, dt * 7); if (!l.gone && Math.hypot(l.x - bx, l.y - by + 40) < 16) { l.gone = 1; if (i % 3 === 0) beep(rnd(300, 500), 0, .05, .07); } } }); if (bagged > 2.9 && !ended) { leaves.forEach(l => { l.gone = 1; }); finish(jumps ? 0 : 0); } }
      hum(false);
    },
    draw() {
      g.fillStyle = '#8fdc6a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = 100 + (i * 61) % (H - 110); line(g, '#6fc455', 2.5, g => { g.moveTo(x, y); g.lineTo(x - 3, y - 8); g.moveTo(x, y); g.lineTo(x + 3, y - 8); }); }
      g.fillStyle = '#a5e3ff'; g.fillRect(0, 0, W, 60); for (let x = 0; x < W; x += 24) box(g, x + 2, 34, 19, 46, 6, '#fff'); for (const x of [W * .12, W * .88]) { box(g, x - 9, 30, 18, 62, 5, '#8a4f2a'); [[0, 6, 44], [-26, 20, 28], [26, 18, 28]].forEach((q, i) => dot(g, x + q[0], q[1], q[2], LEAF[i + 1], q[2] * .8)); }
      for (const p of piles) if (phase === 'rake') { g.setLineDash([12, 10]); line(g, '#fff', 5, g => g.ellipse(p.x, p.y, p.r, p.r, 0, 0, TAU)); g.setLineDash([]); }
      for (const l of leaves) if (!l.in) leaf(g, l.x, l.y, l.r, l.c, l.z); const at = piles[0], u = jump < .3 ? jump / .3 : 1, cx = jump ? W * .16 + (at.x - W * .16) * u : W * .16, cy = jump ? 150 + (at.y - 150) * u - Math.sin(u * Math.PI) * 120 : 150, inn = jump >= .3; if (!inn) cat(g, cx, cy, T, phase === 'rake' ? '' : 'happy'); else cat(g, at.x, at.y - 18 - Math.abs(Math.sin((jump - .3) * 9)) * 16, T, 'happy');
      for (const l of leaves) if (l.in && !l.gone) leaf(g, l.x, l.y, l.r, l.c, l.z * 1.1);
      if (phase === 'bag') { const x = W / 2, y = H - 70; dot(g, x + 4, y + 40, 48, '#0003', 9); box(g, x - 40, y - 36, 80, 78, 12, '#c99a62'); box(g, x - 40, y - 44, 80, 16, 6, '#b5834a'); leaf(g, x, y + 4, .5, '#e0521b', 1.8); }
      if (phase === 'rake') { g.save(); g.translate(m.x, m.y); g.rotate(a); line(g, '#a4552a', 7, g => { g.moveTo(-4, 0); g.lineTo(-96, 0); }); const r = RR(); line(g, INK, 6, g => { g.moveTo(2, -r + 6); g.lineTo(2, r - 6); }); for (let q = -r + 6; q <= r - 6; q += 9) line(g, SKINS[save.skin][1], 4, g => { g.moveTo(2, q); g.lineTo(14, q); }); g.restore(); const l = leaves.filter(l => !l.in); if (l.length < leaves.length * .2 || idle > 6) for (const q of l) line(g, '#fff', 3, g => g.arc(q.x, q.y, 17 + Math.sin(T * 5) * 3, 0, TAU)); }
    },
    progress: () => phase === 'rake' ? leaves.filter(l => l.in).length / leaves.length : 1, status: () => phase === 'rake' ? `${leaves.filter(l => !l.in).length} left` : 'A big pile!',
    bot: () => { if (phase === 'pile') return { tap: '#jb button:last-child' }; if (phase !== 'rake') return {}; const l = leaves.filter(l => !l.in)[0], p = l && piles.slice().sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0]; return l ? { push: [l, p] } : {}; } };
})();
/* ---------- the laundry ---------- */
const CLOTHES = {
  shirt: (g, k) => { g.beginPath(); g.moveTo(-18, -34); g.quadraticCurveTo(0, -22, 18, -34); g.lineTo(46, -16); g.lineTo(34, 6); g.lineTo(24, 0); g.lineTo(24, 38); g.lineTo(-24, 38); g.lineTo(-24, 0); g.lineTo(-34, 6); g.lineTo(-46, -16); g.closePath(); },
  pants: g => { g.beginPath(); g.moveTo(-24, -38); g.lineTo(24, -38); g.lineTo(30, 40); g.lineTo(7, 40); g.lineTo(0, -10); g.lineTo(-7, 40); g.lineTo(-30, 40); g.closePath(); },
  sock: g => { g.beginPath(); g.moveTo(-14, -38); g.lineTo(12, -38); g.lineTo(12, 4); g.quadraticCurveTo(38, 8, 36, 24); g.quadraticCurveTo(32, 36, 8, 34); g.quadraticCurveTo(-14, 32, -14, 12); g.closePath(); },
  dress: g => { g.beginPath(); g.moveTo(-17, -38); g.quadraticCurveTo(0, -20, 17, -38); g.lineTo(36, -24); g.lineTo(28, -10); g.lineTo(17, -15); g.lineTo(15, -4); g.lineTo(38, 36); g.quadraticCurveTo(0, 46, -38, 36); g.lineTo(-15, -4); g.lineTo(-17, -15); g.lineTo(-28, -10); g.lineTo(-36, -24); g.closePath(); },
  towel: g => { g.beginPath(); g.roundRect(-30, -38, 60, 76, 6); } };
const cloth = (g, o, z = 1) => { g.save(); g.scale(z, z); CLOTHES[o.t](g); g.fillStyle = o.c; g.lineJoin = 'round'; g.strokeStyle = '#2b1d3a'; g.lineWidth = 5; g.stroke(); g.fill(); if (o.t === 'towel') { g.fillStyle = '#0002'; g.fillRect(-28, 14, 56, 6); g.fillRect(-28, 25, 56, 4); } if (o.t === 'dress') { g.fillStyle = '#0003'; g.fillRect(-15, -7, 30, 6); dot(g, 0, -4, 5, '#fff9'); } if (o.t === 'sock') { g.fillStyle = '#0002'; g.fillRect(-12, -30, 22, 6); } g.restore(); };
JOBS.laundry = (() => {
  const SETS = [[['Red', '#f0433a'], ['Blue', '#2f80ed'], ['Yellow', '#ffc400']], [['Whites', '#fff'], ['Brights', '#ff9f1c'], ['Darks', '#2a2f55']], [['Whites', '#fff'], ['Brights', '#ff9f1c'], ['Darks', '#2a2f55'], ['Towels', '#7fd0c4']]], COL = { Whites: ['#fff', '#f8f4ea'], Brights: ['#f0433a', '#ffd23f', '#ff8a1f', '#f0609a', '#4cb944'], Darks: ['#1f2a56', '#33264a', '#3a3a44'], Towels: ['#fff', '#f0609a', '#ffd23f', '#1f2a56', '#4cb944'] };
  let set, items, n, cur, x, y, held, bins, wash, wob;
  const next = () => { cur = items[n]; x = W / 2; y = H * .36; held = false; };
  const drop = b => { if (b.name === cur.b) { b.n++; b.pop = 1; b.top.push(cur.c); n++; beep(523 + n * 24, 0, .2, .16, 700 + n * 30); burst(b.x + b.w / 2, H - 120, 9, GOLD); if (n >= items.length) { wash = .001; cur = null; say('Into the washer!'); chime([523, 659, 784]); } else next(); } else { wob = .7; beep(220, 0, .15, .12, 170); say(`Not ${b.name.toLowerCase()}. Try another basket.`); x = W / 2; y = H * .36; held = false; } };
  return { name: 'Sort the laundry', get hint() { return lvl() ? 'Put each one in the right basket.' : 'Match the color of the basket!'; }, get voice() { return lvl() ? 'jlaundry' : 'jcolor'; }, done: 'The laundry is all sorted!', dv: 'dlaundry',
    start() { cam.x = cam.y = 0; set = SETS[lvl()]; const per = [3, 4, 4][lvl()], bw = Math.min(150, (W - 12) / set.length), l = (W - bw * set.length) / 2; bins = set.map((s, i) => ({ name: s[0], c: s[1], x: l + i * bw + 4, w: bw - 8, n: 0, top: [], pop: 0 })); items = mixup(set.flatMap(s => Array.from({ length: per }, (_, i) => ({ b: s[0], t: s[0] === 'Towels' ? 'towel' : pick(['shirt', 'pants', 'sock', 'dress']), c: lvl() ? COL[s[0]][i % COL[s[0]].length] : s[1] })))); n = 0; wash = wob = 0; next(); },
    down() { if (!cur || wash) return; if (ptr.y > H - 170) { const b = bins.find(b => ptr.x > b.x && ptr.x < b.x + b.w); if (b) drop(b); ptr.on = false; return; } if (Math.hypot(ptr.x - x, ptr.y - y) < 95) held = true; },
    up() { if (!held || !cur) return; held = false; const b = y > H - 215 && bins.find(b => x > b.x - 4 && x < b.x + b.w + 4); if (b) drop(b); },
    frame(dt) { wob = Math.max(0, wob - dt); for (const b of bins) b.pop = Math.max(0, b.pop - dt * 4); if (held) { idle = 0; x += (clamp(ptr.x, 30, W - 30) - x) * Math.min(1, dt * 20); y += (clamp(ptr.y - lift() * .5, 40, H - 40) - y) * Math.min(1, dt * 20); } if (wash) { wash += dt; if (wash > .8 && wash < 3 && Math.random() < dt * 14) sparks.push({ k: 'bub', x: W / 2 + rnd(-60, 60), y: H * .3, vx: rnd(-20, 20), vy: rnd(-70, -30), g: 0, l: 1.3, c: '#fff' }); if (wash > 3.1 && !ended) finish(); } hum(wash > .8 && wash < 3 && !ended); },
    draw() {
      g.fillStyle = '#8fd3e8'; g.fillRect(0, 0, W, H); for (let q = 0; q < H - 150; q += 40) for (let p = (q / 40 % 2) * 20; p < W; p += 40) box(g, p + 2, q + 2, 36, 36, 4, '#9fdcef'); g.fillStyle = '#e2a867'; g.fillRect(0, H - 150, W, 150); g.fillStyle = '#fff'; g.fillRect(0, H - 156, W, 8);
      if (wash) { const X = W / 2, Y = H * .4, j = wash > .8 && wash < 3 && !calm ? Math.sin(T * 50) * 2 : 0; g.save(); g.translate(X + j, Y); box(g, -100, -120, 200, 232, 18, '#c3cce2'); box(g, -100, -124, 200, 228, 18, '#fff'); box(g, -84, -110, 168, 34, 8, '#e3e9f5'); dot(g, 60, -93, 11, '#f0433a'); dot(g, 30, -93, 8, '#54b3e8'); dot(g, 0, 14, 74, '#8fa3b0'); dot(g, 0, 14, 62, '#2f80ed'); g.beginPath(); g.arc(0, 14, 60, 0, TAU); g.save(); g.clip(); const w = Math.min(1, wash / .8); for (let i = 0; i < 9; i++) { const q = i * .7 + T * (calm ? 1 : 5) * (wash > .8 ? 1 : 0); g.save(); g.translate(Math.cos(q) * 34, 14 + Math.sin(q) * 34 - (1 - w) * 160); g.rotate(q); cloth(g, items[i % items.length], .5); g.restore(); } g.globalAlpha = .35; dot(g, 0, 70, 70, '#fff', 40); g.globalAlpha = 1; g.restore(); g.restore(); }
      for (const b of bins) { const z = 1 + b.pop * .08, X = b.x + b.w / 2, Y = H - 70; g.save(); g.translate(X, Y); g.scale(z, z); const w = b.w / 2; dot(g, 0, 52, w, '#0003', 9); b.top.slice(-5).forEach((c, i) => dot(g, (i - 2) * w * .3, -44 - (i % 2) * 8, w * .34, c)); poly(g, '#c9a06a', -w, -46, w, -46, w * .84, 52, -w * .84, 52); for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) box(g, -w * .8 + q * w * .28 + (r % 2) * 4, -32 + r * 20, w * .2, 10, 3, '#b5834a'); box(g, -w - 2, -52, b.w + 4, 13, 6, '#e3bd86'); box(g, -w * .86, -24, w * 1.72, 42, 9, b.c === '#fff' ? '#fff' : b.c); line(g, INK, 3, g => g.roundRect(-w * .86, -24, w * 1.72, 42, 9)); g.fillStyle = b.name === 'Darks' || b.name === 'Red' || b.name === 'Blue' ? '#fff' : INK; const fs = Math.min(21, w * 1.72 / b.name.length * 1.55); g.font = `700 ${fs}px Fredoka,sans-serif`; g.textAlign = 'center'; g.fillText(b.name, 0, 4); g.restore(); }
      if (cur) { items.slice(n + 1, n + 4).reverse().forEach((o, i, l) => { g.save(); g.globalAlpha = .55; g.translate(W / 2 + (l.length - i) * 26 + 60, H * .36 - 60 - (l.length - i) * 8); cloth(g, o, .45); g.restore(); }); if (!held) dot(g, W / 2, H * .36 + 74, 60, '#0002', 10); g.save(); g.translate(x + (wob ? Math.sin(T * 45) * 7 * wob : 0), y - (!held && !calm ? Math.abs(Math.sin(T * 2.5)) * 6 : 0)); cloth(g, cur, held ? 1.35 : 1.6); g.restore(); if (idle > 9 && !lvl()) { const b = bins.find(b => b.name === cur.b); line(g, '#fff', 6, g => g.roundRect(b.x - 2, H - 126, b.w + 4, 112, 14)); } }
    },
    progress: () => n / items.length, status: () => `${items.length - n} to go`, bot: () => { if (!cur) return {}; const b = bins.find(b => b.name === cur.b); return { drag: [[x, y], [b.x + b.w / 2, H - 80]] }; } };
})();
/* ---------- the car ---------- */
const carShape = k => { const [, a, b] = SKINS[save.skin]; k.lineJoin = 'round'; k.fillStyle = b; k.beginPath(); k.moveTo(20, 176); k.lineTo(20, 122); k.quadraticCurveTo(24, 98, 60, 94); k.lineTo(96, 88); k.lineTo(136, 34); k.quadraticCurveTo(142, 24, 158, 24); k.lineTo(250, 24); k.quadraticCurveTo(266, 24, 274, 36); k.lineTo(306, 88); k.quadraticCurveTo(356, 92, 360, 120); k.lineTo(362, 176); k.quadraticCurveTo(362, 192, 346, 192); k.lineTo(36, 192); k.quadraticCurveTo(20, 192, 20, 176); k.fill(); k.save(); k.clip(); k.fillStyle = a; k.fillRect(0, 0, 380, 168); k.restore(); poly(k, '#c8f0ff', 116, 88, 146, 44, 194, 44, 194, 88); poly(k, '#c8f0ff', 208, 88, 208, 44, 254, 44, 284, 88); poly(k, '#fff9', 136, 84, 160, 48, 172, 48, 148, 84); line(k, '#0003', 3, k => { k.moveTo(201, 40); k.lineTo(201, 176); k.moveTo(104, 100); k.lineTo(104, 176); }); box(k, 172, 106, 20, 7, 3, '#0004'); dot(k, 40, 122, 13, '#fff'); dot(k, 40, 122, 9, '#ffe27a'); box(k, 344, 112, 14, 24, 5, '#f0433a'); [98, 286].forEach(x => { dot(k, x, 190, 40, INK); dot(k, x, 190, 21, '#cfd6e6'); dot(k, x, 190, 8, '#7d86a3'); }); };
JOBS.car = (() => {
  const CW = 380, CH = 250, SR = () => [36, 30, 25][lvl()]; let z, ox, oy, mud, mf, suds, sf, shape, cells, phase, n, m, tick2, spin;
  return { name: 'Wash the car', hint: 'Scrub the car with the sponge!', voice: 'jcar', done: 'The car is shiny and clean!', dv: 'dcar',
    start() {
      cam.x = cam.y = 0; z = Math.min((W - 14) / CW, (H - 150) / CH, 1.7); ox = (W - CW * z) / 2; oy = Math.max(110, H * .5 - CH * z / 2); phase = 'scrub'; n = 0; spin = 0; tick2 = 0; m = { x: W / 2, y: H - 60, px: W / 2, py: H - 60 };
      shape = canvas(CW, CH); const k = shape.getContext('2d', { willReadFrequently: true }); carShape(k); const im = k.getImageData(0, 0, CW, CH).data; cells = []; for (let y = 6; y < CH; y += 12) for (let x = 6; x < CW; x += 12) if (im[(y * CW + x) * 4 + 3] > 200) cells.push({ x, y, on: 1 });
      mud = canvas(CW, CH); mf = mud.getContext('2d'); carShape(mf); mf.globalCompositeOperation = 'source-in'; mf.fillStyle = 'rgba(122,86,52,.72)'; mf.fillRect(0, 0, CW, CH); mf.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { const p = pick(cells); mf.fillStyle = pick(['#5f3f22cc', '#8a6238cc', '#6f4b2acc']); mf.beginPath(); mf.ellipse(p.x + rnd(-6, 6), p.y + rnd(-6, 6), rnd(4, 17), rnd(3, 11), rnd(0, 3), 0, TAU); mf.fill(); } mf.globalCompositeOperation = 'source-over'; suds = canvas(CW, CH); sf = suds.getContext('2d');
    },
    down() { m.x = ptr.x; m.y = ptr.y - lift() * .5; },
    frame(dt) {
      m.px = m.x; m.py = m.y; if (ptr.on && !ended && (phase === 'scrub' || phase === 'rinse')) {
        const tx = ptr.x, ty = ptr.y - lift() * .5, k = 1 - Math.exp(-dt * 18); m.x += (tx - m.x) * k; m.y += (ty - m.y) * k; const q = p => [(p[0] - ox) / z, (p[1] - oy) / z], [ax, ay] = q([m.px, m.py]), [bx, by] = q([m.x, m.y]), r = (phase === 'scrub' ? SR() : SR() * 1.35) / z; let h = 0; for (const p of cells) if (p.on && segD(p.x, p.y, ax, ay, bx, by) < r) { p.on = 0; h++; n++; if (phase === 'scrub') for (let i = 0; i < 2; i++) { const X = p.x + rnd(-8, 8), Y = p.y + rnd(-8, 8), R = rnd(6, 11); dot(sf, X, Y, R, '#dff3fc'); dot(sf, X - 1, Y - 1, R - 1.5, '#fff'); } }
        erase(phase === 'scrub' ? mf : sf, ax, ay, bx, by, phase === 'scrub' ? r : r + 4); if (phase === 'rinse') for (let i = 0; i < 2; i++) sparks.push({ k: 'dirt', x: m.x + rnd(-14, 14), y: m.y + rnd(-14, 14), vx: rnd(-90, 90), vy: rnd(-90, 40), g: 420, l: .5, c: pick(['#54b3e8', '#a5e3ff', '#fff']) }); if (h) { idle = 0; if ((tick2 += h) > 5) { tick2 = 0; beep(phase === 'scrub' ? rnd(500, 700) : rnd(900, 1200), 0, .06, .06, 1300); } } hum(phase === 'rinse'); } else hum(false);
      if (n >= cells.length * .94 && !ended) { if (phase === 'scrub') { phase = 'rinse'; n = 0; mf.clearRect(0, 0, CW, CH); for (const p of cells) p.on = 1; ptr.on = false; chime([523, 659, 784]); say('Now rinse it with the hose!'); voice(['jrinse'], 1); } else if (phase === 'rinse') { phase = 'shine'; sf.clearRect(0, 0, CW, CH); spin = .001; chime([784, 988, 1175, 1568]); } } if (spin) { spin += dt; if (Math.random() < dt * 16) { const p = pick(cells); sparks.push({ k: 'star', x: ox + p.x * z, y: oy + p.y * z, vx: 0, vy: 0, g: 0, l: .7, c: '#fff' }); } if (spin > 1.6 && !ended) finish(); }
    },
    draw() {
      const gy = oy + 176 * z; g.fillStyle = '#a5e3ff'; g.fillRect(0, 0, W, H); dot(g, W - 50, 44, 24, '#ffd23f'); [[60, 46], [W * .55, 34]].forEach(p => { dot(g, p[0], p[1], 22, '#fff', 13); dot(g, p[0] + 22, p[1] - 6, 22, '#fff', 15); }); g.fillStyle = '#4cb944'; g.fillRect(0, gy - 50 * z, W, H); g.fillStyle = '#c9ccd8'; g.fillRect(0, gy - 14 * z, W, H); g.fillStyle = '#b8bccb'; for (let x = W % 90 / 2; x < W; x += 90) g.fillRect(x, gy - 14 * z, 3, H); dot(g, W / 2, oy + 226 * z, 186 * z, '#0003', 13 * z); if (phase !== 'scrub') dot(g, W / 2, oy + 236 * z, 170 * z, '#54b3e888', 15 * z);
      g.save(); g.translate(ox, oy); g.scale(z, z); g.imageSmoothingQuality = 'high'; carShape(g); g.drawImage(mud, 0, 0); g.drawImage(suds, 0, 0); if (cells.length && n / cells.length > .75 && phase !== 'shine') for (const p of cells) if (p.on && (p.x + p.y) % 5 < 3) star(g, p.x, p.y, 5 + Math.sin(T * 6 + p.x) * 2, '#ffd23f'); g.restore();
      cat(g, 44, H - 26, T, phase === 'shine' ? 'happy' : phase === 'rinse' ? 'wary' : ''); box(g, W - 96, H - 74, 62, 52, 8, '#f0433a'); box(g, W - 100, H - 78, 70, 12, 6, '#b92a24'); for (let i = 0; i < 6; i++) dot(g, W - 90 + i * 10, H - 80 - (i % 2) * 5, 9, '#fff');
      if (phase === 'scrub') { const j = ptr.on && !calm ? Math.sin(T * 26) * 3 : 0; g.save(); g.translate(m.x + j, m.y); g.scale(SR() / 32, SR() / 32); box(g, -32, -19, 66, 44, 13, '#d99a10'); box(g, -32, -22, 64, 42, 13, '#ffd23f'); [[-16, -8], [6, -12], [18, 4], [-6, 8], [-22, 8]].forEach(p => dot(g, p[0], p[1], 4, '#e0a91c')); g.restore(); } else if (phase === 'rinse') { const hx = m.x + 26, hy = m.y + 62; line(g, '#2f8a4e', 11, g => { g.moveTo(W + 10, H - 30); g.quadraticCurveTo(W - 60, H - 10, hx, hy); }); line(g, '#ffb13b', 13, g => { g.moveTo(hx, hy); g.lineTo(hx - 9, hy - 22); }); if (ptr.on) for (let i = -2; i < 3; i++) line(g, '#dff3fccc', 4, g => { g.moveTo(hx - 10, hy - 26); g.quadraticCurveTo(hx - 20 + i * 5, hy - 50, m.x + i * 11, m.y + Math.abs(i) * 5); }); }
    },
    progress: () => phase === 'scrub' ? n / cells.length / .94 / 2 : phase === 'rinse' ? .5 + n / cells.length / .94 / 2 : 1, status: () => phase === 'scrub' ? 'Scrub' : phase === 'rinse' ? 'Rinse' : 'Shiny!',
    bot: () => { if (phase === 'shine') return {}; const X = (m.x - ox) / z, Y = (m.y - oy) / z, p = cells.filter(p => p.on).sort((a, b) => Math.hypot(a.x - X, a.y - Y) - Math.hypot(b.x - X, b.y - Y))[0]; return p ? { sx: ox + p.x * z, sy: oy + p.y * z, any: 1 } : {}; } };
})();

/* ---------- a snow day: the stairs, the sidewalk, the driveway and the car ---------- */
JOBS.snow = (() => {
  // Snow lies in small patches. On Hard it is two layers deep, so each patch needs a second pass
  const NAMES = ['Stairs', 'Sidewalk', 'Driveway', 'Car'], G = 13, HINT = ['Clear the stairs, from the top down!', 'Shovel the sidewalk!', 'Clear the driveway!', 'Brush the roof of the car first!'], VO = ['jsnow', 'jwalk', 'jdrive', 'jbrush'];
  let stage, phase, m, a, cells, n, deep, df, thin, tf, load, full, banks, ice, wait, steps, cur, nag, flakes, z, ox, oy, cocoa, pops;
  const hard = () => lvl() === 2, SR = () => [48, 39, 34][lvl()], CAP = () => [1e9, 60, 48][lvl()];
  const pathX = y => W / 2 + Math.sin(y / H * 5.2) * Math.min(60, W * .13), PW = 74, dl = () => Math.max(48, W / 2 - 260), dr = () => W - dl(), GY = 118;
  const stepsAt = () => { const k = [4, 5, 6][lvl()], y0 = 132, h = (H - y0 - 96) / k, w = Math.min(W - 90, 420); return Array.from({ length: k }, (_, i) => ({ x: (W - w) / 2, y: y0 + i * h, w, h, i, all: 0, left: 0 })); };
  const speck = (f, x, y, r, cols) => { f.fillStyle = cols[0]; f.beginPath(); f.arc(x, y, r, 0, TAU); f.fill(); if (Math.random() < .5) { f.fillStyle = cols[1]; f.beginPath(); f.arc(x + rnd(-6, 6), y + rnd(-6, 6), rnd(2, 5), 0, TAU); f.fill(); } };
  const lay = (list, w, h) => { deep = canvas(w, h); df = deep.getContext('2d'); thin = canvas(w, h); tf = thin.getContext('2d'); cells = list.map(p => ({ ...p, hp: hard() ? 2 : 1, t: -9 })); for (const p of cells) { if (hard()) speck(tf, p.x, p.y, G * .95, ['#eaf4fbdd', '#d3e6f4']); speck(df, p.x, p.y, G * .98, ['#fff', '#e3eef8']); } n = 0; };
  const wipe = (f, x, y, r) => { f.globalCompositeOperation = 'destination-out'; f.beginPath(); f.arc(x, y, r, 0, TAU); f.fill(); f.globalCompositeOperation = 'source-over'; };
  const grid = (x0, y0, x1, y1, ok) => { const l = []; for (let y = y0 + G / 2; y < y1; y += G) for (let x = x0 + G / 2; x < x1; x += G) if (ok(x, y)) l.push({ x, y }); return l; };
  const total = () => cells.length * (hard() ? 2 : 1), frac = () => phase === 'salt' ? .97 : cells.length ? n / total() : 1;
  // clears what the tool touches. Returns how many patches came off
  const dig = (ax, ay, bx, by, r, ok = () => true) => { let h = 0, no = 0; for (const p of cells) { if (!p.hp || T - p.t < .4 || segD(p.x, p.y, ax, ay, bx, by) > r) continue; if (!ok(p)) { no++; continue; } p.hp--; p.t = T; n++; h++; wipe(p.hp ? df : hard() ? tf : df, p.x, p.y, G * 1.35); } return [h, no]; };
  const puff = (x, y, k) => { for (let i = 0; i < k; i++) sparks.push({ k: 'dirt', x: x + rnd(-14, 14), y: y + rnd(-8, 8), vx: rnd(-130, 130), vy: rnd(-130, -30), g: 330, l: .5, c: pick(['#fff', '#dcebf7']) }); };
  const remind = t => { if (nag > 0) return; nag = 1.6; say(t); beep(220, 0, .14, .1, 170); };
  const set = s => {
    stage = s; phase = 'dig'; load = 0; full = false; banks = [0, 0]; ice = []; wait = 0; nag = 0; ptr.on = false; a = Math.PI / 2; m = { x: W / 2, y: H - 46, px: W / 2, py: H - 46 };
    if (s === 0) { steps = stepsAt(); cur = 0; lay(steps.flatMap(q => grid(q.x + 4, q.y + 3, q.x + q.w - 4, q.y + q.h * .72, () => true).map(p => ({ ...p, s: q.i }))), W, H); for (const p of cells) steps[p.s].all += p.hp; }
    if (s === 1) lay(grid(0, 104, W, H, (x, y) => Math.abs(x - pathX(y)) < PW), W, H);
    if (s === 2) lay(grid(dl() + 4, GY + 6, dr() - 4, H - 8, () => true), W, H);
    if (s === 3) { z = Math.min((W - 14) / 380, (H - 170) / 250, 1.7); ox = (W - 380 * z) / 2; oy = Math.max(120, H * .5 - 125 * z); const k = canvas(380, 250), q = k.getContext('2d', { willReadFrequently: true }); carShape(q); const im = q.getImageData(0, 0, 380, 250).data; lay(grid(0, 0, 380, 158, (x, y) => im[((y | 0) * 380 + (x | 0)) * 4 + 3] > 200).map(p => ({ ...p, roof: p.y < 50 })), 380, 250); }
  };
  const nextStage = () => { wait = 0; if (stage < 3) { set(stage + 1); save.snow = stage; keep(); say(HINT[stage]); voice([VO[stage]]); } else { cocoa = .001; save.snow = 0; keep(); finish(); } };
  const cleared = () => { if (wait) return; ptr.on = false; wait = .001; chime([659, 784, 1047]); say(['The stairs are clear!', 'The sidewalk is clear!', 'The driveway is clear!', 'The car is clear!'][stage]); for (let i = 0; i < 18; i++) sparks.push({ k: 'star', x: rnd(40, W - 40), y: rnd(120, H - 120), vx: 0, vy: -30, g: 0, l: rnd(.5, 1.2), c: pick(GOLD) }); };
  const windows = g => { poly(g, g.fillStyle, 116, 88, 146, 44, 194, 44, 194, 88); poly(g, g.fillStyle, 208, 88, 208, 44, 254, 44, 284, 88); };
  const shovel = (x, y, r) => { g.save(); g.translate(x, y); g.rotate(a); line(g, '#a4552a', 8, g => { g.moveTo(-10, 0); g.lineTo(-92, 0); }); line(g, INK, 8, g => { g.moveTo(-94, -12); g.lineTo(-94, 12); }); box(g, -14, -r + 4, 24, 2 * r - 8, 7, SKINS[save.skin][2]); box(g, -14, -r + 4, 17, 2 * r - 8, 7, SKINS[save.skin][1]); if (load > 3 && lvl()) { const q = Math.min(1, load / CAP()); dot(g, 4, 0, 6 + q * 13, '#fff', (r - 8) * (.4 + q * .6)); dot(g, 7, 0, 3 + q * 7, '#e3eef8', (r - 14) * (.3 + q * .5)); } g.restore(); };
  const drift = (x, y, r, k) => { dot(g, x + 4, y + 6, r, '#0002', r * .6); dot(g, x, y, r, '#fff', r * .62); dot(g, x - r * .3, y - r * .2, r * .6, '#f3f8fc', r * .4); dot(g, x + r * .4, y + r * .2, r * .35, '#dcebf7', r * .2); };
  const man = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); dot(g, 5, 62, 58, '#0002', 11); dot(g, 0, 30, 46, '#dcebf7', 40); dot(g, -2, 27, 44, '#fff', 38); dot(g, 0, -24, 32, '#dcebf7', 29); dot(g, -1, -26, 30, '#fff', 28); dot(g, 0, -68, 24, '#dcebf7'); dot(g, -1, -69, 23, '#fff'); box(g, -24, -96, 48, 7, 3, INK); box(g, -16, -122, 32, 30, 4, INK); box(g, -16, -101, 32, 6, 0, '#f0433a'); [-8, 8].forEach(q => dot(g, q, -74, 3.4, INK)); poly(g, '#ff8a1f', -2, -69, 22, -63, -2, -61); line(g, INK, 2.5, g => g.arc(0, -66, 11, .5, Math.PI - .5)); [-34, -20, 14, 32].forEach(q => dot(g, 0, q, 3.4, INK)); line(g, '#4cb944', 9, g => { g.moveTo(-21, -49); g.quadraticCurveTo(0, -40, 21, -49); g.moveTo(12, -45); g.lineTo(17, -22); }); [-1, 1].forEach(q => line(g, '#8a4f2a', 5, g => { g.moveTo(q * 28, -30); g.lineTo(q * 60, -52); g.moveTo(q * 50, -45); g.lineTo(q * 60, -38); })); g.restore(); };
  const mug = (x, y) => { line(g, '#f0433a', 5, g => g.arc(x + 15, y + 2, 8, -1.3, 1.3)); box(g, x - 14, y - 12, 28, 27, 6, '#f0433a'); dot(g, x, y - 11, 13, '#6b3a1e', 4); [-5, 4].forEach(q => box(g, x + q - 3, y - 15, 7, 5, 2, '#fff')); if (!calm) [-4, 5].forEach((q, i) => line(g, '#fffb', 3, g => { const u = Math.sin(T * 3 + i) * 3; g.moveTo(x + q, y - 21); g.quadraticCurveTo(x + q + 5 + u, y - 28, x + q, y - 36); })); };
  return { name: 'Snow day', get hint() { return HINT[stage]; }, get voice() { return VO[stage]; }, done: 'All clear! Time for hot cocoa.', dv: 'dsnow', carts: true,
    start() { cam.x = cam.y = 0; cocoa = 0; flakes = Array.from({ length: calm ? 14 : 34 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(1.6, 4), v: rnd(.05, .12), s: rnd(0, 9) })); pops = 0; set(clamp(save.snow || 0, 0, 3)); },
    down() {
      m.x = m.px = clamp(ptr.x, 10, W - 10); m.y = m.py = clamp(ptr.y - lift() * .7, 90, H - 10);
      if (phase === 'salt') { const p = ice.filter(p => !p.salt).sort((p, q) => Math.hypot(p.x - ptr.x, p.y - ptr.y) - Math.hypot(q.x - ptr.x, q.y - ptr.y))[0]; if (p && Math.hypot(p.x - ptr.x, p.y - ptr.y) < p.r + 34) { p.salt = .001; idle = 0; for (let i = 0; i < 7; i++) beep(rnd(1500, 2300), i * .04, .03, .05); for (let i = 0; i < 26; i++) sparks.push({ k: 'dirt', x: p.x + rnd(-24, 24), y: p.y - rnd(50, 90), vx: rnd(-8, 8), vy: rnd(40, 90), g: 200, l: .6, c: pick(['#fff', '#bfe6ff']) }); } }
    },
    frame(dt) {
      hum(false); nag = Math.max(0, nag - dt); for (const f of flakes) { f.y += f.v * dt; if (f.y > 1.03) { f.y = -.03; f.x = Math.random(); } } if (cocoa) { cocoa += dt; return; }
      if (wait) { wait += dt; if (wait > 1.7) nextStage(); return; }
      m.px = m.x; m.py = m.y; const car = stage === 3, r = car ? SR() * .74 : SR();
      if (ptr.on && phase !== 'salt') {
        const tx = clamp(ptr.x, 10, W - 10), ty = clamp(ptr.y - lift() * .7, car ? 40 : 90, H - 10), k = 1 - Math.exp(-dt * 16); m.x += (tx - m.x) * k; m.y += (ty - m.y) * k; const dx = m.x - m.px, dy = m.y - m.py; if (Math.hypot(dx, dy) > 1.2) { const t = Math.atan2(dy, dx), d = Math.atan2(Math.sin(t - a), Math.cos(t - a)); a += d * Math.min(1, dt * 12); } let h = 0, no = 0;
        if (car) { const q = (x, y) => [(x - ox) / z, (y - oy) / z], roof = cells.some(p => p.roof && p.hp) && cells.filter(p => p.roof && p.hp).length > cells.filter(p => p.roof).length * .06;[h, no] = dig(...q(m.px, m.py), ...q(m.x, m.y), r / z, p => phase === 'scrape' || !roof || p.roof); if (no && !h && roof) remind('Roof first!'); }
        else if (full) { if (m.x < (stage === 2 ? dl() : pathX(m.y) - PW) || m.x > (stage === 2 ? dr() : pathX(m.y) + PW)) { banks[m.x < W / 2 ? 0 : 1] += .25; puff(m.x, m.y, 16); load = 0; full = false; idle = 0; beep(180, 0, .25, .18, 80); } else { no = cells.some(p => p.hp && segD(p.x, p.y, m.px, m.py, m.x, m.y) < r); if (no) remind('Dump the snow on the side!'); } }
        else { [h, no] = dig(m.px, m.py, m.x, m.y, r, p => stage || p.s <= cur); if (no && !h && stage === 0) remind('Do the glowing step first!'); }
        if (h) { idle = 0; if (stage === 2 && lvl()) { load += h; if (load >= CAP()) { load = CAP(); full = true; say('Full! Dump it on the side.'); if (pops++ < 2) voice(['jdump'], 2); beep(500, 0, .2, .14, 300); } } if (Math.random() < .5) puff(m.x, m.y, 2); if (T - (this.pt || 0) > .07) { this.pt = T; beep(phase === 'scrape' ? rnd(1300, 1700) : rnd(170, 260), 0, .06, .07, phase === 'scrape' ? 900 : 110); } }
      }
      if (stage === 0) { while (cur < steps.length) { const left = cells.reduce((s, p) => s + (p.s === cur ? p.hp : 0), 0); if (left > steps[cur].all * .06) break; for (const p of cells) if (p.s === cur && p.hp) { n += p.hp; p.hp = 0; wipe(df, p.x, p.y, G * 1.4); wipe(tf, p.x, p.y, G * 1.4); } beep(523 + cur * 70, 0, .3, .15); cur++; } }
      if (stage === 3 && phase === 'dig' && frac() >= .95) { phase = 'scrape'; df.clearRect(0, 0, 380, 250); tf.clearRect(0, 0, 380, 250); cells = []; const W2 = canvas(380, 250), q = W2.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; windows(q); const im = q.getImageData(0, 0, 380, 250).data; cells = grid(100, 40, 290, 92, (x, y) => im[((y | 0) * 380 + (x | 0)) * 4 + 3] > 200).map(p => ({ ...p, hp: 1, t: -9 })); n = 0; deep = canvas(380, 250); df = deep.getContext('2d'); df.fillStyle = '#d9f0fbe8'; windows(df); df.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 60; i++) line(df, '#ffffffcc', 2, k => { const x = rnd(110, 285), y = rnd(42, 90); k.moveTo(x, y); k.lineTo(x + rnd(-14, 14), y + rnd(-12, 12)); }); df.globalCompositeOperation = 'source-over'; ptr.on = false; chime([523, 659, 784]); say('Now scrape the ice off the windows!'); voice(['jscrape'], 1); return; }
      if (phase === 'scrape' && n >= cells.length * .92) { df.clearRect(0, 0, 380, 250); cleared(); return; }
      if (phase === 'dig' && stage < 3 && frac() >= (stage ? .95 : .999) || stage === 1 && idle > 15 && frac() > .88 || stage === 2 && phase === 'dig' && idle > 15 && frac() > .88) { df.clearRect(0, 0, W, H); tf.clearRect(0, 0, W, H); for (const p of cells) p.hp = 0; if (stage === 2 && hard()) { phase = 'salt'; load = 0; full = false; for (let i = 0; i < 5; i++) for (let t = 0; t < 60; t++) { const p = { x: rnd(dl() + 50, dr() - 50), y: rnd(GY + 60, H - 120), r: rnd(28, 40), salt: 0 }; if (ice.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 96)) continue; ice.push(p); break; } ptr.on = false; say('Icy spots! Tap them to add salt.'); voice(['jsalt'], 1); } else cleared(); }
      if (phase === 'salt') { for (const p of ice) if (p.salt) p.salt = Math.min(1, p.salt + dt * .8); if (ice.every(p => p.salt >= 1)) cleared(); }
    },
    draw() {
      if (cocoa) { g.fillStyle = '#7fb4dc'; g.fillRect(0, 0, W, H); dot(g, W / 2, H + 40, W * .9, '#fff', H * .42); man(W * .5 - 70, H * .52, 1.25); g.save(); g.translate(W * .5 + 74, H * .66); g.scale(1.6, 1.6); cat(g, 0, 0, T, 'happy'); line(g, '#f0433a', 6, g => { g.moveTo(-13, -22); g.quadraticCurveTo(0, -16, 13, -22); }); g.restore(); mug(W * .5 + 12, H * .67); mug(W * .5 + 140, H * .67); }
      else if (stage === 0) {
        g.fillStyle = '#cfe6f5'; g.fillRect(0, 0, W, H); g.fillStyle = '#9db7c9'; const s0 = steps[0]; box(g, 0, 0, W, 128, 0, '#e8b26a'); for (let y = 12; y < 128; y += 16) { g.fillStyle = '#0001'; g.fillRect(0, y, W, 3); } box(g, W / 2 - 42, 12, 84, 118, 8, '#fff'); box(g, W / 2 - 35, 18, 70, 112, 5, SKINS[save.skin][2]); dot(g, W / 2 + 23, 78, 5, '#ffd23f'); dot(g, W / 2, 46, 18, '#2f7d46'); dot(g, W / 2, 46, 10, SKINS[save.skin][2]); dot(g, W / 2, 62, 5, '#f0433a');[W / 2 - 130, W / 2 + 74].forEach(x => win(x, 28)); g.fillStyle = '#eef6fb'; g.fillRect(0, 124, W, H);
        for (const q of steps) { g.fillStyle = '#c9b8a4'; g.fillRect(q.x, q.y, q.w, q.h * .74); g.fillStyle = '#a08d78'; g.fillRect(q.x, q.y + q.h * .74, q.w, q.h * .27); g.fillStyle = '#fff5'; g.fillRect(q.x, q.y + q.h * .74 - 4, q.w, 4); } if (hard()) g.drawImage(thin, 0, 0); g.drawImage(deep, 0, 0);
        const q = steps[cur]; if (q && !wait) { g.setLineDash([14, 10]); line(g, '#ffd23f', 6, g => g.roundRect(q.x + 1, q.y + 1, q.w - 2, q.h * .74, 10)); g.setLineDash([]); } const b = 14 + frac() * 26; for (let i = 0; i < 6; i++) { const y = s0.y + 30 + i * (H - s0.y - 100) / 5; if (y < s0.y + frac() * (H - s0.y)) { drift(s0.x - 12, y, b); drift(s0.x + s0.w + 12, y + 14, b); } }
        [s0.x - 7, s0.x + s0.w - 3].forEach(x => { box(g, x, s0.y - 30, 10, H - s0.y - 40, 5, '#8a4f2a'); }); cat(g, 40, 122, T, wait ? 'happy' : '');
      } else if (stage === 1) {
        g.fillStyle = '#eef6fb'; g.fillRect(0, 0, W, H); for (let y = 96; y < H; y += 4) { g.fillStyle = '#b9bccb'; g.fillRect(pathX(y) - PW, y, PW * 2, 4.5); } for (let y = 130; y < H; y += 62) { g.fillStyle = '#9a9eb0'; g.fillRect(pathX(y) - PW, y, PW * 2, 3); } if (hard()) g.drawImage(thin, 0, 0); g.drawImage(deep, 0, 0); g.fillStyle = '#a5cfe8'; g.fillRect(0, 0, W, 62); for (let x = 0; x < W; x += 24) box(g, x + 2, 44, 19, 52, 6, '#fff'); [[W * .12, 0], [W * .9, 1]].forEach(([x]) => { poly(g, '#2f7d46', x, 0, x + 40, 74, x - 40, 74); poly(g, '#fff', x, 0, x + 15, 26, x, 20, x - 15, 26); box(g, x - 5, 74, 10, 16, 2, '#8a4f2a'); });
        const b = 10 + frac() * 24; for (let y = 124, i = 0; y < H; y += 52, i++) { drift(pathX(y) - PW - 16, y, b + i % 3 * 4); drift(pathX(y + 20) + PW + 16, y + 20, b + (i + 1) % 3 * 4); } box(g, 22, H - 150, 34, 26, 6, '#2f80ed'); box(g, 36, H - 126, 7, 50, 2, '#8a4f2a'); drift(39, H - 152, 18); cat(g, W - 36, H - 40, T, wait ? 'happy' : '');
      } else if (stage === 2) {
        g.fillStyle = '#eef6fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#a5a9ba'; g.fillRect(dl(), GY - 8, dr() - dl(), H); g.fillStyle = '#9498ab'; for (let y = GY + 70; y < H; y += 96) g.fillRect(dl(), y, dr() - dl(), 3); g.fillRect(W / 2 - 1.5, GY, 3, H); for (const p of ice) { const q = 1 - p.salt; if (q > 0) { g.globalAlpha = q; dot(g, p.x, p.y, p.r, '#bfe6ff', p.r * .72); dot(g, p.x - p.r * .25, p.y - p.r * .2, p.r * .45, '#fff', p.r * .16); line(g, '#fff', 2, g => { g.moveTo(p.x - 12, p.y + 8); g.lineTo(p.x + 4, p.y + 2); g.lineTo(p.x + 14, p.y + 10); }); g.globalAlpha = 1; if (!p.salt) line(g, '#ffd23f', 4, g => g.ellipse(p.x, p.y, p.r + 7 + Math.sin(T * 5) * 3, p.r * .72 + 7, 0, 0, TAU)); } }
        if (hard()) g.drawImage(thin, 0, 0); g.drawImage(deep, 0, 0); box(g, dl() - 26, 0, dr() - dl() + 52, GY - 2, 0, '#e8b26a'); box(g, dl() + 6, 14, dr() - dl() - 12, GY - 16, 6, '#fff'); for (let i = 0; i < 3; i++) box(g, dl() + 16, 22 + i * 28, dr() - dl() - 32, 23, 4, '#dfe5f0'); box(g, dl() - 34, -8, dr() - dl() + 68, 16, 8, '#fff');
        [dl() - 20, dr() + 20].forEach((x, s) => { const b = 15 + frac() * 12 + Math.min(18, banks[s] * 9); for (let y = GY + 40, i = 0; y < H; y += 56, i++) drift(x, y + s * 18, b + i % 3 * 4); if (full && !wait) { const j = calm ? 0 : Math.sin(T * 7) * 6, d = s ? 1 : -1, X = x - d * (46 + j), Y = clamp(m.y, 200, H - 120); line(g, INK, 15, g => { g.moveTo(X - d * 26, Y); g.lineTo(X, Y); }); poly(g, INK, X, Y - 21, X + d * 27, Y, X, Y + 21); line(g, '#ffd23f', 8, g => { g.moveTo(X - d * 25, Y); g.lineTo(X, Y); }); poly(g, '#ffd23f', X + d, Y - 14, X + d * 20, Y, X + d, Y + 14); } });
      } else {
        const gy = oy + 176 * z; g.fillStyle = '#a5cfe8'; g.fillRect(0, 0, W, H); [[W * .14, 1], [W * .84, 1.2]].forEach(([x, s]) => { poly(g, '#2f7d46', x, gy - 190 * s, x + 46 * s, gy - 44, x - 46 * s, gy - 44); poly(g, '#fff', x, gy - 190 * s, x + 17 * s, gy - 146 * s, x, gy - 154 * s, x - 17 * s, gy - 146 * s); }); g.fillStyle = '#d3e2f0'; g.fillRect(0, gy - 46 * z, W, H); g.fillStyle = '#b9bccb'; g.fillRect(0, gy - 10 * z, W, 78 * z); dot(g, W / 2, oy + 226 * z, 186 * z, '#0003', 13 * z); g.save(); g.translate(ox, oy); g.scale(z, z); carShape(g); if (hard() && phase === 'dig') g.drawImage(thin, 0, 0); g.drawImage(deep, 0, 0); if (phase === 'dig' && !wait && cells.filter(p => p.roof && p.hp).length > cells.filter(p => p.roof).length * .06) { g.setLineDash([10, 8]); line(g, '#ffd23f', 5, g => g.roundRect(122, 8, 162, 46, 12)); g.setLineDash([]); } g.restore(); const b = 14 + frac() * 16; for (let i = 0; i < 6; i++) drift(W * (i + .5) / 6, oy + 252 * z, b + i % 2 * 6); cat(g, 44, H - 30, T, wait ? 'happy' : '');
      }
      if (!cocoa && phase !== 'salt' && !wait && frac() > .75 && stage) for (const p of cells) if (p.hp && (p.x + p.y | 0) % 3 === 0) { const x = stage === 3 ? ox + p.x * z : p.x, y = stage === 3 ? oy + p.y * z : p.y; star(g, x, y, 5 + Math.sin(T * 6 + p.x) * 2, '#54b3e8'); }
      if (!cocoa && !wait && phase !== 'salt') { if (stage < 3) shovel(m.x, m.y, SR()); else { const q = SR() / 36; g.save(); g.translate(m.x, m.y); g.scale(q, q); line(g, SKINS[save.skin][1], 9, g => { g.moveTo(8, 12); g.lineTo(54, 74); }); if (phase === 'scrape') { poly(g, '#ffd23f', -24, -14, 18, -20, 22, 14, 2, 22); poly(g, '#54b3e8', -30, -14, -20, -16, 4, 22, -6, 26); } else { box(g, -30, -8, 60, 20, 6, INK); for (let i = -26; i < 28; i += 7) line(g, '#ffd23f', 4, g => { g.moveTo(i, -8); g.lineTo(i - 1, -23); }); } g.restore(); } } else if (phase === 'salt' && !wait) { g.save(); g.translate(W - 46, H - 60); box(g, -20, -24, 40, 50, 8, '#2f80ed'); box(g, -20, -14, 40, 18, 0, '#fff'); g.fillStyle = INK; g.font = '700 13px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('SALT', 0, 0); g.restore(); }
      for (const f of flakes) dot(g, f.x * W + Math.sin(T + f.s) * 10, f.y * H, f.r, '#fffc');
    },
    over() { if (cocoa) return; const w = 27, X = 10, Y = 9; box(g, X - 4, Y - 4, w * 4 + 8, 32, 16, '#fff'); NAMES.forEach((_, i) => { const x = X + w * i + w / 2, y = Y + 12, ok = i < stage || i === stage && wait; dot(g, x, y, 11, ok ? '#4cb944' : i === stage ? '#ffd23f' : '#dcd6e4'); if (ok) star(g, x, y, 7, '#fff'); else { g.fillStyle = INK; g.font = '700 14px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(i + 1, x, y + 5); } }); },
    progress: () => cocoa ? 1 : (stage + (wait ? 1 : stage === 3 ? phase === 'scrape' ? .7 + .3 * n / cells.length : .7 * Math.min(1, frac()) : Math.min(1, frac()))) / 4, status: () => cocoa ? 'All clear!' : phase === 'salt' ? 'Add salt' : NAMES[stage],
    bot: () => { if (wait || cocoa) return { rest: 1 }; if (phase === 'salt') { const p = ice.find(p => !p.salt); return p ? { tapAt: [p.x, p.y] } : { rest: 1 }; } if (full) return { sx: 14, sy: m.y }; const roof = cells.filter(p => p.roof && p.hp).length > cells.filter(p => p.roof).length * .06, k = stage === 3, c = k ? [(m.x - ox) / z, (m.y - oy) / z] : [m.x, m.y]; let b = null, bd = 1e9; for (const p of cells) { if (!p.hp || T - p.t < .45 || stage === 0 && p.s !== cur || k && phase === 'dig' && roof && !p.roof) continue; const d = Math.hypot(p.x - c[0], p.y - c[1]); if (d < bd) { bd = d; b = p; } } return b ? { sx: k ? ox + b.x * z : b.x, sy: k ? oy + b.y * z : b.y } : { rest: 1 }; } };
})();
const win = (x, y) => { box(g, x - 4, y - 4, 64, 60, 6, '#fff'); box(g, x, y, 56, 52, 3, '#ffe9a8'); g.fillStyle = '#fff'; g.fillRect(x + 26, y, 4, 52); };

const pod = (k, x, y, s) => { k.save(); k.translate(x, y); k.scale(s, s); box(k, -26, -19, 52, 40, 12, '#2f80ed'); box(k, -26, -21, 52, 38, 12, '#7cc4f8'); dot(k, -8, -3, 11, '#fff'); dot(k, 9, -1, 11, '#ff8a1f'); dot(k, -12, -8, 4, '#e3f4ff'); k.restore(); };
/* ---------- the dishwasher ---------- */
JOBS.dishes = (() => {
  // the shape of each thing, with its middle at 0, 0. Seen from the front
  const FOOD = ['#7cb342', '#ff8a1f', '#f0433a', '#fff3c4', '#8a5a33'], BLUE = '#54b3e8', ZONE = { plate: 'plate', cup: 'cup', bowl: 'bowl', fork: 'fork', spoon: 'fork' };
  const SET = [['plate', 'plate', 'cup', 'cup', 'fork', 'fork'], ['plate', 'plate', 'plate', 'cup', 'cup', 'cup', 'fork', 'spoon', 'fork'], ['plate', 'plate', 'plate', 'plate', 'cup', 'cup', 'cup', 'bowl', 'bowl', 'fork', 'spoon', 'fork', 'spoon']], CUPS = ['#f0433a', '#ffd23f', '#4cb944', '#f0609a'];
  const SHORT = [['plate', 'cup', 'fork'], ['plate', 'cup', 'fork', 'spoon'], ['plate', 'cup', 'bowl', 'fork', 'spoon']], set = () => (JOBS.dishes.short ? SHORT : SET)[lvl()];
  const metal = (k, y0) => line(k, '#8f98ad', 9, k => { k.moveTo(0, y0); k.lineTo(0, 46); });
  const THING = {
    plate: k => { dot(k, 0, 0, 46, '#b9c6da'); dot(k, 0, 0, 44, '#fff'); dot(k, 0, 0, 36, BLUE); dot(k, 0, 0, 33, '#f4f8fd'); },
    cup: (k, c) => { line(k, c, 9, k => k.arc(26, 2, 14, -1.35, 1.35)); box(k, -27, -28, 54, 58, 13, c); box(k, -27, -28, 54, 12, 6, '#fff9'); box(k, -19, -12, 8, 32, 4, '#fff6'); },
    bowl: k => { k.fillStyle = '#4c8fd6'; k.beginPath(); k.moveTo(-44, -16); k.quadraticCurveTo(-40, 32, 0, 32); k.quadraticCurveTo(40, 32, 44, -16); k.closePath(); k.fill(); box(k, -47, -22, 94, 11, 5, '#fff'); box(k, -15, 28, 30, 8, 3, '#3a74b3'); },
    fork: k => { metal(k, -8); [-10, -3.4, 3.4, 10].forEach(x => line(k, '#b9c1d3', 4, k => { k.moveTo(x, -46); k.lineTo(x, -22); })); box(k, -12, -26, 24, 17, 8, '#b9c1d3'); },
    spoon: k => { metal(k, -16); dot(k, 0, -28, 14, '#b9c1d3', 19); dot(k, -3, -31, 8, '#e3e8f2', 12); } };
  // how each one stands in the machine: plates on their edge, cups and bowls upside down
  const inRack = (k, o, s) => { k.save(); if (o.t === 'plate') { k.rotate(.16); k.scale(s * .36, s); } else if (o.t === 'cup' || o.t === 'bowl') k.scale(s, -s); else k.scale(s, s); THING[o.t](k, o.c); k.restore(); };
  let wide, mx, my, mw, mh, hx, hy, zones, soapAt, goAt, phase, order, n, crumbs, cp, plates, pr, px, py, held, x, y, wob, wash, soap, swing, tool, slide;
  const SR = () => [44, 34, 27][lvl()], doorH = 62;
  const place = () => {
    wide = W > H * 1.05; mw = Math.min(wide ? W * .5 : W - 20, 470); mh = wide ? H - 22 : Math.min(H * .61, 450); mx = wide ? W - mw - 24 : (W - mw) / 2; my = H - mh - 9; hx = wide ? mx / 2 : W / 2; hy = wide ? H * .5 : (my + 40) / 2 + 6;
    const ix = mx + 16, iy = my + 16, iw = mw - 32, ih = mh - 28 - doorH, th = ih * .45, by = iy + th + 6, bh = ih - th - 6, hard = lvl() === 2, count = b => set().filter(t => ZONE[t] === b).length;
    zones = [{ b: 'cup', x: ix, y: iy, w: hard ? iw * .56 : iw, h: th }, ...(hard ? [{ b: 'bowl', x: ix + iw * .56 + 6, y: iy, w: iw * .44 - 6, h: th }] : []), { b: 'plate', x: ix, y: by, w: iw * .64, h: bh }, { b: 'fork', x: ix + iw * .64 + 8, y: by, w: iw * .36 - 8, h: bh }];
    for (const q of zones) { q.n = count(q.b); q.in = zonesIn(q.b); q.pop = 0; q.s = Math.min((q.h - 22) / (q.b === 'plate' ? 96 : q.b === 'fork' ? 104 : 74), (q.w - 10) / q.n / { cup: 84, bowl: 98, plate: 42, fork: 30 }[q.b], 1.25); }
    soapAt = [mx + mw * .3, my + mh - doorH / 2 - 4]; goAt = [mx + mw * .73, my + mh - doorH / 2 - 4]; px = wide ? W * .42 : W / 2; py = wide ? H * .52 : H * .45; pr = Math.min(wide ? H * .33 : W * .33, 165) / 46;
  };
  const zonesIn = b => (order || []).slice(0, n).filter(o => ZONE[o.t] === b);
  const spotIn = (q, i) => [q.x + (i + .5) * q.w / q.n, q.y + q.h / 2 + (q.b === 'fork' ? -2 : 2)];
  const isFree = (cx, cy) => crumbs.every(p => Math.hypot(p.x - cx, p.y - cy) > 9);
  const mess = () => { crumbs = []; for (let i = 0, t = 0; i < [7, 11, 15][lvl()] && t < 400; t++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 32, cx = Math.cos(a) * r, cy = Math.sin(a) * r; if (!isFree(cx, cy)) continue; crumbs.push({ x: cx, y: cy, k: i % 5, hp: lvl() === 2 && i % 5 === 2 ? 2 : 1, t: -9, s: rnd(.8, 1.2) }); i++; } };
  const next = () => { x = hx; y = hy; held = false; }, cur = () => phase === 'load' ? order[n] : null;
  const load = () => { phase = 'load'; next(); say(lvl() ? 'Put each one where it fits!' : 'Match the shapes!'); voice(['jload'], 1); };
  const drop = q => { const o = cur(); if (ZONE[o.t] === q.b) { n++; q.in.push(o); q.pop = 1; const [a, b] = spotIn(q, q.in.length - 1); beep(700 + n * 25, 0, .1, .13, 1100); beep(1250, .06, .12, .08); burst(a, b, 8, GOLD); if (n >= order.length) { phase = 'soap'; next(); chime([523, 659, 784]); say('Now add the soap!'); voice(['jsoap'], 1); } else next(); } else { wob = .7; beep(220, 0, .15, .12, 170); say('That’s not its spot. Try another one!'); next(); } };
  const pour = () => { soap = 1; phase = 'start'; held = false; beep(900, 0, .2, .13, 500); burst(...soapAt, 8, [BLUE, '#fff']); say('Press the green button!'); voice(['jstart'], 1); };
  const near = (p, r) => Math.hypot(ptr.x - p[0], ptr.y - p[1]) < r;
  // food that comes off flies into the bin
  const binAt = () => wide ? [W - 92, H - 84] : [W - 70, H - 66];
  const scrape = (ax, ay, bx, by) => { let h = 0; for (const p of crumbs) { if (!p.hp || T - p.t < .35) continue; const X = px + p.x * pr, Y = py + p.y * pr; if (segD(X, Y, ax, ay, bx, by) > SR()) continue; p.hp--; p.t = T; h++; if (!p.hp) { const [u, v] = binAt(); sparks.push({ k: 'dirt', x: X, y: Y, vx: (u - X) / .55, vy: (v - 30 - Y) / .55 - 165, g: 600, l: .62, c: FOOD[p.k] }); } } if (h) { idle = 0; beep(rnd(260, 420), 0, .06, .08, 160); } return h; };
  const crumb = (p, s) => { g.save(); g.translate(px + p.x * s, py + p.y * s); g.rotate(p.x); const q = s * p.s; if (p.k === 0) [[-3, 0], [2, -2], [1, 3]].forEach(a => dot(g, a[0] * q, a[1] * q, 2.6 * q, '#7cb342')); else if (p.k === 1) { box(g, -4 * q, -2 * q, 8 * q, 4.4 * q, 1.6 * q, '#ff8a1f'); box(g, -4 * q, -2 * q, 8 * q, 1.6 * q, .8 * q, '#ffb13b'); } else if (p.k === 2) { dot(g, 0, 0, (p.hp > 1 ? 6.4 : 4.4) * q, '#d8321f', (p.hp > 1 ? 4.8 : 3.2) * q); dot(g, 4 * q, 2 * q, 2 * q, '#f0433a'); } else if (p.k === 3) [[-3, -1], [1, 2], [3, -2]].forEach(a => { dot(g, a[0] * q, a[1] * q, 2.4 * q, '#d9b15a', 1.6 * q); dot(g, a[0] * q, a[1] * q - .4 * q, 2 * q, '#ffe9a8', 1.2 * q); }); else { dot(g, 0, 0, 4 * q, '#8a5a33', 3 * q); dot(g, -1 * q, -1 * q, 2 * q, '#a9743f', 1.3 * q); } g.restore(); };
  const kitchen = floorY => { g.fillStyle = '#ffe7b8'; g.fillRect(0, 0, W, H); for (let q = 0; q < floorY; q += 44) for (let p = (q / 44 % 2) * -22; p < W; p += 44) box(g, p + 2, q + 2, 40, 40, 5, '#fff3d6'); };
  return { name: 'Load the dishwasher', get hint() { return phase === 'scrape' ? 'Scrape the food off the plates!' : phase === 'load' ? 'Put each one where it fits!' : phase === 'soap' ? 'Now add the soap!' : 'Press the green button!'; }, get voice() { return { scrape: 'jdish', load: 'jload', soap: 'jsoap' }[phase] || 'jstart'; }, done: 'The dishes are sparkling clean!', dv: 'ddish',
    start() { cam.x = cam.y = 0; n = 0; order = mixup(set().map((t, i) => ({ t, c: CUPS[i % 4] }))); plates = set().filter(t => t === 'plate').length; cp = 0; soap = wob = wash = slide = 0; swing = 0; phase = 'scrape'; tool = null; place(); mess(); next(); },
    pack: () => phase === 'wash' || phase === 'scrape' && !cp && crumbs.every(p => p.hp && p.t < 0) ? null : { ph: phase, cp, n, o: order.map(o => [o.t, CUPS.indexOf(o.c)]), m: crumbs.map(p => [r2(p.x), r2(p.y), p.k, p.hp, r2(p.s)]) },
    revive(o) {
      const want = set(), whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!['scrape', 'load', 'soap', 'start'].includes(o.ph) || !whole(o.cp, 0, plates) || !whole(o.n, 0, want.length) || (o.ph === 'load') !== (o.n < want.length && o.ph !== 'scrape') || o.ph === 'scrape' && (o.cp >= plates || o.n) || o.o.length !== want.length || o.o.map(q => q[0]).sort().join() !== [...want].sort().join() || !o.o.every(q => whole(q[1], 0, 3)) || o.m.length > 20 || !o.m.every(p => Math.hypot(p[0], p[1]) < 40 && whole(p[2], 0, 4) && whole(p[3], 0, 2) && p[4] > .5 && p[4] < 1.5)) return false;
      phase = o.ph; cp = o.cp; n = o.n; order = o.o.map(q => ({ t: q[0], c: CUPS[q[1]] })); crumbs = o.m.map(p => ({ x: p[0], y: p[1], k: p[2], hp: p[3], s: p[4], t: -9 })); soap = phase === 'start' ? 1 : 0; place(); next(); return true;
    },
    left: () => phase === 'scrape' ? `${cp} of ${plates} plates are scraped.` : n < order.length ? `${n} of ${order.length} dishes are in.` : 'The dishwasher is almost ready.',
    down() {
      if (phase === 'scrape') { tool = { x: ptr.x, y: ptr.y - lift() * .5 }; return; }
      if (phase === 'start') { if (near(goAt, 58)) { phase = 'wash'; wash = .001; idle = 0; ptr.on = false; beep(660, 0, .12, .16); beep(990, .12, .2, .16); $('jhint').hidden = true; } return; }
      if (phase === 'wash') return;
      const q = phase === 'load' && zones.find(q => hitBox(q, ptr.x, ptr.y, 3)); if (q) { drop(q); ptr.on = false; return; } if (phase === 'soap' && near(soapAt, 50)) { pour(); ptr.on = false; return; } if (near([x, y], 95)) held = true;
    },
    up() { tool = null; if (!held) return; held = false; if (phase === 'soap') { if (Math.hypot(x - soapAt[0], y - soapAt[1]) < 78) pour(); else next(); return; } const q = cur() && zones.find(q => hitBox(q, x, y, 8)); if (q) drop(q); else next(); },
    frame(dt) {
      wob = Math.max(0, wob - dt); for (const q of zones) q.pop = Math.max(0, q.pop - dt * 4); hum(phase === 'wash' && wash > .7 && wash < 3.1 && !ended);
      if (held) { idle = 0; x += (clamp(ptr.x, 30, W - 30) - x) * Math.min(1, dt * 20); y += (clamp(ptr.y - lift() * .6, 40, H - 30) - y) * Math.min(1, dt * 20); }
      if (phase === 'scrape') {
        slide = Math.max(0, slide - dt * 2.6); if (tool && ptr.on && !slide) { const ax = tool.x, ay = tool.y, k = 1 - Math.exp(-dt * 20); tool.x += (ptr.x - ax) * k; tool.y += (ptr.y - lift() * .5 - ay) * k; scrape(ax, ay, tool.x, tool.y); }
        if (!swing && crumbs.every(p => !p.hp)) { swing = .001; chime([784, 1047]); burst(px, py, 14, GOLD); }
        if (swing) { swing += dt; if (swing > .75) { swing = 0; cp++; if (cp >= plates) load(); else { mess(); slide = 1; } } }
      }
      if (phase === 'wash') { wash += dt; if (wash > .8 && wash < 3.1 && Math.random() < dt * (calm ? 5 : 16)) sparks.push({ k: 'bub', x: mx + mw / 2 + rnd(-mw * .4, mw * .4), y: my + rnd(0, 30), vx: rnd(-20, 20), vy: rnd(-70, -30), g: 0, l: 1.2, c: '#fff' }); if (wash > 3.9 && !ended) finish(); }
    },
    draw() {
      if (phase === 'scrape') {
        const top = wide ? H * .3 : H * .2; kitchen(top); g.fillStyle = '#c98a4f'; g.fillRect(0, top, W, H); g.fillStyle = '#d99c5a'; g.fillRect(0, top, W, H - 34 - top); for (let q = top + 40; q < H - 40; q += 62) { g.fillStyle = '#0001'; g.fillRect(0, q, W, 4); }
        // the plates that still wait, and the clean ones
        for (let i = plates - cp - 2; i >= 0; i--) { dot(g, 52, top + 26 + i * 9, 36, '#b9c6da', 13); dot(g, 52, top + 24 + i * 9, 36, '#fff', 13); } for (let i = 0; i < cp; i++) { dot(g, W - 52, top + 26 - i * 9, 36, '#b9c6da', 13); dot(g, W - 52, top + 24 - i * 9, 36, '#fff', 13); if (i === cp - 1) star(g, W - 52, top + 22 - i * 9, 8, '#ffd23f'); }
        const go = swing > .3 ? (swing - .3) / .45 : 0, off = slide ? -slide * W * .8 : go * go * W * .9; g.save(); g.translate(off, 0); dot(g, px + 5, py + 12, 46 * pr, '#0003', 45 * pr); g.save(); g.translate(px, py); g.scale(pr, pr); THING.plate(g); g.restore(); for (const p of crumbs) if (p.hp) crumb(p, pr); if (swing) star(g, px - 18 * pr, py - 20 * pr, 5 * pr * (calm ? 1 : 1 + Math.sin(T * 9) * .2), '#ffd23f'); g.restore();
        if (idle > 7 && !swing) for (const p of crumbs) if (p.hp) line(g, '#ffd23f', 4, g => g.arc(px + p.x * pr, py + p.y * pr, 8 * pr + (calm ? 0 : Math.sin(T * 5) * 3), 0, TAU));
        const [bx, by] = binAt(); poly(g, '#3f9440', bx - 48, by - 30, bx + 48, by - 30, bx + 38, by + 56, bx - 38, by + 56); box(g, bx - 54, by - 42, 108, 17, 8, '#2f7d46'); dot(g, bx, by - 34, 42, '#1f5a30', 5); poly(g, '#b9e6a5', bx, by - 12, bx + 17, by + 8, bx, by + 32, bx - 17, by + 8); line(g, '#3f9440', 3, g => { g.moveTo(bx, by - 6); g.lineTo(bx, by + 36); }); cat(g, 40, H - 24, T, swing ? 'happy' : '');
        if (tool && ptr.on) { const z = SR() / 40; g.save(); g.translate(tool.x, tool.y); g.rotate(-.5); line(g, '#a4552a', 13 * z, g => { g.moveTo(0, 26 * z); g.lineTo(0, 108 * z); }); box(g, -31 * z, -22 * z, 62 * z, 56 * z, 14 * z, '#c23a60'); box(g, -31 * z, -26 * z, 62 * z, 52 * z, 14 * z, '#f0609a'); box(g, -24 * z, -22 * z, 9 * z, 38 * z, 4 * z, '#fff6'); g.restore(); }
        return;
      }
      kitchen(H); if (!wide) { box(g, -10, my - 26, W + 20, 26, 0, '#c98a4f'); g.fillStyle = '#d99c5a'; g.fillRect(0, my - 30, W, 14); g.fillStyle = '#e8c48f'; g.fillRect(0, my - 6, W, H); } else { g.fillStyle = '#e8c48f'; g.fillRect(0, H - 46, W, 46); box(g, 22, hy + 78, mx - 60, 22, 8, '#c98a4f'); }
      // the machine
      const shut = phase === 'wash' ? clamp(wash < 2 ? wash / .6 : (3.7 - wash) / .5, 0, 1) : 0, j = wash > .8 && wash < 3.1 && !calm ? Math.sin(T * 48) * 1.4 : 0; g.save(); g.translate(j, 0);
      box(g, mx - 3, my + 4, mw + 6, mh, 20, '#0002'); box(g, mx, my, mw, mh, 18, '#aab4c8'); box(g, mx + 3, my + 3, mw - 6, mh - 9, 16, '#dfe5f0'); box(g, mx + 10, my + 10, mw - 20, mh - 16 - doorH, 12, '#6f7b94'); box(g, mx + 14, my + 14, mw - 28, mh - 24 - doorH, 10, '#8c98b0');
      const o = cur(), clean = wash > 3.2;
      for (const q of zones) {
        const z = 1 + q.pop * .05; g.save(); g.translate(q.x + q.w / 2, q.y + q.h / 2); g.scale(z, z); g.translate(-q.x - q.w / 2, -q.y - q.h / 2);
        if (q.b === 'fork') { box(g, q.x + 2, q.y + 4, q.w - 4, q.h - 8, 10, '#a3aec4'); } else box(g, q.x, q.y + 3, q.w, q.h - 6, 10, '#a3aec4');
        // an empty spot shows the shape that belongs there
        for (let i = 0; i < q.n; i++) { const [a, b] = spotIn(q, i), it = q.in[i]; g.save(); g.translate(a, b); if (it) inRack(g, it, q.s); else { g.globalAlpha = [.5, .34, .2][lvl()]; g.save(); inRack(g, { t: q.b, c: '#fff' }, q.s * .94); g.restore(); } g.restore(); if (it && clean) star(g, a + 10, b - 14, 6 + (calm ? 0 : Math.sin(T * 8 + i) * 2.5), '#fff'); }
        const yb = q.y + q.h - 9; line(g, '#fff', 3.5, g => { g.moveTo(q.x + 6, yb); g.lineTo(q.x + q.w - 6, yb); for (let i = 0; i <= q.n; i++) { const X = q.x + 6 + i * (q.w - 12) / q.n; g.moveTo(X, yb); g.lineTo(X, yb - (q.b === 'fork' ? q.h * .45 : 24)); } if (q.b === 'fork') { g.moveTo(q.x + 6, yb - q.h * .45); g.lineTo(q.x + q.w - 6, yb - q.h * .45); } });
        if (o && ZONE[o.t] === q.b && idle > (lvl() ? 16 : 7)) line(g, '#ffd23f', 6, g => g.roundRect(q.x - 1, q.y + 1, q.w + 2, q.h - 2, 12)); g.restore();
      }
      // the open door, with the soap cup and the start button
      const dy = my + mh - doorH; box(g, mx + 6, dy - 2, mw - 12, doorH - 6, 12, '#c3cce2'); box(g, mx + 9, dy, mw - 18, doorH - 13, 10, '#eef2f9'); const [sx, sy] = soapAt, [ux, uy] = goAt; box(g, sx - 34, sy - 20, 68, 40, 10, '#aab4c8'); box(g, sx - 29, sy - 16, 58, 32, 8, '#7d89a3'); if (soap) pod(g, sx, sy, .62); else line(g, '#fff', 3, g => { g.moveTo(sx, sy - 9); g.quadraticCurveTo(sx + 11, sy + 5, sx, sy + 8); g.quadraticCurveTo(sx - 11, sy + 5, sx, sy - 9); });
      if (phase === 'soap') line(g, '#ffd23f', 5, g => g.roundRect(sx - 38, sy - 24, 76, 48, 12)); const on = phase === 'start', b = on && !calm ? Math.sin(T * 6) * 2.5 : 0; if (on) dot(g, ux, uy, 31 + b, '#ffd23f'); dot(g, ux, uy + 2, 25, on || wash ? '#1f7d3f' : '#8a93a8'); dot(g, ux, uy, 24, on || wash ? '#2fae5a' : '#aab4c8'); poly(g, '#fff', ux - 7, uy - 12, ux + 13, uy, ux - 7, uy + 12);
      if (shut) { const h = (mh - 16 - doorH) * shut, t = my + mh - doorH - 6 - h; box(g, mx + 8, t, mw - 16, h, 12, '#c3cce2'); if (h > 60) { box(g, mx + 14, t + 6, mw - 28, h - 12, 10, '#eef2f9'); box(g, mx + mw * .3, t + 16, mw * .4, 11, 5, '#9aa5bb'); } if (shut === 1) { const X = mx + mw / 2, Y = my + (mh - doorH) * .56, r = Math.min(mw * .3, (mh - doorH) * .3); dot(g, X, Y, r + 9, '#9aa5bb'); dot(g, X, Y, r, '#2f80ed'); g.save(); g.beginPath(); g.arc(X, Y, r, 0, TAU); g.clip(); for (let i = 0; i < 7; i++) { const q = T * (calm ? .8 : 3) + i * .9; line(g, i % 2 ? '#a5e3ff' : '#fff9', 6, g => g.arc(X, Y, r * (.2 + i * .13), q, q + 1.4)); } g.restore(); } }
      g.restore();
      if (o) { order.slice(n + 1, n + 4).reverse().forEach((o, i, l) => { const k = l.length - i; g.save(); g.globalAlpha = .55; g.translate(hx + 62 + k * 34, hy + 18); g.scale(.45, .45); THING[o.t](g, o.c); g.restore(); }); if (!held) dot(g, hx, hy + 56, 50, '#0002', 8); g.save(); g.translate(x + (wob ? Math.sin(T * 45) * 7 * wob : 0), y - (!held && !calm ? Math.abs(Math.sin(T * 2.5)) * 5 : 0)); const z = held ? 1.05 : 1.2; g.scale(z, z); THING[o.t](g, o.c); g.restore(); }
      if (phase === 'soap') { if (!held) dot(g, hx, hy + 40, 40, '#0002', 7); pod(g, x, y - (!held && !calm ? Math.abs(Math.sin(T * 2.5)) * 5 : 0), held ? 1.15 : 1.4); } cat(g, wide ? mx - 44 : 36, wide ? H - 18 : my - 12, T, phase === 'wash' ? 'happy' : '');
    },
    progress: () => phase === 'scrape' ? .35 * (cp + (crumbs.length ? 1 - crumbs.filter(p => p.hp).length / crumbs.length : 1)) / plates : phase === 'load' ? .35 + .5 * n / order.length : phase === 'soap' ? .87 : phase === 'start' ? .94 : 1,
    status: () => phase === 'scrape' ? `Plate ${Math.min(cp + 1, plates)} of ${plates}` : phase === 'load' ? `${order.length - n} to go` : phase === 'soap' ? 'Add soap' : phase === 'start' ? 'Press start' : wash > 3.2 ? 'All clean!' : 'Washing',
    bot: () => { if (phase === 'scrape') { const p = swing || slide ? null : crumbs.find(p => p.hp && T - p.t > .4); return p ? { sx: px + p.x * pr, sy: py + p.y * pr } : { rest: 1 }; } if (phase === 'load') { const o = cur(), q = zones.find(q => q.b === ZONE[o.t]); return { drag: [[x, y], [q.x + q.w / 2, q.y + q.h / 2]] }; } return phase === 'soap' ? { drag: [[x, y], soapAt] } : phase === 'start' ? { tapAt: goAt } : { rest: 1 }; }, spots: () => ({ x, y, zones, soapAt, goAt, phase, cur: cur()?.t }),
    pic: k => [['plate', 48], ['plate', 76], ['cup', 112, '#f0433a'], ['fork', 142], ['spoon', 158]].forEach(([t, x, c]) => { k.save(); k.translate(x, 100); inRack(k, { t, c }, t === 'cup' ? .56 : .82); k.restore(); }) };
})();
/* ---------- the plants ---------- */
JOBS.plants = (() => {
  // how many drops each kind needs. Below, d says how droopy a plant is: 1 is thirsty, 0 has perked up
  const KINDS = ['daisy', 'tulip', 'fern', 'cactus', 'leafy'], NEED = { daisy: 2, tulip: 2, fern: 3, cactus: 1, leafy: 3 }, SET = [['daisy', 'tulip', 'leafy'], ['daisy', 'fern', 'cactus', 'tulip'], ['daisy', 'fern', 'cactus', 'tulip', 'leafy', 'daisy']], POT = ['#f0433a', '#2f80ed', '#8f63c4', '#ff8a1f', '#1fa79a', '#f0609a'], PETAL = ['#fff', '#ffd23f', '#f0609a'];
  const CAP = () => [8, 6, 5][lvl()], EXTRA = () => [1.8, 1.1, .6][lvl()], RATE = 1.35, mixc = (a, b, u) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join()})`, GREEN = [63, 158, 77], DARK = [40, 122, 66], DRY = [172, 170, 92], at = (a, b, d) => a + (b - a) * d;
  const stem = (k, c, x0, y0, x1, y1, x2, y2, w = 5) => line(k, c, w, k => { k.moveTo(x0, y0); k.quadraticCurveTo(x1, y1, x2, y2); });
  const LEAFY = {
    daisy(k, d, i) { const c = mixc(GREEN, DRY, d); [-1, 1].forEach(s => dot(k, s * at(20, 25, d), at(-68, -52, d), 13, c, 6)); [-1, 1, 0].forEach(s => { const x = s ? s * at(27, 45, d) : at(0, 20, d), y = at(s ? -106 : -128, s ? -52 : -66, d); stem(k, c, s * 4, -48, s * 10, at(-92, -98, d), x, y); for (let q = 0; q < 7; q++) dot(k, x + Math.cos(q * .898) * at(11, 8, d), y + Math.sin(q * .898) * at(11, 8, d), at(7.5, 5.5, d), PETAL[(i + s + 3) % 3]); dot(k, x, y, 7, PETAL[(i + s + 3) % 3] === '#ffd23f' ? '#8a5a33' : '#ffb13b'); }); },
    tulip(k, d) { const c = mixc(GREEN, DRY, d); [-1, 1].forEach(s => stem(k, c, s * 6, -48, s * at(18, 26, d), at(-82, -76, d), s * at(28, 43, d), at(-100, -44, d), 10)); [[-1, '#f0433a'], [1, '#f0609a']].forEach(([s, q]) => { const x = s * at(14, 38, d), y = at(-124, -58, d); stem(k, c, s * 3, -48, s * 8, at(-90, -104, d), x, y); k.save(); k.translate(x, y); k.rotate(s * at(.08, 2.2, d)); poly(k, q, -13, 6, -14, -16, -6, -8, 0, -19, 6, -8, 14, -16, 13, 6); dot(k, 0, 6, 13, q, 9); k.restore(); }); },
    fern(k, d) { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x = Math.sin(u * 1.35) * at(62, 58, d), y = at(-58 - Math.cos(u * 1.35) * 74, -44 - (1 - Math.abs(u)) * 20, d), cx = x * .45, cy = at(-108, -92, d), c = mixc(i % 2 ? DARK : GREEN, DRY, d); stem(k, c, u * 8, -48, cx, cy, x, y, 3.5); for (let q = 2; q < 8; q++) { const t = q / 8, X = 2 * (1 - t) * t * cx + t * t * x + (1 - t) * (1 - t) * u * 8, Y = (1 - t) * (1 - t) * -48 + 2 * (1 - t) * t * cy + t * t * y; dot(k, X - 5, Y, 6.5 * (1.15 - t * .5), c, 3); dot(k, X + 5, Y, 6.5 * (1.15 - t * .5), c, 3); } } },
    cactus(k, d) { k.save(); k.translate(0, -46); k.rotate(d * .36); const c = mixc(GREEN, DRY, d * .8), w = at(21, 15, d); [[-1, -34, 22], [1, -50, 20]].forEach(([s, y, h]) => line(k, c, 13, k => { k.moveTo(0, y); k.lineTo(s * 30, y); k.lineTo(s * 30, y - at(h, -h * .5, d)); })); box(k, -w, -88, w * 2, 94, w, c); [-8, 0, 8].forEach(x => line(k, '#ffffff66', 2, k => { k.moveTo(x, -74); k.lineTo(x, -6); })); if (d < .35) for (let q = 0; q < 5; q++) dot(k, Math.cos(q * 1.257) * 8, -91 + Math.sin(q * 1.257) * 8, 6 * (1 - d), '#f0609a'); if (d < .35) dot(k, 0, -91, 5, '#ffd23f'); k.restore(); },
    leafy(k, d) { [[-1, 58, -84, .5], [1, 58, -90, -.5], [-.6, 40, -122, .9], [.6, 40, -126, -.9], [0, 0, -138, 0]].forEach(([s, x, y, r], i) => { const X = s ? Math.sign(s) * at(x * .75, x, d) : at(0, 20, d), Y = at(y, -46 - i * 5, d), c = mixc(i % 2 ? DARK : GREEN, DRY, d); stem(k, c, s * 6, -48, X * .5, at(y * .85, -96, d), X, Y, 4.5); k.save(); k.translate(X, Y); k.rotate((s ? Math.sign(s) : .4) * at(-.5 + Math.abs(r), 1.5, d)); dot(k, 0, 0, 20, c, 14); line(k, '#ffffff55', 2, k => { k.moveTo(-14, 0); k.lineTo(14, 0); }); k.restore(); }); }
  };
  const pot = (k, c, d, blink) => { poly(k, c, -31, -46, 31, -46, 24, 0, -24, 0); poly(k, '#0003', 20, -46, 31, -46, 24, 0, 15, 0); dot(k, 0, -50, 33, '#5b3a22', 7); box(k, -36, -54, 72, 13, 6, c); box(k, -36, -54, 72, 5, 3, '#fff5'); [-10, 10].forEach(x => d > .4 || blink ? line(k, INK, 2.6, k => k.arc(x, -27, 4.5, .3, Math.PI - .3)) : dot(k, x, -26, 3.8, INK)); if (d > .4) dot(k, 0, -15, 3, INK, 2.4); else line(k, INK, 2.6, k => k.arc(0, -20, 7, .3, Math.PI - .3)); };
  const drawPlant = (k, o, i) => { const d = clamp(1 - o.w / o.need, 0, 1); k.save(); if (!calm && o.w >= o.need) k.rotate(Math.sin(T * 2 + i) * .02); LEAFY[o.kind](k, d, i); k.restore(); pot(k, POT[i % 6], d, !calm && Math.sin(T * .9 + i * 2) > .985); };
  const canPic = (k, a, full) => { k.save(); k.rotate(a); line(k, '#1f8277', 8, k => k.arc(24, -2, 21, -1.35, 1.35)); poly(k, '#1f8277', -22, 12, -62, -22, -55, -30, -18, -4); poly(k, '#ffd23f', -70, -19, -53, -36, -48, -30, -64, -13); box(k, -26, -25, 54, 50, 10, '#1f8277'); box(k, -26, -27, 48, 50, 10, '#2fb8a8'); box(k, -17, -18, 13, 33, 5, '#0d4f48'); const h = 29 * clamp(full, 0, 1); if (h > 1) box(k, -15, 13 - h, 9, h, 3, '#a5e3ff'); k.restore(); };
  const drop = (k, x, y, s, on) => { k.save(); k.translate(x, y); k.scale(s, s); const p = (c, w) => { k.beginPath(); k.moveTo(0, -11); k.bezierCurveTo(12, 3, 8, 10, 0, 10); k.bezierCurveTo(-8, 10, -12, 3, 0, -11); if (w) { k.lineWidth = w; k.strokeStyle = c; k.stroke(); } else { k.fillStyle = c; k.fill(); } }; p('#fff'); if (on > 0) { k.save(); k.beginPath(); k.rect(-13, 11 - 23 * on, 26, 24); k.clip(); p('#2f9be8'); k.restore(); } p(INK, 2.6); k.restore(); };
  let wide, side, l, m, lev, pour, hover, last, tool, tap, home, fill, nag, glad, tilt, said, runs;
  const place = () => {
    wide = W > H * 1.05; const n = l.length, x0 = 8, x1 = wide ? W - 220 : W - 8, y0 = 44, y1 = wide ? H - 26 : H - 142, cols = wide ? n : n === 4 ? 2 : 3, rows = Math.ceil(n / cols), cw = (x1 - x0) / cols, ch = (y1 - y0) / rows, s = Math.min(cw / 124, (ch - 30) / 178, 1.7);
    l.forEach((o, i) => { o.x = x0 + (i % cols + .5) * cw; o.y = y0 + ((i / cols | 0) + 1) * ch - 24; o.s = s; o.cw = cw; o.ch = ch; }); tap = wide ? [W - 96, H * .4] : [W - 86, H - 82]; home = wide ? [W - 68, H - 48] : [150, H - 58];
  };
  const make = kinds => kinds.map(kind => ({ kind, need: NEED[kind], w: 0, wet: 0, over: 0 }));
  const left = () => l.filter(o => o.w < o.need).length, wet = () => l.some(o => o.wet > 0), target = (x, y) => l.find(o => Math.abs(x - o.x) < o.cw / 2 && y < o.y + 20 && y > o.y - o.ch + 24), cleanAll = () => !left() && !wet();
  const rag = (x, y) => { let b = null, bd = 74; for (const o of l) if (o.wet > 0) { const d = Math.hypot((x - o.x) * .8, y - o.y - 8); if (d < bd) { bd = d; b = o; } } return b; };
  const rub = (o, by) => { o.wet -= by; idle = 0; if (Math.random() < .4) beep(rnd(600, 800), 0, .05, .06, 900); if (o.wet <= .04) { o.wet = 0; o.over = 0; chime([784, 988]); burst(o.x, o.y, 10, ['#fff', '#a5e3ff']); } };
  const toTap = () => { say('The can is empty. Fill it up!'); if (runs++ < 2) voice(['jrefill'], 2); };
  return { name: 'Water the plants', get hint() { return lev || left() < l.length ? 'Water each plant until it perks up!' : 'Take the can to the tap to fill it!'; }, get voice() { return lev || left() < l.length ? 'jwater' : 'jplant'; }, done: 'What happy, healthy plants!', dv: 'dplant',
    start() { cam.x = cam.y = 0; l = make(mixup([...SET[lvl()]])); lev = pour = hover = glad = tilt = runs = nag = 0; last = tool = null; fill = said = false; side = 1; place(); m = { x: home[0], y: home[1] }; },
    pack: () => lev || left() < l.length || l.some(o => o.w) ? { k: l.map(o => KINDS.indexOf(o.kind)), w: l.map(o => r2(o.w)), p: l.map(o => r2(o.wet)), v: r2(lev) } : null,
    revive(o) { const want = SET[lvl()], num = (v, b) => Number.isFinite(v) && v >= 0 && v <= b, n = want.length; if (o.k.length !== n || o.w.length !== n || o.p.length !== n || !num(o.v, CAP()) || o.k.map(q => KINDS[q]).sort().join() !== [...want].sort().join() || !o.p.every(v => num(v, 1)) || !o.w.every((v, i) => num(v, NEED[KINDS[o.k[i]]]))) return false; l = make(o.k.map(q => KINDS[q])); l.forEach((q, i) => { q.w = o.w[i]; q.wet = o.p[i]; }); lev = o.v; said = lev > 0; place(); m = { x: home[0], y: home[1] }; return true; },
    left: () => left() ? `${l.length - left()} of ${l.length} plants are happy.` : 'Just a puddle to wipe up.',
    down() { const o = rag(ptr.x, ptr.y); tool = o || !left() ? 'rag' : 'can'; last = [ptr.x, ptr.y]; hover = 0; if (o) rub(o, .12); },
    up() { tool = null; hover = 0; },
    frame(dt) {
      nag = Math.max(0, nag - dt); let to = home, run = false, flow = null; const fast = last ? Math.hypot(ptr.x - last[0], ptr.y - last[1]) / Math.max(dt, .001) : 0;
      if (tool === 'rag' && ptr.on && !glad) { const o = rag(ptr.x, ptr.y); if (o && fast > 20) rub(o, Math.min(.2, fast * dt / 300)); }
      else if (tool === 'can' && ptr.on && !glad) {
        const x = ptr.x, y = ptr.y - lift() * .6; to = [x, y]; side = 1;
        if (Math.abs(x - tap[0]) < 78 && y > tap[1] - 66 && y < tap[1] + 112) { to = [tap[0] + 2, tap[1] + 44]; hover = 0; pour = 0; run = lev < CAP(); if (run) { idle = 0; lev = Math.min(CAP(), lev + dt * CAP() / 1.7); if (lev >= CAP()) { chime([523, 784]); if (!said) { said = true; say('Now water each plant until it perks up!'); voice(['jwater'], 1); } else say('All full!'); } } }
        else {
          const o = target(x, y); if (o !== pour) { pour = o || 0; hover = 0; } else if (o && fast < 260) hover += dt; if (o && hover > .22) { /* the can turns around where there's no room on the right */ side = o.x + 58 * o.s + 46 > (wide ? W - 212 : W) ? -1 : 1; to = [o.x + 58 * o.s * side, Math.max(62, o.y - 158 * o.s)]; if (lev > 0) flow = o; else if (!nag) { nag = 3; toTap(); beep(220, 0, .14, .1, 170); } }
        }
      } else pour = 0;
      if (last) last = [ptr.x, ptr.y]; m.x += (to[0] - m.x) * Math.min(1, dt * 12); m.y += (to[1] - m.y) * Math.min(1, dt * 12);
      const there = flow && Math.hypot(m.x - to[0], m.y - to[1]) < 26 && flow.wet < 1; tilt += ((there ? -.5 : 0) - tilt) * Math.min(1, dt * 10); fill = run;
      if (there) {
        const o = flow, q = Math.min(dt * RATE, lev), was = o.w < o.need; lev -= q; if (lev < .001) lev = 0; idle = 0; if (!calm || Math.random() < .5) sparks.push({ k: 'dirt', x: m.x - 66 * side + rnd(-6, 6), y: m.y + 4, vx: rnd(-22, 4) * side, vy: 40, g: 520, l: .42, c: pick(['#54b3e8', '#a5e3ff']) });
        if (was) { o.w = Math.min(o.need, o.w + q); if (o.w >= o.need) { chime([659, 880, 1175]); burst(o.x, o.y - 100 * o.s, 16, GOLD); say(left() ? 'It perked up! Now the next one.' : 'They’re all happy!'); } }
        else { o.over += q; if (o.over > EXTRA()) { if (!o.wet) { say('Oops, a puddle! Wipe it up.'); voice(['jpuddle'], 2); } o.wet = Math.min(1, o.wet + q * .9 + (o.wet ? 0 : .3)); } }
        if (!lev && left()) { nag = 3; toTap(); }
      }
      hum(there || run); if (cleanAll() && !flow) { glad += dt; if (glad > 1.3 && !ended) finish(); } else if (!ended) glad = 0;
    },
    draw() {
      g.fillStyle = '#cdeaf7'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 56) { g.fillStyle = '#c2e4f4'; g.fillRect(x, 0, 28, H); } const s = l[0].s, rowsY = [...new Set(l.map(o => o.y))];
      if (rowsY.length === 1) { const w = Math.min(W * .5, 230), h = Math.min(150, rowsY[0] - 190 * s - 40), X = wide ? (W - 220) / 2 : W / 2; if (h > 70) { box(g, X - w / 2 - 8, 36, w + 16, h + 16, 8, '#fff'); box(g, X - w / 2, 44, w, h, 4, '#8fd3f5'); dot(g, X + w * .28, 44 + h * .32, 20, '#ffd23f'); dot(g, X - w * .22, 44 + h * .4, 20, '#fff', 11); dot(g, X - w * .1, 44 + h * .35, 18, '#fff', 12); g.fillStyle = '#fff'; g.fillRect(X - 3, 44, 6, h); } }
      for (const y of rowsY) { const w = wide ? W - 222 : W; g.fillStyle = '#0001'; g.fillRect(0, y + 22, w, 8); box(g, -8, y - 4, w + 12, 26, 6, '#c98a4f'); box(g, -8, y - 6, w + 12, 18, 6, '#e2a867'); }
      l.forEach((o, i) => {
        g.save(); g.translate(o.x, o.y); g.scale(s, s); drawPlant(g, o, i); g.restore();
        // the drops show how much it needs
        const by = o.y + 13, k = clamp(s * .8, .62, 1); for (let q = 0; q < o.need; q++) drop(g, o.x + (q - (o.need - 1) / 2) * 25 * k, by, k, clamp(o.w - q, 0, 1)); if (o.w >= o.need && !o.wet) star(g, o.x + 42 * s, o.y - 58 * s, 11 * s, '#ffd23f');
        if (o.wet) { const r = (30 + o.wet * 26) * Math.max(.8, s); dot(g, o.x, by + 2, r, '#2f9be8dd', r * .36); dot(g, o.x - r * .3, by - 1, r * .35, '#c9ecff', r * .1); if (idle > 2 || !left()) line(g, '#ffd23f', 5, g => g.ellipse(o.x, by + 2, r + 7 + (calm ? 0 : Math.sin(T * 5) * 3), r * .36 + 8, 0, 0, TAU)); }
        else if (lev && o.w < o.need && idle > (lvl() ? 12 : 6)) line(g, '#ffd23f', 5, g => g.roundRect(o.x - 42 * s, o.y - 58 * s, 84 * s, 62 * s, 12)); });
      // the sink
      const [tx, ty] = tap, cx = wide ? W - 210 : 0, cy = wide ? ty + 92 : H - 34; if (wide) box(g, W - 208, 34, 200, H, 12, '#eaf6fb'); else { box(g, -4, H - 100, W + 8, 120, 0, '#eaf6fb'); g.fillStyle = '#cfe3ee'; g.fillRect(0, H - 102, W, 5); } box(g, cx - 4, cy, W, H, 4, '#d99c5a'); g.fillStyle = '#b5743c'; g.fillRect(cx, cy, W, 5); box(g, tx - 66, cy - 6, 138, 40, 12, '#aab4c8'); box(g, tx - 58, cy - 6, 122, 30, 10, '#dfe5f0');
      line(g, '#8f9bb3', 15, g => { g.moveTo(tx + 50, cy); g.lineTo(tx + 50, ty - 6); g.quadraticCurveTo(tx + 50, ty - 32, tx + 24, ty - 32); g.quadraticCurveTo(tx, ty - 32, tx, ty - 8); }); line(g, '#c9d2e3', 7, g => { g.moveTo(tx + 48, cy); g.lineTo(tx + 48, ty - 6); g.quadraticCurveTo(tx + 48, ty - 32, tx + 24, ty - 32); g.quadraticCurveTo(tx, ty - 32, tx, ty - 10); }); dot(g, tx + 50, ty + 14, 11, '#2f80ed'); dot(g, tx + 50, ty + 14, 5, '#fff');
      if (!lev && left() && !fill) line(g, '#ffd23f', 6, g => g.arc(tx, ty + 26, 40 + (calm ? 0 : Math.sin(T * 5) * 4), 0, TAU)); if (fill) line(g, '#54b3e8', 9, g => { g.moveTo(tx, ty - 4); g.lineTo(tx, ty + 34); });
      cat(g, wide ? W - 180 : 46, H - 22, T, !left() ? 'happy' : ''); if (!(tool === 'rag' && ptr.on)) { g.save(); g.translate(m.x, m.y); g.scale(side, 1); canPic(g, tilt, lev / CAP()); g.restore(); }
      else { const j = calm ? 0 : Math.sin(T * 24) * 2; g.save(); g.translate(ptr.x + j, ptr.y - lift() * .4); g.rotate(-.15); box(g, -34, -20, 68, 44, 10, '#d8d2e6'); box(g, -34, -23, 68, 42, 10, '#fff'); [-20, 0, 20].forEach(x => { g.fillStyle = '#f0609a'; g.fillRect(x - 3, -23, 6, 42); }); g.restore(); }
      if (glad && !calm) for (let i = 0; i < 3; i++) { const u = T * 1.3 + i * 2.1, X = W / 2 + Math.cos(u) * W * .3, Y = H * .3 + Math.sin(u * 1.7) * 50, f = Math.abs(Math.sin(T * 11 + i)) * 9 + 3; dot(g, X - f * .7, Y, f, ['#f0609a', '#ffd23f', '#8f63c4'][i], 11); dot(g, X + f * .7, Y, f, ['#f0609a', '#ffd23f', '#8f63c4'][i], 11); box(g, X - 1.5, Y - 9, 3, 18, 1, INK); }
    },
    progress: () => l.reduce((t, o) => t + o.w / o.need, 0) / l.length * (wet() ? .95 : 1), status: () => left() ? `${left()} to go` : wet() ? 'Wipe it up' : 'All happy!',
    bot: () => { const p = l.find(o => o.wet > 0); if (p) return { drag: [[p.x - 24, p.y + 8], [p.x + 40, p.y + 8]] }; const o = l.find(o => o.w < o.need); return !o ? { rest: 1 } : lev < .01 || fill ? { sx: tap[0], sy: tap[1] + 40 } : { sx: o.x, sy: o.y - 60 }; }, spots: () => ({ l, tap, lev, tool }), pic: (k, o, i) => drawPlant(k, o, i), can: canPic };
})();

/* ---------- washing hands and feeding the cat: what they share ---------- */
const near2 = (x, y, p, r) => Math.hypot(x - p[0], y - p[1]) < r;
const ring = (p, r) => { g.setLineDash([11, 9]); line(g, '#ffd23f', 6, g => g.arc(p[0], p[1], r + (calm ? 0 : Math.sin(T * 5) * 4), 0, TAU)); g.setLineDash([]); };
const tiles = (a, b) => { g.fillStyle = a; g.fillRect(0, 0, W, H); for (let q = 0; q < H; q += 46) for (let p = (q / 46 % 2) * -23; p < W; p += 46) box(g, p + 2, q + 2, 42, 42, 5, b); };
const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
/* ---------- wash your hands ---------- */
JOBS.hands = (() => {
  const SKIN = '#e0a06f', EDGE = '#b9774c', STEPS = ['water', 'soap', 'scrub', 'rinse', 'dry'];
  // where the soap hides, on one hand with its thumb on the right. The other hand is its mirror image
  const SPOTS = [[], [[[0, 26], [-6, -48], [52, -6]]], [[[0, 26], [-6, -48], [52, -6]], [[-17, -10], [2, -12], [21, -10], [-20, 34]]]];
  const HINT = { water: 'Turn on the water!', soap: 'Now get some soap!', scrub: 'Scrub, scrub!', rinse: 'Rinse off the bubbles!', dry: 'Dry your hands!' }, VOICE = { water: 'jhands', soap: 'hsoap', scrub: 'hscrub', rinse: 'hrinse', dry: 'hdry' };
  let ph, side, spots, taps, run, held, px, py, wide, cx, cy, tap, pump, towel, bubbles;
  const place = () => { wide = W > H * 1.05; cx = W / 2; cy = wide ? H * .62 : H * .52; tap = [cx, wide ? 92 : H * .2]; pump = wide ? [cx - 260, H * .6] : [76, H - 92]; towel = wide ? [cx + 260, H * .55] : [W - 84, H - 104]; };
  const hands = () => [[cx - 76, 1], [cx + 76, -1]];
  const lay = () => { spots = []; const s = SPOTS[lvl()][side]; if (s) for (const [hx, m] of hands()) for (const [a, b] of s) spots.push({ x: hx + a * m, y: cy + b, v: 0 }); };
  const go = p => { ph = p; held = false; run = 0; taps = 0; if (p === 'scrub') { side = 0; lay(); } if (p === 'rinse' || p === 'dry') spots = []; px = cx; py = cy; say(HINT[p]); voice([VOICE[p]], 1); };
  const nextSide = () => { side = 1; lay(); taps = 0; say('Now the backs of your hands!'); voice(['hback'], 1); };
  const done1 = () => { chime([523, 659, 784]); burst(cx, cy - 20, 14, GOLD); };
  const scrubbed = () => { if (lvl() === 2 && side === 0) { done1(); nextSide(); } else { done1(); go('rinse'); } };
  const hand = (x, m, back) => { g.save(); g.translate(x, cy); g.scale(m, 1); box(g, -30, 40, 60, 110, 24, '#2f80ed'); [[-36, -56], [-17, -66], [2, -64], [21, -52]].forEach(([a, b]) => { box(g, a - 2, b - 2, 20, 74, 10, EDGE); box(g, a, b, 16, 70, 8, SKIN); if (back) box(g, a + 3, b + 4, 10, 13, 5, '#ffe0d0'); });
    g.save(); g.translate(34, 14); g.rotate(.75); box(g, -12, -46, 24, 62, 12, EDGE); box(g, -10, -44, 20, 58, 10, SKIN); if (back) box(g, -6, -40, 12, 13, 5, '#ffe0d0'); g.restore(); box(g, -40, -10, 80, 70, 26, EDGE); box(g, -38, -8, 76, 66, 24, SKIN); g.restore(); };
  return { name: 'Wash your hands', get hint() { return HINT[ph]; }, get voice() { return VOICE[ph]; }, done: 'Clean hands! Great job!', dv: 'dhands',
    start() { cam.x = cam.y = 0; place(); ph = 'water'; side = 0; spots = []; taps = run = bubbles = 0; held = false; px = cx; py = cy; },
    pack: () => ph === 'water' ? null : { ph, side, v: spots.map(p => r2(p.v)), t: taps },
    revive(o) { if (!STEPS.includes(o.ph) || o.ph === 'water' || ![0, 1].includes(o.side) || o.side && lvl() < 2 || !num(o.t, 0, 12)) return false; ph = o.ph; side = o.side; spots = []; if (ph === 'scrub') { lay(); if (o.v.length !== spots.length || !o.v.every(v => num(v, 0, 1))) return false; spots.forEach((p, i) => { p.v = o.v[i]; }); } taps = o.t; bubbles = ph === 'scrub' || ph === 'rinse' ? 1 : 0; return true; },
    left: () => ({ soap: 'The water is on.', scrub: 'You were scrubbing.', rinse: 'Time to rinse.', dry: 'Almost dry!' })[ph],
    down() {
      idle = 0;
      if (ph === 'water') { if (near2(ptr.x, ptr.y, tap, 85)) { beep(500, 0, .3, .12, 800); go('soap'); } ptr.on = false; return; }
      if (ph === 'soap') { if (near2(ptr.x, ptr.y, pump, 70)) { if (!lvl()) { bubbles = 1; beep(700, 0, .2, .12, 300); go('scrub'); ptr.on = false; } else { held = true; px = ptr.x; py = ptr.y; } } return; }
      if (ph === 'scrub') { px = ptr.x; py = ptr.y; if (!lvl() && near2(ptr.x, ptr.y, [cx, cy], 190)) { taps++; beep(400 + taps * 60, 0, .1, .12, 700); burst(ptr.x, ptr.y, 5, ['#fff', '#a5e3ff']); ptr.on = false; if (taps >= 6) scrubbed(); } return; }
      if (ph === 'rinse') { if (!run && near2(ptr.x, ptr.y, tap, 85)) { run = .001; beep(500, 0, .3, .12, 800); } ptr.on = false; return; }
      if (ph === 'dry' && near2(ptr.x, ptr.y, towel, 80)) { if (!lvl()) { taps++; run = .45; beep(300 + taps * 90, 0, .12, .1); burst(cx, cy, 6, GOLD); ptr.on = false; if (taps >= 3 && !ended) finish(); } else { held = true; px = ptr.x; py = ptr.y; } }
    },
    up() { if (held && ph === 'soap') { if (near2(px, py, [cx, cy], 150)) { bubbles = 1; beep(700, 0, .2, .12, 300); go('scrub'); } } held = false; },
    frame(dt) {
      const y = ptr.y - lift() * .4;
      if (held && ptr.on) { idle = 0; const d = Math.hypot(ptr.x - px, y - py); px = ptr.x; py = y; if (ph === 'dry' && near2(px, py, [cx, cy], 150)) { taps = Math.min(12, taps + d / 70); if (taps >= 12 && !ended) finish(); } }
      else if (ph === 'scrub' && lvl() && ptr.on) { const d = Math.hypot(ptr.x - px, y - py); if (d > .5) { idle = 0; for (const p of spots) if (p.v < 1 && near2(ptr.x, y, [p.x, p.y], 38)) { p.v = Math.min(1, p.v + d / 90); if (p.v >= 1) { beep(rnd(600, 900), 0, .1, .12, 1100); burst(p.x, p.y, 6, ['#fff', '#a5e3ff']); } } if (Math.random() < .25) sparks.push({ k: 'bub', x: ptr.x, y, vx: rnd(-20, 20), vy: rnd(-50, -20), g: 0, l: .8, c: '#fff' }); } px = ptr.x; py = y; if (spots.every(p => p.v >= 1)) scrubbed(); }
      if (ph === 'rinse' && run) { run += dt; if (run > 2) { bubbles = 0; done1(); go('dry'); } else bubbles = Math.max(0, 1 - run / 1.8); }
      if (ph === 'dry' && run && !lvl()) run = Math.max(0, run - dt);
      hum(ph === 'rinse' && run > 0);
    },
    draw() {
      tiles('#bfe3ef', '#d9f0f7'); box(g, cx - 185, cy - 30, 370, 190, 60, '#c3cce2'); box(g, cx - 175, cy - 22, 350, 172, 54, '#fff');
      const [tx, ty] = tap, water = ph === 'soap' || ph === 'scrub' || ph === 'rinse' && run > 0;
      line(g, '#8f9bb3', 24, g => { g.moveTo(tx + 62, ty + 24); g.lineTo(tx + 62, ty - 22); g.lineTo(tx, ty - 22); g.lineTo(tx, ty); }); line(g, '#c9d2e3', 13, g => { g.moveTo(tx + 62, ty + 22); g.lineTo(tx + 62, ty - 22); g.lineTo(tx, ty - 22); g.lineTo(tx, ty - 2); }); dot(g, tx + 62, ty + 30, 21, '#2f80ed'); dot(g, tx + 62, ty + 30, 8, '#fff');
      if (water) line(g, '#54b3e8', ph === 'rinse' ? 20 : 8, g => { g.moveTo(tx, ty + 8); g.lineTo(tx, cy - 40); });
      for (const [hx, m] of hands()) hand(hx, m, side === 1);
      if (bubbles) { g.globalAlpha = bubbles; const n = ph === 'scrub' && !lvl() ? 4 + taps * 4 : 18; for (let i = 0; i < n; i++) { const x = cx + Math.cos(i * 2.4) * (30 + i * 37 % 100), Y = cy + Math.sin(i * 1.7) * (14 + i * 23 % 48); dot(g, x, Y, 7 + i % 3 * 3, '#ffffffcc'); dot(g, x - 2, Y - 3, 2.5, '#a5e3ff'); } g.globalAlpha = 1; }
      for (const p of spots) if (p.v < 1) { g.globalAlpha = 1 - p.v * .7; dot(g, p.x, p.y, 11, '#6fae3c'); [-4, 4].forEach(q => dot(g, p.x + q, p.y - 2, 2, INK)); g.globalAlpha = 1; line(g, '#ffd23f', 3, g => g.arc(p.x, p.y, 16, 0, TAU)); }
      const [sx, sy] = pump; box(g, sx - 30, sy - 24, 60, 72, 16, '#8f63c4'); box(g, sx - 9, sy - 46, 18, 24, 5, '#6b3fa0'); box(g, sx - 6, sy - 54, 34, 11, 5, '#6b3fa0'); dot(g, sx, sy + 12, 13, '#fff'); dot(g, sx - 3, sy + 9, 4, '#a5e3ff');
      const [ox, oy] = towel; box(g, ox - 52, oy - 62, 104, 12, 6, '#8a4f2a'); box(g, ox - 40, oy - 54, 80, 104, 10, '#f0609a'); g.fillStyle = '#fff8'; g.fillRect(ox - 40, oy + 22, 80, 9);
      if (held) { if (ph === 'soap') { box(g, px - 22, py - 15, 44, 30, 12, '#c9a6ee'); dot(g, px - 6, py - 4, 6, '#fff9'); } else { box(g, px - 50, py - 32, 100, 66, 12, '#f0609a'); g.fillStyle = '#fff8'; g.fillRect(px - 50, py + 14, 100, 8); } }
      if (ph === 'dry' && !lvl() && run) { box(g, cx - 130, cy - 40, 260, 90, 20, '#f0609add'); }
      if (ph === 'water' || ph === 'rinse' && !run) ring(tap, 58); else if (ph === 'soap' && !held) ring(pump, 55); else if (ph === 'dry' && !held) ring(towel, 68); else if (ph === 'scrub' && !lvl()) ring([cx, cy], 150);
      cat(g, wide ? cx + 370 : 44, wide ? H - 20 : 92, T, ph === 'dry' ? 'happy' : '');
    },
    progress: () => { const i = STEPS.indexOf(ph); const part = ph === 'scrub' ? (lvl() ? (side + spots.filter(p => p.v >= 1).length / Math.max(1, spots.length)) / (lvl() === 2 ? 2 : 1) : taps / 6) : ph === 'rinse' ? run / 2 : ph === 'dry' ? taps / (lvl() ? 12 : 3) : 0; return (i + clamp(part, 0, 1)) / 5; },
    status: () => `Step ${STEPS.indexOf(ph) + 1} of 5`,
    bot: () => { if (ph === 'water') return { tapAt: tap }; if (ph === 'soap') return lvl() ? { drag: [pump, [cx, cy]] } : { tapAt: pump }; if (ph === 'scrub') { if (!lvl()) return { tapAt: [cx, cy] }; const p = spots.find(p => p.v < 1); return p ? { drag: [[p.x - 30, p.y], [p.x + 30, p.y]] } : { rest: 1 }; } if (ph === 'rinse') return run ? { rest: 1 } : { tapAt: tap }; return lvl() ? { drag: [towel, [cx + (Math.random() < .5 ? -60 : 60), cy]] } : { tapAt: towel }; },
    spots: () => ({ ph, side, taps, tap, pump, towel, at: [cx, cy], germs: spots }),
    pic: k => { k.save(); k.translate(100, 112); k.scale(.9, .9); [[-44, 1], [44, -1]].forEach(([x, m]) => { k.save(); k.translate(x, 0); k.scale(m, 1); [-30, -13, 4, 21].forEach(a => box(k, a, -52, 15, 62, 7, SKIN)); box(k, -32, -8, 68, 66, 22, SKIN); k.restore(); }); [[-50, 6], [-8, -18], [36, 12], [8, 30], [-24, 34]].forEach(([x, y], i) => { dot(k, x, y, 14 - i % 3 * 3, '#dff3fc'); dot(k, x - 1, y - 1, 12 - i % 3 * 3, '#fff'); }); k.restore(); line(k, '#8f9bb3', 17, k => { k.moveTo(158, 62); k.lineTo(158, 20); k.lineTo(100, 20); k.lineTo(100, 36); }); line(k, '#54b3e8', 9, k => { k.moveTo(100, 42); k.lineTo(100, 68); }); } };
})();
/* ---------- feed the cat ---------- */
JOBS.pet = (() => {
  const NEED = () => lvl() + 1, FOODS = ['cake', 'cat', 'choc'], EAT = 5;
  let ph, sc, wt, held, full, px, py, wob, wide, bag, jug, dish, water, shelf, order, eat, pour;
  const place = () => { wide = W > H * 1.05; const m = W / 2; bag = wide ? [m - 265, H * .45] : [78, H * .45]; jug = wide ? [m + 265, H * .45] : [W - 78, H * .45]; dish = [wide ? m - 110 : W * .28, H - (wide ? 62 : 96)]; water = [wide ? m + 110 : W * .72, dish[1]]; shelf = order.map((f, i) => [m + (i - 1) * 118, wide ? 88 : H * .17]); };
  const go = (p, line2, hint) => { ph = p; held = false; full = false; pour = false; say(hint); voice([line2], 1); };
  const scoopIn = () => { full = false; sc++; beep(500 + sc * 120, 0, .15, .14, 800); burst(dish[0], dish[1] - 16, 7, ['#c98a4f', '#8a5a33']); if (sc >= NEED()) { chime([523, 659, 784]); go('water', 'pwater', 'Fill the water bowl!'); } };
  const watered = () => { wt = 1; chime([523, 659, 784]); eat = 0; go('eat', 'peat', 'Let’s wait while the cat eats.'); };
  const food = (k, f, x, y) => { if (f === 'cat') { box(k, x - 30, y - 38, 60, 76, 10, '#2f80ed'); box(k, x - 30, y - 38, 60, 16, 6, '#1f5fb8'); dot(k, x, y + 8, 18, '#fff'); poly(k, '#ff8a1f', x - 11, y + 8, x + 5, y, x + 5, y + 16); poly(k, '#ff8a1f', x + 3, y + 8, x + 13, y + 1, x + 13, y + 15); } else if (f === 'cake') { box(k, x - 32, y - 8, 64, 40, 8, '#f7d9a8'); box(k, x - 32, y - 16, 64, 18, 8, '#f0609a'); dot(k, x, y - 22, 8, '#f0433a'); } else { box(k, x - 24, y - 34, 48, 68, 6, '#6b3a1e'); for (let i = 0; i < 6; i++) box(k, x - 19 + i % 2 * 21, y - 29 + (i >> 1) * 21, 17, 17, 3, '#8a4f2a'); } };
  const bowl = (x, y, fill, c) => { dot(g, x + 3, y + 22, 58, '#0002', 12); poly(g, c, x - 56, y - 8, x + 56, y - 8, x + 40, y + 26, x - 40, y + 26); dot(g, x, y - 8, 56, '#dfe5f0', 16); dot(g, x, y - 8, 48, '#8c98b0', 11); if (fill > 0) dot(g, x, y - 8, 46 * Math.max(.4, fill), c === '#2f80ed' ? '#54b3e8' : '#a4672f', 10 * Math.max(.4, fill)); };
  return { name: 'Feed the cat', get hint() { return { pick: 'Find the cat food!', food: 'Scoop the food!', water: 'Fill the water bowl!', eat: 'Let’s wait while the cat eats.' }[ph]; }, get voice() { return { water: 'pwater', eat: 'peat' }[ph] || 'jpet'; }, done: 'A full, happy cat!', dv: 'dpet',
    start() { cam.x = cam.y = 0; order = mixup([...FOODS]); ph = lvl() === 2 ? 'pick' : 'food'; sc = wt = eat = wob = 0; held = full = pour = false; place(); px = bag[0]; py = bag[1]; },
    pack: () => ph === 'food' && !sc || ph === 'pick' ? null : { ph, sc, wt: r2(wt) },
    revive(o) { if (!['food', 'water', 'eat'].includes(o.ph) || !num(o.sc, 0, NEED()) || !num(o.wt, 0, 1) || (o.ph === 'food') !== (o.sc < NEED())) return false; ph = o.ph; sc = o.sc; wt = o.wt; eat = 0; return true; },
    left: () => ph === 'food' ? `${sc} of ${NEED()} scoops are in.` : ph === 'water' ? 'The food is in. Now the water.' : 'The cat was eating.',
    down() {
      idle = 0;
      if (ph === 'pick') { const i = shelf.findIndex(p => near2(ptr.x, ptr.y, p, 56)); if (i >= 0) { if (order[i] === 'cat') { chime([523, 784]); go('food', 'jpet', 'Scoop the food!'); } else { wob = .7; say('That’s people food. Find the cat food.'); voice(['pwrong'], 1); beep(220, 0, .15, .12, 170); } } ptr.on = false; return; }
      if (ph === 'food') { if (!lvl()) { if (!full && near2(ptr.x, ptr.y, bag, 75)) { full = true; beep(400, 0, .1, .12, 600); } else if (full && near2(ptr.x, ptr.y, dish, 75)) scoopIn(); ptr.on = false; } else if (near2(ptr.x, ptr.y, bag, 75)) { held = true; full = true; px = ptr.x; py = ptr.y; } return; }
      if (ph === 'water') { if (!lvl()) { if (near2(ptr.x, ptr.y, jug, 75)) pour = true; ptr.on = false; } else if (near2(ptr.x, ptr.y, jug, 75)) { held = true; px = ptr.x; py = ptr.y; } }
    },
    up() { if (held && ph === 'food' && near2(px, py, dish, 85)) scoopIn(); held = false; full = ph === 'food' && !lvl() && full; },
    frame(dt) {
      wob = Math.max(0, wob - dt); if (held && ptr.on) { idle = 0; px = clamp(ptr.x, 30, W - 30); py = clamp(ptr.y - lift() * .4, 40, H - 30); }
      if (ph === 'water') { const over = held && ptr.on && near2(px, py + 40, water, 100); if (over || pour) { idle = 0; wt = Math.min(1, wt + dt / (pour ? 1.6 : 2)); if (Math.random() < .4) sparks.push({ k: 'dirt', x: water[0] + rnd(-12, 12), y: water[1] - 20, vx: rnd(-40, 40), vy: rnd(-60, -10), g: 300, l: .35, c: '#a5e3ff' }); if (wt >= 1) watered(); } hum(over || pour); } else hum(false);
      if (ph === 'eat' && !ended) { eat += dt; idle = 0; if (eat >= EAT) finish(); }
    },
    draw() {
      tiles('#ffe7b8', '#fff3d6'); g.fillStyle = '#d99c5a'; g.fillRect(0, dish[1] - 4, W, H); g.fillStyle = '#c98a4f'; g.fillRect(0, dish[1] - 10, W, 8);
      const eating = ph === 'eat', cxp = eating ? dish[0] + (W / 2 - dish[0]) * Math.max(0, 1 - eat * 2) : W / 2, cyp = eating ? dish[1] - 56 + (calm ? 0 : Math.abs(Math.sin(T * 7)) * 8) : dish[1] - (wide ? 96 : 130);
      g.save(); g.translate(cxp, cyp); g.scale(1.5, 1.5); cat(g, 0, 0, T, eating ? 'happy' : ''); g.restore();
      if (ph === 'pick') { box(g, shelf[0][0] - 70, shelf[0][1] + 42, 376, 14, 6, '#8a4f2a'); shelf.forEach(([x, y], i) => food(g, order[i], x + (wob && order[i] !== 'cat' ? Math.sin(T * 45) * 7 * wob : 0), y)); }
      food(g, 'cat', bag[0], bag[1]);
      const [jx, jy] = jug, moving = held && ph === 'water'; const jugAt = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); line(g, '#1f8277', 10, g => g.arc(30, 0, 18, -1.3, 1.3)); box(g, -28, -36, 58, 74, 14, '#2fb8a8'); poly(g, '#2fb8a8', -28, -36, -44, -42, -28, -18); box(g, -18, -18, 14, 44, 6, '#a5e3ff'); g.restore(); };
      if (moving) jugAt(px, py, near2(px, py + 40, water, 100) ? -.7 : 0); else if (pour) { jugAt(water[0] + 34, water[1] - 90, -.8); line(g, '#54b3e8', 9, g => { g.moveTo(water[0], water[1] - 86); g.lineTo(water[0], water[1] - 12); }); } else jugAt(jx, jy, 0);
      bowl(dish[0], dish[1], eating ? (sc / NEED()) * (1 - eat / EAT) : sc / NEED(), '#f0433a'); bowl(water[0], water[1], wt, '#2f80ed');
      if (full) { const [x, y] = held ? [px, py] : [bag[0] + 34, bag[1] - 52]; box(g, x + 6, y - 6, 52, 13, 6, '#8f9bb3'); dot(g, x, y + 3, 24, '#c9d2e3', 17); dot(g, x, y - 5, 19, '#a4672f', 10); }
      if (ph === 'pick') { if (idle > 7) ring(shelf[order.indexOf('cat')], 52); } else if (ph === 'food' && !held) ring(full ? dish : bag, 56); else if (ph === 'water' && !held && !pour) ring(jug, 56); else if (ph === 'water' && held) ring(water, 60);
    },
    progress: () => ph === 'pick' ? 0 : ph === 'food' ? .4 * sc / NEED() : ph === 'water' ? .4 + .3 * wt : .7 + .3 * eat / EAT,
    status: () => ph === 'pick' ? 'Pick the food' : ph === 'food' ? `${NEED() - sc} to scoop` : ph === 'water' ? 'Water' : 'Yum!',
    bot: () => { if (ph === 'pick') return { tapAt: shelf[order.indexOf('cat')] }; if (ph === 'food') return lvl() ? { drag: [bag, dish] } : { tapAt: full ? dish : bag }; if (ph === 'water') { if (!lvl()) return pour ? { rest: 1 } : { tapAt: jug }; return held ? { sx: water[0], sy: water[1] - 40 } : { drag: [jug, [water[0], water[1] - 40]] }; } return { rest: 1 }; },
    spots: () => ({ ph, sc, wt, bag, jug, dish, water, shelf, order, full }),
    pic: k => { k.fillStyle = '#d99c5a'; k.fillRect(0, 150, 200, 50); food(k, 'cat', 42, 108); k.save(); k.translate(128, 108); k.scale(1.35, 1.35); cat(k, 0, 0, 1, 'happy'); k.restore(); poly(k, '#f0433a', 76, 156, 180, 156, 164, 186, 92, 186); dot(k, 128, 156, 52, '#dfe5f0', 13); dot(k, 128, 156, 40, '#a4672f', 9); } };
})();

/* ---------- make the bed ---------- */
JOBS.bed = (() => {
  const EASY = ['sheet', 'blanket', 'pillow', 'friend'], HARD = ['sheet', 'blanket', 'smooth', 'fold', 'pillow', 'pillow2', 'friend'], steps = () => lvl() === 2 ? HARD : EASY;
  const HINT = { sheet: 'Pull up the sheet!', blanket: 'Pull up the blanket!', smooth: 'Smooth out the wrinkles!', fold: 'Fold the blanket down!', pillow: 'Put the pillow at the top!', pillow2: 'One more pillow!', friend: 'Tuck in a friend!' };
  const VOICE = { sheet: 'jbed', blanket: 'bblanket', smooth: 'bsmooth', fold: 'bfold', pillow: 'bpillow', pillow2: 'bpillow', friend: 'bfriend' };
  let i, wr, held, px, py, sy, wide, cx, top, bh, wait;
  const ph = () => steps()[i], rub = () => ph() === 'smooth', folding = () => ph() === 'fold';
  const place = () => { wide = W > H * 1.05; cx = W / 2; top = wide ? 96 : 130; bh = wide ? H - top - 24 : H - top - 180; wait = wide ? [cx - 265, H * .6] : [cx, H - 78]; };
  const wrinkles = () => [[-50, .42], [45, .52], [-25, .68], [55, .82]].map(([dx, f], n) => ({ x: cx + dx, y: top + bh * f, v: wr[n] }));
  const edge = () => [cx, top + bh * .27];
  const has = p => { const k = steps().indexOf(p); return k >= 0 && i > k; };
  const advance = () => { i++; held = false; beep(523 + i * 60, 0, .2, .14, 900); burst(cx, top + bh * .4, 10, GOLD); if (i >= steps().length) { chime([523, 659, 784]); finish(); return; } say(HINT[ph()]); voice([VOICE[ph()]], 1); };
  const overBed = (x, y) => Math.abs(x - cx) < 140 && y > top - 30 && y < top + bh + 10;
  const bear = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); [-24, 24].forEach(q => { dot(g, q, -34, 13, '#8a4f2a'); dot(g, q, -34, 6, '#e3bd86'); }); dot(g, 0, 26, 30, '#a4672f', 28); dot(g, 0, -14, 30, '#a4672f'); dot(g, 0, -4, 13, '#e3bd86', 10); [-10, 10].forEach(q => dot(g, q, -20, 3.5, INK)); dot(g, 0, -8, 4, INK); g.restore(); };
  const pillow = (x, y, w) => { box(g, x - w / 2, y - 26, w, 56, 22, '#c9d2e3'); box(g, x - w / 2, y - 30, w, 54, 22, '#fff'); line(g, '#dfe5f0', 4, g => { g.moveTo(x - w / 2 + 14, y - 8); g.quadraticCurveTo(x, y + 4, x + w / 2 - 14, y - 8); }); };
  const bundle = (p, x, y) => { if (p === 'sheet' || p === 'blanket') { const c = p === 'sheet' ? ['#a5e3ff', '#7fc6e8'] : ['#8f63c4', '#6b3fa0']; for (let k = 2; k >= 0; k--) box(g, x - 60, y - 24 + k * 13, 120, 30, 12, k % 2 ? c[1] : c[0]); } else if (p === 'friend') bear(x, y, 1); else pillow(x, y, 120); };
  return { name: 'Make the bed', get hint() { return HINT[ph()] || 'What a cozy bed!'; }, get voice() { return VOICE[ph()] || 'dbed'; }, done: 'What a cozy bed!', dv: 'dbed',
    start() { cam.x = cam.y = 0; place(); i = 0; wr = [0, 0, 0, 0]; held = false; [px, py] = wait; sy = 0; },
    pack: () => i && i < steps().length ? { ph: i, w: wr.map(r2) } : null,
    revive(o) { if (!Number.isInteger(o.ph) || o.ph < 1 || o.ph >= steps().length || !Array.isArray(o.w) || o.w.length !== 4 || !o.w.every(v => num(v, 0, 1))) return false; i = o.ph; wr = [...o.w]; return true; },
    left: () => `${i} of ${steps().length} steps are done.`,
    down() {
      idle = 0; if (i >= steps().length) return;
      if (rub()) { px = ptr.x; py = ptr.y; return; }
      if (folding()) { if (near2(ptr.x, ptr.y, edge(), 110)) { if (!lvl()) advance(); else { held = true; sy = ptr.y; px = ptr.x; py = ptr.y; } } return; }
      if (near2(ptr.x, ptr.y, wait, 80)) { if (!lvl()) { advance(); ptr.on = false; } else { held = true; px = ptr.x; py = ptr.y; } }
    },
    up() { if (!held) return; held = false; if (folding()) { if (py - sy > 40) advance(); } else if (overBed(px, py)) advance(); },
    frame(dt) {
      if (!ptr.on || i >= steps().length) return;
      if (held) { idle = 0; px = clamp(ptr.x, 30, W - 30); py = folding() ? ptr.y : clamp(ptr.y - lift() * .5, 60, H - 30); return; }
      if (!rub()) return;
      const y = ptr.y - lift() * .4, d = Math.hypot(ptr.x - px, y - py); px = ptr.x; py = y; if (d <= .5) return; idle = 0;
      wrinkles().forEach((p, n) => { if (wr[n] < 1 && near2(ptr.x, y, [p.x, p.y], 46)) { wr[n] = Math.min(1, wr[n] + d / 110); if (wr[n] >= 1) { beep(rnd(600, 900), 0, .1, .12, 1100); burst(p.x, p.y, 6, ['#fff', '#c9a6ee']); } } });
      if (wr.every(v => v >= 1)) advance();
    },
    draw() {
      tiles('#f3dfc2', '#f8e9d2'); box(g, cx - 138, top - 34, 276, 60, 22, '#8a4f2a'); box(g, cx - 128, top, 256, bh + 14, 18, '#a4672f'); box(g, cx - 116, top + 6, 232, bh - 6, 14, '#fff'); line(g, '#dfe5f0', 3, g => { for (let k = 1; k < 5; k++) { g.moveTo(cx - 100, top + bh * k / 5); g.lineTo(cx + 100, top + bh * k / 5); } });
      if (has('sheet')) box(g, cx - 118, top + bh * .24, 236, bh * .76, 14, '#a5e3ff');
      if (has('blanket')) { const y = top + bh * .27; box(g, cx - 124, y, 248, bh * .73 + 8, 16, '#8f63c4'); for (let k = 0; k < 12; k++) star(g, cx - 82 + (k % 3) * 82, y + 70 + (k >> 2) * bh * .11 + (k % 3) * 12, 9, '#c9a6ee'); if (has('fold')) { box(g, cx - 124, y, 248, 46, 12, '#a5e3ff'); box(g, cx - 124, y + 36, 248, 14, 6, '#6b3fa0'); } }
      if (rub()) for (const p of wrinkles()) if (p.v < 1) { g.globalAlpha = 1 - p.v * .7; line(g, '#4a2a78', 6, g => { g.moveTo(p.x - 30, p.y + 6); g.quadraticCurveTo(p.x - 10, p.y - 14, p.x + 4, p.y + 2); g.quadraticCurveTo(p.x + 16, p.y + 12, p.x + 32, p.y - 6); }); g.globalAlpha = 1; line(g, '#ffd23f', 3, g => g.arc(p.x, p.y, 40, 0, TAU)); }
      const two = lvl() === 2; if (has('pillow')) pillow(two ? cx - 56 : cx, top + bh * .12, two ? 104 : 160); if (two && has('pillow2')) pillow(cx + 56, top + bh * .12, 104);
      if (has('friend')) bear(cx, top + bh * .25, 1.15);
      const p = ph();
      if (p && !rub() && !folding()) { bundle(p === 'pillow2' ? 'pillow' : p, held ? px : wait[0], held ? py : wait[1]); if (!held) ring(wait, 66); else ring([cx, top + bh * (p === 'sheet' || p === 'blanket' ? .5 : .15)], 56); }
      if (folding()) { const [x, y] = edge(); if (held) line(g, '#fff', 8, g => { g.moveTo(cx - 118, py); g.lineTo(cx + 118, py); }); ring([x, y + 16], 46); }
      cat(g, wide ? cx + 270 : 40, wide ? H - 20 : H - 24, T, i >= steps().length ? 'happy' : '');
    },
    progress: () => (i + (rub() ? wr.reduce((a, b) => a + b) / 4 : 0)) / steps().length,
    status: () => `Step ${Math.min(i + 1, steps().length)} of ${steps().length}`,
    bot: () => { if (i >= steps().length) return { rest: 1 }; if (rub()) { const p = wrinkles().find(p => p.v < 1); return { drag: [[p.x - 30, p.y], [p.x + 30, p.y]] }; } if (folding()) { const [x, y] = edge(); return lvl() ? { drag: [[x, y], [x, y + 110]] } : { tapAt: [x, y] }; } return lvl() ? { drag: [wait, [cx, top + bh * .4]] } : { tapAt: wait }; },
    spots: () => ({ ph: ph(), i, wait, bed: [cx, top + bh * .4], edge: edge(), wrinkles: wrinkles() }),
    pic: k => { k.fillStyle = '#f8e9d2'; k.fillRect(0, 0, 200, 200); box(k, 36, 22, 128, 40, 14, '#8a4f2a'); box(k, 40, 46, 120, 140, 12, '#fff'); box(k, 54, 54, 92, 36, 15, '#dfe5f0'); box(k, 34, 100, 132, 90, 12, '#8f63c4'); box(k, 34, 100, 132, 20, 8, '#a5e3ff'); dot(k, 62, 150, 7, '#c9a6ee'); dot(k, 104, 168, 7, '#c9a6ee'); dot(k, 140, 140, 7, '#c9a6ee'); } };
})();
/* ---------- fold the laundry ---------- */
JOBS.fold = (() => {
  // the colors of Sort the laundry. On Hard the socks have patterns too, so color isn't the only way to tell them apart
  const SOCK = [['#f0433a'], ['#2f80ed'], ['#ffc400'], ['#4cb944', 'dots'], ['#8f63c4', 'stripes'], ['#f0609a', 'dots']];
  const PAIRS = () => JOBS.fold.short ? 2 : [3, 3, 6][lvl()], DRAWERS = () => [['Socks', 'Shirts'], ['Socks', 'Shirts', 'Pants'], ['Socks', 'Shirts', 'Pants', 'Towels']][lvl()];
  const FULL = [[['shirt', '#f0433a'], ['shirt', '#2f80ed'], ['shirt', '#ffc400']], [['shirt', '#f0433a'], ['pants', '#2f80ed'], ['shirt', '#ffc400']], [['shirt', '#f0433a'], ['pants', '#4a78c2'], ['towel', '#7fd0c4'], ['shirt', '#fff']]];
  const CLOTHS = () => JOBS.fold.short ? FULL[lvl()].slice(0, 2) : FULL[lvl()];
  const KIND = { shirt: 'Shirts', pants: 'Pants', towel: 'Towels', sock: 'Socks' };
  const HINT = { socks: 'Match the socks!', fold: 'Now fold the clothes!', away: 'Put each one in its drawer.' }, VOICE = { socks: 'jfold', fold: 'fshirt', away: 'faway' };
  let ph, socks, got, first, f, st, a, held, px, py, sx, wob, wide, cx;
  const place = () => { wide = W > H * 1.05; cx = W / 2; };
  const grid = () => { const n = socks.length, cols = wide ? n / 2 : n > 6 ? 4 : 3, rows = Math.ceil(n / cols), cw = Math.min(130, (W - 16) / cols), ch = Math.min(130, (H - 190) / rows), x0 = cx - cw * cols / 2, y0 = Math.max(120, (H - ch * rows) / 2 + 20); return socks.map((c, k) => [x0 + cw * (k % cols + .5), y0 + ch * (Math.floor(k / cols) + .5)]); };
  const mid = () => [cx, H * .52];
  const side = () => { const [x, y] = mid(); return [x + (st ? 80 : -80), y]; };
  const drawer = k => { const n = DRAWERS().length, h = 70, x = wide ? cx + 30 : cx - 140; return { x, y: H - 24 - (n - k) * h, w: 280, h: h - 10 }; };
  const waiting = () => wide ? [cx - 190, H * .55] : [cx, drawer(0).y - 90];
  const things = () => [['sock', SOCK[0][0]], ...CLOTHS()];
  const go = p => { ph = p; held = false; first = -1; say(HINT[p]); voice([VOICE[p]], 1); };
  const match = (j, k) => { if (j !== k && socks[j] === socks[k] && !got[k]) { got[j] = got[k] = 1; beep(600, 0, .2, .14, 900); const q = grid()[k]; burst(q[0], q[1], 8, GOLD); if (got.every(Boolean)) { chime([523, 659, 784]); go('fold'); } return true; } wob = .7; beep(220, 0, .15, .12, 170); say('Those don’t match. Try another.'); return false; };
  const folded = () => { beep(500 + f * 90, 0, .2, .14, 800); burst(...mid(), 10, GOLD); f++; st = 0; held = false; if (f >= CLOTHS().length) { chime([523, 659, 784]); go('away'); } };
  const put = k => { const t = things()[a]; if (DRAWERS()[k] !== KIND[t[0]]) { wob = .7; beep(220, 0, .15, .12, 170); say(`Not ${DRAWERS()[k].toLowerCase()}. Try another drawer.`); return; } a++; const d = drawer(k); beep(523 + a * 60, 0, .2, .16, 800); burst(d.x + d.w / 2, d.y + 20, 9, GOLD); if (a >= things().length) { chime([523, 659, 784]); finish(); } };
  const sock = (x, y, c, z) => { const [col, pat] = SOCK[c]; g.save(); g.translate(x, y); cloth(g, { t: 'sock', c: col }, z); g.scale(z, z); if (pat === 'dots') [[-4, -12], [6, 2], [-2, 16], [16, 22]].forEach(p => dot(g, p[0], p[1], 4, '#fff')); if (pat === 'stripes') [-14, 0, 14].forEach(q => box(g, -11, q, 20, 5, 2, '#fff')); g.restore(); };
  // a shirt, a pair of pants or a towel, lying flat. Each side folds in over the middle
  const flat = (x, y, [t, c], done, z) => { g.save(); g.translate(x, y); g.scale(z, z); const half = m => { g.save(); g.scale(m, 1); const fold = done > (m < 0 ? 0 : 1); if (fold) g.scale(-1, 1); const X = fold ? -45 : 45; box(g, X, -80, 45, t === 'pants' ? 170 : 150, 8, c); if (t === 'shirt') box(g, X + (fold ? -6 : 30), -80, 28, 62, 10, c); line(g, INK, 4, g => g.roundRect(X, -80, 45, t === 'pants' ? 170 : 150, 8)); if (fold) { g.fillStyle = '#0002'; g.fillRect(X, -76, 45, 142); } g.restore(); }; box(g, -45, -80, 90, t === 'pants' ? 170 : 150, 6, c); line(g, INK, 4, g => g.roundRect(-45, -80, 90, t === 'pants' ? 170 : 150, 6)); if (t === 'shirt') dot(g, 0, -80, 18, '#e2a867', 10); if (t === 'pants') line(g, INK, 4, g => { g.moveTo(0, -20); g.lineTo(0, 88); }); if (t === 'towel') { g.fillStyle = '#0002'; g.fillRect(-45, 36, 90, 10); g.fillRect(-45, 52, 90, 6); } half(-1); half(1); g.restore(); };
  const thing = (x, y, [t, c], z) => { if (t === 'sock') { sock(x - 14 * z, y, 0, z); sock(x + 14 * z, y, 0, z); } else flat(x, y, [t, c], 2, z * .7); };
  return { name: 'Fold the laundry', get hint() { return HINT[ph]; }, get voice() { return VOICE[ph]; }, done: 'All folded and put away!', dv: 'dfold',
    start() { cam.x = cam.y = 0; place(); ph = 'socks'; socks = mixup(Array.from({ length: PAIRS() * 2 }, (_, k) => k % PAIRS())); got = socks.map(() => 0); first = -1; f = st = a = wob = 0; held = false; px = py = sx = 0; },
    pack: () => ph === 'socks' && !got.some(Boolean) ? null : { ph, s: [...socks], g: [...got], f, st, a },
    revive(o) {
      const n = PAIRS() * 2, list = v => Array.isArray(v) && v.length === n;
      if (!['socks', 'fold', 'away'].includes(o.ph) || !list(o.s) || !list(o.g) || !o.s.every(c => Number.isInteger(c) && c >= 0 && c < n / 2) || !o.g.every(v => v === 0 || v === 1)) return false;
      for (let c = 0; c < n / 2; c++) { const k = o.s.flatMap((v, j) => v === c ? [j] : []); if (k.length !== 2 || o.g[k[0]] !== o.g[k[1]]) return false; }
      const count = CLOTHS().length; if (!Number.isInteger(o.f) || o.f < 0 || o.f > count || ![0, 1].includes(o.st) || !Number.isInteger(o.a) || o.a < 0 || o.a > count) return false;
      if ((o.ph === 'socks') === o.g.every(Boolean) || (o.ph === 'away') !== (o.f === count)) return false;
      ph = o.ph; socks = [...o.s]; got = [...o.g]; f = o.f; st = o.st; a = o.a; return true;
    },
    left: () => ph === 'socks' ? `${got.filter(Boolean).length / 2} of ${PAIRS()} pairs are matched.` : ph === 'fold' ? 'The socks are matched.' : 'Time to put them away.',
    down() {
      idle = 0;
      if (ph === 'socks') { const q = grid(), k = q.findIndex((p, j) => !got[j] && near2(ptr.x, ptr.y, p, 48)); if (k < 0) return; if (!lvl()) { if (first < 0 || first === k) { first = k; beep(440, 0, .1, .1); } else { const j = first; first = -1; match(j, k); } ptr.on = false; } else { first = k; held = true; [px, py] = [ptr.x, ptr.y]; } return; }
      if (ph === 'fold') { if (!lvl()) { if (near2(ptr.x, ptr.y, mid(), 130)) folded(); ptr.on = false; } else if (near2(ptr.x, ptr.y, side(), 85)) { held = true; sx = px = ptr.x; py = ptr.y; } return; }
      if (!lvl()) { const k = DRAWERS().findIndex((n, j) => hitBox(drawer(j), ptr.x, ptr.y, 4)); if (k >= 0) put(k); ptr.on = false; } else if (near2(ptr.x, ptr.y, waiting(), 80)) { held = true; [px, py] = [ptr.x, ptr.y]; }
    },
    up() {
      if (!held) return; held = false;
      if (ph === 'socks') { const k = grid().findIndex((p, j) => j !== first && !got[j] && near2(px, py, p, 50)); if (k >= 0) match(first, k); first = -1; return; }
      if (ph === 'fold') { if ((px - sx) * (st ? -1 : 1) > 45) { if (st) folded(); else { st = 1; beep(500, 0, .15, .12, 700); } } return; }
      const k = DRAWERS().findIndex((n, j) => hitBox(drawer(j), px, py, 12)); if (k >= 0) put(k);
    },
    frame(dt) { wob = Math.max(0, wob - dt); if (held && ptr.on) { idle = 0; px = clamp(ptr.x, 30, W - 30); py = clamp(ptr.y - lift() * .5, 60, H - 30); } },
    draw() {
      tiles('#d9efe0', '#e8f7ec'); const shake = wob ? Math.sin(T * 45) * 7 * wob : 0;
      if (ph === 'socks') { const q = grid(); socks.forEach((c, k) => { const [x, y] = q[k], mine = held && k === first; box(g, x - 46, y - 48, 92, 96, 16, got[k] ? '#ffffff55' : '#fff'); if (got[k]) { g.globalAlpha = .4; sock(x, y, c, 1); g.globalAlpha = 1; star(g, x + 24, y - 26, 12, '#ffd23f'); } else sock(mine ? px : x + (k === first ? shake : 0), mine ? py : y, c, 1.2); if (k === first && !held) ring(q[k], 50); }); }
      else if (ph === 'fold') { const t = CLOTHS()[f] || CLOTHS()[0], [x, y] = mid(); box(g, x - 160, y - 130, 320, 260, 20, '#e2a867'); flat(x, y, t, st, 1.1); if (!lvl()) ring([x, y], 110); else { ring(side(), 44); if (held) dot(g, px, py, 24, '#fff9'); } }
      else {
        DRAWERS().forEach((name, k) => { const d = drawer(k); box(g, d.x - 8, d.y - 5, d.w + 16, d.h + 12, 8, '#8a4f2a'); box(g, d.x, d.y, d.w, d.h, 10, '#e3bd86'); thing(d.x + 46, d.y + d.h / 2, [{ Socks: 'sock', Shirts: 'shirt', Pants: 'pants', Towels: 'towel' }[name], '#2f80ed'], .34); g.fillStyle = INK; g.font = '700 24px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(name, d.x + d.w / 2 + 30, d.y + d.h / 2 + 8); });
        const t = things()[a]; if (t) { const [x, y] = waiting(); thing(held ? px : x + shake, held ? py : y, t, 1); if (!held && lvl()) ring([x, y], 70); if (!lvl() && idle > 6) { const d = drawer(DRAWERS().indexOf(KIND[t[0]])); line(g, '#ffd23f', 6, g => g.roundRect(d.x, d.y, d.w, d.h, 10)); } }
      }
      cat(g, 40, H - 24, T, '');
    },
    progress: () => ph === 'socks' ? got.filter(Boolean).length / got.length / 3 : ph === 'fold' ? (1 + f / CLOTHS().length) / 3 : (2 + a / things().length) / 3,
    status: () => ph === 'socks' ? `${PAIRS() - got.filter(Boolean).length / 2} pairs to go` : ph === 'fold' ? `${CLOTHS().length - f} to fold` : `${things().length - a} left`,
    bot: () => {
      if (ph === 'socks') { const q = grid(); if (lvl()) { const j = got.indexOf(0), k = socks.findIndex((c, n) => n !== j && c === socks[j]); return { drag: [q[j], q[k]] }; } const j = first >= 0 ? socks.findIndex((c, n) => n !== first && c === socks[first]) : got.indexOf(0); return { tapAt: q[j] }; }
      if (ph === 'fold') { if (!lvl()) return { tapAt: mid() }; const s = side(); return { drag: [s, [cx, s[1]]] }; }
      const t = things()[a]; if (!t) return { rest: 1 }; const d = drawer(DRAWERS().indexOf(KIND[t[0]])), p = [d.x + d.w / 2, d.y + d.h / 2]; return lvl() ? { drag: [waiting(), p] } : { tapAt: p };
    },
    spots: () => ({ ph, socks, got, f, st, a, at: grid(), mid: mid(), side: side(), waiting: waiting(), drawers: DRAWERS().map((n, k) => { const d = drawer(k); return { name: n, p: [d.x + d.w / 2, d.y + d.h / 2] }; }), want: ph === 'away' && things()[a] ? KIND[things()[a][0]] : '' }),
    pic: k => { k.fillStyle = '#e8f7ec'; k.fillRect(0, 0, 200, 200); [['#2f80ed', 134], ['#ffc400', 108], ['#f0433a', 82]].forEach(([c, y]) => { box(k, 30, y, 100, 34, 10, c); line(k, INK, 4, k => k.roundRect(30, y, 100, 34, 10)); }); k.save(); k.translate(158, 130); cloth(k, { t: 'sock', c: '#4cb944' }, 1.4); k.restore(); } };
})();

/* ---------- make a pizza, with the kitchen safety words ---------- */
JOBS.pizza = (() => {
  const KINDS = [['cheese', 'Cheese'], ['tomato', 'Tomato'], ['shroom', 'Mushroom'], ['pepper', 'Pepper'], ['olive', 'Olive'], ['pineapple', 'Pineapple'], ['basil', 'Basil']];
  const kinds = () => lvl() === 2 ? KINDS : KINDS.slice(0, 4), PHASES = ['dough', 'sauce', 'top', 'oven', 'bake'], MOST = 40;
  const HINT = { dough: 'Stretch the dough!', sauce: 'Spread the sauce!', top: 'Add the toppings you like!', oven: 'Tap the grown-up!' }, VOICE = { dough: 'jpizza', sauce: 'nsauce', top: 'ntop', oven: 'noven', bake: 'nbake', hot: 'ghot', slice: 'gsharp' };
  // the safety words: a grown-up says each one first, then the cat says it too, each with a speech bubble that shows with captions off
  const SAFE = { hot: { at: 0, g: 'ghot', c: 'chot', words: ['Hot! Stand back!'] }, behind: { at: 2.6, g: 'gbehind', c: 'cbehind', words: ['Behind you!'] }, sharp: { at: 0, g: 'gsharp', c: 'csharp', words: ['Sharp! A grown-up', 'does this part.'] } };
  const AFTER = { hot: 1.9, behind: 1.6, sharp: 3 }, LONG = { bake: 7, hot: 4.6, slice: 6.4 };
  // where the sauce goes, from the middle of the pizza
  const DABS = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047) * .34, Math.sin(i * 1.047) * .34]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => [Math.cos(i * .524) * .68, Math.sin(i * .524) * .68])];
  let ph, e, dabs, on, t, held, px, py, wide, cx, cy, R, said;
  const place = () => { wide = W > H * 1.05; const rows = lvl() === 2 ? 2 : 1; if (wide) { cx = W * .42; cy = 222; R = 104; } else { const low = H - 108 - rows * 84; cx = W / 2; R = clamp((low - 205) / 2, 68, 132); cy = clamp((low + 205) / 2, 205 + R, Math.max(205 + R, low - R)); } };
  const tray = () => kinds().map((k, i) => { if (wide) return [W - 128 + (i % 2) * 80, 130 + Math.floor(i / 2) * 80]; const n = kinds().length, per = n > 4 ? 4 : n, row = Math.floor(i / per), inRow = Math.min(per, n - row * per), rows = Math.ceil(n / per); return [W / 2 + (i % per - (inRow - 1) / 2) * 90, H - 138 - (rows - 1 - row) * 84]; });
  const chef = () => wide ? [W - 232, H - 30] : [W - 92, 196];
  // the dough is a soft shape with six sides, each stretched on its own
  const reach = i => R * (.5 + .5 * e[i]), edge = (i, r = reach(i)) => [cx + Math.cos(i * 1.047 - 1.571) * r, cy + Math.sin(i * 1.047 - 1.571) * r];
  const blob = (k, c, grow) => { const p = [0, 1, 2, 3, 4, 5].map(i => edge(i, reach(i) * grow)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; poly(k, c, ...mid(p[5], p[0])); k.beginPath(); k.moveTo(...mid(p[5], p[0])); for (let i = 0; i < 6; i++) k.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % 6])); k.fillStyle = c; k.fill(); };
  const topping = (k, kind, x, y, s = 1) => { k.save(); k.translate(x, y); k.scale(s, s); if (kind === 'cheese') { [-9, 0, 9].forEach((q, i) => box(k, q - 3, -11 + i % 2 * 4, 6, 20, 3, '#ffe27a')); } else if (kind === 'tomato') { dot(k, 0, 0, 13, '#d9352c'); dot(k, 0, 0, 9, '#f0655c'); [[-4, -3], [4, -2], [0, 5]].forEach(p => dot(k, p[0], p[1], 2, '#ffd9a0')); } else if (kind === 'shroom') { dot(k, 0, -3, 13, '#e9d9c2', 9); box(k, -5, -2, 10, 14, 4, '#f7ecda'); line(k, '#b89b76', 2, k => k.arc(0, -3, 8, Math.PI, 0)); } else if (kind === 'pepper') { line(k, '#2f9e44', 6, k => k.arc(0, 0, 10, .3, 4.9)); } else if (kind === 'olive') { line(k, '#33264a', 6, k => k.arc(0, 0, 7, 0, TAU)); } else if (kind === 'pineapple') { poly(k, '#ffc400', -12, 8, 0, -12, 12, 8); line(k, '#d99a10', 2, k => { k.moveTo(-6, 4); k.lineTo(4, -2); }); } else { dot(k, 0, 0, 7, '#2f9e44', 13); line(k, '#8fdc6a', 2, k => { k.moveTo(0, -11); k.lineTo(0, 11); }); } k.restore(); };
  const pizza = (x, y, z, cooked, cuts = 0) => { g.save(); g.translate(x, y); g.scale(z, z); g.translate(-cx, -cy); blob(g, cooked ? '#c9883f' : '#efd3a0', 1); blob(g, cooked ? '#e8ad5c' : '#f8e4bb', .88);
    if (ph !== 'dough' && (lvl() < 2 || dabs.every(Boolean))) blob(g, cooked ? '#c8432f' : '#e0503c', .8); else DABS.forEach(([a, b], i) => { if (dabs[i]) dot(g, cx + a * R, cy + b * R, R * .22, cooked ? '#c8432f' : '#e0503c'); });
    for (const [k, a, b] of on) topping(g, KINDS[k][0], cx + a * R, cy + b * R, Math.max(.8, R / 115));
    for (let i = 0; i < 3; i++) { const u = clamp(cuts * 3 - i, 0, 1); if (u) { const a = i * 1.047 + .5, dx = Math.cos(a) * R, dy = Math.sin(a) * R; line(g, '#fff6e0', 6, g => { g.moveTo(cx - dx, cy - dy); g.lineTo(cx - dx + dx * 2 * u, cy - dy + dy * 2 * u); }); } } g.restore(); };
  const person = (x, y, z, grown, facing) => { g.save(); g.translate(x, y); g.scale(z * (facing || 1), z); dot(g, 0, 2, 34, '#0002', 8); box(g, -16, -34, 13, 36, 5, '#3a3a52'); box(g, 3, -34, 13, 36, 5, '#3a3a52'); box(g, -25, -92, 50, 62, 18, grown ? '#2f80ed' : '#4cb944'); box(g, -17, -76, 34, 48, 9, grown ? '#fff' : '#ffd23f'); box(g, -34, -86, 12, 44, 6, '#c98a5c'); box(g, 22, -86, 12, 44, 6, '#c98a5c'); dot(g, 0, -114, 25, '#c98a5c'); dot(g, 0, -126, 23, '#4a2a18', 14); [-8, 9].forEach(q => dot(g, q, -112, 3, INK)); line(g, INK, 2.5, g => g.arc(1, -106, 8, .4, 2.7)); if (grown) { box(g, -20, -154, 40, 24, 6, '#fff'); [-14, 0, 14].forEach(q => dot(g, q, -156, 12, '#fff')); box(g, -20, -136, 40, 6, 2, '#dfe5f0'); } g.restore(); };
  const bubble = (x, y, words, tail) => { g.font = '700 21px Fredoka,sans-serif'; g.textAlign = 'center'; const w = Math.max(...words.map(s => g.measureText(s).width)) + 28, h = words.length * 25 + 18, mx = clamp(x, w / 2 + 8, W - w / 2 - 8), top = Math.max(6, y - h); poly(g, '#fff', tail - 11, top + h - 2, tail + 11, top + h - 2, tail, top + h + 14); box(g, mx - w / 2, top, w, h, 16, '#fff'); g.fillStyle = INK; words.forEach((s, i) => g.fillText(s, mx, top + 30 + i * 25)); };
  const oven = (x, y, open) => { box(g, x - 126, y - 96, 252, 200, 20, '#8f9bb3'); box(g, x - 120, y - 100, 240, 194, 18, '#dfe5f0'); [-80, -40, 40, 80].forEach(q => dot(g, x + q, y - 76, 10, '#6b3fa0')); box(g, x - 100, y - 54, 200, 132, 12, open ? '#3a2a22' : '#2b1d3a'); line(g, '#ff8a1f', 6, g => { g.moveTo(x - 80, y + 64); g.lineTo(x + 80, y + 64); }); };
  // what each phase asks for, and the button it shows
  const buttonsFor = () => { if (ph === 'top') buttons(['pdone', 'All done', () => { if (job === JOBS.pizza && ph === 'top') go('oven'); }]); else if (ph === 'dough' && e.every(v => !v)) buttons(['pwash', 'Wash your hands first', () => washFirst()]); else buttons(); };
  const go = p => { ph = p; t = 0; held = -1; said = {}; buttonsFor(); if (HINT[p]) say(HINT[p]); else $('jhint').hidden = true; if (p === 'dough' || p === 'sauce' || p === 'top' || p === 'oven' || p === 'bake') voice([VOICE[p]], 1); };
  const stretched = () => { if (e.every(v => v >= .92)) { e = e.map(() => 1); chime([523, 659, 784]); burst(cx, cy, 12, GOLD); go(lvl() === 2 ? 'sauce' : 'top'); } };
  const started1 = () => { if (!$('jb').hidden && ph === 'dough') buttons(); };
  const add = (k, x, y) => { if (on.length >= MOST) return; on.push([k, r2((x - cx) / R), r2((y - cy) / R)]); beep(520 + k * 60, 0, .1, .12, 700); };
  const toggle = k => { if (on.some(o => o[0] === k)) { on = on.filter(o => o[0] !== k); beep(300, 0, .12, .1, 200); return; } for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * .9, r = i % 2 ? .62 : .34; add(k, cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R); } };
  // one safety word: the grown-up, then the cat
  const safety = () => { const key = ph === 'bake' ? 'behind' : ph === 'hot' ? 'hot' : 'sharp', s = SAFE[key]; if (t >= s.at && !said.g) { said.g = 1; voice([s.g], 1); } if (t >= s.at + AFTER[key] && !said.c) { said.c = 1; voice([s.c], 1); } };
  return { name: 'Make a pizza', get hint() { return ph === 'bake' ? 'Mmm, it’s baking.' : HINT[ph] || ''; }, get voice() { return VOICE[ph]; }, done: 'Yummy pizza! You made that!', dv: 'dpiz',
    start() { cam.x = cam.y = 0; ph = 'dough'; e = [0, 0, 0, 0, 0, 0]; dabs = DABS.map(() => 0); on = []; t = 0; held = -1; said = {}; px = py = 0; place(); buttonsFor(); },
    pack: () => ph === 'dough' && e.every(v => !v) ? null : { ph: ph === 'hot' || ph === 'slice' ? 'bake' : ph, e: e.map(r2), s: [...dabs], t: on.map(o => [...o]) },
    revive(o) {
      if (!PHASES.includes(o.ph) || o.ph === 'sauce' && lvl() < 2 || !Array.isArray(o.e) || o.e.length !== 6 || !o.e.every(v => num(v, 0, 1)) || !Array.isArray(o.s) || o.s.length !== DABS.length || !o.s.every(v => v === 0 || v === 1)) return false;
      if (!Array.isArray(o.t) || o.t.length > MOST || !o.t.every(q => Array.isArray(q) && q.length === 3 && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < kinds().length && num(q[1], -1, 1) && num(q[2], -1, 1))) return false;
      if (o.ph !== 'dough' && !o.e.every(v => v === 1)) return false;
      ph = o.ph; e = [...o.e]; dabs = [...o.s]; on = o.t.map(q => [...q]); t = 0; said = {}; place(); buttonsFor(); return true;
    },
    left: () => ({ dough: 'You were stretching the dough.', sauce: 'You were spreading the sauce.', top: 'You were adding toppings.', oven: 'It’s ready for the oven.', bake: 'It was in the oven.' })[ph],
    down() {
      idle = 0; px = ptr.x; py = ptr.y;
      if (ph === 'dough') { if (!lvl()) { if (near2(ptr.x, ptr.y, [cx, cy], R + 20)) { e = e.map(v => Math.min(1, v + .34)); started1(); beep(300 + e[0] * 300, 0, .15, .12, 500); stretched(); } ptr.on = false; } else if (lvl() === 2) { held = [0, 1, 2, 3, 4, 5].find(i => e[i] < .92 && near2(ptr.x, ptr.y, edge(i), 46)) ?? -1; } else held = near2(ptr.x, ptr.y, [cx, cy], R + 30) ? 0 : -1; return; }
      if (ph === 'top') { const i = tray().findIndex(p => near2(ptr.x, ptr.y, p, 42)); if (!lvl()) { if (i >= 0) toggle(i); ptr.on = false; } else held = i; return; }
      if (ph === 'oven') { const [x, y] = chef(); if (near2(ptr.x, ptr.y, [x, y - 80], 90)) { beep(600, 0, .2, .14, 900); go('bake'); } ptr.on = false; }
    },
    up() { if (ph === 'top' && held >= 0 && lvl() && near2(px, py, [cx, cy], R - 6)) add(held, px, py); held = -1; },
    frame(dt) {
      if (LONG[ph]) { t += dt; idle = 0; safety(); if (t >= LONG[ph]) { if (ph === 'bake') go('hot'); else if (ph === 'hot') go('slice'); else finish(); } return; }
      if (!ptr.on) return;
      const y = ptr.y - (ph === 'dough' ? 0 : lift() * .5);
      if (ph === 'dough' && lvl() && held >= 0) { idle = 0; if (lvl() === 2) { const v = (Math.hypot(ptr.x - cx, ptr.y - cy) - R * .5) / (R * .5); e[held] = clamp(Math.max(e[held], v), 0, 1); } else { const out = Math.hypot(ptr.x - cx, ptr.y - cy) - Math.hypot(px - cx, py - cy); if (out > 0) e = e.map(v => Math.min(1, v + out / (R * 1.8))); } if (e.some(v => v)) started1(); px = ptr.x; py = ptr.y; stretched(); }
      else if (ph === 'sauce') { idle = 0; DABS.forEach(([a, b], i) => { if (!dabs[i] && near2(ptr.x, y, [cx + a * R, cy + b * R], R * .24)) { dabs[i] = 1; beep(rnd(250, 350), 0, .06, .06); } }); if (dabs.every(Boolean)) { chime([523, 659, 784]); go('top'); } }
      else if (ph === 'top' && held >= 0) { idle = 0; px = ptr.x; py = y; }
    },
    draw() {
      tiles('#f6d9a8', '#fbe8c4');
      if (LONG[ph]) {
        const ox = wide ? W * .42 : W * .4, oy = wide ? 190 : H * .34, gx = ox + 168, floor = wide ? H - 24 : Math.min(H - 70, oy + 300), out = ph !== 'bake';
        oven(ox, oy, out);
        if (!out) { pizza(ox, oy + 12, 60 / R, t > 3.5); line(g, '#ffffff55', 5, g => { g.moveTo(ox - 90, oy - 40); g.lineTo(ox - 50, oy - 48); }); }
        // the grown-up walks behind the child, who is helping
        const walking = ph === 'bake' && t > 2.4, x = walking ? Math.max(wide ? 120 : 70, gx - (t - 2.4) * 74) : ph === 'bake' ? gx : Math.min(W - 52, gx);
        if (ph === 'bake') { person(x, floor - 66, .92, true, -1); person(wide ? ox : W * .46, floor, .8, false); } else person(x, floor - 40, .92, true, -1);
        if (ph === 'hot') { pizza(ox, oy + 156, 84 / R, true); [-30, 0, 30].forEach(q => line(g, '#fff', 4, g => { g.moveTo(ox + q, oy + 92); g.quadraticCurveTo(ox + q - 10, oy + 78, ox + q, oy + 66); g.quadraticCurveTo(ox + q + 10, oy + 56, ox + q, oy + 46); })); }
        if (ph === 'slice') { const u = clamp((t - 3) / 2.6, 0, 1); pizza(ox, oy + 156, 96 / R, true, u); if (u && u < 1) { g.save(); g.translate(ox + 96 - u * 192 * .7, oy + 130 + u * 50); g.rotate(.6); box(g, -4, -52, 9, 38, 4, '#8a4f2a'); dot(g, 0, 0, 19, '#dfe5f0'); dot(g, 0, 0, 4, '#8f9bb3'); g.restore(); } }
        cat(g, 46, H - 22, T, '');
        const key = ph === 'bake' ? 'behind' : ph === 'hot' ? 'hot' : 'sharp', s = SAFE[key], u = t - s.at;
        if (u >= 0 && u < AFTER[key] + 1.2) bubble(x, floor - (ph === 'bake' ? 66 : 40) - 170, s.words, clamp(x, 30, W - 30));
        if (u >= AFTER[key]) bubble(120, H - 96, s.words, 52);
        return;
      }
      box(g, cx - R - 30, cy - R - 24, R * 2 + 60, R * 2 + 48, 26, '#b9743f'); dot(g, cx, cy, R + 14, '#8f9bb3'); dot(g, cx, cy, R + 9, '#c9d2e3');
      pizza(cx, cy, 1, false);
      const [hx, hy] = chef(); person(hx, hy, ph === 'oven' ? 1 : .8, true);
      if (ph === 'oven') { ring([hx, hy - 80], 88); }
      if (ph === 'dough') { if (lvl() === 2) { dot(g, cx, cy, 4, '#c9883f'); g.setLineDash([10, 10]); line(g, '#6b3fa0', 3, g => g.arc(cx, cy, R, 0, TAU)); g.setLineDash([]); [0, 1, 2, 3, 4, 5].forEach(i => { if (e[i] < .92) { dot(g, ...edge(i), 15, '#ffd23f'); dot(g, ...edge(i), 7, '#fff'); } }); } else ring([cx, cy], reach(0) + 12); }
      if (ph === 'sauce') DABS.forEach(([a, b], i) => { if (!dabs[i]) line(g, '#ffd23f', 3, g => g.arc(cx + a * R, cy + b * R, 9, 0, TAU)); });
      if (ph === 'top') tray().forEach(([x, y], i) => { const used = !lvl() && on.some(o => o[0] === i); box(g, x - 38, y - 38, 76, 76, 16, used ? '#ffd23f' : '#fff'); topping(g, KINDS[i][0], x, y - 9, 1.25); g.fillStyle = INK; g.font = '700 14px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(KINDS[i][1], x, y + 30); });
      if (ph === 'top' && held >= 0 && lvl()) topping(g, KINDS[held][0], px, py, 1.6);
    },
    progress: () => ph === 'dough' ? e.reduce((a, b) => a + b) / 36 : ph === 'sauce' ? (1 + dabs.filter(Boolean).length / DABS.length) / 6 : ph === 'top' ? .34 : ph === 'oven' ? .5 : ph === 'bake' ? .5 + t / 35 : ph === 'hot' ? .7 + t / 35 : .85 + t / 45,
    status: () => ({ dough: 'Dough', sauce: 'Sauce', top: 'Toppings', oven: 'Oven time', bake: 'Baking', hot: 'Hot!', slice: 'Slicing' })[ph],
    bot: () => {
      if (ph === 'dough') { if (!lvl()) return { tapAt: [cx, cy] }; if (lvl() === 2) { const i = e.findIndex(v => v < .92); return { drag: [edge(i), edge(i, R * 1.1)] }; } return { drag: [[cx, cy], [cx + R, cy]] }; }
      if (ph === 'sauce') { const i = dabs.indexOf(0), p = [cx + DABS[i][0] * R, cy + DABS[i][1] * R + lift() * .5]; return { drag: [p, [p[0] + 1, p[1]]] }; }
      if (ph === 'top') return on.length ? { tap: '#jb [data-b=pdone]' } : lvl() ? { drag: [tray()[0], [cx, cy + lift() * .5]] } : { tapAt: tray()[0] };
      if (ph === 'oven') { const [x, y] = chef(); return { tapAt: [x, y - 80] }; }
      return { rest: 1 };
    },
    spots: () => ({ ph, e, dabs, on, at: [cx, cy], R, tray: tray(), chef: chef(), said }),
    pic: k => { k.fillStyle = '#fbe8c4'; k.fillRect(0, 0, 200, 200); dot(k, 100, 108, 82, '#c9d2e3'); dot(k, 100, 108, 72, '#c9883f'); dot(k, 100, 108, 62, '#e8ad5c'); dot(k, 100, 108, 56, '#e0503c'); [['cheese', 72, 90], ['tomato', 112, 78], ['shroom', 132, 118], ['pepper', 90, 132], ['basil', 104, 108], ['cheese', 120, 142], ['tomato', 66, 118]].forEach(([n, x, y]) => topping(k, n, x, y, 1.3)); } };
})();

/* ---------- company is coming: six short chores on one checklist ---------- */
JOBS.company = (() => {
  const LIST = ['toys', 'floor', 'bed', 'fold', 'dishes', 'hands'], NAME = { toys: 'Toys', floor: 'Floor', bed: 'Bed', fold: 'Laundry', dishes: 'Dishes', hands: 'Hands' };
  const HINT = { list: 'Pick a job!', toys: 'Put the toys in the basket!', floor: 'Vacuum up the crumbs!', party: 'Surprise! Everyone’s here!' }, VOICE = { list: 'jcompany', toys: 'ctoys', floor: 'cfloor', party: 'dcompany' };
  // how long until the doorbell, in seconds. Easy has no clock, and running out only loses the bonus star
  const TIME = () => [0, 360, 300][lvl()], TOYS = 5, CRUMBS = () => [12, 18, 26][lvl()];
  let done, cur, left, rang, next, toys, held, m, can, bits, bag, sub = null;
  const wide = () => W > H * 1.05;
  const tileAt = i => { const cols = wide() ? 3 : 2, rows = 6 / cols, w = Math.min(wide() ? 190 : 170, (W - 30) / cols), h = Math.min(150, (H - 110) / rows), x0 = (W - w * cols) / 2, y0 = Math.max(74, (H - h * rows) / 2 + 20); return { x: x0 + (i % cols) * w + 6, y: y0 + Math.floor(i / cols) * h + 6, w: w - 12, h: h - 12 }; };
  const locked = i => LIST[i] === 'hands' && done.slice(0, 5).some(v => !v);
  const basketAt = () => [W / 2, H - 80];
  const lay = () => { toys = [[-.34, .26], [.3, .22], [0, .4], [-.28, .56], [.32, .52]].map(([a, b], i) => ({ x: W / 2 + a * W * (wide() ? .6 : 1), y: H * b, k: [4, 6, 7, 10, 11][i], in: 0 })); };
  const crumbs = () => { m = mover(W / 2, H - 130, 15, (x, y, r) => x > r && x < W - r && y > r && y < H - r); can = { x: m.x, y: m.y + 60 }; bag = .05; bits = []; for (let i = 0; i < CRUMBS(); i++) bits.push(bitAt(40 + (i * 137) % (W - 80), 110 + (i * 211) % Math.max(100, H - 260), ['#8a5a33', '#f0a03c', '#f0433a'])); };
  const speak = () => { say(HINT[cur]); voice([VOICE[cur]], 1); };
  const list = () => { cur = 'list'; sub = null; held = null; buttons(); say(done.slice(0, 5).every(Boolean) ? 'Last job. Wash your hands!' : HINT.list); voice([done.slice(0, 5).every(Boolean) ? 'chands' : VOICE.list], 1); };
  const into = k => { cur = k; held = null; buttons(); sparks = []; if (k === 'toys') { lay(); speak(); } else if (k === 'floor') { crumbs(); speak(); } else { sub = JOBS[k]; sub.short = true; sub.start(); say(sub.hint); voice([sub.voice], 1); } };
  const party = () => { cur = 'party'; sub = null; chime([523, 659, 784, 1047]); speak(); buttons(['cyay', 'Hooray!', () => { if (job === JOBS.company && cur === 'party') end(); }]); };
  const end = () => finish(TIME() && left > 0 ? 1 : 0);
  const tick1 = () => { done[LIST.indexOf(cur)] = 1; chime([659, 784, 1047]); if (done.every(Boolean)) party(); else { list(); burst(W / 2, H / 2, 16, GOLD); } };
  const person = (x, y, z, shirt, skin, hair) => { g.save(); g.translate(x, y); g.scale(z, z); dot(g, 0, 2, 30, '#0002', 7); box(g, -14, -32, 11, 34, 5, '#3a3a52'); box(g, 3, -32, 11, 34, 5, '#3a3a52'); box(g, -23, -86, 46, 58, 17, shirt); box(g, -31, -82, 11, 40, 5, skin); g.save(); g.translate(24, -80); g.rotate(-2.4 + (calm ? 0 : Math.sin(T * 6 + x) * .25)); box(g, -5, 0, 11, 38, 5, skin); g.restore(); dot(g, 0, -106, 23, skin); dot(g, 0, -117, 21, hair, 13); [-8, 8].forEach(q => dot(g, q, -105, 3, INK)); line(g, INK, 2.5, g => g.arc(0, -100, 9, .35, 2.8)); g.restore(); };
  const basket = (x, y) => { poly(g, '#d9974e', x - 62, y - 22, x + 62, y - 22, x + 48, y + 50, x - 48, y + 50); box(g, x - 68, y - 28, 136, 14, 7, '#eab06a'); };
  const icon = (k, x, y, s) => { g.save(); g.translate(x - 100 * s, y - 100 * s); g.scale(s, s); g.beginPath(); g.roundRect(0, 0, 200, 200, 28); g.clip(); PART[k](g); g.restore(); };
  const PART = { toys: k => { k.fillStyle = '#fdeecd'; k.fillRect(0, 0, 200, 200); poly(k, '#d9974e', 40, 100, 160, 100, 145, 180, 55, 180); box(k, 32, 92, 136, 16, 8, '#eab06a'); tre(k, 70, 70, 6, 1.4); tre(k, 128, 64, 11, 1.4); }, floor: k => { k.fillStyle = '#e2a867'; k.fillRect(0, 0, 200, 200); [[40, 50], [160, 60], [50, 150], [150, 160], [100, 40]].forEach(([x, y]) => dot(k, x, y, 9, '#8a5a33')); vac(k, 100, 118, save.skin, .3, 0); }, bed: k => JOBS.bed.pic(k), fold: k => JOBS.fold.pic(k), dishes: k => PIC.dishes(k), hands: k => PIC.hands(k) };
  return { name: 'Company!', done: 'The home is sparkling, and company is here!', dv: 'dcompany',
    get hint() { return sub ? sub.hint : HINT[cur] || HINT.list; }, get voice() { return sub ? sub.voice : VOICE[cur] || VOICE.list; }, get sub() { return sub; },
    next() { next = true; },
    start() { cam.x = cam.y = 0; done = [0, 0, 0, 0, 0, 0]; cur = 'list'; sub = null; held = null; left = TIME(); rang = false; next = false; },
    pack() { const o = sub && sub.pack ? sub.pack() : null; if (cur === 'list' && !done.some(Boolean)) return null; return { d: [...done], c: LIST.indexOf(cur), t: Math.round(left), o }; },
    revive(o) {
      if (!Array.isArray(o.d) || o.d.length !== 6 || !o.d.every(v => v === 0 || v === 1) || !Number.isInteger(o.c) || o.c < -1 || o.c > 5 || !num(o.t, 0, 600)) return false;
      done = [...o.d]; left = Math.min(o.t, TIME()); rang = !!TIME() && left <= 0;
      if (done.every(Boolean)) party(); else if (o.c >= 0 && !done[o.c] && !locked(o.c)) { into(LIST[o.c]); if (sub && o.o) { try { if (!sub.revive(o.o)) sub.start(); } catch { sub.start(); } } }
      return true;
    },
    left: () => `${done.filter(Boolean).length} of 6 jobs are done.`,
    down() {
      idle = 0;
      if (sub) { sub.down?.(); return; }
      if (cur === 'list') { const i = LIST.findIndex((k, i) => hitBox(tileAt(i), ptr.x, ptr.y, 0)); ptr.on = false; if (i < 0 || done[i]) return; if (locked(i)) { beep(220, 0, .12, .1, 180); say('Wash your hands last.'); voice(['chands'], 1); return; } beep(600, 0, .15, .12, 900); into(LIST[i]); }
      else if (cur === 'toys') { const t = toys.find(t => !t.in && near2(ptr.x, ptr.y, [t.x, t.y], 48)); if (!t) return; if (!lvl()) { t.in = 1; ptr.on = false; beep(700, 0, .15, .14, 1000); burst(...basketAt(), 8, GOLD); } else held = t; }
      else if (cur === 'party') { ptr.on = false; end(); }
    },
    up() { if (sub) { sub.up?.(); return; } if (cur === 'toys' && held) { if (near2(held.x, held.y, basketAt(), 100)) { held.in = 1; beep(700, 0, .15, .14, 1000); burst(...basketAt(), 8, GOLD); } held = null; } },
    move() {},
    frame(dt) {
      if (ended) { hum(false); return; }
      if (TIME() && left > 0 && cur !== 'party') { left = Math.max(0, left - dt); if (!left && !rang) { rang = true; chime([784, 523]); say('Ding dong! They’re early. Keep going!'); voice(['clate'], 1); } }
      if (next) { next = false; tick1(); return; }
      if (sub) { sub.frame(dt); return; }
      if (cur === 'toys') { if (held && ptr.on) { held.x = clamp(ptr.x, 24, W - 24); held.y = clamp(ptr.y - lift() * .5, 80, H - 30); } if (toys.every(t => t.in)) tick1(); }
      else if (cur === 'floor') { if (ptr.on) m.go(...aim(), dt, 470); else m.moving = false; hum(ptr.on); const n = suck(bits, m, ptr.on ? BR() : -99, dt); bag = Math.min(1, bag + n * .04); bits = bits.filter(b => b.q < 1); if (!bits.length) { hum(false); tick1(); } }
    },
    draw() {
      if (sub) { sub.draw(); return; }
      if (cur === 'toys') { tiles('#f3dfc2', '#f8e9d2'); const [x, y] = basketAt(); basket(x, y); toys.filter(t => t.in).forEach((t, i) => tre(g, x - 44 + i * 22, y - 30, t.k, 1)); for (const t of toys) if (!t.in) { dot(g, t.x + 3, t.y + 20, 24, '#0002', 7); tre(g, t.x, t.y, t.k, 1.5); if (idle > 6) ring([t.x, t.y], 40); } if (held) ring([x, y], 80); return; }
      if (cur === 'floor') { tiles('#d99c5a', '#e2a867'); for (const b of bits) bit(g, b); rig(m, can, BR(), bag); return; }
      if (cur === 'party') {
        tiles('#bfe3ef', '#d9f0f7'); const floor = H * (wide() ? .5 : .62); g.fillStyle = '#e2a867'; g.fillRect(0, floor, W, H - floor); for (let q = floor + 30; q < H; q += 36) { g.fillStyle = '#0001'; g.fillRect(0, q, W, 3); }
        g.save(); if (wide()) { g.translate(W / 2, floor); g.scale(.65, .65); g.translate(-W / 2, -floor); } // lying on its side, everyone stands smaller, above the button
        box(g, W / 2 - 74, floor - 220, 148, 224, 14, '#8a4f2a'); box(g, W / 2 - 62, floor - 208, 124, 212, 8, '#ffe9a8');
        box(g, 14, floor - 70, 96, 74, 16, '#8f63c4'); box(g, 22, floor - 94, 80, 34, 14, '#fff'); box(g, W - 104, floor - 44, 88, 48, 10, '#f0609a'); box(g, W - 96, floor - 66, 72, 24, 8, '#fff');
        const z = 1; person(W / 2 - 4, floor + 14, z, '#f0433a', '#8d5a3b', '#2b1d3a'); person(W / 2 - 82, floor + 44, z, '#2f80ed', '#e8b48a', '#a4672f'); person(W / 2 + 80, floor + 44, z, '#4cb944', '#c98a5c', '#4a2a18'); person(W / 2 - 138, floor + 100, z * .8, '#ffc400', '#f2c9a5', '#c9670f'); person(W / 2 + 140, floor + 100, z * .8, '#8f63c4', '#8d5a3b', '#2b1d3a'); cat(g, W / 2, floor + 140, T, 'happy'); g.restore();
        for (let i = 0; i < 14; i++) star(g, (i * 97 + 30) % W, 70 + (i * 61) % Math.max(60, floor - 240), 7 + (calm ? 0 : Math.sin(T * 6 + i) * 3), i % 2 ? '#ffd23f' : '#fff');
        return;
      }
      tiles('#fbe3c2', '#fdeecd'); 
      LIST.forEach((k, i) => { const q = tileAt(i), s = Math.min(q.w - 20, q.h - 38) / 200; box(g, q.x, q.y, q.w, q.h, 16, done[i] ? '#c9efc0' : '#fff'); g.globalAlpha = locked(i) ? .35 : 1; icon(k, q.x + q.w / 2, q.y + 8 + 100 * s, s); g.fillStyle = INK; g.font = '700 16px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText(NAME[k], q.x + q.w / 2, q.y + q.h - 12); g.globalAlpha = 1; if (done[i]) { dot(g, q.x + q.w - 22, q.y + 22, 17, '#2fae5a'); line(g, '#fff', 5, g => { g.moveTo(q.x + q.w - 31, q.y + 22); g.lineTo(q.x + q.w - 24, q.y + 29); g.lineTo(q.x + q.w - 13, q.y + 15); }); } });
    },
    progress: () => (done.filter(Boolean).length + (sub ? clamp(sub.progress(), 0, 1) : 0)) / 6,
    status: () => cur === 'party' ? 'Party!' : TIME() ? left > 0 ? `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}` : 'Ding dong!' : `${done.filter(Boolean).length} of 6`,
    bot: () => { if (next) return { rest: 1 }; if (sub) return sub.bot(); if (cur === 'list') { const q = tileAt(done.indexOf(0)); return { tapAt: [q.x + q.w / 2, q.y + q.h / 2] }; } if (cur === 'toys') { const t = toys.find(t => !t.in); if (!t) return { rest: 1 }; return lvl() ? { drag: [[t.x, t.y], [basketAt()[0], basketAt()[1] + lift() * .5]] } : { tapAt: [t.x, t.y] }; } if (cur === 'floor') { const b = bits.find(b => !b.q); return b ? { near: { x: b.x, y: b.y } , m } : { rest: 1 }; } return { tap: '#jb [data-b=cyay]' }; },
    spots: () => ({ cur, done, left, tiles: LIST.map((_, i) => { const q = tileAt(i); return [q.x + q.w / 2, q.y + q.h / 2]; }), toys: cur === 'toys' ? toys : [], basket: basketAt() }),
    pic: k => { k.fillStyle = '#bfe3ef'; k.fillRect(0, 0, 200, 200); box(k, 58, 26, 84, 150, 10, '#8a4f2a'); box(k, 66, 34, 68, 142, 6, '#ffe9a8'); k.fillStyle = '#e2a867'; k.fillRect(0, 172, 200, 28); [[62, '#2f80ed', '#e8b48a'], [100, '#f0433a', '#8d5a3b'], [140, '#4cb944', '#c98a5c']].forEach(([x, c, s]) => { box(k, x - 18, 110, 36, 68, 14, c); dot(k, x, 94, 18, s); [-6, 6].forEach(q => dot(k, x + q, 92, 2.5, INK)); line(k, INK, 2, k => k.arc(x, 96, 7, .4, 2.7)); }); star(k, 30, 40, 14, '#ffd23f'); star(k, 172, 56, 10, '#fff'); } };
})();

/* ---------- opening, finishing and leaving ---------- */
const buttons = (...l) => { const e = $('jb'); e.innerHTML = l.map(b => `<button type="button" data-b="${b[0]}">${b[1]}</button>`).join(''); e.hidden = !l.length; e.onclick = ev => { const b = ev.target.closest('button'); if (b) l.find(q => q[0] === b.dataset.b)[2](); }; };
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return false; cv.width = w * d; cv.height = h * d; if (w < h * 1.05) { W = 400; H = Math.round(400 * h / w); } else { H = 470; W = Math.round(470 * w / h); } S = cv.width / W; return true; };
let started = false;
const begin = (o, quiet) => { size(); sparks = []; ended = false; started = false; idle = 0; ptr.on = false; buttons(); $('jend').hidden = true; job.start(o); if (o && !job.revive(o)) { wip.drop(key); job.start(); } if (!quiet) say(job.hint); bar(); };
const open = k => { if (k !== 'hands') toPizza = false; JOBS.fold.short = JOBS.dishes.short = false; key = k; job = JOBS[k]; $('job').hidden = false; $('jt').textContent = job.name; $('jhint').style.bottom = job.high ? '68%' : ''; const o = job.pack && wip.get(key); let back = false; try { begin(o); back = !!(o && job.pack()); } catch { wip.drop(key); begin(); }
  if (!back) { if (job.ask) { $('jhint').hidden = true; frame(.001); job.ask(fromScratch); } else voice([job.voice]); return; } $('jhint').hidden = true; frame(.001); holdOn('Keep going?', job.left(), [['Keep going', () => voice([job.voice])], ['Start over', again]]); voice(['cont']); };
// what's done so far is kept every few seconds, and when someone leaves
const stash = () => { note(); if (!job || ended || !job.pack) return; const o = job.pack(); if (o) wip.set(key, o); };
const note = () => { if (job && !ended) played(`${job.name}${job.racing ? ', racing' : ''} (${job.status()})`); };
const fromScratch = () => { begin(); voice([job.voice]); };
const again = () => { wip.drop(key); if (key === 'snow') { save.snow = 0; keep(); } if (job.ask) { begin(undefined, true); frame(.001); job.ask(fromScratch); } else fromScratch(); };
const pause = () => { if (!job || !$('hold').hidden) return; if (ended) { leave(); return; } if (ptr.on) { ptr.on = false; job.up?.(); } hum(false); stash(); api.look();
  holdOn('Paused', job.pack ? 'Your place is saved.' : key === 'snow' ? 'Finished parts stay done if you leave.' : 'Take your time. Leaving starts this one over.', [['Keep going', () => {}], ['Start over', () => sure('this chore', again, pause)], ['Leave', leave]], 1); };
const away = () => { if (job && !ended && started) pause(); else stash(); };
const MESSY = ['mow', 'rake', 'car', 'plants', 'dishes', 'pet'];
// what is offered when a chore ends: the button’s words, the chore, and the spoken line
// washing up from the pizza leads back to it
let toPizza = false;
const washFirst = () => { toPizza = true; api.look(); hum(false); open('hands'); };
const nextUp = () => key === 'hands' && toPizza ? ['Make a pizza', 'pizza'] : key === 'laundry' ? ['Fold the laundry', 'fold', 'foffer'] : MESSY.includes(key) ? ['Wash your hands', 'hands', 'hoffer'] : null;
const finish = (plus = 0) => { if (ended) return; if (job === JOBS.company && job.sub) { job.next(); return; } // one job on the checklist, not the whole thing
  ended = true; wip.drop(key); played(job.name + (job.racing ? ', racing' : '') + ' (finished)'); ptr.on = false; hum(false); $('jhint').hidden = true; save.jobs = save.jobs || {}; save.jobs[key] = (save.jobs[key] || 0) + 1; save.stars += 1 + plus; keep(); onStar(); chime([523, 659, 784, 1047, 1319]); voice([].concat(job.dv)); for (let i = 0; i < (calm ? 20 : 80); i++) sparks.push({ k: 'star', x: cam.x + rnd(0, W), y: cam.y + rnd(-140, 40), vx: rnd(-25, 25), vy: rnd(120, 260), g: 0, l: rnd(1.6, 3), c: pick(['#ffd23f', '#f0433a', '#54b3e8', '#4cb944', '#fff']) });
  const run = job; setTimeout(() => { if (job !== run || !ended) return; buttons(); const n = nextUp(); $('jh').hidden = !n; if (n) { $('jh').textContent = n[0]; if (n[2]) voice([n[2]], 1); } $('jm').textContent = job.done; $('js').textContent = plus ? `You won ${1 + plus} stars!` : 'You won a star!'; $('jend').hidden = false; $('jd').focus({ preventScroll: true }); }, calm ? 600 : 1500); };
const leave = () => { toPizza = false; stash(); hum(false); if (ended) api.look(); job = null; $('job').hidden = true; onExit(); };
const bar = () => { if (!job) return; const p = clamp(job.progress(), 0, 1); $('jf').style.width = p * 100 + '%'; $('jf').style.background = job.low && p < .25 ? '#f0433a' : ''; const s = job.status(); if ($('jp').textContent !== s) $('jp').textContent = s; };
$('jx').onclick = pause; $('jd').onclick = leave; $('ja').onclick = again;
// the next thing is one tap away, and never has to be taken
$('jh').onclick = () => { const n = nextUp(); api.look(); hum(false); open(n[1]); };
const place = e => { const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * W; ptr.y = (e.clientY - r.top) / r.height * H; ptr.touch = e.pointerType !== 'mouse'; };
cv.addEventListener('pointerdown', e => { api.audio(); if (!job || ended || ptr.on) return; place(e); ptr.on = true; started = true; ptr.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ } $('jhint').hidden = true; job.down?.(); });
cv.addEventListener('pointermove', e => { if (ptr.on && e.pointerId === ptr.id) place(e); });
const up = e => { if (e.pointerId !== ptr.id || !ptr.on) return; ptr.on = false; if (!ended) job?.up?.(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
new ResizeObserver(() => { if (!job || $('job').hidden) return; const w = W, h = H; size(); if (Math.abs(w - W) > 40 || Math.abs(h - H) > 90 || !started) { if (!ended) begin(job.pack?.() || undefined, true); } if (!$('hold').hidden) frame(.001); /* still show the room behind the card */ }).observe(cv);
let stashed = 0;
const frame = dt => {
  if (!job) return; T += dt; if (T - stashed > 4) { stashed = T; stash(); } tick(dt); idle += dt; job.frame(dt); if (!job) return; bar();
  g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, W, H); g.save(); g.translate(-cam.x, -cam.y); job.draw();
  for (const s of sparks) { s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; g.globalAlpha = clamp(s.l * 1.5, 0, 1); if (s.k === 'dirt') dot(g, s.x, s.y, 4, s.c); else if (s.k === 'bub') line(g, '#fff', 2, g => g.arc(s.x, s.y, 9, 0, TAU)); else star(g, s.x, s.y, 8, s.c); } g.globalAlpha = 1; sparks = sparks.filter(s => s.l > 0); g.restore(); job.over?.();
};
/* ---------- the little pictures in the menu ---------- */
const PIC = {
  house: k => { k.fillStyle = '#8fd3f5'; k.fillRect(0, 0, 200, 200); [[1, 5], [0, 3], [2, 4]].forEach((r, j) => r.forEach((id, i) => { k.save(); k.beginPath(); k.roundRect(12 + i * 90, 10 + j * 61, 86, 57, 5); k.clip(); k.translate(12 + i * 90, 10 + j * 61); k.scale(.215, .215); scene(k, ROOMS[id], 400, 300); ROOMS[id].items(400, 420).forEach(o => o.d(k, o)); k.restore(); })); vac(k, 104, 104, save.skin, .4, 1); },
  endless: k => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { k.fillStyle = (x + y) % 2 ? '#9fdcf5' : '#8ed0ec'; k.fillRect(x * 40, y * 40, 40, 40); } const o = plant(140, 92), p = blocks(14, 18); o.d(k, o); p.d(k, p); [0, 1, 2].forEach(i => line(k, '#fff', 9, k => { k.moveTo(78, 88 - i * 26); k.lineTo(100, 68 - i * 26); k.lineTo(122, 88 - i * 26); })); vac(k, 100, 146, save.skin, .5, 1); },
  ride: k => { k.fillStyle = '#e2a867'; k.fillRect(0, 0, 200, 200); for (let y = 0; y < 200; y += 40) { k.fillStyle = '#d99c5a'; k.fillRect(0, y, 200, 20); } for (let y = 0; y < 200; y += 40) { k.fillStyle = y % 80 ? '#fff' : '#f0433a'; k.fillRect(0, y, 11, 40); k.fillRect(189, y, 11, 40); } [[46, 40], [62, 76], [150, 60]].forEach(p => { dot(k, p[0], p[1], 15, '#c98a00'); dot(k, p[0], p[1], 13, '#ffd23f'); star(k, p[0], p[1], 8, '#fff3c4'); }); vac(k, 104, 152, save.skin, .4, 1); cat(k, 104, 128, 1, 'happy'); },
  mow: k => { for (let i = 0; i < 5; i++) { k.fillStyle = i % 2 ? '#97e077' : '#74c558'; k.fillRect(i * 40, 0, 40, 200); } k.fillStyle = '#3f9440'; k.fillRect(120, 0, 80, 118); for (let i = 0; i < 50; i++) { const x = 122 + (i * 37) % 76, y = 10 + (i * 53) % 108; line(k, i % 2 ? '#2f7f34' : '#57ad4c', 3, k => { k.moveTo(x, y); k.lineTo(x + 2, y - 11); }); } for (let i = 0; i < 4; i++) { const x = 30 + (i % 2) * 34, y = 40 + (i >> 1) * 30; for (let j = 0; j < 5; j++) dot(k, x + Math.cos(j * 1.257) * 9, y + Math.sin(j * 1.257) * 9, 7, ['#f0433a', '#ffd23f', '#f0609a', '#8f63c4'][i]); dot(k, x, y, 5, '#fff'); } mower(k, 146, 126, -Math.PI / 2, false); },
  rake: k => { k.fillStyle = '#8fdc6a'; k.fillRect(0, 0, 200, 200); for (let i = 0; i < 70; i++) { const q = Math.sqrt((i * .618) % 1), b = i * 2.4; leaf(k, 100 + Math.cos(b) * q * 76, 142 + Math.sin(b) * q * 36 - (1 - q) * 22, i, LEAF[i % 5], 1.5); } cat(k, 100, 122, 1, 'happy'); for (let i = 0; i < 12; i++) leaf(k, 48 + i * 10, 130 + (i % 3) * 9, i * 1.7, LEAF[i % 5], 1.6); [[30, 40], [168, 34], [150, 74], [24, 88]].forEach((p, i) => leaf(k, p[0], p[1], i, LEAF[i], 1.7)); },
  laundry: k => { k.fillStyle = '#8fd3e8'; k.fillRect(0, 0, 200, 200); [['shirt', '#f0433a', 56, 66, -.2], ['sock', '#ffd23f', 148, 60, .2], ['pants', '#2f80ed', 104, 84, .05]].forEach(o => { k.save(); k.translate(o[2], o[3]); k.rotate(o[4]); cloth(k, { t: o[0], c: o[1] }, .95); k.restore(); }); poly(k, '#c9a06a', 26, 112, 174, 112, 160, 188, 40, 188); for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) box(k, 44 + q * 19 + (r % 2) * 5, 126 + r * 20, 13, 10, 3, '#b5834a'); box(k, 20, 106, 160, 14, 7, '#e3bd86'); },
  snow: k => { k.fillStyle = '#7fb4dc'; k.fillRect(0, 0, 200, 200); dot(k, 100, 210, 150, '#fff', 74); dot(k, 80, 134, 40, '#dcebf7', 35); dot(k, 79, 132, 39, '#fff', 34); dot(k, 80, 82, 27, '#dcebf7'); dot(k, 79, 81, 26, '#fff'); box(k, 54, 50, 52, 8, 3, INK); box(k, 63, 22, 34, 32, 4, INK); box(k, 63, 43, 34, 7, 0, '#f0433a'); [71, 89].forEach(x => dot(k, x, 76, 3.6, INK)); poly(k, '#ff8a1f', 79, 81, 104, 87, 79, 90); [118, 134, 150].forEach(y => dot(k, 80, y, 3.6, INK)); line(k, '#4cb944', 10, k => { k.moveTo(58, 104); k.quadraticCurveTo(80, 113, 102, 104); k.moveTo(94, 108); k.lineTo(100, 132); }); line(k, '#a4552a', 9, k => { k.moveTo(168, 44); k.lineTo(146, 140); }); k.save(); k.translate(142, 154); k.rotate(.22); box(k, -27, -18, 54, 40, 9, SKINS[save.skin][2]); box(k, -27, -18, 54, 32, 9, SKINS[save.skin][1]); k.restore(); [[24, 30], [130, 24], [178, 96], [22, 96], [150, 66], [40, 60]].forEach(p => dot(k, p[0], p[1], 5, '#fff')); },
  dishes: k => { k.fillStyle = '#fff3d6'; k.fillRect(0, 0, 200, 200); box(k, 14, 34, 172, 160, 16, '#aab4c8'); box(k, 18, 38, 164, 150, 13, '#dfe5f0'); box(k, 26, 46, 148, 106, 9, '#8c98b0'); JOBS.dishes.pic(k); line(k, '#fff', 4, k => { k.moveTo(32, 140); k.lineTo(168, 140); for (let i = 0; i < 6; i++) { k.moveTo(32 + i * 27.2, 140); k.lineTo(32 + i * 27.2, 118); } }); box(k, 46, 158, 40, 22, 6, '#7d89a3'); dot(k, 142, 169, 13, '#2fae5a'); poly(k, '#fff', 138, 162, 149, 169, 138, 176); [[24, 24], [56, 14], [92, 24], [132, 12], [170, 24]].forEach((p, i) => { dot(k, p[0], p[1], 12 - i % 2 * 4, '#54b3e8'); dot(k, p[0], p[1], 10 - i % 2 * 4, '#dff3fc'); }); },
  plants: k => { k.fillStyle = '#cdeaf7'; k.fillRect(0, 0, 200, 200); box(k, -5, 166, 210, 40, 0, '#e2a867'); k.fillStyle = '#c98a4f'; k.fillRect(0, 180, 200, 6); [['daisy', 62, 1.02, 2, 1], ['tulip', 150, .8, .4, 5]].forEach(([kind, x, s, w, i]) => { k.save(); k.translate(x, 172); k.scale(s, s); JOBS.plants.pic(k, { kind, need: 2, w }, i); k.restore(); }); k.save(); k.translate(154, 42); k.scale(.95, .95); JOBS.plants.can(k, -.45, .7); k.restore(); [[92, 62], [86, 80], [96, 92]].forEach(p => dot(k, p[0], p[1], 4, '#2f9be8', 6)); },
  hands: k => { k.fillStyle = '#d9f0f7'; k.fillRect(0, 0, 200, 200); JOBS.hands.pic(k); },
  pizza: k => JOBS.pizza.pic(k),
  company: k => JOBS.company.pic(k),
  bed: k => JOBS.bed.pic(k),
  fold: k => JOBS.fold.pic(k),
  pet: k => { k.fillStyle = '#fff3d6'; k.fillRect(0, 0, 200, 200); JOBS.pet.pic(k); },
  car: k => { k.fillStyle = '#a5e3ff'; k.fillRect(0, 0, 200, 200); k.fillStyle = '#c9ccd8'; k.fillRect(0, 128, 200, 72); const [, a, b] = SKINS[save.skin]; box(k, 14, 84, 172, 58, 18, b); box(k, 14, 80, 172, 52, 18, a); poly(k, a, 48, 84, 70, 46, 134, 46, 156, 84); poly(k, '#c8f0ff', 60, 82, 76, 54, 98, 54, 98, 82); poly(k, '#c8f0ff', 106, 82, 106, 54, 128, 54, 144, 82); [54, 146].forEach(x => { dot(k, x, 142, 20, INK); dot(k, x, 142, 9, '#cfd6e6'); }); [[30, 78], [52, 66], [80, 100], [104, 92], [128, 106], [66, 90], [40, 100], [150, 96]].forEach((p, i) => { dot(k, p[0], p[1], 14 - i % 3 * 3, '#dff3fc'); dot(k, p[0] - 1, p[1] - 1, 12 - i % 3 * 3, '#fff'); }); box(k, 98, 30, 52, 34, 11, '#d99a10'); box(k, 98, 27, 50, 33, 11, '#ffd23f'); } };
// the chores are in four groups, so each screen fits without scrolling
const GROUPS = [['fun', 'Adventures', 'ride', ['house', 'endless', 'ride', 'company']], ['out', 'Outside', 'mow', ['mow', 'rake', 'car', 'snow']], ['home', 'Home', 'laundry', ['laundry', 'fold', 'plants', 'bed']], ['care', 'Kitchen and care', 'dishes', ['dishes', 'hands', 'pet', 'pizza']]];
let group = null;
const menu = () => { const e = $('jl'), g0 = GROUPS.find(q => q[0] === group), tile = (attr, pic, name) => `<button type="button" ${attr}><canvas width="200" height="200" data-pic="${pic}"></canvas>${name}</button>`;
  e.classList.toggle('groups', !g0); e.innerHTML = g0 ? g0[3].map(k => tile(`data-j="${k}"`, k, JOBS[k].name)).join('') : GROUPS.map(([id, name, pic]) => tile(`data-g="${id}"`, pic, name)).join('');
  e.querySelectorAll('canvas').forEach(c => PIC[c.dataset.pic](c.getContext('2d'))); $('jup').hidden = !g0;
  $('jbest').textContent = group === 'fun' && save.far ? `Endless room best: ${save.far} feet.` : g0 ? `${g0[1]}: win a star!` : 'Pick a kind of job. Levels change these too.'; };
// back to the four groups. False when they're already showing
const top = () => { if (!group) return false; group = null; menu(); return true; };
$('jup').onclick = top;
$('jl').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) { group = b.dataset.g; menu(); $('jl').querySelector('button').focus({ preventScroll: true }); } else api.launch(() => open(b.dataset.j)); };
return { frame, menu, top, open, leave, stash, away, get key() { return key; }, get racing() { return !!(job && job.racing); }, NAMES: Object.keys(JOBS), test: { JOBS, get job() { return job; }, ptr, get v() { return { W, H, cam, ended, T }; } } };
};
