/* SimDrive prototype: practise a move (R3.1) and race (R7).
   Loaded before app.js. It only defines data and functions; they use st, g, cue() etc. from app.js. */
'use strict';

const MOVE_INFO = {
  park: { name: 'Parallel parking', time: 1, steps: ['Put the gear in <b>R</b> <kbd>G</kbd>', 'Wheel right, press gas gently to go back', 'Wheel left to bring the front in', 'Straighten up and stop in the yellow box'] },
  hill: { name: 'Hill start', time: 1, steps: ['Hold the <b>brake</b>', 'Keep holding it until the light is green', 'Let go and press <b>gas</b> at once'] },
  round: { name: 'Roundabout', time: 1, steps: ['Slow down, give way to cars from the left', 'Go around, pass the first exit', '<b>Right indicator</b> <kbd>E</kbd>', 'Leave at the second exit (straight on)'] },
  merge: { name: 'Highway merge', time: 1, steps: ['Speed up to about 70', 'Look in the <b>mirror</b> <kbd>M</kbd>', '<b>Left indicator</b> <kbd>Q</kbd>', 'Move left before your lane ends'] },
};
const RIVALS = {
  can: { name: 'Can', color: '#2f9bd6', pace: 127 },
  elif: { name: 'Elif', color: '#e0703a', pace: 133 },
};
const RACE_OPTS = [
  { ids: ['can'], label: 'Can', cap: 'Can, driven by the computer in this prototype' },
  { ids: ['elif'], label: 'Elif', cap: 'Elif, a bit faster. Also driven by the computer' },
  { ids: ['can', 'elif'], label: 'Both', cap: 'Three cars on the track, two driven by the computer' },
];
const RACE_LEN = 1500, RAMP_END = 430, HILL_LINE = 14;
const BAY = { x0: 1.2, x1: 3.65, y0: 0, y1: 8.2 };
const PARKED = [{ x: 2.4, y: -4.7, color: '#2c6fbb' }, { x: 2.4, y: 9.3, color: '#c0392b' }]; // rear-axle points

// ------------------------------------------------------------------ set up
function setupMode(d) {
  const o = d.opts;
  d.limit = null; d.step = 0; d.over_ = false;
  if (d.kind === 'race') {
    d.x = 1.75; d.count = 3.6; d.cones = [];
    d.rivals = o.rivals.map((id, i) => ({ id, name: RIVALS[id].name, color: RIVALS[id].color, pace: RIVALS[id].pace, z: i ? 9 : 0, x: i ? 1.75 : -1.75, tx: i ? 1.75 : -1.75, v: 0, fin: null, ph: i * 2 }));
    d.cars = d.rivals;
    for (let z = 190, i = 0; z < RACE_LEN - 80; z += 125, i++) d.cones.push({ z, x: hash(i * 5.3 + 2) < 0.5 ? -1.75 : 1.75, hit: false });
  } else if (d.move === 'hill') {
    d.lights = [{ z: HILL_LINE, state: 'red', t: 0 }]; d.begun = false; d.wait = 0; d.maxZ = 0; d.limit = 50;
  } else if (d.move === 'merge') {
    d.v = 40; d.limit = 80; d.sawMirror = false; d.merged = null;
    let z = -190;
    for (let i = 0; i < 9; i++) { d.cars.push({ z, x: -1.75, v: 62, v0: 62, color: CAR_COLORS[i % CAR_COLORS.length] }); z += 46 + hash(i * 3.3) * 26; }
  } else if (d.move === 'park') {
    d.px = 0; d.py = 10; d.h = 0; d.rev = false; d.still = 0; d.limit = 10;
  } else if (d.move === 'round') {
    d.px = 2; d.py = -44; d.h = 0; d.v = 20; d.limit = 30; d.entered = false; d.prog = 0; d.ang = null;
    d.ring = [{ a: 0.4, r: 14.5, v: 18, color: '#c0392b' }, { a: 3.5, r: 9.5, v: 17, color: '#16a085' }];
  }
  return d;
}
function startMove(id) {
  st.scenario = { kind: 'move', move: id };
  st.drive = newDrive({ kind: 'move', move: id, time: MOVE_INFO[id].time, weather: 0, traffic: 0 });
  st.wheel = 0;
  log('move_start', id);
  go('S5');
}
function startRace(ids) {
  st.scenario = { kind: 'race' };
  st.drive = newDrive({ kind: 'race', rivals: ids, time: 2, weather: 0, traffic: 0 });
  st.wheel = 0;
  log('race_start', ids);
  go('S5');
}

