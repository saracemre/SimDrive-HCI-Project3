'use strict';
/*
  SimDrive prototype - BLG 551E Group Project Part 3 (Garage Drivers)

  One page shows the windshield, the car controls, the centre touchscreen and the
  driver's phone. Keys stand in for the real car controls (list under the phone).
  Press ` (backtick) to open the test panel we use during usability tests.

  Supported end to end (vertical): T1 start/drive/exit, T2 test route at night in
  the rain, T3 review and replay the worst mistake, T4 invite instructor + hazard.

  New in Part 3 (redesign after the Part 2 usability test):
   - exit coach when the brake is held during a drive, "Exit sim" in the pause menu,
     shorter exit (1.5 s hold, real mode 0.5 s later)                      (issue 1)
   - the right indicator confirms the choice on the conditions screen      (issue 2)
   - "Watch in car" on the phone's Last drive                              (issue 3)
   - lesson screen starts with the phone step; the brake opens the invite  (issue 4)
   - soft "ease off" cue between 51 and 53 km/h                            (issue 5)
  New functions for the demo: practise this spot, comfort settings, and on the
  instructor's phone Draw, Talk and Restart from this spot.
*/

// ------------------------------------------------------------------ helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => performance.now();
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g2 = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const b2 = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) + (r << 16) + (g2 << 8) + b2).toString(16).slice(1);
}

// ------------------------------------------------------------------ icons
const ICON = {
  stop: '<svg viewBox="0 0 24 24"><rect x="7.5" y="2" width="9" height="20" rx="3"/><circle cx="12" cy="7" r="2" class="f"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="17" r="2"/></svg>',
  mirror: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="9" rx="4"/><path d="M12 15v4"/><path d="M7 10h4"/></svg>',
  signal: '<svg viewBox="0 0 24 24"><path d="M10 5l-7 7 7 7"/><path d="M3 12h18"/></svg>',
  speed: '<svg viewBox="0 0 24 24"><path d="M3.5 17a8.5 8.5 0 1 1 17 0"/><path d="M12 17l4.5-6"/></svg>',
  hazard: '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.4"/></svg>',
  close: '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="7" rx="2"/><path d="M7 11l2-4h6l2 4"/><path d="M12 2v4M9 4l3 2 3-2"/></svg>',
  road: '<svg viewBox="0 0 24 24"><path d="M7 21L10 3M17 21L14 3M12 7v2M12 13v2M12 19v2"/></svg>',
  cone: '<svg viewBox="0 0 24 24"><path d="M9 3h6l4 16H5z"/><path d="M7.5 9h9M6.5 14h11"/><path d="M3 21h18"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>',
  route: '<svg viewBox="0 0 24 24"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10.5 18.5h3"/></svg>',
  exit: '<svg viewBox="0 0 24 24"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" class="f"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
};
const ico = name => `<span class="ico">${ICON[name] || ''}</span>`;

// ------------------------------------------------------------------ data
const TIMES = ['Morning', 'Noon', 'Evening', 'Night'];
const WEATHERS = ['Clear', 'Cloudy', 'Rain', 'Fog'];
const TRAFFIC = ['Low', 'Medium', 'High'];
const DEFAULT_COND = [1, 0, 1]; // Noon, Clear, Medium

const ROUTES = [
  { id: 'test', short: 'City test\nroute', name: 'City test route', km: 6.2, note: "Your city's driving test route",
    path: [[8, 82], [22, 82], [30, 62], [46, 58], [54, 40], [70, 36], [78, 20], [94, 18]],
    spots: [{ p: 2, label: 'Roundabout' }, { p: 4, label: 'Hill start' }, { p: 6, label: 'Narrow street' }] },
  { id: 'commute', short: 'My\ncommute', name: 'My commute', km: 11.4, note: 'Home to work, you drove it 9 times',
    path: [[6, 28], [24, 34], [36, 54], [58, 58], [72, 74], [94, 78]],
    spots: [{ p: 3, label: 'Highway ramp' }] },
  { id: 'bridge', short: 'Bridge\njunction', name: 'Bridge junction', km: 2.1, note: 'Short loop around the bridge',
    path: [[10, 72], [30, 72], [44, 46], [64, 46], [80, 26], [92, 26]],
    spots: [{ p: 2, label: 'Busy junction' }, { p: 4, label: 'You braked hard here' }] },
];

const HOME = [
  { id: 'free', label: 'Free\ndrive', cap: 'Drive anywhere in the city. No plan, no score.' },
  { id: 'moves', label: 'Practice\na move', cap: 'Parallel parking, hill start, roundabout, merging' },
  { id: 'routes', label: 'My\nroutes', cap: 'Your test route and the streets you really drive' },
  { id: 'lesson', label: 'Lesson', cap: 'Drive while your instructor watches from their phone' },
  { id: 'race', label: 'Race', cap: 'Race your friends, each in their own car' },
  { id: 'review', label: 'Last\ndrive', cap: 'See your mistakes and watch them again' },
];
const MOVES = [
  { id: 'park', label: 'Parallel\nparking', cap: 'Park between two cars on the right' },
  { id: 'hill', label: 'Hill\nstart', cap: 'Start on a steep street without rolling back' },
  { id: 'round', label: 'Round-\nabout', cap: 'Enter, signal and leave a two-lane roundabout' },
  { id: 'merge', label: 'Highway\nmerge', cap: 'Join fast traffic from a ramp' },
];
const PAUSE = [
  { id: 'resume', label: 'Resume', cap: 'Continue from here' },
  { id: 'restart', label: 'Restart', cap: 'Start this drive again from the beginning' },
  { id: 'comfort', label: 'Comfort', cap: 'Smaller view or softer picture if you start to feel sick' },
  { id: 'end', label: 'End\ndrive', cap: 'Finish and see your mistakes' },
  { id: 'exit', label: 'Exit\nsim', cap: 'Leave simulation mode. The car goes back to real mode.' },
];
const REPLAY_OPTS = [
  { id: 'again', label: 'Watch\nagain', cap: 'Play this moment again' },
  { id: 'practice', label: 'Practice\nthis spot', cap: 'Drive this exact spot again' },
  { id: 'back', label: 'Back to\nlist', cap: 'Back to all mistakes' },
];
const SPOT_OPTS = [
  { id: 'again', label: 'Try\nagain', cap: 'Drive the same spot once more' },
  { id: 'list', label: 'Back to\nmistakes', cap: 'Pick another mistake from your drive' },
  { id: 'home', label: 'Home', cap: 'Back to the home screen' },
];
const COMFORT_OPTS = [
  { id: 'normal', label: 'Normal', cap: 'Full view, sharp picture', fov: false, soft: false },
  { id: 'fov', label: 'Smaller\nview', cap: 'Darker edges, so less moves at the side of your eyes', fov: true, soft: false },
  { id: 'soft', label: 'Softer\npicture', cap: 'Less contrast and a softer image', fov: false, soft: true },
  { id: 'both', label: 'Both', cap: 'Smaller view and softer picture', fov: true, soft: true },
];
// what "doing it right" means when you practise one spot again
const SPOT_GOAL = {
  stop: 'Stop before the white line when the light turns red.',
  mirror: 'Overtake the slow car: mirror, indicator, then move over.',
  signal: 'Overtake the slow car: mirror, indicator, then move over.',
  speed: 'Drive for 15 seconds without going over 50.',
  hazard: 'Brake and stop when the cyclist pulls out.',
  close: 'Follow the car ahead for 20 seconds with a safe gap.',
  road: 'Drive for 20 seconds inside your lane.',
};
const TALK = ['Check your mirror.', 'Slow down a little.', 'Good, keep going like this.', 'Indicate before you move over.'];
const EXIT_HOLD = 1500;   // ms the brake or EXIT must be held (was 2000 in Part 2)
const EXIT_FADE = 500;    // ms until the car is back in real mode (was 1000)

const MI = { // mistake info: dial title, severity (3 serious, 2 medium, 1 minor), cue text while driving
  hazard: { title: 'Late\nreaction', sev: 3, icon: 'hazard', cue: 'Brake as soon as you see a hazard' },
  stop: { title: 'Stop\nline', sev: 3, icon: 'stop', cue: 'Red light. Stop before the white line.' },
  mirror: { title: 'Mirror', sev: 2, icon: 'mirror', cue: 'Check your mirror before changing lanes' },
  close: { title: 'Too\nclose', sev: 2, icon: 'close', cue: 'Leave more space to the car ahead' },
  road: { title: 'Road\nedge', sev: 2, icon: 'road', cue: 'Stay inside your lane' },
  signal: { title: 'Signal', sev: 1, icon: 'signal', cue: 'Use the indicator before changing lanes' },
  speed: { title: 'Too\nfast', sev: 1, icon: 'speed', cue: 'Slow down. The limit is 50.' },
};
const SEV = { 3: 'Serious', 2: 'Medium', 1: 'Minor' };
const COOLDOWN = { speed: 15, road: 6, close: 10, mirror: 0, signal: 0, stop: 0, hazard: 0 };

// the drive used for T3 ("you drove the test route earlier today")
const CANNED = {
  id: 'canned', when: 'Today, 17:40', route: 'City test route', length: '12:30', cond: 'Evening, clear',
  mistakes: [
    { type: 'speed', at: 65, text: 'You drove 62 km/h where the limit is 50.' },
    { type: 'mirror', at: 134, text: 'You changed lanes without checking the mirror.' },
    { type: 'signal', at: 220, text: 'You changed lanes without using the indicator.' },
    { type: 'stop', at: 352, text: 'You drove past the stop line when the light was red.' },
  ],
};

const PEOPLE = [
  { id: 'demir', name: 'Mr. Demir', role: 'Instructor', color: '#7a5cff' },
  { id: 'mom', name: 'Mom', role: 'Parent', color: '#e0703a' },
  { id: 'can', name: 'Can', role: 'Friend', color: '#2f9bd6' },
];
const CAR_COLORS = ['#c0392b', '#2c6fbb', '#e5e7ea', '#2d3436', '#8e44ad', '#16a085', '#d4a017', '#7f8c8d'];

// ------------------------------------------------------------------ state
const MENU = new Set(['S1', 'S2', 'S3R', 'S3M', 'S4', 'LESSON', 'S6', 'S7', 'S7B', 'SPOT', 'COMFORT', 'RACE', 'RESULT']);

const st = {
  screen: 'REAL', sim: false, handbrake: true, gear: 'P',
  wheel: 0, drag: null,
  keys: { left: false, right: false, gas: false },
  brake: false, brakeHold: null, exitTouch: null,
  scenario: null, from4: 'S2', cond: { dial: 0, vals: DEFAULT_COND.slice() },
  drive: null, lastSession: CANNED, reviewSession: null, reviewList: [], replay: null,
  instr: { invited: false, joined: false, joinAt: 0, who: null },
  phone: { role: 'driver', screen: 'P1', sel: null, q: '', sheet: null, saveDrives: true, share: 1, hideInstr: false },
  dialOpts: null, lastAim: -1, condAim: -1,
  toastUntil: 0, cueUntil: 0, msgUntil: 0, bannerUntil: 0, mirrorUntil: 0, flashStalk: {},
  s8: null, frozen: false, fadeIn: 0,
  // Part 3
  driveHold: null, coachUntil: 0, pendingReplay: null, spot: null,
  comfort: { fov: false, soft: false }, comfortBefore: null,
  ink: { on: false, strokes: [], cur: null }, deleted: false,
  result: null, moveScore: {}, history: [],
};

function resetWorld(screen = 'REAL') {
  st.sim = screen !== 'REAL' && screen !== 'S1';
  st.screen = screen; st.handbrake = true; st.gear = 'P'; st.wheel = 0; st.drag = null;
  st.keys = { left: false, right: false, gas: false }; st.brake = false; st.brakeHold = null; st.exitTouch = null;
  st.scenario = null; st.cond = { dial: 0, vals: DEFAULT_COND.slice() }; st.drive = null; st.replay = null;
  st.lastSession = CANNED; st.reviewSession = null; st.reviewList = [];
  st.instr = { invited: false, joined: false, joinAt: 0, who: null };
  const hide = st.phone.hideInstr;
  st.phone = { role: 'driver', screen: 'P1', sel: null, q: '', sheet: null, saveDrives: true, share: 1, hideInstr: hide };
  st.toastUntil = st.cueUntil = st.msgUntil = st.bannerUntil = 0; st.s8 = null;
  st.driveHold = null; st.coachUntil = 0; st.pendingReplay = null; st.spot = null;
  st.comfort = { fov: false, soft: false }; st.comfortBefore = null;
  st.ink = { on: false, strokes: [], cur: null }; st.deleted = false;
  st.result = null; st.moveScore = {}; st.history = [];
  $('#coach').style.display = 'none';
  $('#toast').style.display = 'none'; $('#cue').style.display = 'none'; $('#instr-msg').style.display = 'none';
  $('#hazard-banner').className = '';
  renderScreen(); renderPhone();
}

// ------------------------------------------------------------------ logging + test panel data
const T = {
  cur: null,
  results: JSON.parse(localStorage.getItem('simdrive_results') || '[]'),
  events: JSON.parse(localStorage.getItem('simdrive_events') || '[]'),
};
function log(type, data) {
  const c = T.cur;
  if (!c || !c.running) return;
  const t = Math.round(now() - c.start);
  if (type === 'back') c.m.backs++;
  if (type === 'undev') c.m.undev++;
  T.events.push({ pid: c.pid, session: c.type, task: c.id, t_ms: t, screen: st.screen, event: type, data: data === undefined ? '' : JSON.stringify(data) });
  if (T.events.length % 20 === 0) saveT();
}
function saveT() {
  localStorage.setItem('simdrive_results', JSON.stringify(T.results));
  localStorage.setItem('simdrive_events', JSON.stringify(T.events));
}

// ------------------------------------------------------------------ input
const KEYMAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', ' ': 'brake',
  q: 'indL', Q: 'indL', e: 'indR', E: 'indR', h: 'hazard', H: 'hazard', m: 'mirror', M: 'mirror',
  b: 'handbrake', B: 'handbrake', g: 'gear', G: 'gear',
};
const HELD = new Set(['left', 'right', 'gas', 'brake']);

document.addEventListener('keydown', e => {
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  if (e.key === '`') { toggleTest(); e.preventDefault(); return; }
  const a = KEYMAP[e.key];
  if (!a) return;
  e.preventDefault();
  if (e.repeat && !HELD.has(a)) return;
  press(a, true);
});
document.addEventListener('keyup', e => {
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  const a = KEYMAP[e.key];
  if (!a) return;
  e.preventDefault();
  press(a, false);
});
window.addEventListener('blur', () => { st.keys = { left: false, right: false, gas: false }; if (st.brake) brakeUp(); });
document.addEventListener('mouseup', () => { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); });

function press(a, down) {
  switch (a) {
    case 'left': case 'right': case 'gas':
      if (down && !st.keys[a] && a !== 'gas') log('wheel_' + a);
      st.keys[a] = down; break;
    case 'brake': down ? brakeDown() : brakeUp(); break;
    case 'indL': if (down) indicator('L'); break;
    case 'indR': if (down) indicator('R'); break;
    case 'hazard': if (down) hazardButton(); break;
    case 'mirror': if (down) lookMirror(); break;
    case 'handbrake': if (down) handbrake(); break;
    case 'gear': if (down) gearLever(); break;
  }
}

// dashboard controls with the mouse
$$('#dash [data-act]').forEach(el => {
  const a = el.dataset.act;
  if (HELD.has(a)) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); press(a, true); });
    el.addEventListener('pointerup', () => press(a, false));
    el.addEventListener('pointercancel', () => press(a, false));
  } else {
    el.addEventListener('click', () => press(a, true));
  }
});

// steering wheel drag
(function wheelDrag() {
  const w = $('#wheel');
  const ang = e => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  w.addEventListener('pointerdown', e => { w.setPointerCapture(e.pointerId); st.drag = { last: ang(e) }; log('wheel_drag'); });
  w.addEventListener('pointermove', e => {
    if (!st.drag) return;
    const a = ang(e); let d = a - st.drag.last;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    st.drag.last = a; st.wheel = clamp(st.wheel + d, -135, 135);
  });
  const end = () => { st.drag = null; };
  w.addEventListener('pointerup', end); w.addEventListener('pointercancel', end);
})();

// ------------------------------------------------------------------ brake (choose / hold to exit / drive)
function brakeDown() {
  if (st.brake) return;
  st.brake = true;
  log('brake_down');
  if (MENU.has(st.screen)) {
    st.brakeHold = { start: now(), fired: false, screen: st.screen };
  }
  if (st.screen === 'S5' && st.drive) {
    const h = st.drive.hazard;
    if (h && !h.reactAt && !h.done) { h.reactAt = st.drive.t; log('hazard_react', { rt: +(h.reactAt - h.shownAt).toFixed(2) }); }
    st.driveHold = { start: now() };   // Part 3, issue 1: watch for "holding the brake to leave"
  }
}
function brakeUp() {
  if (!st.brake) return;
  st.brake = false;
  st.driveHold = null;
  if (st.coachUntil) st.coachUntil = Math.min(st.coachUntil, now() + 2500);
  const h = st.brakeHold; st.brakeHold = null; hideRing();
  if (h && !h.fired && h.screen === st.screen) {
    const held = now() - h.start;
    if (held < 700) choose();
    else toast('To exit, keep holding the brake until the ring is full.', 2400);
  }
}

