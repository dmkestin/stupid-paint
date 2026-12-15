/* ---------------- AUDIO (all synthesized, no files) ---------------- */
let ac = null, master = null, noiseBuf = null;
function audio() {
  if (muted) return null;
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(a) { const s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

/* ---------------- FART SYNTHESIS ----------------
   Each fart is rendered sample by sample. The source is a train of pulses (a flapping sphincter, to be
   blunt) whose spacing follows a pitch contour plus random jitter. Each pulse rings at a "flap"
   frequency and dies away before the next one, which gives the raspy buzz. On top: slow amplitude
   flutter, breathy noise, optional wet bubbles, and a body resonance filter on playback. */
const FARTS = {
  trumpet:    { name: 'The Classic Trumpet',        short: 'Trumpet',     dur: [0.35, 0.9], f0: [95, 150],  end: [0.75, 0.95], jitter: 0.06, flutter: 0.25, wet: 0,  breath: 0.08, flap: [3, 4.5],   damp: 2.6, lp: 2200, vib: [5, 0.04] },
  squeaker:   { name: 'The Squeaker',               short: 'Squeaker',    dur: [0.15, 0.45], f0: [260, 420], end: [1.15, 1.6], jitter: 0.04, flutter: 0.15, wet: 0,  breath: 0.05, flap: [2.2, 3],   damp: 2.2, lp: 3400 },
  rumbler:    { name: 'The Tectonic Rumbler',       short: 'Rumbler',     dur: [0.9, 1.8],  f0: [36, 58],   end: [0.8, 1.1],  jitter: 0.22, flutter: 0.5,  wet: 4,  breath: 0.12, flap: [4, 7],     damp: 3.2, lp: 1100 },
  wet:        { name: 'The Wet One (see a doctor)', short: 'Wet One',     dur: [0.4, 1.0],  f0: [70, 110],  end: [0.6, 0.9],  jitter: 0.18, flutter: 0.45, wet: 38, breath: 0.22, flap: [3, 5],     damp: 3,   lp: 2600 },
  machinegun: { name: 'The Machine Gun',            short: 'Machine Gun', dur: [0.6, 1.1],  f0: [90, 140],  end: [0.8, 1],    jitter: 0.08, flutter: 0.2,  wet: 0,  breath: 0.06, flap: [3, 4],     damp: 2.6, lp: 2400, gaps: [0.07, 0.05] },
  balloon:    { name: 'The Deflating Balloon',      short: 'Balloon',     dur: [1.0, 1.8],  f0: [320, 480], end: [0.18, 0.3], jitter: 0.03, flutter: 0.12, wet: 0,  breath: 0.04, flap: [1.8, 2.4], damp: 2,   lp: 3600, vib: [9, 0.06] },
  sbd:        { name: 'The Silent But Deadly',      short: 'SBD',         dur: [1.2, 2.0],  f0: [40, 60],   end: [1, 1],      jitter: 0.3,  flutter: 0.3,  wet: 0,  breath: 1,    flap: [3, 4],     damp: 3,   lp: 900, buzz: 0.05, vol: 0.35 },
};
const FART_BAG = ['trumpet', 'trumpet', 'trumpet', 'rumbler', 'rumbler', 'wet', 'wet', 'machinegun', 'machinegun', 'balloon', 'squeaker', 'sbd'];
const LEGEND = { name: 'The Legendary', short: 'LEGENDARY' };
const heardTypes = new Set();

function renderFart(a, spec, opt = {}) {
  const sr = a.sampleRate, dur = opt.dur ?? R(...spec.dur), n = Math.max(1, Math.floor(sr * dur));
  const buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const f0 = opt.f0 ?? R(...spec.f0), fEnd = f0 * (opt.end ?? R(...spec.end)), flapMul = R(...spec.flap), buzz = spec.buzz ?? 1;
  const tail = Math.min(0.08, dur * 0.3);
  let next = 0, pe = 0, fp = 0, flut = 1, flutT = 1, lpN = 0, wetEnv = 0, wetF = 0, wetP = 0, peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, u = i / n;
    let fq = f0 * Math.pow(fEnd / f0, u);
    if (spec.vib) fq *= 1 + spec.vib[1] * Math.sin(2 * Math.PI * spec.vib[0] * t);
    if (opt.notes) fq = opt.notes[Math.min(opt.notes.length - 1, Math.floor(u * opt.notes.length))] * (1 + 0.03 * Math.sin(t * 30));
    let env = Math.min(1, t / 0.012) * Math.min(1, (dur - t) / tail);
    if (spec.gaps && (t % (spec.gaps[0] + spec.gaps[1])) > spec.gaps[0]) env = 0;
    if ((i & 255) === 0) flutT = 1 - spec.flutter * Math.random();
    flut += (flutT - flut) * 0.004; env *= flut;
    if (t >= next) { pe = env * (0.7 + 0.3 * Math.random()); fp = 0; next = t + (1 / fq) * (1 + spec.jitter * (Math.random() * 2 - 1)); }
    fp += 2 * Math.PI * fq * flapMul / sr;
    pe *= Math.exp(-fq * spec.damp / sr);
    let s = buzz * pe * (Math.sin(fp) * 0.75 + (Math.random() * 2 - 1) * 0.35);
    lpN += ((Math.random() * 2 - 1) - lpN) * 0.08;
    s += spec.breath * env * lpN * (buzz < 1 ? 1.6 : 0.5);
    if (spec.wet && Math.random() < spec.wet * env / sr) { wetEnv = 0.6 * env; wetF = R(250, 900); wetP = 0; }
    if (wetEnv > 0.001) { wetP += 2 * Math.PI * wetF / sr; wetF *= 1.0004; s += wetEnv * Math.sin(wetP); wetEnv *= 0.996; }
    d[i] = s; const as = Math.abs(s); if (as > peak) peak = as;
  }
  if (peak > 0) { const g = 0.9 / peak; for (let i = 0; i < n; i++) d[i] *= g; }
  return buf;
}
function playBuf(buf, spec, vol = 0.8, when, out) {
  const a = ac; if (!a) return;
  const src = a.createBufferSource(); src.buffer = buf;
  const body = a.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = R(160, 260); body.Q.value = 1.2; body.gain.value = 6;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = spec.lp * R(0.85, 1.15); lp.Q.value = 0.7;
  const g = a.createGain(); g.gain.value = vol * (spec.vol || 1);
  src.connect(body); body.connect(lp); lp.connect(g); g.connect(out || master);
  src.start(when ?? a.currentTime);
}
function fart(len = 1, key) {
  if (!key && len >= 1 && Math.random() < 1 / 60) return legendaryFart();
  if (!key) key = len < 0.6 ? pick(['trumpet', 'trumpet', 'squeaker', 'wet', 'rumbler']) : pick(FART_BAG);
  const spec = FARTS[key];
  farts++; $('fartc').textContent = `Farts: ${farts} · ${spec.short}`;
  if (farts === 50) ach('wind');
  heardTypes.add(key); if (heardTypes.size === Object.keys(FARTS).length) ach('connoisseur');
  if (key === 'sbd') {
    const p = cur || { x: W / 2, y: H / 2 }; stink(p.x, p.y, 16);
    if (Math.random() < 0.5) duck(pick(['Who did that.', 'I know it was you.', "Don't look at me. I'm a duck. We don't do that."]));
  }
  const a = audio(); if (!a) return spec;
  playBuf(renderFart(a, spec, len < 0.6 ? { dur: 0.07 + len * 0.35 } : {}), spec);
  return spec;
}
function legendaryFart() {
  farts++; $('fartc').textContent = `Farts: ${farts} · LEGENDARY`;
  const p = cur || { x: W / 2, y: H / 2 };
  ach('legend'); shake(1.6); stink(p.x, p.y, 40);
  say('LEGENDARY FART. Witnesses are being interviewed.'); duck('I need to sit down. I am already sitting. I need to stand up.');
  const a = audio(); if (!a) return LEGEND;
  playBuf(renderFart(a, FARTS.trumpet, { dur: 3.4, notes: [196, 220, 196, 175, 165, 147, 131, 110, 98, 82] }), FARTS.trumpet, 0.95);
  const t2 = a.currentTime + 3.3;
  playBuf(renderFart(a, FARTS.rumbler, { dur: 1.6 }), FARTS.rumbler, 0.9, t2);
  playBuf(renderFart(a, FARTS.squeaker, { dur: 0.25 }), FARTS.squeaker, 0.7, t2 + 1.7);
  return LEGEND;
}
function boom(big = 1) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, dur = 1.5 * big;
  const n = noise(a), lp = a.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(4500, t); lp.frequency.exponentialRampToValueAtTime(70, t + dur);
  const ws = a.createWaveShaper(), cv = new Float32Array(256);
  for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i / 128 - 1) * 5); ws.curve = cv;
  const g = a.createGain(); g.gain.setValueAtTime(1.3 * Math.min(1, big), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(lp); lp.connect(ws); ws.connect(g); g.connect(master);
  const o = a.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(26, t + 0.7);
  const og = a.createGain(); og.gain.setValueAtTime(1.3 * Math.min(1, big), t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(og); og.connect(master);
  n.start(t); n.stop(t + dur); o.start(t); o.stop(t + 1);
}
function tone(type, f0, f1, dur, vol = 0.3, delay = 0, band) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o; if (band) { const b = a.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = band; b.Q.value = 4; o.connect(b); node = b; }
  node.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
}
const quack = () => { tone('sawtooth', 640, 380, 0.13, 0.6, 0, 1100); tone('sawtooth', 600, 350, 0.17, 0.6, 0.16, 1100); };
const glug = () => { for (let i = 0; i < 6; i++) tone('sine', R(170, 260), R(420, 760), 0.09, 0.45, i * 0.1); };
const burp = () => tone('sawtooth', 100, 68, 0.55, 0.7, 0, 320);
const slide = () => tone('sine', 1400, 160, 1.7, 0.35);
const ding = () => { tone('square', 880, 880, 0.12, 0.12); tone('square', 660, 660, 0.22, 0.12, 0.13); };
const squeak = () => tone('sine', 1700, 2400, 0.06, 0.1);
const hmm = () => tone('triangle', 175, 140, 0.45, 0.45);
const siren = () => { for (let i = 0; i < 3; i++) tone('sawtooth', 420, 820, 0.38, 0.18, i * 0.4, 900); };
const fanfare = () => [523, 659, 784, 1047].forEach((fq, i) => tone('square', fq, fq, i === 3 ? 0.3 : 0.11, 0.08, i * 0.09));
const beep = () => { tone('square', 1320, 1320, 0.07, 0.08); tone('square', 1760, 1760, 0.09, 0.08, 0.1); };
function boing() {
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(); o.frequency.value = 200;
  const l = a.createOscillator(); l.frequency.value = 13; const lg = a.createGain();
  lg.gain.setValueAtTime(110, t); lg.gain.exponentialRampToValueAtTime(1, t + 0.8); l.connect(lg); lg.connect(o.frequency);
  const g = a.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  o.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 0.85); l.stop(t + 0.85);
}
function hiss(d) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, n = noise(a), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4500;
  const g = a.createGain(); g.gain.setValueAtTime(0.13, t); g.gain.setValueAtTime(0.13, t + d - 0.03); g.gain.linearRampToValueAtTime(0, t + d);
  n.connect(hp); hp.connect(g); g.connect(master); n.start(t); n.stop(t + d);
}
function slap() {
  const a = audio(); if (!a) return;
  const t = a.currentTime, n = noise(a), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  const g = a.createGain(); g.gain.setValueAtTime(1.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  n.connect(lp); lp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.15);
}
function startBuzz() {
  const a = audio(); if (!a) return null;
  const t = a.currentTime, o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 225;
  const l = a.createOscillator(); l.frequency.value = 7; const lg = a.createGain(); lg.gain.value = 28; l.connect(lg); lg.connect(o.frequency);
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1;
  const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.4);
  let out = g, pan = null;
  if (a.createStereoPanner) { pan = a.createStereoPanner(); g.connect(pan); out = pan; }
  o.connect(bp); bp.connect(g); out.connect(master); o.start(t); l.start(t);
  return { o, l, g, pan };
}
function stopBuzz(b) {
  if (!b || !ac) return;
  const t = ac.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + 0.1);
  b.o.stop(t + 0.15); b.l.stop(t + 0.15);
}