// ------------------------------------------------------------------ results
function moveResult(ok, text) {
  const d = st.drive;
  if (!d || d.over_) return;
  d.over_ = true;
  const id = d.move, sc = st.moveScore[id] = st.moveScore[id] || { tries: 0, wins: 0 };
  sc.tries++; if (ok) sc.wins++;
  log('move_result', { id, ok, text });
  showResult(d, {
    ok, title: ok ? 'Well done. You got it right.' : 'Not yet. Try once more.', text,
    score: `${MOVE_INFO[id].name} · right ${sc.wins} of ${sc.tries} tr${sc.tries === 1 ? 'y' : 'ies'}`,
    opts: [
      { label: 'Try\nagain', cap: 'Do the same move once more', act: () => startMove(id) },
      { label: 'Other\nmoves', cap: 'Pick another move', act: () => go('S3M') },
      { label: 'Home', cap: 'Back to the home screen', act: () => go('S2') },
    ],
  }, 1100);
}
function raceResult() {
  const d = st.drive, ids = d.opts.rivals;
  if (d.over_) return;
  d.over_ = true;
  const pos = racePos(d);
  const rows = d.rivals.map(r => ({ n: r.name, t: r.fin != null ? r.fin : d.raceT + (RACE_LEN - r.z) / Math.max(20, r.v / 3.6) }))
    .concat([{ n: 'You', t: d.raceT }]).sort((a, b) => a.t - b.t);
  log('race_result', { pos, t: +d.raceT.toFixed(1) });
  showResult(d, {
    ok: pos === 1, title: pos === 1 ? 'You won the race!' : `You finished ${ORD[pos]}.`,
    text: rows.map((r, i) => `${i + 1}. ${r.n} ${r.t.toFixed(1)} s`).join('   '),
    score: 'Your friends’ cars are driven by the computer in this prototype.',
    opts: [
      { label: 'Race\nagain', cap: 'Same friends, same track', act: () => startRace(ids) },
      { label: 'Other\nfriends', cap: 'Pick who you race against', act: () => go('RACE') },
      { label: 'Home', cap: 'Back to the home screen', act: () => go('S2') },
    ],
  }, 1500);
}
// wait in driving time, so a pause in between does not lose the result
function showResult(d, res, ms) { d.result = res; d.resultIn = ms / 1000; }
const ORD = { 1: '1st', 2: '2nd', 3: '3rd' };
function racePos(d) { return 1 + d.rivals.filter(r => r.fin != null ? (d.raceDone ? r.fin < d.raceT : true) : r.z > d.z).length; }