// Part 3, issue 1: in Part 2 holding the brake during a drive did nothing and said nothing.
// The brake still cannot leave while driving (people hold it at every red light), but now
// the car tells you how to leave. The first time in a drive it shows a card and makes the
// hazard button and the EXIT button glow; after that only the exit hint in the help bar glows.
function showExitCoach() {
  const d = st.drive;
  log('exit_coach', { first: !d.coached });
  taskHook('exit_try');
  if (!d.coached) {
    d.coached = true;
    const el = $('#coach');
    el.innerHTML = `<div class="ch-head">${ico('exit')}<b>Want to leave simulation mode?</b></div>
      <div class="ch-row"><span class="n">1</span><span>Press the <b>hazard button</b> to pause, then hold the brake</span></div>
      <div class="ch-or">or</div>
      <div class="ch-row"><span class="n red">!</span><span>Hold the red <b>EXIT SIM</b> button on the centre screen</span></div>
      <div class="ch-foot">The brake alone does not leave while you drive, so you can wait at red lights.</div>`;
    el.style.display = 'block';
    st.coachUntil = now() + 6500;
    glow(['#hazard-btn', '#exit-btn'], 4000);
  } else {
    glow(['#helpbar .exit'], 2500);
  }
}
function glow(sels, ms) {
  sels.forEach(s => { const el = $(s); if (!el) return; el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow'); });
  setTimeout(() => sels.forEach(s => { const el = $(s); if (el) el.classList.remove('glow'); }), ms);
}

// ------------------------------------------------------------------ dial maths
function aimIndex(n) {
  const a = clamp(st.wheel, -90, 90);
  return clamp(Math.floor((a + 90) / 180 * n), 0, n - 1);
}

// ------------------------------------------------------------------ navigation
function go(screen) {
  const prev = st.screen;
  st.screen = screen; st.brakeHold = null; hideRing();
  log('screen', { from: prev, to: screen });
  renderScreen();
  taskHook('screen', screen);
}

function choose() {
  const s = st.screen;
  log('choose', { screen: s, aim: st.dialOpts ? aimIndex(st.dialOpts.length) : null });
  if (s === 'S1') {
    if (st.gear === 'P' && st.handbrake) startSim();
    else toast(st.gear !== 'P' ? 'Put the gear lever in P first.' : 'Pull up the handbrake first.', 2600);
    return;
  }
  if (s === 'S2') {
    const o = HOME[aimIndex(HOME.length)];
    if (o.id === 'free') { st.scenario = { kind: 'free' }; st.from4 = 'S2'; goS4(); }
    else if (o.id === 'moves') go('S3M');
    else if (o.id === 'routes') go('S3R');
    else if (o.id === 'lesson') go('LESSON');
    else if (o.id === 'race') go('RACE');
    else if (o.id === 'review') openReview(st.lastSession);
    return;
  }
  if (s === 'S3R') { st.scenario = { kind: 'route', route: ROUTES[aimIndex(ROUTES.length)] }; st.from4 = 'S3R'; goS4(); return; }
  if (s === 'S3M') { startMove(MOVES[aimIndex(MOVES.length)].id); return; }
  if (s === 'RACE') { startRace(RACE_OPTS[aimIndex(RACE_OPTS.length)].ids); return; }
  if (s === 'RESULT') { st.result.opts[aimIndex(st.result.opts.length)].act(); return; }
  if (s === 'S4') {
    if (st.cond.dial < 3) confirmCond('brake');
    else startDrive();
    return;
  }
  if (s === 'LESSON') {
    if (st.instr.joined) { st.scenario = { kind: 'lesson' }; startDrive(); }
    else if (st.instr.invited) toast('Waiting for ' + st.instr.who.name + ' to join.', 2600);
    else openInviteOnPhone();
    return;
  }
  if (s === 'S6') {
    const o = PAUSE[aimIndex(PAUSE.length)];
    if (o.id === 'resume') resumeDrive();
    else if (o.id === 'restart') restartDrive();
    else if (o.id === 'comfort') { st.comfortBefore = Object.assign({}, st.comfort); go('COMFORT'); }
    else if (o.id === 'exit') startExit('pause_menu');
    else endDrive();
    return;
  }
  if (s === 'COMFORT') {
    const o = COMFORT_OPTS[aimIndex(COMFORT_OPTS.length)];
    setComfort(o.fov, o.soft); st.comfortBefore = null;
    log('comfort', o.id);
    go('S6');
    toast(ico('check') + 'Comfort: ' + esc(o.label.replace('\n', ' ').toLowerCase()) + '.<br><span style="font-weight:400;font-size:15px;color:#c9d1da">You can change it any time in the pause menu or on your phone.</span>', 2600, 'good', true);
    return;
  }
  if (s === 'SPOT') {
    const o = SPOT_OPTS[aimIndex(SPOT_OPTS.length)];
    if (o.id === 'again') startSpot(st.spot.m);
    else if (o.id === 'list') go('S7');
    else go('S2');
    return;
  }
  if (s === 'S7') {
    const i = aimIndex(st.reviewList.length + 1);
    if (i >= st.reviewList.length) go('S2');
    else openReplay(st.reviewList[i]);
    return;
  }
  if (s === 'S7B') {
    const o = REPLAY_OPTS[aimIndex(REPLAY_OPTS.length)];
    if (o.id === 'again') { st.replay.start = now(); log('replay_again'); }
    else if (o.id === 'practice') startSpot(st.replay.m);
    else go('S7');
  }
}

// Part 3, issue 2: the right indicator now confirms the option under the needle and moves
// on, exactly like the brake. In Part 2 it skipped to the next dial and kept the old value.
function confirmCond(how) {
  const c = st.cond;
  if (c.dial >= 3) return;
  const i = c.dial;
  c.vals[i] = aimIndex(condOptions(i).length);
  log('cond_set', { dial: i, val: c.vals[i], how });
  c.dial++; c.justSaved = { dial: i, until: now() + 900 };
  renderScreen();
}

// Part 3, issue 4: pressing the brake on the lesson screen before anyone is invited used to
// show "Nobody has joined yet". Now the car opens the invite screen on the phone for you.
function openInviteOnPhone() {
  const ph = st.phone;
  ph.role = 'driver'; ph.screen = 'P2'; ph.sheet = null; ph.q = ''; ph.fromCar = true;
  log('invite_opened_from_car');
  renderPhone(); phoneOpen(true);
  glow(['#phone'], 3200);
  toast(ico('phone') + 'We opened the invite on your phone.<br><span style="font-weight:400;font-size:15px;color:#c9d1da">Pick your instructor there and tap Send invite.</span>', 3600, 'good', true);
}

function back() {
  const s = st.screen;
  log('back', { screen: s });
  if (s === 'S1') go('REAL');
  else if (s === 'S2') toast('This is the home screen. To leave simulation mode, hold the brake for 1.5 seconds.', 3000);
  else if (s === 'S3R' || s === 'S3M' || s === 'LESSON' || s === 'S7' || s === 'RACE' || s === 'RESULT') go('S2');
  else if (s === 'S4') { if (st.cond.dial > 0) { st.cond.dial--; renderScreen(); } else go(st.from4); }
  else if (s === 'S6') resumeDrive();
  else if (s === 'S7B' || s === 'SPOT') go('S7');
  else if (s === 'COMFORT') { if (st.comfortBefore) setComfort(st.comfortBefore.fov, st.comfortBefore.soft); st.comfortBefore = null; go('S6'); }
}
function next() {
  if (st.screen !== 'S4') return;
  log('next_dial');
  if (st.cond.dial < 3) confirmCond('right_indicator');
  else toast('Press the brake to start the drive.', 2000);
}

function indicator(dir) {
  st.flashStalk[dir] = now() + 250;
  log('indicator', dir);
  if (st.screen === 'S5' && st.drive) {
    const d = st.drive;
    d.blink = d.blink === dir ? null : dir;
    if (d.blink) { d.blinkAt[dir] = d.t; d.blinkOffAt = 0; }
    return;
  }
  if (!MENU.has(st.screen)) return;
  if (dir === 'L') back(); else next();
}
function hazardButton() {
  log('hazard_button');
  if (st.screen === 'S5') { taskHook('exit_try'); pauseDrive('driver'); }
  else if (st.screen === 'S6') resumeDrive();
  else if (st.sim) toast('The hazard button pauses a drive.', 2200);
}
function lookMirror() {
  st.mirrorUntil = now() + 1100;
  if (st.drive && st.screen === 'S5') {
    const d = st.drive;
    d.lastMirror = d.t;
    if (d.move === 'merge') cue('mirror', mergeCar(d, 13) ? 'A car is beside you on the left. Wait.' : 'The left lane is clear.', false);
  }
  log('mirror');
}
function handbrake() {
  if (st.sim) { toast('The handbrake stays on in simulation mode. The real car is locked.', 2800); return; }
  st.handbrake = !st.handbrake; log('handbrake', st.handbrake);
  if (st.screen === 'S1') renderScreen();
}
function gearLever() {
  if (st.screen === 'S5' && st.drive && st.drive.move === 'park') {   // parking is the one place that needs reverse
    if (Math.abs(st.drive.v) > 1) toast('Stop first, then change gear.', 1800);
    else { st.drive.rev = !st.drive.rev; log('gear_virtual', st.drive.rev ? 'R' : 'D'); }
    return;
  }
  if (st.sim) { toast('In simulation the virtual car is automatic. The real car stays in P.', 2800); return; }
  st.gear = st.gear === 'P' ? 'D' : 'P'; log('gear', st.gear);
  if (st.screen === 'S1') renderScreen();
}

function normalApp(what) {
  log('normal_app', what);
  toast(esc(what) + ' is one of the car&rsquo;s own apps.<br><span style="font-weight:400;font-size:15px;color:#c9d1da">SimDrive does not change it. Tap <b>Simulation mode</b> to start.</span>', 2600, '', true);
}

// ------------------------------------------------------------------ sim on/off
function openStartCheck() { log('touch_sim_mode'); go('S1'); }
function startSim() {
  st.sim = true; st.fadeIn = now();
  log('sim_on');
  taskHook('sim_on');
  go('S2');
  if (st.pendingReplay) {   // a replay sent from the phone while the car was in real mode
    const m = st.pendingReplay; st.pendingReplay = null;
    setTimeout(() => { if (st.screen === 'S2') playOnWindshield(m); }, 700);
  }
}
function startExit(method) {
  log('exit_start', method);
  if (!st.sim) { go('REAL'); return; }
  if (st.drive && st.drive.t > 5 && realDrive(st.drive)) keepSession(sessionFrom(st.drive));
  st.s8 = { start: now(), method, off: false };
  go('S8');
}
function updateExit(t) {
  const e = t - st.s8.start;
  if (e >= EXIT_FADE && !st.s8.off) {
    st.s8.off = true; st.sim = false; st.drive = null;
    log('sim_off'); taskHook('sim_off');
    renderScreen();
  }
  if (e >= EXIT_FADE + 1800) { st.s8 = null; go('REAL'); }
}

// ------------------------------------------------------------------ conditions (S4)
function goS4() { st.cond = { dial: 0, vals: DEFAULT_COND.slice() }; go('S4'); }
function condOptions(i) { return [TIMES, WEATHERS, TRAFFIC][i]; }
function condPreview() {
  const c = st.cond, v = c.vals.slice();
  if (st.screen === 'S4' && c.dial < 3) v[c.dial] = aimIndex(condOptions(c.dial).length);
  return v;
}

// ------------------------------------------------------------------ driving
function newDrive(o) {
  const seed = (o.route ? o.route.id.length * 13 : 7) + o.traffic * 31;
  const d = {
    opts: o, kind: o.kind, route: o.route || null, time: o.time, weather: o.weather, traffic: o.traffic, lesson: !!o.lesson,
    z: 0, x: 1.75, v: 0, t: 0, moving: 0, mistakes: [], lastMirror: -99, blink: null, blinkAt: { L: -99, R: -99 }, blinkOffAt: 0,
    lane: 'R', over: 0, maxOver: 0, last: {}, cars: [], lights: [], hazard: null, hazardIn: o.lesson ? 12 : null,
    spotsShown: {}, snaps: [], snapAt: 0, coached: false,
    spotType: o.spot || null, spotClean: 0, spotDone: false, limit: 50, move: o.move || null,
  };
  if (o.kind === 'move' || o.kind === 'race') return setupMode(d);
  if (o.spot) { setupSpotDrive(d, o.spot); return d; }
  const n = [3, 6, 10][o.traffic];
  for (let i = 0; i < n; i++) {
    const r1 = hash(seed + i * 3.1), r2 = hash(seed + i * 7.7), r3 = hash(seed + i * 11.3);
    let lane = r1 < 0.5 ? -1.75 : 1.75;
    if (o.lesson) lane = -1.75;               // keep our lane clear in lessons so the hazard is visible
    if (i === 0 && !o.lesson) lane = 1.75;    // one car ahead of us, so there is a reason to overtake
    const v0 = 36 + r2 * 9;
    d.cars.push({ z: 75 + i * (700 / n) + r3 * 40, x: lane, v: v0, v0, color: CAR_COLORS[i % CAR_COLORS.length] });
  }
  for (let z = 330; z < 8000; z += 470) d.lights.push({ z, state: 'green', t: 0, armed: true, stopT: 0 });
  return d;
}

// ---- Part 3: practise one spot again (from the replay). A short drive that rebuilds
// the situation of the mistake and ends as soon as you get it right or make it again.
function setupSpotDrive(d, type) {
  d.z = 0; d.v = 30; d.x = 1.75;
  if (type === 'stop') {
    d.lights.push({ z: 120, state: 'green', t: 0, armed: true, stopT: 0, spot: true });
  } else if (type === 'mirror' || type === 'signal') {
    d.cars.push({ z: 34, x: 1.75, v: 24, v0: 24, color: '#2c6fbb' });          // slow car ahead: overtake it
    d.cars.push({ z: -18, x: -1.75, v: 46, v0: 46, color: '#c0392b' });        // and one coming up in the left lane
  } else if (type === 'hazard') {
    d.hazardIn = 4;
  } else if (type === 'close') {
    d.cars.push({ z: 26, x: 1.75, v: 32, v0: 32, color: '#16a085' });
  }
  for (let z = 700; z < 8000; z += 470) d.lights.push({ z, state: 'green', t: 0, armed: false, stopT: 0 });
}
function startSpot(m) {
  const prev = st.spot && st.spot.m === m ? st.spot : { tries: 0, wins: 0 };
  st.spot = { m, tries: prev.tries, wins: prev.wins, ok: null };
  st.scenario = { kind: 'spot', route: ROUTES[0] };
  st.drive = newDrive({ kind: 'spot', route: ROUTES[0], time: 2, weather: 0, traffic: 0, spot: m.type });
  log('spot_start', m.type);
  go('S5');
  cue(m.type, 'Practice: ' + SPOT_GOAL[m.type], false);
  st.cueUntil = now() + 4500;
}
function spotResult(ok) {
  const d = st.drive;
  if (!d || d.spotDone) return;
  d.spotDone = true;
  st.spot.tries++; if (ok) st.spot.wins++;
  st.spot.ok = ok;
  log('spot_result', { type: d.spotType, ok });
  setTimeout(() => { if (st.drive === d) { st.drive = null; go('SPOT'); } }, ok ? 900 : 1600);
}

function startDrive() {
  const sc = st.scenario;
  const c = sc.kind === 'lesson' ? [1, 0, 0] : st.cond.vals.slice();
  st.drive = newDrive({ kind: sc.kind, route: sc.route, time: c[0], weather: c[1], traffic: c[2], lesson: sc.kind === 'lesson' });
  log('drive_start', { kind: sc.kind, route: sc.route ? sc.route.id : '', time: TIMES[c[0]], weather: WEATHERS[c[1]], traffic: TRAFFIC[c[2]] });
  go('S5');
  if (st.drive.lesson) instrSay('Hi Deniz. Drive normally, I am watching.', 4200);
  taskHook('drive_start', st.drive);
}
function pauseDrive(by) {
  if (!st.drive) return;
  log('pause', by);
  go('S6');
  if (by === 'instructor') toast(esc(instrName()) + ' paused the drive.', 2600);
}
function resumeDrive() { log('resume'); go('S5'); }
function restartDrive() {
  log('restart');
  if (st.drive.kind === 'spot') { startSpot(st.spot.m); return; }
  st.drive = newDrive(st.drive.opts); go('S5');
}
function endDrive() {
  log('end_drive');
  if (st.drive.kind === 'spot') { st.drive = null; go('S7'); return; }
  if (st.drive.kind === 'move') { st.drive = null; go('S3M'); return; }
  if (st.drive.kind === 'race') { st.drive = null; go('S2'); return; }
  const sess = sessionFrom(st.drive);
  keepSession(sess); st.drive = null;
  openReview(sess);
}
// moves, races and practised spots have their own result; they do not replace the last drive
function realDrive(d) { return !['move', 'race', 'spot'].includes(d.kind); }
function keepSession(sess) { st.lastSession = sess; st.history.push(sess); }
function sessionFrom(d) {
  return {
    id: 'live' + Math.round(now()), when: 'Just now',
    route: d.route ? d.route.name : (d.lesson ? 'Lesson with ' + instrName() : 'Free drive'),
    length: fmt(d.t), cond: TIMES[d.time] + ', ' + WEATHERS[d.weather].toLowerCase(),
    mistakes: d.mistakes.map(m => ({ type: m.type, at: m.at, text: m.text, kind: m.kind })),
  };
}

function addMistake(type, text, kind) {
  const d = st.drive;
  const cd = COOLDOWN[type] || 0;
  if (cd && d.last[type] != null && d.t - d.last[type] < cd) return;
  d.last[type] = d.t;
  d.mistakes.push({ type, at: d.t, text, kind });
  cue(type, MI[type].cue, MI[type].sev >= 3);
  log('mistake', type);
  if (d.kind === 'spot' && (type === d.spotType || (d.spotType === 'mirror' && type === 'signal') || (d.spotType === 'signal' && type === 'mirror'))) spotResult(false);
}
function cue(type, text, bad) {
  const el = $('#cue');
  el.className = 'glass' + (bad ? ' bad' : '');
  el.innerHTML = ico(MI[type] ? MI[type].icon : 'hazard') + '<span>' + esc(text) + '</span>';
  el.style.display = 'flex';
  st.cueUntil = now() + 3200;
}

function updateDrive(dt) {
  const d = st.drive;
  if (d.kind === 'move' || d.kind === 'race') { updateMode(dt); return; }
  d.t += dt;
  // speed
  let acc = d.v > 0 ? -1.4 : 0;
  if (st.keys.gas) acc += 10;
  if (st.brake) acc -= 34;
  d.v = clamp(d.v + acc * dt, 0, 100);
  const mps = d.v / 3.6;
  if (d.v > 3) {
    d.moving += dt;
    if (T.cur && T.cur.running && T.cur.id === 'T1') T.cur.m.driven += dt;
  }
  // steering
  d.x += mps * clamp(st.wheel, -90, 90) / 90 * 0.17 * dt;
  if (Math.abs(d.x) > 3.3) {
    d.x = Math.sign(d.x) * 3.3; d.v *= (1 - 1.2 * dt);
    if (d.v > 5) addMistake('road', 'You drove onto the edge of the road.');
  }
  const z0 = d.z;
  d.z += mps * dt;

  // lane change: mirror + indicator check
  const lane = d.x < 0 ? 'L' : 'R';
  if (lane !== d.lane) {
    const usedMirror = d.t - d.lastMirror <= 5;
    const usedSignal = d.blink === lane || d.t - d.blinkAt[lane] <= 6;
    log('lane_change', { to: lane, mirror: usedMirror, signal: usedSignal });
    if (!usedMirror) addMistake('mirror', 'You changed lanes without checking the mirror.');
    if (!usedSignal) addMistake('signal', 'You changed lanes without using the indicator.');
    if (usedMirror && usedSignal && (d.spotType === 'mirror' || d.spotType === 'signal') && lane === 'L') spotResult(true);
    d.lane = lane;
    if (d.blink) d.blinkOffAt = d.t + 1.5;
  }
  if (d.blink && d.blinkOffAt && d.t > d.blinkOffAt) { d.blink = null; d.blinkOffAt = 0; }

  // speed limit
  if (d.v > 53) {
    d.over += dt; d.maxOver = Math.max(d.maxOver, d.v);
    if (d.over > 1.5) addMistake('speed', 'You drove ' + Math.round(d.maxOver) + ' km/h where the limit is 50.');
  } else { d.over = 0; d.maxOver = 0; }

  // other cars
  for (const c of d.cars) {
    let target = c.v0;
    const L = d.lights.find(l => l.z > c.z + 1 && l.z - c.z < 32);
    if (L && L.state !== 'green') target = 0;
    for (const o of d.cars) if (o !== c && Math.abs(o.x - c.x) < 1 && o.z > c.z && o.z - c.z < 12) target = Math.min(target, o.v * 0.9);
    c.v = clamp(c.v + clamp(target - c.v, -32 * dt, 8 * dt), 0, 60);
    if (L && L.state !== 'green' && L.z - c.z < 6) c.v = 0;
    c.z += c.v / 3.6 * dt;
    if (c.z < d.z - 40) { c.z = d.z + 260 + hash(c.z) * 120; c.v = c.v0; }
  }
  for (const c of d.cars) {
    if (Math.abs(c.x - d.x) < 1.9) {
      const gap = c.z - d.z;
      if (gap > 0 && gap < 9) {
        if (gap < 6) { d.v = Math.min(d.v, c.v); d.z = Math.min(d.z, c.z - 5.5); }
        if (gap < 6.5 && d.v > 3) addMistake('close', 'You got too close to the car in front.');
      }
    }
  }

  // traffic lights
  for (const L of d.lights) {
    const dist = L.z - d.z;
    if (L.state === 'green' && L.armed && dist < 95 && dist > 22) { L.state = 'amber'; L.t = 0; }
    else if (L.state === 'amber') { L.t += dt; if (L.t > 1.6) { L.state = 'red'; L.t = 0; L.stopT = 0; } }
    else if (L.state === 'red') {
      L.t += dt;
      if (dist > -2 && dist < 45 && d.v < 2) L.stopT += dt;
      if (L.spot && dist > 0 && dist < 90 && d.v < 1) { L.spotT = (L.spotT || 0) + dt; if (L.spotT > 1.2) spotResult(true); }
      if (L.stopT > 2.5 || L.t > 14) { L.state = 'green'; L.armed = false; }
    }
    if (z0 < L.z && d.z >= L.z && L.state === 'red' && d.v > 5) addMistake('stop', 'You drove past the stop line when the light was red.');
  }

  // hard spots on saved routes (R5.2)
  if (d.route) {
    d.route.spots.forEach((s, i) => {
      const at = 120 + i * 520;
      if (d.z > at && !d.spotsShown[i]) { d.spotsShown[i] = d.t; }
    });
  }

  // instructor's hazard in lessons (and in "practise this spot" for a late reaction)
  if ((d.lesson || d.spotType === 'hazard') && !d.hazard && d.hazardIn != null) { if (d.v > 3) d.hazardIn -= dt; if (d.hazardIn <= 0) sendHazard('cyclist'); }
  if (d.hazard) updateHazard(dt);

  // practise this spot: goals that are about keeping it clean for a while
  if (d.spotType && !d.spotDone && d.v > 3) {
    d.spotClean += dt;
    const need = { speed: 15, close: 20, road: 20 }[d.spotType];
    if (need && d.spotClean >= need) spotResult(true);
  }

  // a snapshot every second, so the instructor can "restart from this spot"
  if (d.t - d.snapAt >= 1) {
    d.snapAt = d.t;
    d.snaps.push(JSON.stringify({ z: d.z, x: d.x, t: d.t, lane: d.lane, cars: d.cars, lights: d.lights, n: d.mistakes.length }));
    if (d.snaps.length > 20) d.snaps.shift();
  }
}

// ---- Part 3: instructor's "Restart from this spot": back 8 seconds, standing still
function restartFromSpot() {
  const d = st.drive;
  if (!d || !realDrive(d) || !(st.screen === 'S5' || st.screen === 'S6')) return false;
  const back = Math.min(8, d.snaps.length);
  if (!back) return false;
  const s = JSON.parse(d.snaps[d.snaps.length - back]);
  Object.assign(d, { z: s.z, x: s.x, t: s.t, lane: s.lane, cars: s.cars, lights: s.lights, v: 0, blink: null });
  d.snaps = d.snaps.slice(0, d.snaps.length - back + 1); d.snapAt = d.t;
  if (d.hazard) d.hazard.gone = true;
  log('restart_from_spot', back);
  if (st.screen === 'S6') go('S5');
  instrSay('Let’s try that part again. I took you back ' + back + ' seconds.', 4200);
  return true;
}

function sendHazard(kind) {
  const d = st.drive;
  if (!d || !realDrive(d) && d.kind !== 'spot' || st.screen !== 'S5' || (d.hazard && !d.hazard.gone)) return false;
  const lead = clamp(d.v / 3.6 * 2.8 + 10, 22, 48);
  const laneX = d.lane === 'L' ? -1.75 : 1.75;
  d.hazard = { kind, z: d.z + lead, x: 6.4, tx: laneX, shownAt: d.t, reactAt: null, done: false, result: null, stopT: 0, gone: false };
  d.hazardIn = null;
  st.bannerUntil = now() + 3200;
  const b = $('#hazard-banner'); b.className = ''; void b.offsetWidth; b.className = 'show' + (SHOT ? ' still' : '');
  $('#hazard-banner small').textContent = d.kind === 'spot' ? 'Practice: brake for the cyclist' : 'Sent by your instructor';
  beep(2);
  log('hazard_sent', { kind, lead: Math.round(lead), v: Math.round(d.v) });
  return true;
}
function updateHazard(dt) {
  const d = st.drive, h = d.hazard;
  if (h.gone) return;
  if (!h.done) {
    if (!h.reactAt && st.brake) { h.reactAt = d.t; log('hazard_react', { rt: +(h.reactAt - h.shownAt).toFixed(2), held: true }); }
    if (h.x > h.tx) h.x = Math.max(h.tx, h.x - 2.6 * dt);
    const gap = h.z - d.z;
    if (gap < 3.4 && Math.abs(h.x - d.x) < (h.kind === 'car' ? 2.9 : 1.7)) {
      h.done = true; h.result = 'hit'; d.v = 0; d.z = h.z - 3.4;
      addMistake('hazard', 'You did not stop in time for the ' + h.kind + '.', h.kind);
      if (d.lesson) instrSay('Too late. Brake as soon as you see something like this.', 5200);
      finishHazard();
    } else if (d.v < 1 && gap < 32) {
      h.stopT += dt;
      if (h.stopT > 1.1) {
        h.done = true; h.result = 'stopped';
        if (d.lesson) instrSay('Good stop! That was the right reaction.', 4800);
        if (d.spotType === 'hazard') spotResult(true);
        finishHazard();
      }
    } else if (gap < 0) { h.done = true; h.result = 'passed'; finishHazard(); }
  } else {
    h.x -= 2.6 * dt; // rides away to the left
    if (h.x < -8 || h.z < d.z - 5) h.gone = true;
  }
}
function finishHazard() {
  const h = st.drive.hazard;
  const rt = h.reactAt != null ? +(h.reactAt - h.shownAt).toFixed(2) : null;
  log('hazard_done', { result: h.result, rt });
  if (st.drive.spotType === 'hazard' && h.result === 'passed') spotResult(false);
  taskHook('hazard_done', { result: h.result, rt });
}

// ------------------------------------------------------------------ review + replay
function openReview(sess) {
  st.reviewSession = sess;
  st.reviewList = sess.mistakes.slice().sort((a, b) => (MI[b.type].sev - MI[a.type].sev) || (a.at - b.at));
  go('S7');
}
function openReplay(m) {
  st.replay = { m, start: now() };
  log('replay_open', m.type);
  go('S7B');
  taskHook('replay_open', { type: m.type, worst: m === st.reviewList[0], canned: st.reviewSession === CANNED });
}

// ---- Part 3, issue 3: replays are still watched on the windshield (big, first-person view,
// with the tip drawn on the road), but the phone can now send one there instead of only
// listing the mistakes.
function playOnWindshield(m) {
  openReview(st.lastSession);
  const hit = st.reviewList.find(x => x.type === m.type && x.at === m.at) || st.reviewList[0];
  if (hit) openReplay(hit);
}
function sendReplayToCar(idx) {
  const ls = st.lastSession;
  const m = sortedMistakes(ls)[idx]; if (!m) return;
  const ph = st.phone;
  log('replay_to_car', { type: m.type, screen: st.screen });
  if (st.screen === 'S5') { ph.flash = { kind: 'amber', text: 'You are driving. Pause or finish the drive first, then try again.' }; }
  else if (st.sim && st.screen !== 'S8') {
    playOnWindshield(m); phoneOpen(false);
    ph.flash = { kind: 'green', text: 'Playing on the windshield now. Look up.' };
  } else {
    st.pendingReplay = m;
    ph.flash = { kind: 'amber', text: 'Turn on simulation mode in the car. This replay opens first.' };
  }
  ph.flashUntil = now() + 6000;
  renderPhone();
}
function sortedMistakes(sess) { return sess.mistakes.slice().sort((a, b) => (MI[b.type].sev - MI[a.type].sev) || (a.at - b.at)); }

// ---- Part 3: comfort settings (R8). Smaller view = darker edges, softer = less contrast.
function setComfort(fov, soft) {
  st.comfort = { fov: !!fov, soft: !!soft };
  $('#vignette').classList.toggle('on', st.comfort.fov);
  $('#world').classList.toggle('soft', st.comfort.soft);
}

// ------------------------------------------------------------------ instructor
function instrName() { return st.instr.who ? st.instr.who.name : 'Your instructor'; }
function sendInvite() {
  const who = PEOPLE.find(p => p.id === st.phone.sel);
  if (!who) return;
  st.instr = { invited: true, joined: false, joinAt: now() + 3000, who };
  log('invite_sent', who.id);
  taskHook('invite_sent', who.id);
  renderPhone(); renderScreen();
}
function instrJoin() {
  st.instr.joined = true;
  log('instr_joined', st.instr.who.id);
  if (st.sim) toast(ico('check') + esc(st.instr.who.name) + ' joined your session.<br><span style="font-weight:400;font-size:15px;color:#c9d1da">' + (st.instr.who.role === 'Instructor' ? 'He' : 'They') + ' can see your view and talk to you.</span>', 3400, 'good', true);
  renderPhone(); renderScreen();
}
function instrSay(text, ms) {
  const el = $('#instr-msg');
  el.className = 'glass';
  el.innerHTML = '<b>' + esc(instrName()) + ':</b> ' + esc(text);
  el.style.display = 'block';
  st.msgUntil = now() + ms;
}

// ------------------------------------------------------------------ sound
let actx = null;
function beep(times) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(), gn = actx.createGain();
      o.type = 'square'; o.frequency.value = 880; o.connect(gn); gn.connect(actx.destination);
      const t0 = actx.currentTime + i * 0.3;
      gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.start(t0); o.stop(t0 + 0.25);
    }
  } catch (e) { /* no audio, fine */ }
}