// ------------------------------------------------------------------ update
function updateMode(dt) {
  const d = st.drive;
  d.t += dt;
  if (d.result) {
    d.resultIn -= dt;
    if (d.kind === 'race') { d.v = Math.max(0, d.v - 45 * dt); d.z += d.v / 3.6 * dt; }
    if (d.resultIn <= 0) { st.result = d.result; st.drive = null; go('RESULT'); }
    return;
  }
  const step0 = d.step;
  if (d.kind === 'race') updateRace(d, dt);
  else ({ park: updatePark, hill: updateHill, round: updateRound, merge: updateMerge })[d.move](d, dt);
  if (d.step !== step0) renderPanel();
}
function sideways(d, dt) {
  d.x = clamp(d.x + Math.min(Math.abs(d.v) / 3.6, 22) * clamp(st.wheel, -90, 90) / 90 * 0.17 * dt, -3.2, 3.2);
}
function updateRace(d, dt) {
  if (d.count > 0) {
    const a = Math.ceil(d.count); d.count -= dt;
    if (Math.ceil(d.count) !== a) beep(1);
    if (d.count > 0) return;
    d.raceT = 0;
  }
  d.raceT += dt;
  let acc = d.v > 0 ? -4 : 0;
  if (st.keys.gas) acc = d.v < 100 ? 22 : 11;
  if (st.brake) acc = -50;
  d.v = clamp(d.v + acc * dt, 0, 150);
  sideways(d, dt);
  if (Math.abs(d.x) > 3.1 && d.v > 60) d.v -= 40 * dt;
  d.z += d.v / 3.6 * dt;
  for (const c of d.cones) if (!c.hit && Math.abs(c.z - d.z - 2) < 2 && Math.abs(c.x - d.x) < 1.25) { c.hit = true; d.v *= 0.5; cue('road', 'You hit the cones. Look further ahead.', false); }
  for (const r of d.rivals) {
    let target = r.pace + 5 * Math.sin(d.raceT * 0.5 + r.ph) + clamp((d.z - r.z) * 0.22, -16, 14);
    const cone = d.cones.find(c => c.z > r.z && c.z - r.z < 60 && c.x === r.tx);
    const others = [{ z: d.z, x: d.x, v: d.v }].concat(d.rivals.filter(o => o !== r));
    const free = x => !others.some(o => Math.abs(o.x - x) < 1.8 && Math.abs(o.z - r.z) < 9);
    const ahead = others.find(o => Math.abs(o.x - r.tx) < 1.6 && o.z > r.z && o.z - r.z < 16);
    if ((cone || (ahead && ahead.v < r.v + 2)) && free(-r.tx) && !d.cones.some(c => c.x === -r.tx && c.z > r.z - 3 && c.z - r.z < 35)) r.tx = -r.tx;
    if (ahead && ahead.z - r.z < 9) target = Math.min(target, ahead.v - 4);
    if (cone && cone.z - r.z < 18) target = Math.min(target, 60);
    r.v = clamp(r.v + clamp(target - r.v, -45 * dt, 17 * dt), 0, 155);
    r.x += clamp(r.tx - r.x, -3.6 * dt, 3.6 * dt);
    r.z += r.v / 3.6 * dt;
    if (r.fin == null && r.z >= RACE_LEN) r.fin = d.raceT;
    const gap = r.z - d.z;
    if (Math.abs(r.x - d.x) < 1.7 && gap > 0 && gap < 5.5) { d.v = Math.min(d.v, r.v * 0.95); d.z = r.z - 5.5; }
  }
  if (d.z >= RACE_LEN) { d.raceDone = true; raceResult(); beep(2); }
}
function updateHill(d, dt) {
  const L = d.lights[0];
  if (!d.begun) { if (st.brake || st.keys.gas) { d.begun = true; } else return; }
  // the slope always pulls the car back; only the brake or the gas holds it
  if (st.brake) d.v = d.v > 0 ? Math.max(0, d.v - 34 * dt) : Math.min(0, d.v + 34 * dt);
  else d.v = clamp(d.v + (st.keys.gas ? 9 : -6) * dt, -20, 50);
  sideways(d, dt);
  d.z += d.v / 3.6 * dt; d.maxZ = Math.max(d.maxZ, d.z);
  if (L.state === 'red') { d.step = st.brake ? 1 : 0; d.wait += dt; if (d.wait > 4.5) { L.state = 'green'; beep(1); } } else d.step = 2;
  if (d.maxZ - d.z > 1) return moveResult(false, 'The car rolled back more than 1 metre. Hold the brake, then move quickly to the gas.');
  if (L.state === 'red' && d.z > HILL_LINE) return moveResult(false, 'You started while the light was red.');
  if (d.z > HILL_LINE + 10) moveResult(true, `You rolled back only ${Math.round(Math.max(0, d.back || 0) * 100)} cm.`);
  d.back = Math.max(d.back || 0, d.maxZ - d.z);
}
function updateMerge(d, dt) {
  d.v = clamp(d.v + (st.brake ? -34 : st.keys.gas ? 10 : -1.4) * dt, 0, 90);
  sideways(d, dt);
  d.z += d.v / 3.6 * dt;
  const signal = d.blink === 'L' || d.t - d.blinkAt.L <= 5, mirror = d.t - d.lastMirror <= 6;
  for (const c of d.cars) {
    let target = c.v0;
    if (d.x < 0 && d.z > c.z && d.z - c.z < 24) target = Math.min(target, d.v - 2);
    for (const o of d.cars) if (o !== c && o.z > c.z && o.z - c.z < 14) target = Math.min(target, o.v - 1);
    c.v = clamp(c.v + clamp(target - c.v, -30 * dt, 8 * dt), 0, 90); c.z += c.v / 3.6 * dt;
  }
  if (d.merged == null) {
    d.step = d.v < 58 ? 0 : !mirror ? 1 : !signal ? 2 : 3;
    if (d.x < 0) {
      if (!mirror) return moveResult(false, 'You changed lanes without checking the mirror.');
      if (!signal) return moveResult(false, 'You changed lanes without using the left indicator.');
      if (d.v < 52) return moveResult(false, `You joined at ${Math.round(d.v)} km/h. Speed up to about 70 first.`);
      if (mergeCar(d, 9)) return moveResult(false, 'There was a car right beside you. Wait for a gap.');
      d.merged = d.t; d.step = 4;
    } else if (d.z > RAMP_END - 3) return moveResult(false, 'Your lane ended. Find a gap earlier and move over.');
  } else {
    const ahead = d.cars.find(c => c.z > d.z && c.z - d.z < 6);
    if (ahead) return moveResult(false, 'You got too close to the car in front.');
    if (d.x > 0.4 && d.z > RAMP_END - 3) return moveResult(false, 'Your lane ended. Move over completely.');
    if (d.t - d.merged > 2.5) moveResult(true, `You looked, signalled and joined at ${Math.round(d.v)} km/h.`);
  }
}
function mergeCar(d, m) { return d.cars.find(c => c.z - d.z < m && c.z - d.z > -m); }

// ---- parking and roundabout: seen from above, like a 360 degree parking camera
function bicycle(d, dt, maxSteer) {
  const s = clamp(st.wheel, -90, 90) / 90 * maxSteer * Math.PI / 180, m = d.v / 3.6 * dt;
  d.h += m / 2.7 * Math.tan(s);
  d.px += Math.sin(d.h) * m; d.py += Math.cos(d.h) * m;
}
// corners of a car from its rear-axle point; h is clockwise from "up"
function carBox(x, y, h) {
  const s = Math.sin(h), c = Math.cos(h);
  return [[-0.9, -0.9], [0.9, -0.9], [0.9, 3.5], [-0.9, 3.5]].map(([a, b]) => [x + a * c + b * s, y - a * s + b * c]);
}
function boxesTouch(A, B) {
  for (const poly of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = poly[i + 1][1] - poly[i][1], ny = poly[i][0] - poly[i + 1][0];
    const pr = P2 => P2.map(q => q[0] * nx + q[1] * ny), a = pr(A), b = pr(B);
    if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return false;
  }
  return true;
}
function updatePark(d, dt) {
  const dir = d.rev ? -1 : 1;
  if (st.brake) d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), 26 * dt);
  else if (st.keys.gas) d.v = clamp(d.v + dir * 5 * dt, -6, 8);
  else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), 5 * dt);
  bicycle(d, dt, 35);
  const box = carBox(d.px, d.py, d.h);
  if (PARKED.some(c => boxesTouch(box, carBox(c.x, c.y, 0)))) return moveResult(false, 'You touched a parked car. Go slower and turn the wheel a little later.');
  if (box.some(p => p[0] > 3.75)) return moveResult(false, 'You hit the kerb. Turn the wheel left a little earlier.');
  if (d.px < -6 || d.py > 17 || d.py < -9) return moveResult(false, 'You drove away from the parking space.');
  const inside = box.every(p => p[0] > BAY.x0 && p[0] < BAY.x1 + 0.1 && p[1] > BAY.y0 - 0.1 && p[1] < BAY.y1 + 0.1);
  const straight = Math.abs(d.h) < 0.14;
  d.step = inside ? 3 : d.h < -0.55 || (d.step === 2 && d.h < -0.05) ? 2 : d.rev || d.step === 1 ? 1 : 0;
  d.still = inside && straight && Math.abs(d.v) < 0.3 ? d.still + dt : 0;
  if (d.still > 0.6) moveResult(true, 'Straight, between the lines and close to the kerb.');
}
function onRing(x, y) {
  const r = Math.hypot(x, y);
  if (r < 6.6) return false;
  if (r < 17.6) return true;
  const w = r < 23 ? 4.2 + (23 - r) * 0.5 : 4.2;
  return Math.abs(x) < w || Math.abs(y) < w;
}
function updateRound(d, dt) {
  d.v = clamp(d.v + (st.brake ? -34 : st.keys.gas ? 9 : -2) * dt, 0, 32);
  bicycle(d, dt, 19);
  const cx = d.px + Math.sin(d.h) * 1.3, cy = d.py + Math.cos(d.h) * 1.3, r = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
  const box = carBox(d.px, d.py, d.h);
  for (const c of d.ring) {
    // cars in the roundabout brake for you if you are right in front of them
    const diff = ((a - c.a) % 6.283 + 6.283) % 6.283;
    const block = r < 18 && diff * c.r < 10 && Math.abs(r - c.r) < 3;
    c.cv = clamp((c.cv == null ? c.v : c.cv) + (block ? -40 : 10) * dt, 0, c.v);
    c.a = (c.a + c.cv / 3.6 / c.r * dt) % 6.283;
    if (boxesTouch(box, ringBox(c))) return moveResult(false, 'You touched another car.');
  }
  if (!onRing(cx, cy)) return moveResult(false, 'You left the road. Slow down and turn a little earlier.');
  if (!d.entered) {
    d.step = 0;
    if (r < 17.2) {
      d.entered = true; d.ang = a;
      const near = d.ring.some(c => { const back = ((a - c.a) % 6.283 + 6.283) % 6.283; return back < 0.75; });
      if (near) return moveResult(false, 'You drove in front of a car. Cars in the roundabout go first.');
    }
    if (Math.abs(cy) > 60 || d.h > 2 || d.h < -2) return moveResult(false, 'Drive into the roundabout.');
  } else {
    let da = a - d.ang; if (da > Math.PI) da -= 6.283; if (da < -Math.PI) da += 6.283;
    d.prog += da; d.ang = a;
    if (d.prog < -0.5) return moveResult(false, 'Wrong way. Turn right when you enter and go around.');
    d.step = d.prog < 1.7 ? 1 : d.blink === 'R' ? 3 : 2;
    if (r > 20.5) {
      if (cy > 0 && Math.abs(cx) < 7) return d.prog > 4 ? moveResult(false, 'You went around more than once. Leave at the second exit.') : d.blink === 'R' ? moveResult(true, 'You gave way, went around and signalled before you left.') : moveResult(false, 'You left without the right indicator.');
      return moveResult(false, 'That was the wrong exit. Take the second one, straight on.');
    }
  }
}
function ringBox(c) { return carBox(Math.cos(c.a) * c.r + Math.sin(c.a) * 1.3, Math.sin(c.a) * c.r - Math.cos(c.a) * 1.3, -c.a); }