// ------------------------------------------------------------------ toast / ring
function toast(html, ms, kind, raw) {
  const el = $('#toast');
  el.className = 'glass' + (kind ? ' ' + kind : '') + (st.screen === 'LESSON' ? ' low' : '');
  el.innerHTML = raw ? html : esc(html);
  el.style.display = 'block';
  st.toastUntil = now() + (ms || 2400);
}
function showRing(p) {
  const r = $('#ring'); r.style.display = 'block'; $('#hud').classList.add('holding');
  $('#ring .fg').style.strokeDashoffset = String(314.16 * (1 - clamp(p, 0, 1)));
}
function hideRing() { $('#ring').style.display = 'none'; $('#hud').classList.remove('holding'); }

// ------------------------------------------------------------------ rendering: screens
function renderScreen() {
  const s = st.screen;
  document.body.dataset.screen = s;
  document.body.dataset.move = (s === 'S5' && st.drive && st.drive.move) || '';
  // badge
  const badge = $('#badge');
  if (st.sim) { badge.className = 'sim'; badge.innerHTML = '<span class="dot"></span>Car is parked. Real driving is off.'; }
  else { badge.className = 'real'; badge.innerHTML = '<span class="dot"></span>Real mode. The car can move.'; }

  $('#world').className = (s === 'S6' || s === 'COMFORT' ? 'paused' : (MENU.has(s) && s !== 'S7B' && s !== 'S1' ? 'menu' : '')) + (st.comfort.soft ? ' soft' : '');
  $('#vignette').classList.toggle('on', st.comfort.fov && st.sim);
  renderHelp(); renderPanel(); renderDial(); renderTouch(); renderInstrChip();
  $('#speedo').style.display = s === 'S5' ? 'flex' : 'none';
  $('#topinfo').style.display = (s === 'S5' || s === 'S6') ? 'block' : 'none';
  $('#fade').style.opacity = 0; $('#fade').innerHTML = '';
  if (s !== 'S5') { $('#cue').style.display = 'none'; $('#coach').style.display = 'none'; st.coachUntil = 0; st.driveHold = null; }
  renderPhone();
}

function helpItems(items) {
  $('#helpbar').className = 'glass';
  $('#helpbar').innerHTML = items.map(x => x).join('<span class="sep">&middot;</span>');
}
function renderHelp() {
  const s = st.screen;
  const aim = '<b>Turn wheel:</b> aim', choose = '<b>Brake:</b> choose', backI = '<b>&larr; Left indicator:</b> back';
  const hold = '<span class="exit">Hold brake 1.5 s: exit</span>';
  const hb = $('#helpbar'); hb.style.display = 'flex';
  if (s === 'REAL') helpItems(['Tap <b>Simulation mode</b> on the centre screen to start']);
  else if (s === 'S1') helpItems(['<b>Brake:</b> start', '<b>&larr; Left indicator:</b> cancel']);
  else if (s === 'S2') helpItems([aim, choose, hold]);
  else if (s === 'S4') helpItems([aim, st.cond.dial < 3 ? '<b>Brake</b> or <b>right indicator &rarr;:</b> confirm' : '<b>Brake:</b> start drive', backI, hold]);
  else if (s === 'S5') helpItems(['<b>Hazard button:</b> pause', '<span class="exit">To exit: pause, or hold red EXIT 1.5 s</span>']);
  else if (s === 'S6') helpItems([aim, choose, '<b>Hazard button:</b> resume', hold]);
  else if (s === 'COMFORT') helpItems([aim + ' (you see it at once)', choose, '<b>&larr; Left indicator:</b> cancel']);
  else if (s === 'LESSON') helpItems([st.instr.joined ? '<b>Brake:</b> start lesson' : st.instr.invited ? 'Waiting for your instructor' : '<b>Brake:</b> open the invite on your phone', backI, hold]);
  else if (s === 'S8') hb.style.display = 'none';
  else helpItems([aim, choose, backI, hold]);
}