// ------------------------------------------------------------------ drawing
function drawModeExtras(v) {   // ground things in the first-person view
  const cam = v.x;
  if (v.laneEnd) {
    for (let z = v.laneEnd - 120; z < v.laneEnd; z += 30) { const q = z - v.z; if (q > 1) poly([P(1.2, q + 6, 0, cam), P(0.4, q + 3, 0, cam), P(1.2, q, 0, cam), P(1.2, q + 2, 0, cam), P(2.6, q + 2, 0, cam), P(2.6, q + 4, 0, cam), P(1.2, q + 4, 0, cam)], '#fff'); }
    const e = v.laneEnd - v.z;
    if (e + 200 > 1) groundQuad(0.1, 3.6, Math.max(0.7, e), e + 200, cam, '#6b9354');
    if (e > 1) for (let i = 0; i < 4; i++) { const [a, b] = P(0.3 + i * 0.85, e, 1, cam), s = F / e; g.fillStyle = i % 2 ? '#fff' : '#e1251b'; g.fillRect(a, b, 0.85 * s, 0.5 * s); }
  }
  if (v.finish != null) {
    const e = v.finish - v.z;
    if (e > 1 && e < 300) {
      for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) groundQuad(-3.6 + i * 0.6, -3 + i * 0.6, e + k, e + k + 1, cam, (i + k) % 2 ? '#111' : '#fff');
      const s = F / e, [x0, y0] = P(-3.8, e, 5.2, cam), [x1] = P(3.8, e, 5.2, cam);
      g.fillStyle = '#111a2e'; g.fillRect(x0, y0, x1 - x0, 0.9 * s);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.max(6, 0.6 * s)}px sans-serif`; g.fillText('FINISH', (x0 + x1) / 2, y0 + 0.47 * s);
      g.fillStyle = '#8a9097'; g.fillRect(x0 - 0.1 * s, y0, 0.2 * s, 5.2 * s); g.fillRect(x1 - 0.1 * s, y0, 0.2 * s, 5.2 * s);
    }
  }
}
function drawCones(c, z, cam) {
  const s = F / z;
  for (const dx of [-0.6, 0, 0.6]) {
    const [x, y] = P(c.x + dx, z, 0, cam);
    g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(x - 0.22 * s, y); g.lineTo(x, y - 0.75 * s); g.lineTo(x + 0.22 * s, y); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - 0.12 * s, y - 0.4 * s, 0.24 * s, 0.12 * s);
  }
}
function drawSideCar(h, z, cam) {   // the car that pulls out, seen from its side
  const s = F / z, [x, y] = P(h.x, z, 0, cam);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2.1 * s, y - 0.08 * s, 4.2 * s, 0.16 * s);
  g.fillStyle = '#d4a017'; rr(x - 2.1 * s, y - 0.95 * s, 4.2 * s, 0.72 * s, 0.2 * s);
  g.fillStyle = '#b88910'; g.beginPath(); g.moveTo(x - 1.2 * s, y - 0.92 * s); g.lineTo(x - 0.7 * s, y - 1.45 * s); g.lineTo(x + 1 * s, y - 1.45 * s); g.lineTo(x + 1.6 * s, y - 0.92 * s); g.fill();
  g.fillStyle = '#2a3642'; g.fillRect(x - 0.65 * s, y - 1.36 * s, 0.75 * s, 0.4 * s); g.fillRect(x + 0.2 * s, y - 1.36 * s, 0.8 * s, 0.4 * s);
  g.fillStyle = '#fff3c4'; g.fillRect(x - 2.1 * s, y - 0.8 * s, 0.18 * s, 0.18 * s);
  for (const dx of [-1.3, 1.3]) { g.beginPath(); g.arc(x + dx * s, y - 0.32 * s, 0.32 * s, 0, 7); g.fillStyle = '#111'; g.fill(); g.beginPath(); g.arc(x + dx * s, y - 0.32 * s, 0.16 * s, 0, 7); g.fillStyle = '#8a9097'; g.fill(); }
}
function topCar(x, y, h, color, you, d) {
  g.save(); g.translate(x, y); g.rotate(h);   // metres, y down on screen
  g.fillStyle = 'rgba(0,0,0,.3)'; rr(-0.95, -3.45, 2.05, 4.5, 0.4);
  g.fillStyle = color; rr(-0.9, -3.5, 1.8, 4.4, 0.4);
  g.fillStyle = '#1d2733'; rr(-0.72, -2.35, 1.44, 0.75, 0.15); rr(-0.68, 0.0, 1.36, 0.5, 0.12);
  g.fillStyle = '#fff3c4'; g.fillRect(-0.8, -3.5, 0.4, 0.15); g.fillRect(0.4, -3.5, 0.4, 0.15);
  if (you) {
    g.fillStyle = st.brake ? '#ff2a1f' : '#8b1c15'; g.fillRect(-0.8, 0.77, 0.4, 0.13); g.fillRect(0.4, 0.77, 0.4, 0.13);
    if (d.blink && Math.floor(now() / 350) % 2 === 0) { const s = d.blink === 'L' ? -1 : 1; g.fillStyle = '#ffb020'; g.beginPath(); g.arc(s * 0.85, -3.3, 0.28, 0, 7); g.arc(s * 0.85, 0.7, 0.28, 0, 7); g.fill(); }
    g.fillStyle = '#111'; const a = clamp(st.wheel, -90, 90) / 90 * 0.6;
    for (const s of [-0.9, 0.9]) { g.save(); g.translate(s, -2.7); g.rotate(a); g.fillRect(-0.13, -0.35, 0.26, 0.7); g.restore(); }
  }
  g.restore();
}
function drawTopDown(d) {
  const park = d.move === 'park', S = park ? 27 : 14;
  g.fillStyle = park ? '#565b61' : '#6b9354'; g.fillRect(0, 0, W, H);
  g.save();
  if (park) { g.translate(W / 2 - 30, 330); g.scale(S, S); g.translate(0, 4); }
  else { g.translate(W / 2, 372); g.scale(S, S); g.rotate(-d.h); g.translate(-d.px, d.py); }
  if (park) {
    g.fillStyle = '#515459'; g.fillRect(-5.4, -30, 9.1, 60);
    g.fillStyle = '#b4b1a9'; g.fillRect(3.7, -30, 4, 60); g.fillRect(-9.4, -30, 4, 60);
    g.fillStyle = '#dcd9d0'; g.fillRect(3.7, -30, 0.2, 60); g.fillRect(-5.6, -30, 0.2, 60);
    g.fillStyle = '#6b9354'; g.fillRect(7.7, -30, 30, 60); g.fillRect(-39, -30, 29.6, 60);
    g.fillStyle = '#fff'; for (let y = -28; y < 28; y += 3) g.fillRect(-1.75, y, 0.12, 1.5);
    g.fillStyle = d.step === 3 ? 'rgba(47,191,104,.4)' : 'rgba(255,214,10,.22)'; g.fillRect(BAY.x0, -BAY.y1, BAY.x1 - BAY.x0, BAY.y1 - BAY.y0);
    g.strokeStyle = d.step === 3 ? '#4fe08f' : '#ffd60a'; g.lineWidth = 0.12; g.strokeRect(BAY.x0, -BAY.y1, BAY.x1 - BAY.x0, BAY.y1 - BAY.y0);
    PARKED.forEach(c => topCar(c.x, -c.y, 0, c.color));
  } else {
    g.fillStyle = '#515459';
    g.fillRect(-4, -90, 8, 180); g.fillRect(-90, -4, 180, 8);
    for (let q = 0; q < 4; q++) { g.save(); g.rotate(q * Math.PI / 2); g.beginPath(); g.moveTo(-7, -16.5); g.lineTo(-4, -23); g.lineTo(4, -23); g.lineTo(7, -16.5); g.fill(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 17.4, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 0.18; g.setLineDash([2, 2]); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#b4b1a9'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
    g.fillStyle = '#4c8a3f'; g.beginPath(); g.arc(0, 0, 6.3, 0, 7); g.fill();
    g.fillStyle = '#fff';
    for (let q = 0; q < 4; q++) { g.save(); g.rotate(q * Math.PI / 2); for (let y = 24; y < 88; y += 5) g.fillRect(-0.08, y, 0.16, 2.6); for (let x = 0.4; x < 4; x += 0.9) g.fillRect(x, 18.6, 0.55, 0.4); g.restore(); }
    // the way to go
    g.strokeStyle = 'rgba(92,196,255,.55)'; g.lineWidth = 0.7; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(2, 40); g.lineTo(2, 22); g.quadraticCurveTo(2.5, 17.5, 7, 12.7); g.arc(0, 0, 14.5, 1.066, -1.066, true); g.quadraticCurveTo(2.5, -17.5, 2, -22); g.lineTo(2, -34); g.stroke();
    g.beginPath(); g.moveTo(0.6, -33); g.lineTo(2, -36); g.lineTo(3.4, -33); g.fillStyle = 'rgba(92,196,255,.8)'; g.fill();
    d.ring.forEach(c => { topCar(Math.cos(c.a) * c.r + Math.sin(c.a) * 1.3, -(Math.sin(c.a) * c.r - Math.cos(c.a) * 1.3), -c.a, c.color); });
  }
  topCar(d.px, -d.py, d.h, '#e5e7ea', true, d);
  g.restore();
}
function drawCountdown(d) {
  const big = d.count > 0 ? String(Math.min(3, Math.ceil(d.count))) : d.raceT < 0.9 ? 'GO' : '';
  if (!big) return;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px sans-serif';
  g.lineWidth = 12; g.strokeStyle = 'rgba(10,14,20,.7)'; g.strokeText(big, W / 2, 270); g.fillStyle = big === 'GO' ? '#4fe08f' : '#fff'; g.fillText(big, W / 2, 270); g.restore();
}
function movePanel(d) {
  const m = MOVE_INFO[d.move];
  return `<div class="card glass move-card"><h2>${m.name}</h2>${m.steps.map((s, i) => `<div class="mv ${i < d.step ? 'done' : i === d.step ? 'now' : ''}"><span class="n">${i < d.step ? '&#10003;' : i + 1}</span><span>${s}</span></div>`).join('')}</div>`;
}
function modeLabel(d) {
  if (d.kind === 'race') return `<b>Race</b> &middot; <b>${ORD[racePos(d)]}</b> of ${d.rivals.length + 1} &middot; ${Math.max(0, Math.round((RACE_LEN - d.z) / 10) * 10)} m to go &middot; ${(d.raceT || 0).toFixed(1)} s`;
  return `<b>Practice: ${MOVE_INFO[d.move].name}</b>` + (d.move === 'hill' ? ' &middot; <span class="spot">Slope 12% &#9650;</span>' : '') + (d.move === 'park' ? ` &middot; Gear <b>${d.rev ? 'R' : 'D'}</b>` : '');
}

// ------------------------------------------------------------------ phone: add a route (R5)
const SPOT_KINDS = ['Roundabout', 'Hill start', 'Narrow street', 'Busy junction'];
function routeKm(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) * 0.6); return +(s * 0.07).toFixed(1); }
function newRouteReady(n) { return n.name.trim().length > 0 && n.pts.length >= 2; }
function newRouteHtml(n, backBtn) {
  let grid = '';
  for (let i = 1; i < 6; i++) grid += `<line x1="${i * 40}" y1="0" x2="${i * 40 - 20}" y2="140"/>`;
  for (let i = 1; i < 4; i++) grid += `<line x1="0" y1="${i * 36}" x2="230" y2="${i * 36 + 10}"/>`;
  const p = n.pts.map(([x, y]) => [x * 2.3, y * 1.4]);
  return `<div class="ph-head">${backBtn}</div><div class="ph-sub">Add a route</div>
    <input class="ph-input" id="ph-rname" maxlength="24" placeholder="Name, for example To school" value="${esc(n.name)}">
    <div class="ph-sec">Tap the streets you drive</div>
    <svg id="ph-rmap" data-ph="rmap" viewBox="0 0 230 140" preserveAspectRatio="none"><g stroke="#cfd8e2" stroke-width="7">${grid}</g>
      <polyline points="${p.map(q => q.join(',')).join(' ')}" fill="none" stroke="#1f6fd6" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      ${p.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="${i === 0 ? '#2fbf68' : i === p.length - 1 ? '#15191f' : i <= n.spots.length ? '#ff5a4f' : '#1f6fd6'}" stroke="#fff" stroke-width="2"/>`).join('')}</svg>
    <div class="ph-mapinfo"><span>${n.pts.length < 2 ? 'Start with 2 points or more' : routeKm(n.pts) + ' km'}</span><span class="ph-back" data-ph="rundo">${n.pts.length ? 'Undo' : ''}</span></div>
    <div class="ph-sec">Hard spots on the way</div>
    <div class="ph-chips">${SPOT_KINDS.map((s, i) => `<span class="${n.spots.includes(s) ? 'on' : ''}" data-ph="rspot:${i}">${s}</span>`).join('')}</div>
    <button class="ph-btn" id="ph-rsave" data-ph="rsave" ${newRouteReady(n) ? '' : 'disabled'}>Save route</button>`;
}
function saveNewRoute(n) {
  if (!newRouteReady(n)) return;
  const name = n.name.trim(), words = name.split(/\s+/), lines = ['', ''];
  words.forEach(w => { const i = lines[1] || (lines[0] && (lines[0] + ' ' + w).length > 11) ? 1 : 0; lines[i] = (lines[i] + ' ' + w).trim(); });
  const cut = s => s.length > 12 ? s.slice(0, 11) + '…' : s;
  // each hard spot sits on one point between start and end; extra points are added on the line if needed
  const path = n.pts.map(q => q.slice());
  while (path.length < n.spots.length + 2) { const a = path[path.length - 2], b = path[path.length - 1]; path.splice(path.length - 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
  ROUTES.push({ id: 'mine' + Math.round(now()), mine: true, short: lines.filter(Boolean).map(cut).join('\n'), name, km: routeKm(n.pts), note: 'You added this route', path, spots: n.spots.map((label, i) => ({ p: i + 1, label })) });
  log('route_added', name);
}