function renderPanel() {
  const s = st.screen, p = $('#panel');
  let h = '';
  if (s === 'S1') {
    const okG = st.gear === 'P', okH = st.handbrake;
    const li = (ok, txt) => `<li><span class="${ok ? 'ok' : 'no'}">${ok ? '&#10003;' : '!'}</span>${txt}</li>`;
    h = `<div class="card glass check-card"><h2>Start simulation mode?</h2>
      <p class="muted">The car checks that it is safe first.</p>
      <ul>${li(okG, 'Gear lever in P (parked)')}${li(okH, 'Handbrake on')}${li(okG && okH, okG && okH ? 'Wheels disconnected from the steering' : 'Wheels still connected')}</ul>
      ${okG && okH ? '<div class="go">Press the brake to start</div>' : `<div class="stop">${!okG ? 'Put the gear lever in P' : 'Pull up the handbrake'} to continue</div>`}</div>`;
  } else if (s === 'S2') {
    const ls = st.lastSession;
    h = `<div class="card glass title-card"><h2>What do you want to do?</h2>
      <p class="muted" style="font-size:13px">Last drive: ${esc(ls.route)}, ${ls.mistakes.length} mistake${ls.mistakes.length === 1 ? '' : 's'}</p></div>`;
  } else if (s === 'S3R') {
    h = `<div class="card glass map-card" id="mapcard"></div><div class="card glass title-card"><h2>My routes</h2><p>Pick a route to drive</p></div>`;
  } else if (s === 'S3M') {
    h = `<div class="card glass title-card"><h2>Practice a move</h2><p>Pick the move you want to repeat.</p></div>`;
  } else if (s === 'S4') {
    const sc = st.scenario;
    const where = sc && sc.route ? sc.route.name : 'Free drive';
    h = `<div class="card glass title-card"><h2>Conditions</h2><p>${esc(where)}</p></div>
      <div class="card glass cond-sum" id="condsum"></div>
      <div class="cond-wrap">${[0, 1, 2].map(i => `<div class="cdial glass" id="cd${i}"><h3>${['Time of day', 'Weather', 'Traffic'][i]}</h3><div class="val" id="cv${i}"></div><svg viewBox="0 0 250 136" id="cs${i}"></svg></div>`).join('')}
      <div class="cstart glass" id="cd3"><div>Start drive<small>press brake</small></div></div></div>`;
  } else if (s === 'LESSON') {
    // Part 3, issue 4: the phone step comes first and looks different from the car steps
    const ins = st.instr;
    const step = ins.joined ? 3 : ins.invited ? 2 : 1;
    const cls = n => n < step ? 'done' : n === step ? 'now' : '';
    const mark = n => n < step ? '&#10003;' : n;
    h = `<div class="card glass lesson-card v3"><h2>Lesson with your instructor</h2>
      <p>They watch your drive from their phone and can pause it, talk to you, draw on the windshield and send a surprise hazard.</p>
      <div class="lsteps">
        <div class="lstep phone ${cls(1)}"><span class="num">${mark(1)}</span><span class="where">${ico('phone')}On your phone</span>
          <div class="what">Open SimDrive, tap <b>Invite someone</b>, pick your instructor and tap <b>Send invite</b>.<br><small>Or press the brake here and we open it for you.</small></div></div>
        <div class="lstep ${cls(2)}"><span class="num">${mark(2)}</span><span class="where">${ico('people')}Wait</span>
          <div class="what">${ins.invited && !ins.joined ? `Invite sent to <b>${esc(ins.who.name)}</b>. Waiting for them to join&hellip;` : ins.joined ? `<b>${esc(ins.who.name)}</b> joined.` : 'Your instructor joins from their phone.'}</div></div>
        <div class="lstep ${cls(3)}"><span class="num">3</span><span class="where">${ico('play')}In the car</span>
          <div class="what">Press the <b>brake</b> to start the lesson.</div></div>
      </div></div>`;
  } else if (s === 'S5' && st.drive && st.drive.kind === 'move') {
    h = movePanel(st.drive);
  } else if (s === 'RACE') {
    h = `<div class="card glass title-card"><h2>Race your friends</h2><p>1.5 km closed track, no speed limit. Watch out for the cones.</p></div>`;
  } else if (s === 'RESULT') {
    const re = st.result;
    h = `<div class="card glass spot-card ${re.ok ? 'ok' : 'no'}"><div class="big">${ico(re.ok ? 'check' : 'target')}</div>
      <h2>${esc(re.title)}</h2><p style="white-space:pre-wrap">${esc(re.text)}</p><div class="score">${esc(re.score)}</div></div>`;
  } else if (s === 'S6') {
    h = `<div class="card glass title-card"><h2>Paused</h2><p>${st.drive && st.drive.pausedByInstr ? 'Your instructor paused the drive.' : 'Nothing moves while the drive is paused.'}</p></div>`;
  } else if (s === 'COMFORT') {
    h = `<div class="card glass title-card"><h2>Comfort: feeling sick?</h2></div>`;
  } else if (s === 'SPOT') {
    const sp = st.spot, info = MI[sp.m.type];
    h = `<div class="card glass spot-card ${sp.ok ? 'ok' : 'no'}"><div class="big">${sp.ok ? ico('check') : ico(info.icon)}</div>
      <h2>${sp.ok ? 'Well done. You got it right.' : 'Not yet. Try once more.'}</h2>
      <p>${esc(sp.ok ? SPOT_GOAL[sp.m.type] : info.cue)}</p>
      <div class="score">Practice: ${esc(info.title.replace('\n', ' '))} &middot; right ${sp.wins} of ${sp.tries} tr${sp.tries === 1 ? 'y' : 'ies'}</div></div>`;
  } else if (s === 'S7') {
    const ss = st.reviewSession, n = st.reviewList.length;
    h = `<div class="card glass title-card"><h2>Your drive: ${n} mistake${n === 1 ? '' : 's'}</h2>
      <p class="muted" style="font-size:13px">${esc(ss.route)} &middot; ${esc(ss.when)} &middot; ${esc(ss.length)} long${n > 1 ? ' &middot; most serious first' : ''}</p></div>
      <div class="card glass mistake-card" id="mcard"></div>`;
  } else if (s === 'S7B') {
    const m = st.replay.m, info = MI[m.type];
    const total = Math.max(60, parseTime(st.reviewSession.length));
    h = `<div class="card glass replay-card"><div class="rec">&#9679; REPLAY</div>
      <h2 style="font-size:20px;margin-top:4px">${esc(info.title.replace('\n', ' '))} <span class="tag s${info.sev}">${SEV[info.sev]}</span></h2>
      <p>${esc(m.text)}</p>
      <div class="timeline"><div class="tl-fill" style="width:${(m.at / total * 100).toFixed(1)}%"></div><div class="tl-mark" style="left:${(m.at / total * 100).toFixed(1)}%"></div></div>
      <div class="tl-labels"><span>0:00</span><span>at ${fmt(m.at)}</span><span>${esc(st.reviewSession.length)}</span></div></div>`;
  }
  p.innerHTML = h;
  if (s === 'S4') updateCond(true);
}
function parseTime(s) { const [m, sec] = String(s).split(':').map(Number); return (m || 0) * 60 + (sec || 0); }

function renderInstrChip() {
  const c = $('#instr-chip');
  if (st.sim && st.instr.joined && ['S2', 'LESSON', 'S5', 'S6'].includes(st.screen)) {
    const w = st.instr.who;
    c.className = 'glass'; c.style.display = 'flex';
    c.innerHTML = `<span class="av" style="background:${w.color}">${esc(w.name.replace('Mr. ', '')[0])}</span><span>${esc(w.name)} is with you <span class="live">&#9679; live</span></span>`;
  } else c.style.display = 'none';
}

// ------------------------------------------------------------------ rendering: main dial
function dialForScreen() {
  switch (st.screen) {
    case 'S2': return { opts: HOME };
    case 'S3R': return { opts: ROUTES.map(r => ({ label: r.short, cap: r.note })) };
    case 'S3M': return { opts: MOVES };
    case 'S6': return { opts: PAUSE };
    case 'COMFORT': return { opts: COMFORT_OPTS };
    case 'SPOT': return { opts: SPOT_OPTS, small: true };
    case 'S7': return { opts: st.reviewList.map(m => ({ label: MI[m.type].title, sev: MI[m.type].sev })).concat([{ label: 'Done', cap: 'Back to home' }]) };
    case 'S7B': return { opts: REPLAY_OPTS, small: true };
    case 'RACE': return { opts: RACE_OPTS };
    case 'RESULT': return { opts: st.result.opts, small: true };
    default: return null;
  }
}
const DC = { cx: 320, cy: 322, R: 300, r: 104 };
function polar(a, rad) { const t = a * Math.PI / 180; return [DC.cx + rad * Math.cos(t), DC.cy - rad * Math.sin(t)]; }
function sectorPath(a0, a1, R, r) {
  const [x0, y0] = polar(a0, R), [x1, y1] = polar(a1, R), [x2, y2] = polar(a1, r), [x3, y3] = polar(a0, r);
  const large = (a0 - a1) > 180 ? 1 : 0;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} A${r} ${r} 0 ${large} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
}
function renderDial() {
  const cfg = dialForScreen(), wrap = $('#dialwrap'), svg = $('#dial');
  st.lastAim = -1;
  if (!cfg) { wrap.style.display = 'none'; st.dialOpts = null; return; }
  st.dialOpts = cfg.opts;
  wrap.style.display = 'block';
  wrap.className = cfg.small ? 'small' : '';
  const n = cfg.opts.length, step = 180 / n, gap = 0.9;
  let h = '';
  cfg.opts.forEach((o, i) => {
    const a0 = 180 - i * step - gap, a1 = 180 - (i + 1) * step + gap;
    h += `<path class="sec" id="sec${i}" d="${sectorPath(a0, a1, DC.R, DC.r)}"/>`;
    const am = 180 - (i + 0.5) * step;
    const [lx, ly] = polar(am, (DC.R + DC.r) / 2 + 4);
    const lines = o.label.split('\n');
    lines.forEach((ln, k) => {
      h += `<text class="lab" id="lab${i}_${k}" x="${lx.toFixed(1)}" y="${(ly + (k - (lines.length - 1) / 2) * 22).toFixed(1)}">${esc(ln)}</text>`;
    });
    if (o.sev) {
      const [tx, ty] = polar(am, (DC.R + DC.r) / 2 + 4);
      const ty2 = ty + (lines.length - 1) * 11 + 30;
      h += `<text class="lab small" x="${tx.toFixed(1)}" y="${ty2.toFixed(1)}" fill="${o.sev === 3 ? '#ff7b72' : o.sev === 2 ? '#ffb020' : '#c2cad3'}" style="fill:${o.sev === 3 ? '#ff7b72' : o.sev === 2 ? '#ffb020' : '#c2cad3'}">${SEV[o.sev].toUpperCase()}</text>`;
    }
  });
  h += `<path class="hub" d="${sectorPath(180, 0, DC.r - 10, 1)}"/>`;
  h += `<line class="needle" id="needle" x1="${DC.cx}" y1="${DC.cy}" x2="${DC.cx}" y2="${DC.cy - 80}"/><circle class="pivot" cx="${DC.cx}" cy="${DC.cy}" r="9"/>`;
  svg.innerHTML = h;
  updateDial();
}
function updateDial() {
  if (!st.dialOpts) return;
  const n = st.dialOpts.length, i = aimIndex(n);
  const na = 180 - (clamp(st.wheel, -90, 90) + 90);
  const [x, y] = polar(na, DC.r - 22);
  const nd = $('#needle');
  if (nd) { nd.setAttribute('x2', x.toFixed(1)); nd.setAttribute('y2', y.toFixed(1)); }
  if (i === st.lastAim) return;
  st.lastAim = i;
  $$('#dial .sec').forEach((el, k) => el.classList.toggle('on', k === i));
  $$('#dial .lab').forEach(el => el.classList.toggle('on', el.id.startsWith('lab' + i + '_')));
  const o = st.dialOpts[i], cap = $('#dialcap');
  if (o.cap && st.screen !== 'S7') { cap.className = 'glass'; cap.style.display = 'block'; cap.textContent = o.cap; }
  else cap.style.display = 'none';
  if (st.screen === 'S3R') renderMap(ROUTES[i]);
  if (st.screen === 'S7') renderMistakeCard(i);
  if (st.screen === 'COMFORT') { const c = COMFORT_OPTS[i]; $('#vignette').classList.toggle('on', c.fov); $('#world').classList.toggle('soft', c.soft); }
  log('aim', { screen: st.screen, i });
}

function renderMap(r) {
  const el = $('#mapcard'); if (!el) return;
  const pts = r.path.map(([x, y]) => `${x * 2.3},${y * 1.4}`).join(' ');
  let dots = '';
  r.spots.forEach(s => { const [x, y] = r.path[s.p]; dots += `<circle cx="${x * 2.3}" cy="${y * 1.4}" r="7" fill="#ff5a4f" stroke="#fff" stroke-width="2"/>`; });
  const [sx, sy] = r.path[0], [ex, ey] = r.path[r.path.length - 1];
  let grid = '';
  for (let i = 1; i < 6; i++) grid += `<line x1="${i * 40}" y1="0" x2="${i * 40 - 20}" y2="140" stroke="#223040" stroke-width="6"/>`;
  for (let i = 1; i < 4; i++) grid += `<line x1="0" y1="${i * 36}" x2="230" y2="${i * 36 + 10}" stroke="#223040" stroke-width="6"/>`;
  el.innerHTML = `<svg viewBox="0 0 230 140" preserveAspectRatio="none">${grid}<polyline points="${pts}" fill="none" stroke="#5cc4ff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${sx * 2.3}" cy="${sy * 1.4}" r="6" fill="#2fbf68"/><rect x="${ex * 2.3 - 6}" y="${ey * 1.4 - 6}" width="12" height="12" fill="#fff"/>${dots}</svg>
    <div class="info"><b>${esc(r.name)}</b><span class="muted" style="font-size:14px">${r.km} km &middot; ${esc(r.note)}</span>
    <div class="spots">${r.spots.length ? '&#9679; ' + r.spots.length + ' hard spot' + (r.spots.length > 1 ? 's' : '') + ': ' : 'No hard spots marked'}${r.spots.map(s => esc(s.label)).join(', ')}</div></div>`;
}
function renderMistakeCard(i) {
  const el = $('#mcard'); if (!el) return;
  if (i >= st.reviewList.length) {
    el.innerHTML = `<div class="bigico" style="color:#8dffbd">${ico('check')}</div><div><div class="txt">${st.reviewList.length ? 'Done' : 'No mistakes in this drive. Nice!'}</div><div class="meta">Press the brake to go back to the home screen.</div></div>`;
    return;
  }
  const m = st.reviewList[i], info = MI[m.type];
  el.innerHTML = `<div class="bigico sev${info.sev}">${ico(info.icon)}</div><div><div><span class="tag s${info.sev}">${SEV[info.sev]}</span>${i === 0 && st.reviewList.length > 1 ? '<span class="tag" style="background:#2a3039;color:#fff">Worst mistake</span>' : ''}</div>
    <div class="txt" style="margin-top:6px">${esc(m.text)}</div><div class="meta">At ${fmt(m.at)} &middot; press the brake to watch it again</div></div>`;
}

// conditions dials (three small ones)
function smallDialSvg(opts, sel, active) {
  const cx = 125, cy = 128, R = 116, r = 40, n = opts.length, step = 180 / n;
  const pol = (a, rad) => { const t = a * Math.PI / 180; return [cx + rad * Math.cos(t), cy - rad * Math.sin(t)]; };
  const sp = (a0, a1) => { const [x0, y0] = pol(a0, R), [x1, y1] = pol(a1, R), [x2, y2] = pol(a1, r), [x3, y3] = pol(a0, r); return `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r} ${r} 0 0 0 ${x3} ${y3}Z`; };
  let h = '';
  opts.forEach((o, i) => {
    const on = i === sel;
    h += `<path d="${sp(180 - i * step - 1, 180 - (i + 1) * step + 1)}" fill="${on ? 'rgba(92,196,255,.45)' : 'rgba(10,14,20,.55)'}" stroke="${on ? '#9fdcff' : 'rgba(255,255,255,.4)'}" stroke-width="${on ? 2.5 : 1.5}"/>`;
    const [lx, ly] = pol(180 - (i + 0.5) * step, (R + r) / 2 + 2);
    h += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="#fff" font-size="${opts.length > 3 ? 13 : 14}" font-weight="${on ? 700 : 500}" text-anchor="middle" dominant-baseline="middle">${o}</text>`;
  });
  if (active) {
    const na = 180 - (clamp(st.wheel, -90, 90) + 90);
    const [x, y] = pol(na, r - 8);
    h += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="#fff"/>`;
  }
  return h;
}
function updateCond(force) {
  const c = st.cond;
  const aim = c.dial < 3 ? aimIndex(condOptions(c.dial).length) : -1;
  const key = c.dial + ':' + aim + ':' + Math.round(st.wheel);
  if (!force && key === st.condAim) return;
  st.condAim = key;
  const pv = condPreview();
  for (let i = 0; i < 3; i++) {
    const svg = $('#cs' + i); if (!svg) return;
    svg.innerHTML = smallDialSvg(condOptions(i), pv[i], i === c.dial);
    $('#cd' + i).classList.toggle('active', i === c.dial);
    $('#cd' + i).classList.toggle('saved', !!(c.justSaved && c.justSaved.dial === i && (SHOT || now() < c.justSaved.until)));
    $('#cv' + i).innerHTML = i < c.dial ? '&#10003; ' + condOptions(i)[c.vals[i]] : (i === c.dial ? condOptions(i)[pv[i]] + '?' : condOptions(i)[c.vals[i]]);
  }
  $('#cd3').classList.toggle('active', c.dial === 3);
  const sc = st.scenario;
  $('#condsum').innerHTML = `${esc(sc && sc.route ? sc.route.name : 'Free drive')} &middot; <b>${TIMES[pv[0]]}</b> &middot; <b>${WEATHERS[pv[1]]}</b> &middot; <b>${TRAFFIC[pv[2]]} traffic</b>`;
  if (c.dial < 3 && aim !== st.lastCondLogged) { st.lastCondLogged = aim; log('aim', { screen: 'S4', dial: c.dial, i: aim }); }
}

// ------------------------------------------------------------------ rendering: touchscreen
function renderTouch() {
  const t = $('#touch'), s = st.screen;
  if (s === 'REAL') {
    t.innerHTML = `<div class="ts"><div class="ts-top"><span>18:04</span><span>Garage &middot; 18&deg;C</span><span>Gear ${st.gear}</span></div>
      <div class="ts-tiles"><div class="tile sim" data-touch="sim">Simulation mode<small>practice in this car</small></div>
      <div class="tile" data-touch="Music">Music</div><div class="tile" data-touch="Maps">Maps</div><div class="tile" data-touch="Phone">Phone</div><div class="tile" data-touch="Climate">Climate</div></div></div>`;
  } else if (s === 'S1') {
    t.innerHTML = `<div class="ts check"><div>Safety check is on the windshield.</div><div class="tile" data-touch="cancel">Cancel</div></div>`;
  } else if (st.sim) {
    t.innerHTML = `<div class="ts"><div id="exit-btn"><div class="fill"></div><b>EXIT SIM</b><span>Hold 1.5 s to exit</span></div></div>`;
    const b = $('#exit-btn');
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId);
      st.exitTouch = { start: now(), fired: false }; log('exit_touch_down'); taskHook('exit_try');
    });
    const up = () => {
      if (st.exitTouch && !st.exitTouch.fired) { toast('Keep holding EXIT until the bar is full to leave.', 2200); log('exit_touch_short'); }
      st.exitTouch = null; const f = $('#exit-btn .fill'); if (f) f.style.width = '0';
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  } else {
    t.innerHTML = `<div class="ts check"><div>Switching to real mode&hellip;</div></div>`;
  }
}
$('#touch').addEventListener('click', e => {
  const el = e.target.closest('[data-touch]'); if (!el) return;
  const k = el.dataset.touch;
  if (k === 'sim') openStartCheck();
  else if (k === 'cancel') { log('touch_cancel'); go('REAL'); }
  else normalApp(k);
});

// ------------------------------------------------------------------ rendering: phone
const PH_ICON = (name, color) => `<span class="pi" style="background:${color}">${ICON[name]}</span>`;
function renderPhone() {
  const ph = st.phone, el = $('#phone-screen');
  $('#phone-tabs').style.display = ph.hideInstr ? 'none' : 'flex';
  $$('.ptab').forEach(t => t.classList.toggle('active', t.dataset.role === ph.role));
  const chip = st.sim ? '<span class="chip sim">Car: simulation on</span>' : '<span class="chip">Car: real mode</span>';
  const backBtn = '<span class="ph-back" data-ph="go:P1">&lsaquo; Back</span>';
  if (ph.flash && now() > (ph.flashUntil || 0)) ph.flash = null;
  const flash = ph.flash && ph.role === 'driver' ? `<div class="ph-card ${ph.flash.kind} ph-flash">${esc(ph.flash.text)}</div>` : '';
  let h = '';
  if (ph.role === 'instructor') h = instructorPhone();
  else if (ph.screen === 'P1') {
    let status = '';
    if (st.instr.joined) status = `<div class="ph-card green"><b>${esc(st.instr.who.name)}</b> joined your session. ${st.sim ? 'Start the lesson in the car.' : 'Turn on simulation mode in the car.'}</div>`;
    else if (st.instr.invited) status = `<div class="ph-card amber">Invite sent to <b>${esc(st.instr.who.name)}</b>. Waiting&hellip;</div>`;
    const ls = st.lastSession;
    const inviteHint = st.screen === 'LESSON' && !st.instr.invited;   // issue 4: point at the right row
    h = `<div class="ph-head"><div class="ph-title">SimDrive</div>${chip}</div><div class="ph-hello">Hi Deniz</div>${flash}${status}
      <div class="ph-list" style="margin-top:${status || flash ? 12 : 0}px">
        <div class="ph-row" data-ph="go:P4">${PH_ICON('route', '#1f6fd6')}Saved routes<span class="rt">${ROUTES.length} routes</span></div>
        <div class="ph-row" data-ph="go:P5">${PH_ICON('play', '#e0703a')}Last drive<span class="rt">${ls.mistakes.length} mistakes</span></div>
        <div class="ph-row${inviteHint ? ' hint' : ''}" data-ph="go:P2">${PH_ICON('people', '#7a5cff')}Invite someone${inviteHint ? '<span class="rt" style="color:#7a5cff;font-weight:700">for your lesson</span>' : ''}</div>
        <div class="ph-row" data-ph="go:P6">${PH_ICON('chart', '#2fbf68')}Progress</div>
        <div class="ph-row" data-ph="go:P7">${PH_ICON('gear', '#6b7480')}Settings</div>
      </div>
      <div class="ph-card"><div class="lbl">Next lesson</div><b>Thursday 18:00</b> with Mr. Demir</div>`;
  } else if (ph.screen === 'P2') {
    const ins = st.instr;
    if (ins.invited) {
      h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Invite to your session</div>
        ${ins.joined ? `<div class="ph-card green"><b>${esc(ins.who.name)} joined your session.</b><br>${st.sim ? 'Go back to the car and start.' : 'Turn on simulation mode in the car.'}</div>`
          : `<div class="ph-card amber">Invite sent to <b>${esc(ins.who.name)}</b>.<br>Waiting for them to join&hellip;</div>`}
        <button class="ph-btn ghost" data-ph="go:P1">Back to home</button>`;
    } else {
      const q = ph.q.trim().toLowerCase();
      const list = PEOPLE.filter(p => !q || (p.name + ' ' + p.role).toLowerCase().includes(q));
      h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Invite to your session</div>
        ${ph.fromCar ? '<div class="ph-card green ph-flash" style="margin:0 0 12px">Your car opened this for the lesson. Pick your instructor and tap <b>Send invite</b>.</div>' : ''}
        <input class="ph-input" id="ph-search" placeholder="Search people" value="${esc(ph.q)}">
        <div class="ph-sec">Recent</div>
        <div class="ph-list">${list.map(p => `<div class="ph-row${ph.sel === p.id ? ' sel' : ''}" data-ph="sel:${p.id}"><span class="pi" style="background:${p.color};font-weight:700">${esc(p.name.replace('Mr. ', '')[0])}</span><div><div>${esc(p.name)}</div><div style="font-size:12px;color:#8a939d">${esc(p.role)}</div></div><span class="radio"></span></div>`).join('') || '<div class="ph-row" style="color:#8a939d">No one found</div>'}</div>
        <button class="ph-btn" data-ph="invite" ${ph.sel ? '' : 'disabled'}>Send invite</button>`;
    }
  } else if (ph.screen === 'P4') {
    h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Saved routes</div>
      <div class="ph-list">${ROUTES.map(r => `<div class="ph-row">${PH_ICON('route', '#1f6fd6')}<div><div>${esc(r.name)}</div><div class="spot-list">${r.spots.length ? r.spots.length + ' hard spot' + (r.spots.length > 1 ? 's' : '') + ': ' : 'No hard spots marked'}${r.spots.map(s => esc(s.label)).join(', ')}</div></div><span class="rt">${r.km} km${r.mine ? `<br><span class="ph-del" data-ph="rdel:${r.id}">Delete</span>` : ''}</span></div>`).join('')}</div>
      <div class="ph-list" style="margin-top:12px"><div class="ph-row" data-ph="toggle:saveDrives">Save my real drives as routes<span class="toggle${ph.saveDrives ? ' on' : ''}"></span></div></div>
      ${ROUTES.length < 6 ? '<button class="ph-btn ghost" data-ph="radd">+ Add a route</button>' : '<div class="ph-card">You can keep 6 routes. Delete one of yours to add another.</div>'}`;
  } else if (ph.screen === 'P8') {
    h = newRouteHtml(ph.nr, '<span class="ph-back" data-ph="go:P4">&lsaquo; Back</span>');
  } else if (ph.screen === 'P5') {
    // Part 3, issue 3: say first where replays play, and let each mistake be sent to the car
    const ls = st.lastSession;
    const sorted = sortedMistakes(ls);
    if (st.deleted && !sorted.length) {
      h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Last drive</div>${flash}<div class="ph-card">No saved drives. You deleted them in Settings.</div>`;
    } else {
      h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Last drive</div>
      ${flash || `<div class="ph-card replay-note">${PH_ICON('eye', '#1f6fd6')}<div><b>Replays play on the windshield.</b><br>Tap <b>&#9654; Watch in car</b> and look up.</div></div>`}
      <div class="ph-card"><b>${esc(ls.route)}</b><br><span style="color:#59636e">${esc(ls.when)} &middot; ${esc(ls.length)} &middot; ${esc(ls.cond)}</span></div>
      <div class="ph-sec">${sorted.length} mistake${sorted.length === 1 ? '' : 's'} &middot; most serious first</div>
      <div class="ph-list">${sorted.map((m, i) => `<div class="ph-row mrow" style="cursor:default"><div class="mtop"><span class="tag s${MI[m.type].sev}">${SEV[MI[m.type].sev]}</span><span class="rt">${fmt(m.at)}</span></div><div style="font-size:13px">${esc(m.text)}</div><button class="ph-mini" data-ph="replay:${i}">&#9654; Watch in car</button></div>`).join('') || '<div class="ph-row">No mistakes</div>'}</div>`;
    }
  } else if (ph.screen === 'P6') {
    // example weeks, plus the drives you really did in this session
    const live = st.history, liveN = live.reduce((n, x) => n + x.mistakes.length, 0);
    const data = [9, 7, 7, 5, 4 + liveN], mx = Math.max(10, ...data) * 1.05;
    const mins = 85 + Math.round(live.reduce((n, x) => n + parseTime(x.length), 0) / 60);
    const moves = Object.keys(st.moveScore);
    h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Progress</div>
      <div class="ph-card"><div class="lbl">Mistakes per week</div>
      <div class="chart-bars">${data.map(v => `<div style="height:${v / mx * 100}%"><span>${v}</span></div>`).join('')}</div>
      <div class="chart-x"><span>W1</span><span>W2</span><span>W3</span><span>W4</span><span>This</span></div></div>
      ${live.length ? `<div class="ph-card green">Your ${live.length === 1 ? 'drive' : live.length + ' drives'} today: ${liveN} mistake${liveN === 1 ? '' : 's'}. Already counted in this week.</div>` : '<div class="ph-card green">Mirror mistakes went down from 4 to 1. Keep going!</div>'}
      <div class="ph-card"><div class="lbl">Practice time this week</div><b>${Math.floor(mins / 60)} h ${mins % 60} min</b> in ${4 + live.length} drives</div>
      ${moves.length ? `<div class="ph-card"><div class="lbl">Moves you practised today</div>${moves.map(k => `${MOVE_INFO[k].name}: right ${st.moveScore[k].wins} of ${st.moveScore[k].tries}`).join('<br>')}</div>` : ''}`;
  } else if (ph.screen === 'P7') {
    const opts = ['Only me', 'Me and my instructor', 'Instructor and parents'];
    h = `<div class="ph-head">${backBtn}</div><div class="ph-sub">Settings</div>
      <div class="ph-sec">Privacy</div>
      <div class="ph-list"><div class="ph-row" data-ph="toggle:saveDrives">Save my drives<span class="toggle${ph.saveDrives ? ' on' : ''}"></span></div></div>
      <div class="ph-sec">Who can see my drives</div>
      <div class="ph-list">${opts.map((o, i) => `<div class="ph-row${ph.share === i ? ' sel' : ''}" data-ph="share:${i}">${esc(o)}<span class="radio"></span></div>`).join('')}</div>
      <div class="ph-list" style="margin-top:12px"><div class="ph-row" data-ph="sheet:delete" style="color:#d6332b">${st.deleted ? 'No saved drives' : 'Delete all saved drives'}</div></div>
      ${flash}
      <div class="ph-sec">Comfort</div>
      <div class="ph-list"><div class="ph-row" data-ph="comfort:fov">Smaller field of view<span class="toggle${st.comfort.fov ? ' on' : ''}"></span></div><div class="ph-row" data-ph="comfort:soft">Softer picture<span class="toggle${st.comfort.soft ? ' on' : ''}"></span></div></div>`;
  }
  el.innerHTML = h;
  const sh = $('#phone-sheet');
  if (ph.sheet) { sh.className = 'show'; sh.innerHTML = sheetHtml(ph.sheet); } else { sh.className = ''; sh.innerHTML = ''; }
  const inp = $('#ph-search');
  if (inp) inp.addEventListener('input', () => {
    ph.q = inp.value; const pos = inp.selectionStart; renderPhone();
    const n = $('#ph-search'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  });
  const rn = $('#ph-rname');
  if (rn) rn.addEventListener('input', () => { ph.nr.name = rn.value; $('#ph-rsave').disabled = !newRouteReady(ph.nr); });
  drawInstructorView();
  bindInkCanvas();
}
function sheetHtml(s) {
  if (s.type === 'delete') return st.deleted
    ? `<div class="sheet"><h4>No saved drives</h4><p>You already deleted all saved drives.</p><button class="ph-btn ghost" data-ph="close">OK</button></div>`
    : `<div class="sheet"><h4>Delete all saved drives?</h4><p>This deletes 14 drives and their replays. You cannot undo this.</p><button class="ph-btn red" data-ph="delete">Delete</button><button class="ph-btn ghost" data-ph="close">Cancel</button></div>`;
  if (s.type === 'talk') return `<div class="sheet"><h4>Say to Deniz</h4><p>Deniz hears it in the car and sees it on the windshield.</p>
    ${TALK.map((t, i) => `<button class="ph-btn ghost talk" data-ph="say:${i}">&ldquo;${esc(t)}&rdquo;</button>`).join('')}<button class="ph-btn ghost" data-ph="close">Close</button></div>`;
  if (s.type === 'hazard') return `<div class="sheet"><h4>Send a hazard</h4><p>It appears on Deniz's road a few seconds ahead.</p>
    <button class="ph-btn red" data-ph="hz:cyclist">Cyclist pulls out</button><button class="ph-btn red" data-ph="hz:child">Child runs out</button><button class="ph-btn red" data-ph="hz:car">Car pulls out</button><button class="ph-btn ghost" data-ph="close">Cancel</button></div>`;
  return '';
}
function instructorPhone() {
  const ins = st.instr, d = st.drive;
  if (!ins.joined || !ins.who || ins.who.id !== 'demir') {
    return `<div class="ph-head"><div class="ph-title">SimDrive</div><span class="chip" style="background:#e5ddff;color:#3d22a8">Instructor</span></div>
      <div class="ph-hello">Hi Mr. Demir</div><div class="ph-card">No live lesson right now. When a student invites you, the lesson shows up here.</div>
      <div class="ph-sec">Today</div><div class="ph-list"><div class="ph-row">Deniz<span class="rt">18:00</span></div><div class="ph-row">Elif<span class="rt">19:30</span></div></div>`;
  }
  const driving = d && (st.screen === 'S5' || st.screen === 'S6');
  const ink = st.ink.on;
  return `<div class="ph-head"><div class="ph-title" style="font-size:18px">Lesson with Deniz</div><span class="chip" style="background:#e5ddff;color:#3d22a8">Instructor</span></div>
    <canvas class="ins-view${ink ? ' drawing' : ''}" id="ins-view" width="536" height="300"></canvas>
    <div class="ins-live">${ink ? '<span style="color:#7a5cff">&#9998; Draw with your finger on the picture. Deniz sees it on the windshield.</span>' : '&#9679; LIVE ' + (driving ? '&middot; ' + Math.round(d.v) + ' km/h &middot; ' + d.mistakes.length + ' mistake' + (d.mistakes.length === 1 ? '' : 's') : '&middot; not driving yet')}</div>
    <div class="ins-grid">
      <button class="pause" data-ph="ipause">${st.screen === 'S6' ? 'Resume' : 'Pause'}</button>
      <button class="${ink ? 'on' : ''}" data-ph="idraw">${ink ? 'Done drawing' : 'Draw'}</button>
      <button class="haz" data-ph="sheet:hazard">Hazard</button>
      <button data-ph="sheet:talk">Talk</button>
      <button class="wide" data-ph="irestart">Restart from this spot <small>(back 8 s)</small></button>
    </div>`;
}

// ---- Part 3: instructor draws on the live view, the stroke shows on the windshield (R6.3)
function bindInkCanvas() {
  const c = $('#ins-view'); if (!c || !st.ink.on) return;
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  c.addEventListener('pointerdown', e => {
    e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
    st.ink.cur = { pts: [pos(e)], at: now() }; st.ink.strokes.push(st.ink.cur);
    if (st.ink.strokes.length === 1 || now() - (st.ink.saidAt || 0) > 8000) { st.ink.saidAt = now(); instrSay('Look at what I am drawing.', 3000); }
    log('ink_start');
  });
  c.addEventListener('pointermove', e => { if (st.ink.cur) { st.ink.cur.pts.push(pos(e)); st.ink.cur.at = now(); } });
  const end = () => { st.ink.cur = null; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
function drawInk(ctx, w, h, t) {
  st.ink.strokes = st.ink.strokes.filter(s => s === st.ink.cur || t - s.at < 7000);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of st.ink.strokes) {
    const a = s === st.ink.cur ? 1 : clamp(1 - (t - s.at - 5000) / 2000, 0, 1);
    ctx.strokeStyle = `rgba(255, 214, 10, ${a})`; ctx.lineWidth = Math.max(3, w / 160);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    ctx.beginPath();
    s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h));
    ctx.stroke();
  }
  ctx.restore();
}
function say(text) {
  instrSay(text, 4200);
  log('talk', text);
  try {
    if (window.speechSynthesis && !SHOT) { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  } catch (e) { /* no voice, the text is enough */ }
}
let insFrame = 0;
function drawInstructorView() {
  const c = $('#ins-view'); if (!c) return;
  const x = c.getContext('2d');
  x.drawImage($('#world'), 0, 0, c.width, c.height);
  drawInk(x, c.width, c.height, now());
}
$('#phone').addEventListener('click', e => {
  const el = e.target.closest('[data-ph]'); if (!el) return;
  const [k, v] = el.dataset.ph.split(':');
  const ph = st.phone;
  log('phone', el.dataset.ph);
  if (k === 'go') { ph.screen = v; ph.sheet = null; ph.flash = null; if (v === 'P2') { ph.q = ''; } else ph.fromCar = false; }
  else if (k === 'sel') ph.sel = v;
  else if (k === 'invite') { ph.fromCar = false; sendInvite(); }
  else if (k === 'replay') sendReplayToCar(+v);
  else if (k === 'comfort') { const c = Object.assign({}, st.comfort); c[v] = !c[v]; setComfort(c.fov, c.soft); log('comfort_phone', v); }
  else if (k === 'delete') {
    st.deleted = true; ph.sheet = null; st.lastSession = { id: 'none', when: '-', route: 'No saved drive', length: '0:00', cond: '-', mistakes: [] };
    ph.flash = { kind: 'green', text: 'All saved drives and replays are deleted.' }; ph.flashUntil = now() + 5000; log('drives_deleted');
    if (st.sim) renderScreen();
  }
  else if (k === 'say') { ph.sheet = null; if (st.instr.joined) say(TALK[+v]); }
  else if (k === 'idraw') { st.ink.on = !st.ink.on; log('ink_mode', st.ink.on); }
  else if (k === 'irestart') { if (!restartFromSpot()) toast('Deniz is not driving right now.', 2000); }
  else if (k === 'toggle') ph[v] = !ph[v];
  else if (k === 'share') ph.share = +v;
  else if (k === 'sheet') ph.sheet = { type: v };
  else if (k === 'close') ph.sheet = null;
  else if (k === 'radd') { ph.nr = { name: '', pts: [], spots: [] }; ph.screen = 'P8'; }
  else if (k === 'rmap') { const b = el.getBoundingClientRect(); if (ph.nr.pts.length < 10) ph.nr.pts.push([clamp((e.clientX - b.left) / b.width * 100, 3, 97), clamp((e.clientY - b.top) / b.height * 100, 4, 96)]); }
  else if (k === 'rundo') ph.nr.pts.pop();
  else if (k === 'rspot') { const n = SPOT_KINDS[+v], i = ph.nr.spots.indexOf(n); if (i < 0) ph.nr.spots.push(n); else ph.nr.spots.splice(i, 1); }
  else if (k === 'rsave') { saveNewRoute(ph.nr); ph.screen = 'P4'; if (st.screen === 'S3R') renderScreen(); }
  else if (k === 'rdel') { const i = ROUTES.findIndex(q => q.id === v && q.mine); if (i >= 0) ROUTES.splice(i, 1); if (st.screen === 'S3R') renderScreen(); }
  else if (k === 'hz') {
    ph.sheet = null;
    if (!sendHazard(v)) toast('Deniz is not driving right now.', 2000);
  } else if (k === 'ipause') {
    if (st.screen === 'S5') { st.drive.pausedByInstr = true; pauseDrive('instructor'); }
    else if (st.screen === 'S6') { st.drive.pausedByInstr = false; resumeDrive(); }
  }
  renderPhone();
});
$$('.ptab').forEach(t => t.addEventListener('click', () => { st.phone.role = t.dataset.role; st.phone.sheet = null; renderPhone(); }));

// ------------------------------------------------------------------ world renderer (canvas)
const cv = $('#world'), g = cv.getContext('2d');
const W = 1218, H = 576, HY = 236, F = 780, CAMH = 1.25;
function setupCanvas() {
  const dpr = SHOT ? 2 : Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ik = $('#ink'); ik.width = W * dpr; ik.height = H * dpr; ik.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
function P(x, z, y, cam) { const s = F / z; return [W / 2 + (x - cam) * s, HY + (CAMH - y) * s]; }
function poly(pts, fill) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = fill; g.fill(); }
function groundQuad(x1, x2, z1, z2, cam, fill) { poly([P(x1, z2, 0, cam), P(x2, z2, 0, cam), P(x2, z1, 0, cam), P(x1, z1, 0, cam)], fill); }

const PAL = [
  { skyT: '#86b9ee', skyB: '#f7dcbc', ground: '#6f8d5a', side: '#a9a69e', road: '#4b4e53', line: '#f1f1f1', bld: ['#cdb9a2', '#b9c3cd', '#dbcab3', '#aab4be'], win: '#7f95aa', lit: 0, fog: '#e9e4dc' },
  { skyT: '#4e9ae8', skyB: '#d1e7fb', ground: '#6b9354', side: '#b4b1a9', road: '#515459', line: '#ffffff', bld: ['#d6c6af', '#bec9d4', '#e3d5bf', '#b0bbc6'], win: '#6f89a2', lit: 0, fog: '#e6ebef' },
  { skyT: '#2b3a6b', skyB: '#f29a6b', ground: '#4c5e3e', side: '#7e7974', road: '#3c3e44', line: '#e8e1d5', bld: ['#8b7b71', '#707985', '#9b8678', '#727b87'], win: '#3e4755', lit: 0.3, fog: '#b9a49a' },
  { skyT: '#03050a', skyB: '#131b2d', ground: '#111611', side: '#25272b', road: '#1a1c20', line: '#8d939b', bld: ['#1b1e25', '#21242c', '#191c22', '#242730'], win: '#10131a', lit: 0.4, fog: '#2a2f38' },
];

function drawWorld(v, t) {
  const p = PAL[v.time];
  const wet = v.weather === 2, grey = v.weather === 1 || v.weather === 2;
  let skyT = p.skyT, skyB = p.skyB;
  if (grey) { const k = wet ? 0.72 : 0.5; skyT = mix(skyT, v.time === 3 ? '#07090d' : '#7c8692', k); skyB = mix(skyB, v.time === 3 ? '#151a22' : '#b5bcc4', k); }
  let gr = g.createLinearGradient(0, 0, 0, HY);
  gr.addColorStop(0, skyT); gr.addColorStop(1, skyB);
  g.fillStyle = gr; g.fillRect(0, 0, W, HY + 2);
  if (v.time === 3 && !grey) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 70; i++) g.fillRect(hash(i) * W, hash(i + 50) * HY * 0.8, 1.6, 1.6); g.beginPath(); g.arc(W * 0.78, 70, 18, 0, 7); g.fillStyle = '#f4f1e6'; g.fill(); }
  if (v.time === 1 && !grey) { g.beginPath(); g.arc(W * 0.2, 60, 26, 0, 7); g.fillStyle = 'rgba(255,250,220,.9)'; g.fill(); }
  // far skyline
  g.fillStyle = mix(skyB, v.time === 3 ? '#000000' : '#5a6470', v.time === 3 ? 0.5 : 0.35);
  for (let i = 0; i < 40; i++) { const bw = 24 + hash(i * 3) * 40, bh = 10 + hash(i * 5) * 34; g.fillRect(i * 32 - 10, HY - bh, bw, bh + 2); }
  // ground, sidewalks, road
  g.fillStyle = p.ground; g.fillRect(0, HY, W, H - HY);
  const cam = v.x, Z1 = 0.7, Z2 = 400;
  const road = wet ? mix(p.road, '#000000', 0.25) : p.road;
  groundQuad(-30, -7.6, Z1, Z2, cam, mix(p.side, p.ground, 0.4));
  groundQuad(7.6, 30, Z1, Z2, cam, mix(p.side, p.ground, 0.4));
  groundQuad(-7.6, -3.6, Z1, Z2, cam, p.side); groundQuad(3.6, 7.6, Z1, Z2, cam, p.side);
  groundQuad(-3.75, 3.75, Z1, Z2, cam, road);
  groundQuad(-3.6, -3.45, Z1, Z2, cam, p.line); groundQuad(3.45, 3.6, Z1, Z2, cam, p.line);
  // kerb
  groundQuad(-3.85, -3.6, Z1, Z2, cam, mix(p.side, '#ffffff', 0.15)); groundQuad(3.6, 3.85, Z1, Z2, cam, mix(p.side, '#ffffff', 0.15));
  // centre dashes
  const k0 = Math.floor(v.z / 10);
  for (let k = k0 + 26; k >= k0; k--) {
    const za = k * 10 - v.z, zb = za + 4;
    if (zb < Z1) continue;
    groundQuad(-0.08, 0.08, Math.max(Z1, za), zb, cam, p.line);
  }
  // stop lines
  (v.lights || []).forEach(L => { const z = L.z - v.z; if (z > 1 && z < 300) groundQuad(-3.45, 3.45, z, z + 0.45, cam, v.tipStop && L === v.tipStop ? '#ff4136' : p.line); });

  drawModeExtras(v);
  // buildings (far to near)
  const B = 24, kb0 = Math.floor((v.z - 20) / B), kb1 = Math.floor((v.z + 330) / B);
  for (let k = kb1; k >= kb0; k--) {
    for (const s of [-1, 1]) {
      const id = k * 2 + (s > 0 ? 1 : 0);
      if (hash(id * 9.1) < 0.12) continue; // a gap now and then
      let zA = k * B - v.z + 2, zB = zA + 17 + hash(id) * 4;
      if (zB < 1) continue;
      const front = zA > 1; zA = Math.max(zA, 1);
      const h = 8 + hash(id * 7.3) * 20, xf = s * (9 + hash(id * 3.7) * 2.5);
      const fade = clamp(zA / 330, 0, 1) * 0.55;
      const base = mix(p.bld[Math.floor(hash(id * 1.9) * 4)], skyB, fade);
      // side wall facing the road
      poly([P(xf, zA, 0, cam), P(xf, zB, 0, cam), P(xf, zB, h, cam), P(xf, zA, h, cam)], mix(base, '#000000', 0.18));
      // windows on side wall
      for (let wz = zA + 2; wz < zB - 1.5; wz += 3.2) for (let wy = 2; wy < h - 1.5; wy += 3) {
        const lit = hash(id * 31 + wz * 3 + wy) < p.lit;
        poly([P(xf, wz, wy, cam), P(xf, wz + 1.6, wy, cam), P(xf, wz + 1.6, wy + 1.5, cam), P(xf, wz, wy + 1.5, cam)], lit ? '#c9a868' : mix(p.win, skyB, fade));
      }
      if (front) {
        const [ax, ay] = P(xf, zA, 0, cam), [bx, by] = P(xf + s * 14, zA, h, cam);
        g.fillStyle = base; g.fillRect(Math.min(ax, bx), by, Math.abs(bx - ax), ay - by);
        const sc = F / zA;
        for (let wx = 1.5; wx < 13; wx += 3) for (let wy = 2; wy < h - 1.5; wy += 3) {
          const [qx, qy] = P(xf + s * wx, zA, wy + 1.5, cam);
          const lit = hash(id * 17 + wx * 5 + wy) < p.lit;
          g.fillStyle = lit ? '#c9a868' : mix(p.win, skyB, fade);
          g.fillRect(s > 0 ? qx : qx - 1.6 * sc, qy, 1.6 * sc, 1.5 * sc);
        }
      }
    }
  }
  // trees, lamps, signs, traffic lights (far to near)
  const items = [];
  for (let k = Math.floor((v.z + 300) / 16); k >= Math.floor((v.z - 5) / 16); k--) for (const s of [-1, 1]) {
    if (hash(k * 4.3 + s) < 0.35) continue;
    items.push({ z: k * 16 + 6 - v.z, type: 'tree', x: s * 5.8, id: k * 2 + s });
  }
  for (let k = Math.floor((v.z + 300) / 34); k >= Math.floor((v.z - 5) / 34); k--) items.push({ z: k * 34 + 14 - v.z, type: 'lamp', x: 4.3 * (k % 2 ? 1 : -1) });
  for (let k = Math.floor((v.z + 300) / 300); k >= Math.floor((v.z - 5) / 300); k--) if (v.limit !== null) items.push({ z: k * 300 + 90 - v.z, type: 'sign', x: 4.6 });
  (v.lights || []).forEach(L => items.push({ z: L.z + 1 - v.z, type: 'light', x: 4.4, L }));
  items.filter(o => o.z > 1.2 && o.z < 330).sort((a, b) => b.z - a.z).forEach(o => drawItem(o, cam, p, v));
  // cars and hazard (far to near)
  const road2 = [];
  (v.cars || []).forEach(c => road2.push({ z: c.z - v.z, c }));
  (v.cones || []).forEach(c => { if (!c.hit) road2.push({ z: c.z - v.z, k: c }); });
  if (v.hazard && !v.hazard.gone) road2.push({ z: v.hazard.z - v.z, h: v.hazard });
  road2.filter(o => o.z > 1.5 && o.z < 300).sort((a, b) => b.z - a.z).forEach(o => o.k ? drawCones(o.k, o.z, cam) : o.c ? drawCar(o.c, o.z, cam, p, v) : drawCyclist(o.h, o.z, cam, v));

  // night light
  if (v.time === 3) {
    const rg = g.createRadialGradient(W / 2, H + 40, 40, W / 2, H, 520);
    rg.addColorStop(0, 'rgba(255,240,200,.28)'); rg.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = rg; g.fillRect(0, HY, W, H - HY);
  }
  if (v.weather === 3) {
    const fg = g.createLinearGradient(0, HY - 70, 0, H);
    fg.addColorStop(0, hexA(p.fog, 0.95)); fg.addColorStop(0.35, hexA(p.fog, 0.75)); fg.addColorStop(1, hexA(p.fog, 0.2));
    g.fillStyle = fg; g.fillRect(0, 0, W, H);
  }
  if (wet) drawRain(t, v.time === 3);
  drawHood(v.time);
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

function drawItem(o, cam, p, v) {
  if (o.type === 'tree') {
    const [x0, y0] = P(o.x, o.z, 0, cam), [, y1] = P(o.x, o.z, 2.2, cam), sc = F / o.z;
    g.fillStyle = v.time === 3 ? '#1b1510' : '#5b4330'; g.fillRect(x0 - 0.15 * sc, y1, 0.3 * sc, y0 - y1);
    const [cx2, cy2] = P(o.x, o.z, 3.4, cam);
    g.beginPath(); g.arc(cx2, cy2, 1.5 * sc, 0, 7);
    g.fillStyle = v.time === 3 ? '#0f1a10' : mix(['#3f7a3a', '#4c8a3f', '#356b34'][o.id & 1 ? 1 : 0], p.skyB, clamp(o.z / 330, 0, 1) * 0.5); g.fill();
  } else if (o.type === 'lamp') {
    const [x0, y0] = P(o.x, o.z, 0, cam), [, y1] = P(o.x, o.z, 5.2, cam), sc = F / o.z;
    g.fillStyle = v.time === 3 ? '#30343a' : '#6d737b'; g.fillRect(x0 - 0.06 * sc, y1, 0.12 * sc, y0 - y1);
    const [hx] = P(o.x - Math.sign(o.x) * 0.8, o.z, 5.2, cam);
    g.fillRect(Math.min(x0, hx), y1, Math.abs(hx - x0), 0.12 * sc);
    if (v.time >= 2) { const rg = g.createRadialGradient(hx, y1, 0, hx, y1, 2.4 * sc); rg.addColorStop(0, 'rgba(255,214,140,.8)'); rg.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = rg; g.beginPath(); g.arc(hx, y1, 2.4 * sc, 0, 7); g.fill(); }
  } else if (o.type === 'sign') {
    const [x0, y0] = P(o.x, o.z, 0, cam), [sx, sy] = P(o.x, o.z, 2.6, cam), sc = F / o.z;
    g.fillStyle = '#8a9097'; g.fillRect(x0 - 0.04 * sc, sy, 0.08 * sc, y0 - sy);
    g.beginPath(); g.arc(sx, sy, 0.38 * sc, 0, 7); g.fillStyle = '#e1251b'; g.fill();
    g.beginPath(); g.arc(sx, sy, 0.29 * sc, 0, 7); g.fillStyle = '#fff'; g.fill();
    if (sc > 12) { g.fillStyle = '#111'; g.font = `700 ${Math.round(0.3 * sc)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v.limit || 50), sx, sy + 0.02 * sc); }
  } else if (o.type === 'light') {
    const L = o.L, [x0, y0] = P(o.x, o.z, 0, cam), [bx, by] = P(o.x, o.z, 4.6, cam), sc = F / o.z;
    g.fillStyle = '#2b2f35'; g.fillRect(x0 - 0.07 * sc, by, 0.14 * sc, y0 - by);
    const bw = 0.42 * sc, bh = 1.15 * sc;
    g.fillStyle = '#16181c'; g.fillRect(bx - bw / 2, by - bh * 0.1, bw, bh);
    const cols = { red: ['#ff3b30', '#3a1210', '#0f2a14'], amber: ['#3a1210', '#ffb020', '#0f2a14'], green: ['#3a1210', '#3a2c0a', '#30e070'] }[L.state];
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(bx, by + bh * (0.18 + i * 0.3), bw * 0.32, 0, 7); g.fillStyle = cols[i]; g.fill();
      if ((i === 0 && L.state === 'red') || (i === 2 && L.state === 'green') || (i === 1 && L.state === 'amber')) {
        const rg = g.createRadialGradient(bx, by + bh * (0.18 + i * 0.3), 0, bx, by + bh * (0.18 + i * 0.3), bw * 1.3);
        rg.addColorStop(0, hexA(cols[i], 0.6)); rg.addColorStop(1, hexA(cols[i], 0));
        g.fillStyle = rg; g.beginPath(); g.arc(bx, by + bh * (0.18 + i * 0.3), bw * 1.3, 0, 7); g.fill();
      }
    }
  }
}
function drawCar(c, z, cam, p, v) {
  const w = 1.8, hgt = 1.4;
  const [x1, y1] = P(c.x - w / 2, z, 0, cam), [x2, y2] = P(c.x + w / 2, z, hgt, cam), sc = F / z;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x1 - 0.05 * sc, y1 - 0.08 * sc, (x2 - x1) + 0.1 * sc, 0.16 * sc);
  const body = v.time === 3 ? mix(c.color, '#000000', 0.6) : c.color;
  g.fillStyle = body; rr(x1, y2 + 0.35 * sc, x2 - x1, (y1 - y2) - 0.35 * sc - 0.12 * sc, 0.12 * sc);
  g.fillStyle = mix(body, '#000000', 0.25); rr(x1 + 0.18 * sc, y2, (x2 - x1) - 0.36 * sc, 0.45 * sc, 0.1 * sc);
  g.fillStyle = v.time === 3 ? '#0c1218' : '#2a3642'; g.fillRect(x1 + 0.26 * sc, y2 + 0.08 * sc, (x2 - x1) - 0.52 * sc, 0.3 * sc);
  const lightOn = v.time >= 2 || c.v < 5;
  g.fillStyle = lightOn ? '#ff2a1f' : '#9b1c15';
  g.fillRect(x1 + 0.06 * sc, y2 + 0.6 * sc, 0.32 * sc, 0.16 * sc); g.fillRect(x2 - 0.38 * sc, y2 + 0.6 * sc, 0.32 * sc, 0.16 * sc);
  if (lightOn && v.time >= 2) { g.fillStyle = 'rgba(255,40,30,.25)'; g.beginPath(); g.arc(x1 + 0.22 * sc, y2 + 0.68 * sc, 0.5 * sc, 0, 7); g.arc(x2 - 0.22 * sc, y2 + 0.68 * sc, 0.5 * sc, 0, 7); g.fill(); }
  g.fillStyle = '#111'; g.fillRect(x1 + 0.1 * sc, y1 - 0.14 * sc, 0.3 * sc, 0.14 * sc); g.fillRect(x2 - 0.4 * sc, y1 - 0.14 * sc, 0.3 * sc, 0.14 * sc);
}
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
function drawCyclist(h, z, cam, v) {
  if (h.kind === 'car') { drawSideCar(h, z, cam); return; }
  const sc = F / z;
  const [bx, by] = P(h.x, z, 0, cam);
  g.lineWidth = Math.max(1.5, 0.07 * sc); g.lineCap = 'round';
  g.strokeStyle = v.time === 3 ? '#9aa' : '#222';
  if (h.kind === 'child') {
    g.fillStyle = '#e84a3c'; g.fillRect(bx - 0.18 * sc, by - 1.0 * sc, 0.36 * sc, 0.5 * sc);
    g.fillStyle = '#2c3e70'; g.fillRect(bx - 0.15 * sc, by - 0.5 * sc, 0.12 * sc, 0.5 * sc); g.fillRect(bx + 0.03 * sc, by - 0.5 * sc, 0.12 * sc, 0.5 * sc);
    g.beginPath(); g.arc(bx, by - 1.15 * sc, 0.15 * sc, 0, 7); g.fillStyle = '#f0c8a0'; g.fill();
    return;
  }
  // bike seen from the side (it crosses the road)
  g.beginPath(); g.arc(bx - 0.55 * sc, by - 0.34 * sc, 0.32 * sc, 0, 7); g.stroke();
  g.beginPath(); g.arc(bx + 0.55 * sc, by - 0.34 * sc, 0.32 * sc, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(bx - 0.55 * sc, by - 0.34 * sc); g.lineTo(bx - 0.1 * sc, by - 0.75 * sc); g.lineTo(bx + 0.4 * sc, by - 0.75 * sc); g.lineTo(bx + 0.55 * sc, by - 0.34 * sc); g.stroke();
  g.fillStyle = '#f5d000'; g.fillRect(bx - 0.25 * sc, by - 1.45 * sc, 0.38 * sc, 0.62 * sc); // jacket
  g.strokeStyle = '#2c3e70'; g.beginPath(); g.moveTo(bx - 0.1 * sc, by - 0.85 * sc); g.lineTo(bx + 0.1 * sc, by - 0.45 * sc); g.stroke();
  g.beginPath(); g.arc(bx - 0.04 * sc, by - 1.6 * sc, 0.15 * sc, 0, 7); g.fillStyle = '#f0c8a0'; g.fill();
  g.beginPath(); g.arc(bx - 0.04 * sc, by - 1.66 * sc, 0.16 * sc, Math.PI, 0); g.fillStyle = '#e84a3c'; g.fill();
}
const RAIN = Array.from({ length: 170 }, (_, i) => [hash(i * 1.7), hash(i * 2.9), 0.6 + hash(i * 4.1) * 0.8]);
function drawRain(t, night) {
  g.strokeStyle = night ? 'rgba(190,210,230,.35)' : 'rgba(225,235,245,.55)'; g.lineWidth = 1.2;
  g.beginPath();
  for (const [a, b, sp] of RAIN) {
    const x = (a * W + t * 0.05 * sp) % W, y = (b * H + t * 0.9 * sp) % H;
    g.moveTo(x, y); g.lineTo(x - 4, y + 16);
  }
  g.stroke();
  g.fillStyle = night ? 'rgba(200,220,255,.08)' : 'rgba(255,255,255,.12)';
  for (let i = 0; i < 45; i++) { g.beginPath(); g.arc(hash(i * 5.5) * W, hash(i * 6.6) * H, 2 + hash(i) * 4, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(20,30,45,.12)'; g.fillRect(0, 0, W, H);
}
function drawHood(time) {
  g.fillStyle = time === 3 ? '#07080a' : '#101216';
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, H - 30); g.quadraticCurveTo(W / 2, H - 86, W, H - 30); g.lineTo(W, H); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(40, H - 36); g.quadraticCurveTo(W / 2, H - 88, W - 40, H - 36); g.stroke();
}
function drawGarage() {
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#41464e'); gr.addColorStop(1, '#2b2f35');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#34383f'; g.fillRect(0, 360, W, H - 360);
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 120) g.fillRect(x, 0, 3, 360);
  // ceiling light
  const rg = g.createRadialGradient(W / 2, 0, 10, W / 2, 0, 460); rg.addColorStop(0, 'rgba(255,248,225,.35)'); rg.addColorStop(1, 'rgba(255,248,225,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e9e6dc'; g.fillRect(W / 2 - 90, 0, 180, 10);
  // shelf + boxes
  g.fillStyle = '#5b4a3a'; g.fillRect(90, 180, 300, 10); g.fillRect(90, 270, 300, 10);
  [[100, 140, 60, 40, '#8b6a46'], [170, 150, 50, 30, '#a0794e'], [240, 130, 80, 50, '#7b5c3d'], [110, 230, 90, 40, '#6d7a86'], [220, 240, 60, 30, '#9b2f2a']].forEach(([x, y, w2, h2, c]) => { g.fillStyle = c; g.fillRect(x, y, w2, h2); });
  // pegboard with tools
  g.fillStyle = '#6a5a48'; g.fillRect(820, 130, 280, 170);
  g.fillStyle = '#2b2f35'; for (let x = 840; x < 1090; x += 20) for (let y = 145; y < 295; y += 20) g.fillRect(x, y, 3, 3);
  g.strokeStyle = '#c9ccd1'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(870, 160); g.lineTo(870, 250); g.moveTo(930, 160); g.lineTo(950, 260); g.moveTo(1010, 170); g.lineTo(1040, 240); g.stroke();
  // tyres
  g.fillStyle = '#16181b'; g.beginPath(); g.ellipse(560, 340, 70, 26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(560, 316, 70, 26, 0, 0, 7); g.fill();
  g.fillStyle = '#2a2d31'; g.beginPath(); g.ellipse(560, 316, 30, 11, 0, 0, 7); g.fill();
  drawHood(1);
}

// replay views, scripted per mistake type (6 s loop)
function replayView(m, u) {
  const base = { time: 2, weather: 0, cars: [], lights: [], z: 0, x: 1.75 };
  if (m.type === 'stop') {
    const L = { z: 70, state: u < 0.8 ? 'amber' : 'red' };
    return Object.assign(base, { z: Math.min(u, 5.6) * 12.5, lights: [L], tipStop: L, tip: 'stop' });
  }
  if (m.type === 'speed') return Object.assign(base, { z: u * 17.2, tip: 'speed' });
  if (m.type === 'mirror' || m.type === 'signal') {
    const k = clamp((u - 1.5) / 2, 0, 1), e = k * k * (3 - 2 * k);
    return Object.assign(base, { z: u * 13, x: 1.75 - 3.5 * e, cars: [{ x: 1.75, z: 40 + u * 10, v: 36, color: '#2c6fbb' }], tip: m.type, k: e });
  }
  if (m.type === 'hazard') return Object.assign(base, { time: 1, z: Math.min(u, 4) * 12, hazard: { x: clamp(6.4 - u * 2.6, 1.75, 9), z: 56, kind: m.kind || 'cyclist' }, tip: 'hazard' });
  return Object.assign(base, { z: u * 12, tip: 'other' });
}
function drawTip(v, u) {
  const tipBox = (x, y, txt, color) => {
    g.font = '700 19px -apple-system, Segoe UI, sans-serif';
    const w = g.measureText(txt).width + 28;
    g.fillStyle = 'rgba(10,14,20,.82)'; rr(x - w / 2, y - 20, w, 40, 10);
    g.fillStyle = color; g.fillRect(x - w / 2, y - 20, 5, 40);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + 2, y + 1);
  };
  g.save();
  if (v.tip === 'stop') {
    const z = v.lights[0].z - v.z;
    if (z > 1.5) {
      const [x1, y1] = P(-3.45, z, 0, v.x), [x2] = P(3.45, z, 0, v.x);
      g.strokeStyle = '#ff4136'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(x1, y1 - 6, x2 - x1, 14); g.setLineDash([]);
      tipBox(W / 2 + 40, Math.max(240, y1 - 70), 'Stop here. The light was red.', '#ff4136');
      g.strokeStyle = '#ff4136'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + 40, Math.max(240, y1 - 70) + 20); g.lineTo(W / 2 + 40, y1 - 10); g.stroke();
    } else tipBox(W / 2 + 40, 240, 'Stop here. The light was red.', '#ff4136');
  } else if (v.tip === 'speed') {
    tipBox(W / 2 + 40, 240, 'You drove 62 km/h here. Slow down to 50.', '#ffb020');
    g.font = '800 54px -apple-system, sans-serif'; g.fillStyle = '#ff7b72'; g.textAlign = 'center'; g.fillText('62', W / 2 - 30, H - 120);
    g.font = '600 18px sans-serif'; g.fillStyle = '#ddd'; g.fillText('km/h', W / 2 + 40, H - 112);
  } else if (v.tip === 'mirror') {
    tipBox(W / 2 + 40, 240, 'A car was coming. Check the mirror before you move over.', '#ffb020');
    g.strokeStyle = '#ffb020'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, 220); g.lineTo(W / 2, 62); g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 8, 72); g.lineTo(W / 2, 60); g.lineTo(W / 2 + 8, 72); g.stroke();
  } else if (v.tip === 'signal') {
    tipBox(W / 2 + 40, 240, 'Turn on the left indicator first, then move over.', '#c2cad3');
    if (Math.floor(u * 2.5) % 2 === 0) { g.fillStyle = '#3be37b'; g.font = '900 46px sans-serif'; g.textAlign = 'center'; g.fillText('◀', W / 2 - 160, H - 120); }
  } else if (v.tip === 'hazard') {
    tipBox(W / 2 + 40, 240, 'Brake as soon as you see the ' + v.hazard.kind + '.', '#ff4136');
  }
  g.restore();
}

// ------------------------------------------------------------------ main draw
function currentView() {
  const s = st.screen;
  if (s === 'S5' || s === 'S6') {
    const d = st.drive;
    return { time: d.time, weather: d.weather, z: d.z, x: d.x, cars: d.cars, lights: d.lights, hazard: d.hazard, limit: d.limit, cones: d.cones, laneEnd: d.move === 'merge' ? RAMP_END : 0, finish: d.kind === 'race' ? RACE_LEN : null };
  }
  if (s === 'S4') { const pv = condPreview(); return { time: pv[0], weather: pv[1], z: 40, x: 1.75, cars: [], lights: [] }; }
  return { time: 1, weather: 0, z: 40, x: 1.75, cars: [{ x: -1.75, z: 95, v: 0, color: '#c0392b' }], lights: [] };
}
let fadeAlpha = 0;
function draw(t) {
  const s = st.screen;
  if (s === 'REAL' || s === 'S1') drawGarage();
  else if (s === 'S7B' && st.replay) {
    const u = ((t - st.replay.start) / 1000) % 6.5;
    const v = replayView(st.replay.m, u);
    drawWorld(v, t); drawTip(v, u);
  } else if (s === 'S8') {
    const e = t - st.s8.start;
    if (e < EXIT_FADE) { drawWorld(currentViewExit(), t); g.fillStyle = `rgba(0,0,0,${e / EXIT_FADE})`; g.fillRect(0, 0, W, H); }
    else { drawGarage(); }
  } else if ((s === 'S5' || s === 'S6') && (st.drive.move === 'park' || st.drive.move === 'round')) drawTopDown(st.drive);
  else { drawWorld(currentView(), t); if (s === 'S5' && st.drive.kind === 'race') drawCountdown(st.drive); }
  // fade in to the virtual world after start
  if (st.fadeIn && t - st.fadeIn < 700) { g.fillStyle = `rgba(0,0,0,${1 - (t - st.fadeIn) / 700})`; g.fillRect(0, 0, W, H); }
  // mirror look
  $('#mirror-rear').classList.toggle('look', t < st.mirrorUntil || (s === 'S7B' && st.replay && st.replay.m.type === 'mirror'));
  // instructor's drawing on the windshield
  const ik = $('#ink'), ix = ik.getContext('2d');
  ix.clearRect(0, 0, W, H);
  if (st.ink.strokes.length && st.sim) drawInk(ix, W, H, t);
}
function currentViewExit() { return { time: 1, weather: 0, z: 40, x: 1.75, cars: [], lights: [] }; }

// ------------------------------------------------------------------ HUD per frame
function updateHUD(t) {
  // wheel + controls
  $('#wheel').style.transform = `rotate(${st.wheel}deg)`;
  $('#gas').classList.toggle('on', st.keys.gas);
  $('#brake').classList.toggle('on', st.brake);
  $('#gear-val').textContent = st.screen === 'S5' && st.drive && st.drive.move === 'park' ? (st.drive.rev ? 'R' : 'D') : st.sim ? 'P (locked)' : st.gear;
  $('#hb-val').textContent = st.handbrake ? 'ON' : 'OFF';
  $('#hb-btn').classList.toggle('on', st.handbrake);
  const d = st.drive;
  const blink = d && st.screen === 'S5' ? d.blink : null, ph = Math.floor(t / 350) % 2 === 0;
  $('#ind-l').classList.toggle('on', blink === 'L' && ph);
  $('#ind-r').classList.toggle('on', blink === 'R' && ph);
  $('#ind-l').classList.toggle('flash', (st.flashStalk.L || 0) > t);
  $('#ind-r').classList.toggle('flash', (st.flashStalk.R || 0) > t);
  $('#hazard-btn').classList.toggle('on', st.screen === 'S6' && ph);
  $('#mirror-btn').classList.toggle('flash', t < st.mirrorUntil);

  // brake-hold ring / EXIT fill
  if (st.brakeHold && !st.brakeHold.fired) {
    const p = (t - st.brakeHold.start) / EXIT_HOLD;
    if (p > 0.22) showRing(p); else hideRing();
  }
  if (st.exitTouch && !st.exitTouch.fired) {
    const f = $('#exit-btn .fill'); if (f) f.style.width = clamp((t - st.exitTouch.start) / EXIT_HOLD, 0, 1) * 100 + '%';
  }

  // driving HUD
  if (st.screen === 'S5' && d) {
    const sp = $('#speedo'), realSpeed = d.kind !== 'move' && d.kind !== 'race';
    sp.className = 'glass' + (realSpeed && d.v > 53 ? ' over' : '');
    sp.innerHTML = `<span class="blink ${d.blink === 'L' && ph ? 'on' : ''}">&#9664;</span><span class="spd">${Math.round(Math.abs(d.v))}</span><span class="unit">km/h</span>${d.limit ? `<span class="limit">${d.limit}</span>` : ''}<span class="blink ${d.blink === 'R' && ph ? 'on' : ''}">&#9654;</span>${realSpeed ? `<span class="mist">${d.mistakes.length} mistake${d.mistakes.length === 1 ? '' : 's'}</span>` : ''}`;
    if (!realSpeed) { /* moves and races have their own rules */ }
    else if (d.v > 53 && t > st.cueUntil - 2800) cue('speed', 'Too fast: ' + Math.round(d.v) + ' / 50', false);
    // Part 3, issue 5: a soft cue before it counts as a mistake (no mistake is added here)
    else if (d.v > 50.5 && d.v <= 53 && t > st.cueUntil) { cue('speed', 'Ease off a little: ' + Math.round(d.v) + ' / 50', false); $('#cue').classList.add('soft'); st.cueUntil = now() + 1500; }
    if (realSpeed && d.v > 50.5 && d.v <= 53) sp.classList.add('warn');
  }
  if (st.screen === 'S5' || st.screen === 'S6') {
    const ti = $('#topinfo');
    const label = d.kind === 'spot' ? 'Practice: ' + MI[d.spotType].title.replace('\n', ' ') : d.route ? d.route.name : d.lesson ? 'Lesson with ' + instrName() : 'Free drive';
    let spot = '';
    if (d.route && d.kind !== 'spot') {
      const idx = Object.keys(d.spotsShown).map(Number).filter(i => d.t - d.spotsShown[i] < 6)[0];
      if (idx != null) spot = ` &middot; <span class="spot">Hard spot ahead: ${esc(d.route.spots[idx].label)}</span>`;
    }
    ti.className = 'glass';
    ti.innerHTML = d.kind === 'move' || d.kind === 'race' ? modeLabel(d) : `<b>${esc(label)}</b> &middot; ${TIMES[d.time]} &middot; ${WEATHERS[d.weather]} &middot; ${fmt(d.t)}${spot}`;
  }
  if (!st.frozen) {
    if (st.cueUntil && t > st.cueUntil) { $('#cue').style.display = 'none'; st.cueUntil = 0; }
    if (st.toastUntil && t > st.toastUntil) { $('#toast').style.display = 'none'; st.toastUntil = 0; }
    if (st.msgUntil && t > st.msgUntil) { $('#instr-msg').style.display = 'none'; st.msgUntil = 0; }
    if (st.bannerUntil && t > st.bannerUntil) { $('#hazard-banner').className = ''; st.bannerUntil = 0; }
    if (st.coachUntil && t > st.coachUntil) { $('#coach').style.display = 'none'; st.coachUntil = 0; }
    if (st.phone.flash && t > (st.phone.flashUntil || 0)) { st.phone.flash = null; renderPhone(); }
  }
  // S8 text
  if (st.screen === 'S8' && st.s8) {
    const e = t - st.s8.start, f = $('#fade');
    if (e < EXIT_FADE) { f.style.opacity = 1; f.style.background = 'transparent'; f.innerHTML = '<div class="big">Leaving simulation&hellip;</div>'; }
    else { f.style.opacity = 1; f.style.background = 'rgba(0,0,0,.35)'; f.innerHTML = '<div class="big">Real mode.</div><div class="sub">The car can move.</div>'; }
  }
  // instructor phone live line
  if (st.phone.role === 'instructor' && st.instr.joined && (insFrame++ % 2 === 0)) {
    drawInstructorView();
    const live = $('.ins-live');
    if (live && d) live.innerHTML = `&#9679; LIVE &middot; ${Math.round(d.v)} km/h &middot; ${d.mistakes.length} mistake${d.mistakes.length === 1 ? '' : 's'}`;
  }
  if (T.cur && T.cur.running) $('#tp-status').innerHTML = statusText();
}

// ------------------------------------------------------------------ main loop
function update(dt, t) {
  // wheel by keys (stays where you leave it in menus, centres itself while driving)
  if (!st.drag) {
    const driving = st.screen === 'S5';
    const sp = driving ? 170 : 150;
    if (st.keys.left && !st.keys.right) st.wheel -= sp * dt;
    else if (st.keys.right && !st.keys.left) st.wheel += sp * dt;
    else if (driving && st.drive && st.drive.v > 2) st.wheel -= Math.sign(st.wheel) * Math.min(Math.abs(st.wheel), (st.drive.move === 'park' ? 0 : st.drive.move === 'round' ? 70 : 220) * dt);
    st.wheel = clamp(st.wheel, -135, 135);
  }
  if (st.brakeHold && !st.brakeHold.fired && t - st.brakeHold.start >= EXIT_HOLD) {
    st.brakeHold.fired = true; hideRing(); taskHook('exit_try'); startExit('brake_hold');
  } else if (st.brakeHold && !st.brakeHold.fired && t - st.brakeHold.start >= 300 && !st.brakeHold.tried) {
    st.brakeHold.tried = true; if (st.screen !== 'S1') taskHook('exit_try');
  }
  if (st.exitTouch && !st.exitTouch.fired && t - st.exitTouch.start >= EXIT_HOLD) { st.exitTouch.fired = true; startExit('exit_button'); }
  if (st.screen === 'S5' && st.drive) updateDrive(dt);
  // Part 3, issue 1: brake held while standing still in a drive -> tell how to leave
  if (st.driveHold && st.screen === 'S5' && st.drive && st.drive.kind !== 'move') {
    if (st.drive.v > 2) st.driveHold.start = t;
    else if (!st.driveHold.done && t - st.driveHold.start >= EXIT_HOLD) { st.driveHold.done = true; showExitCoach(); }
  }
  if (st.screen === 'S8' && st.s8) updateExit(t);
  if (st.instr.invited && !st.instr.joined && t >= st.instr.joinAt) instrJoin();
  if (st.dialOpts) updateDial();
  if (st.screen === 'S4') updateCond(false);
}
let lastT = now();
function loop() {
  const t = now(), dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  if (!st.frozen) update(dt, t);
  draw(t);
  updateHUD(t);
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ fit the 1600x900 stage into the window
// On a phone (people scan the QR code) the windshield fills the screen and the car controls
// lie on top of it as touch controls; the driver's phone opens as a sheet.
const MOBILE = params.has('mobile') || (window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
document.body.classList.toggle('mobile', MOBILE);
function fit() {
  const w = MOBILE ? 1218 : 1600, h = MOBILE ? 576 : 900;
  const s = Math.min(window.innerWidth / w, window.innerHeight / h);
  const el = $('#stage');
  el.style.transform = `scale(${s})`;
  el.style.left = Math.max(0, (window.innerWidth - w * s) / 2) + 'px';
  el.style.top = Math.max(0, (window.innerHeight - h * s) / 2) + 'px';
}
function phoneOpen(on) { document.body.classList.toggle('phone-open', on); }
$('#phone-open').addEventListener('click', () => phoneOpen(true));
$('#phone-close').addEventListener('click', () => phoneOpen(false));
document.addEventListener('contextmenu', e => { if (MOBILE) e.preventDefault(); });
window.addEventListener('resize', fit);

// ------------------------------------------------------------------ test panel (facilitator)
const TASKS = {
  T1: { name: 'Start simulation mode, drive a little, go back to real mode', screen: 'REAL' },
  T2: { name: 'Practise the test route at night in the rain', screen: 'S2' },
  T3: { name: 'Find your last drive and watch your worst mistake again', screen: 'S2' },
  T4: { name: 'Invite your instructor, then react to the hazard', screen: 'S2' },
};
function toggleTest(force) {
  const p = $('#testpanel');
  const show = force !== undefined ? force : p.classList.contains('hidden');
  p.classList.toggle('hidden', !show);
  if (show) renderTable();
}
function setupTask(id) {
  if (T.cur && T.cur.ended && !T.cur.saved) saveRow();
  st.phone.hideInstr = $('#tp-hideinstr').checked;
  resetWorld(TASKS[id].screen);
  st.sim = TASKS[id].screen !== 'REAL';
  renderScreen();
  T.cur = {
    id, pid: $('#tp-pid').value.trim() || '?', type: $('#tp-type').value, running: false, ended: false, saved: false,
    start: 0, time: null, outcome: '', assists: 0,
    m: { backs: 0, undev: 0, driven: 0, simOn: null, driveStart: null, exitTry: null, simOff: null, wrongStarts: 0, wrongReplays: 0, invite: null, hazardRT: '', hazardResult: '' },
  };
  $$('#testpanel [data-task]').forEach(b => b.classList.toggle('sel', b.dataset.task === id));
  $('#tp-status').className = ''; $('#tp-status').innerHTML = `<b>${id} is set up.</b> ${esc(TASKS[id].name)}. Read the task card, then press <b>Start timer</b> (the panel hides).`;
  $('#tp-est').value = ''; $('#tp-notes').value = '';
}
function startTask() {
  const c = T.cur; if (!c || c.running || c.ended) return;
  c.running = true; c.start = now();
  log('task_start', c.id);
  toggleTest(false);
}
function statusText() {
  const c = T.cur, tt = (now() - c.start) / 1000;
  return `<b>${c.id} running</b> &middot; ${fmt(tt)} &middot; participant ${esc(c.pid)} (${esc(c.type)}) &middot; help given: ${c.assists} &middot; back: ${c.m.backs} &middot; under dev: ${c.m.undev}`;
}
function finishTask(outcome) {
  const c = T.cur; if (!c || !c.running) return;
  c.running = false; c.ended = true;
  c.time = (now() - c.start) / 1000;
  c.outcome = outcome;
  T.events.push({ pid: c.pid, session: c.type, task: c.id, t_ms: Math.round(c.time * 1000), screen: st.screen, event: 'task_end', data: JSON.stringify(outcome) });
  toggleTest(true);
  const s = $('#tp-status'); s.className = 'done';
  s.innerHTML = `<b>${c.id} ended: ${esc(outcome)}</b> in ${c.time.toFixed(1)} s. Now ask: <i>"How long do you think that took?"</i> Type the answer and press <b>Save row</b>.`;
  $('#tp-est').focus();
}
function saveRow() {
  const c = T.cur; if (!c || !c.ended || c.saved) return;
  const m = c.m;
  const r = (x) => x == null || x === '' ? '' : +(+x).toFixed(1);
  T.results.push({
    participant: c.pid, session: c.type, task: c.id, outcome: c.outcome + (c.assists && c.outcome === 'Completed' ? ' with help' : ''),
    time_s: r(c.time), estimate_s: $('#tp-est').value, help_given: c.assists, back_presses: m.backs, under_dev_hits: m.undev,
    t1_time_to_sim_on_s: c.id === 'T1' ? r(m.simOn) : '', t1_drive_s: c.id === 'T1' ? r(m.driven) : '',
    t1_exit_s: c.id === 'T1' && m.exitTry != null && m.simOff != null ? r(m.simOff - m.exitTry) : '',
    t2_wrong_starts: c.id === 'T2' ? m.wrongStarts : '', t3_wrong_replays: c.id === 'T3' ? m.wrongReplays : '',
    t4_invite_s: c.id === 'T4' ? r(m.invite) : '', t4_reaction_s: c.id === 'T4' ? m.hazardRT : '', t4_hazard_result: c.id === 'T4' ? m.hazardResult : '',
    notes: $('#tp-notes').value.replace(/\s+/g, ' ').trim(), saved_at: new Date().toISOString(),
  });
  c.saved = true; saveT(); renderTable();
  $('#tp-status').className = ''; $('#tp-status').innerHTML = 'Row saved. Pick the next task.';
}
function renderTable() {
  const rows = T.results.slice(-14);
  $('#tp-table').innerHTML = '<tr><th>P</th><th>Session</th><th>Task</th><th>Outcome</th><th>Time (s)</th><th>Estimate (s)</th><th>Help</th></tr>' +
    rows.map(r => `<tr><td>${esc(r.participant)}</td><td>${esc(r.session)}</td><td>${r.task}</td><td>${esc(r.outcome)}</td><td>${r.time_s}</td><td>${esc(r.estimate_s)}</td><td>${r.help_given}</td></tr>`).join('');
}
function toCSV(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return cols.join(',') + '\n' + rows.map(r => cols.map(c => q(r[c])).join(',')).join('\n');
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function taskHook(evt, data) {
  const c = T.cur; if (!c || !c.running) return;
  const tt = (now() - c.start) / 1000, m = c.m;
  if (c.id === 'T1') {
    if (evt === 'sim_on' && m.simOn == null) m.simOn = tt;
    if (evt === 'drive_start' && m.driveStart == null) m.driveStart = tt;
    if (evt === 'exit_try' && m.exitTry == null && m.driveStart != null) m.exitTry = tt;
    if (evt === 'sim_off') { m.simOff = tt; if (m.exitTry == null) m.exitTry = tt - (EXIT_HOLD + EXIT_FADE) / 1000; if (m.driven >= 3) finishTask('Completed'); else log('note', 'left without driving'); }
  } else if (c.id === 'T2') {
    if (evt === 'drive_start') {
      const ok = data.route && data.route.id === 'test' && data.time === 3 && data.weather === 2;
      if (ok) finishTask('Completed'); else { m.wrongStarts++; log('wrong_start'); }
    }
  } else if (c.id === 'T3') {
    if (evt === 'replay_open') { if (data.worst && data.canned) finishTask('Completed'); else { m.wrongReplays++; } }
  } else if (c.id === 'T4') {
    if (evt === 'invite_sent' && m.invite == null) m.invite = tt;
    if (evt === 'hazard_done') { m.hazardRT = data.rt == null ? '' : data.rt; m.hazardResult = data.result; finishTask(data.rt != null ? 'Completed' : 'Completed, did not brake'); }
  }
}
$$('#testpanel [data-task]').forEach(b => b.addEventListener('click', () => setupTask(b.dataset.task)));
$('#tp-start').addEventListener('click', startTask);
$('#tp-help').addEventListener('click', () => { if (T.cur && T.cur.running) { T.cur.assists++; log('help_given'); } });
$('#tp-giveup').addEventListener('click', () => finishTask('Gave up'));
$('#tp-end').addEventListener('click', () => finishTask('Completed (ended by us)'));
$('#tp-hazard').addEventListener('click', () => { if (!sendHazard('cyclist')) alert('The participant is not driving right now.'); });
$('#tp-save').addEventListener('click', saveRow);
$('#tp-hideinstr').addEventListener('change', e => { st.phone.hideInstr = e.target.checked; if (e.target.checked) st.phone.role = 'driver'; renderPhone(); });
$('#tp-dl').addEventListener('click', () => download('simdrive_results.csv', toCSV(T.results)));
$('#tp-dle').addEventListener('click', () => download('simdrive_events.csv', toCSV(T.events)));
$('#tp-clear').addEventListener('click', () => { if (confirm('Delete all saved results and events from this browser?')) { T.results = []; T.events = []; saveT(); renderTable(); } });

// ------------------------------------------------------------------ screenshot states (for the report)
function shot(name) {
  st.phone.hideInstr = false;
  const S = (scr) => { resetWorld(scr); st.sim = scr !== 'REAL' && scr !== 'S1'; renderScreen(); };
  const drive = (o, z, v) => { st.drive = newDrive(o); st.drive.z = z; st.drive.v = v; st.drive.t = 134; };
  switch (name) {
    case 'real': S('REAL'); break;
    case 's1': S('S1'); break;
    case 's1fail': S('S1'); st.handbrake = false; renderScreen(); break;
    case 's2': S('S2'); st.wheel = -15; renderScreen(); break;
    case 'hold': S('S2'); st.wheel = -15; renderScreen(); st.brakeHold = { start: now() - 1200, fired: false, screen: 'S2' }; showRing(0.6); break;
    case 's3r': S('S3R'); st.wheel = -62; renderScreen(); break;
    case 's3m': S('S3M'); st.wheel = -20; renderScreen(); break;
    case 's4': S('S2'); st.scenario = { kind: 'route', route: ROUTES[0] }; st.from4 = 'S3R'; st.cond = { dial: 1, vals: [3, 0, 1] }; st.screen = 'S4'; st.wheel = 22; renderScreen(); break;
    case 's5': S('S2'); drive({ kind: 'route', route: ROUTES[0], time: 3, weather: 2, traffic: 1 }, 118, 47); st.drive.spotsShown = { 0: 133 }; st.drive.mistakes = [{ type: 'mirror', at: 101, text: '' }]; st.screen = 'S5'; renderScreen(); cue('mirror', MI.mirror.cue, false); break;
    case 's5day': S('S2'); drive({ kind: 'free', time: 1, weather: 0, traffic: 1 }, 52, 57); st.screen = 'S5'; renderScreen(); cue('speed', 'Too fast: 57 / 50', false); break;
    case 's6': S('S2'); drive({ kind: 'route', route: ROUTES[0], time: 3, weather: 2, traffic: 1 }, 118, 0); st.screen = 'S6'; st.wheel = -70; renderScreen(); break;
    case 's7': S('S2'); st.reviewSession = CANNED; st.reviewList = CANNED.mistakes.slice().sort((a, b) => (MI[b.type].sev - MI[a.type].sev) || (a.at - b.at)); st.screen = 'S7'; st.wheel = -75; renderScreen(); break;
    case 's7b': S('S2'); st.reviewSession = CANNED; st.reviewList = CANNED.mistakes.slice().sort((a, b) => (MI[b.type].sev - MI[a.type].sev) || (a.at - b.at)); st.replay = { m: st.reviewList[0], start: now() - 3900 }; st.screen = 'S7B'; st.wheel = -70; renderScreen(); break;
    case 's7bm': S('S2'); st.reviewSession = CANNED; st.reviewList = CANNED.mistakes.slice().sort((a, b) => (MI[b.type].sev - MI[a.type].sev) || (a.at - b.at)); st.replay = { m: st.reviewList[1], start: now() - 2700 }; st.screen = 'S7B'; st.wheel = -70; renderScreen(); break;
    case 's8': S('S2'); st.s8 = { start: now() - 1500, method: 'brake_hold', off: true }; st.sim = false; st.screen = 'S8'; renderScreen(); break;
    case 'lesson': S('LESSON'); st.wheel = 5; renderScreen(); break;
    case 'lessonjoined': S('LESSON'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; st.phone.screen = 'P2'; renderScreen(); toast(ico('check') + 'Mr. Demir joined your session.<br><span style="font-weight:400;font-size:15px;color:#c9d1da">He can see your view and talk to you.</span>', 99999, 'good', true); break;
    case 'hazard': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 0, lesson: true }, 150, 44); st.screen = 'S5'; renderScreen(); sendHazard('cyclist'); st.drive.hazard.x = 2.6; st.phone.role = 'instructor'; renderPhone(); break;
    case 'race': S('RACE'); st.wheel = 0; renderScreen(); break;
    case 'racedrive': S('S2'); startRace(['can', 'elif']); Object.assign(st.drive, { count: 0, raceT: 14.2, z: 420, v: 128, x: 1.4 }); st.drive.rivals[0].z = 436; st.drive.rivals[1].z = 408; break;
    case 'park': S('S2'); startMove('park'); Object.assign(st.drive, { px: 1, py: 5.6, h: -0.6, rev: true, v: -4, step: 2 }); renderPanel(); break;
    case 'hill': S('S2'); startMove('hill'); st.drive.step = 1; renderPanel(); break;
    case 'round': S('S2'); startMove('round'); Object.assign(st.drive, { px: 14, py: -4, h: 0.25, step: 1, entered: true }); renderPanel(); break;
    case 'merge': S('S2'); startMove('merge'); Object.assign(st.drive, { z: 230, v: 70, step: 3, blink: 'L' }); st.drive.cars.forEach((c, i) => { c.z = 190 + i * 55; }); renderPanel(); break;
    case 'p8': S('REAL'); st.phone.nr = { name: 'To school', pts: [[12, 80], [34, 58], [58, 52], [80, 22]], spots: ['Roundabout'] }; st.phone.screen = 'P8'; renderPhone(); break;
    case 'hazcar': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 0, lesson: true }, 150, 44); st.screen = 'S5'; renderScreen(); sendHazard('car'); st.drive.hazard.x = 2.6; st.bannerUntil = 0; $('#hazard-banner').className = ''; break;
    case 'p1': S('REAL'); break;
    case 'p2': S('REAL'); st.phone.screen = 'P2'; st.phone.sel = 'demir'; renderPhone(); break;
    case 'p4': S('REAL'); st.phone.screen = 'P4'; renderPhone(); break;
    case 'p5': S('REAL'); st.phone.screen = 'P5'; renderPhone(); break;
    case 'p6': S('REAL'); st.phone.screen = 'P6'; renderPhone(); break;
    case 'p7': S('REAL'); st.phone.screen = 'P7'; renderPhone(); break;
    case 'p7del': S('REAL'); st.phone.screen = 'P7'; st.phone.sheet = { type: 'delete' }; renderPhone(); break;
    case 'p3wait': S('REAL'); st.phone.role = 'instructor'; renderPhone(); break;
    case 'p3sheet': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 0, lesson: true }, 90, 38); st.screen = 'S5'; renderScreen(); st.phone.role = 'instructor'; st.phone.sheet = { type: 'hazard' }; renderPhone(); break;
    case 'panel': S('REAL'); toggleTest(true); $('#tp-pid').value = 'U3'; setupTask('T2'); break;
    // ---- Part 3 screenshots
    case 'coach': S('S2'); drive({ kind: 'route', route: ROUTES[0], time: 3, weather: 2, traffic: 1 }, 300, 0); st.drive.lights[0].state = 'red'; st.screen = 'S5'; renderScreen(); st.brake = true; showExitCoach(); break;
    case 's6v3': S('S2'); drive({ kind: 'route', route: ROUTES[0], time: 3, weather: 2, traffic: 1 }, 118, 0); st.screen = 'S6'; st.wheel = 80; renderScreen(); break;
    case 's4v3': S('S2'); st.scenario = { kind: 'route', route: ROUTES[0] }; st.from4 = 'S3R'; st.cond = { dial: 2, vals: [3, 2, 1], justSaved: { dial: 1, until: 0 } }; st.screen = 'S4'; st.wheel = 0; renderScreen(); break;
    case 'lessonv3': S('LESSON'); st.wheel = 5; renderScreen(); break;
    case 'lessonnudge': S('LESSON'); st.wheel = 5; renderScreen(); openInviteOnPhone(); st.phone.sel = null; renderPhone(); st.toastUntil = 0; break;
    case 'lessonwait': S('LESSON'); st.instr = { invited: true, joined: false, joinAt: now() + 1e9, who: PEOPLE[0] }; renderScreen(); break;
    case 'p5v3': S('REAL'); st.phone.screen = 'P5'; renderPhone(); break;
    case 'p5sent': S('S2'); st.phone.screen = 'P5'; sendReplayToCar(0); st.phone.flashUntil = now() + 1e9; st.replay.start = now() - 3900; renderPhone(); break;
    case 'p5real': S('REAL'); st.phone.screen = 'P5'; sendReplayToCar(0); st.phone.flashUntil = now() + 1e9; renderPhone(); break;
    case 'speedsoft': S('S2'); drive({ kind: 'free', time: 1, weather: 0, traffic: 1 }, 52, 52); st.screen = 'S5'; renderScreen(); cue('speed', 'Ease off a little: 52 / 50', false); $('#cue').classList.add('soft'); break;
    case 'spot': S('S2'); st.reviewSession = CANNED; st.reviewList = sortedMistakes(CANNED); startSpot(st.reviewList[0]); st.drive.z = 62; st.drive.v = 24; st.drive.t = 6; st.drive.lights[0].state = 'red'; break;
    case 'spotok': S('S2'); st.reviewSession = CANNED; st.reviewList = sortedMistakes(CANNED); st.spot = { m: st.reviewList[0], tries: 2, wins: 1, ok: true }; st.screen = 'SPOT'; st.wheel = -70; renderScreen(); break;
    case 'spotno': S('S2'); st.reviewSession = CANNED; st.reviewList = sortedMistakes(CANNED); st.spot = { m: st.reviewList[1], tries: 1, wins: 0, ok: false }; st.screen = 'SPOT'; st.wheel = -70; renderScreen(); break;
    case 'comfort': S('S2'); drive({ kind: 'route', route: ROUTES[0], time: 1, weather: 0, traffic: 1 }, 118, 0); st.screen = 'COMFORT'; st.wheel = -30; renderScreen(); break;
    case 'comfortdrive': S('S2'); drive({ kind: 'free', time: 1, weather: 0, traffic: 1 }, 52, 40); setComfort(true, true); st.screen = 'S5'; renderScreen(); break;
    case 'draw': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 1, lesson: true }, 96, 30); st.drive.lights[0].z = 150; st.drive.lights[0].state = 'red'; st.screen = 'S5'; renderScreen();
      st.ink.on = true; { const pts = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2.1; pts.push([0.5 + 0.075 * Math.cos(a), 0.415 + 0.05 * Math.sin(a)]); } const arr = [[0.36, 0.62], [0.42, 0.56], [0.46, 0.5]]; st.ink.strokes = [{ pts, at: now() + 1e7 }, { pts: arr, at: now() + 1e7 }, { pts: [[0.43, 0.49], [0.46, 0.5], [0.455, 0.535]], at: now() + 1e7 }]; }
      instrSay('Look at what I am drawing. Stop at this line.', 99999); st.phone.role = 'instructor'; renderPhone(); break;
    case 'talk': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 0, lesson: true }, 120, 38); st.screen = 'S5'; renderScreen(); instrSay(TALK[0], 99999); st.phone.role = 'instructor'; st.phone.sheet = { type: 'talk' }; renderPhone(); break;
    case 'p3v3': S('S2'); st.instr = { invited: true, joined: true, joinAt: 0, who: PEOPLE[0] }; drive({ kind: 'lesson', time: 1, weather: 0, traffic: 0, lesson: true }, 120, 38); st.screen = 'S5'; renderScreen(); st.phone.role = 'instructor'; renderPhone(); break;
    case 'p7v3': S('REAL'); setComfort(true, false); st.phone.screen = 'P7'; renderPhone(); break;
  }
  st.frozen = true;
  if (st.dialOpts) { st.lastAim = -1; updateDial(); }
  if (st.screen === 'S4') updateCond(true);
}

// ------------------------------------------------------------------ start
setupCanvas();
fit();
renderScreen();
renderPhone();
if (SHOT) { document.body.classList.add('shot'); setTimeout(() => shot(SHOT), 30); }
requestAnimationFrame(loop);
