/* ---------------- FX loop ---------------- */
let parts = [], bombs = [], rockets = [], vacs = [], flash = 0, preview = null, raf = 0, melting = 0, quaking = 0, gravity = 0, fly = null, saver = null;
function kick() { if (!raf) raf = requestAnimationFrame(loop); }
function loop() {
  raf = 0; f.clearRect(0, 0, W, H);
  const now = performance.now();
  if (melting > 0) { meltStep(); melting--; changed(); }
  if (quaking > 0) { quakeStep(); quaking--; changed(); }
  if (gravity > 0) { gravityStep(); gravityStep(); gravity--; changed(); if (!gravity) say('Gravity disabled. Everything is on the floor now. Like my standards.'); }
  for (const b of bombs) {
    if (now >= b.t) { b.done = true; b.fn(b.x, b.y); continue; }
    const wob = Math.sin(now / 40) * 3;
    f.save(); f.translate(b.x, b.y); f.rotate(wob * 0.03);
    f.font = `${b.size}px serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(b.icon, 0, 0); f.restore();
    for (let i = 0; i < 4; i++) { f.fillStyle = pick(['#fff200', '#ff7f27', '#ffffff']); f.beginPath(); f.arc(b.x + b.size * 0.3 + R(-6, 6), b.y - b.size * 0.42 + R(-6, 6), R(1, 3), 0, 7); f.fill(); }
    if (b.label) { f.font = '700 28px "Comic Neue", "Comic Sans MS", cursive'; f.fillStyle = '#ed1c24'; f.textAlign = 'center'; f.fillText(Math.ceil((b.t - now) / 1000), b.x, b.y + b.size * 0.9); }
  }
  bombs = bombs.filter(b => !b.done);
  for (const r of rockets) {
    r.y -= 9;
    f.fillStyle = '#ff7f27'; f.fillRect(r.x - 2, r.y, 4, 12);
    parts.push({ k: 'fire', x: r.x + R(-2, 2), y: r.y + 12, vx: R(-0.4, 0.4), vy: R(1, 2), g: 0, drag: 0.95, life: 12, max: 12, r: 2 });
    if (r.y <= r.ty) { r.done = true; burst(r.x, r.ty, r.col, r.paint); }
  }
  rockets = rockets.filter(r => !r.done);
  for (const v of vacs) vacStep(v, now);
  vacs = vacs.filter(v => v.life > 0);
  if (vacs.length) changedAll();
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.life--;
    const t = p.life / p.max;
    if (p.k === 'fire') {
      f.fillStyle = t > 0.72 ? '#fff7c2' : t > 0.48 ? '#ffb000' : t > 0.28 ? '#ff4b00' : `rgba(55,50,48,${t * 2.4})`;
      f.beginPath(); f.arc(p.x, p.y, p.r * (1.7 - t), 0, 7); f.fill();
    } else if (p.k === 'smoke') {
      f.fillStyle = `rgba(70,66,62,${Math.min(0.55, t)})`; f.beginPath(); f.arc(p.x, p.y, p.r * (2.4 - t * 1.4), 0, 7); f.fill();
    } else if (p.k === 'stink') {
      f.fillStyle = `rgba(150,200,40,${0.32 * t})`; f.beginPath(); f.arc(p.x + Math.sin(p.life / 9 + p.ph) * 5, p.y, p.r * (1.9 - t), 0, 7); f.fill();
    } else if (p.k === 'spark') {
      f.fillStyle = p.c; f.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      if (p.paint) { const pc = p.paint.ctx; pc.globalAlpha = 0.28; pc.fillStyle = p.c; pc.fillRect(p.x - 1, p.y - 1, 2, 2); pc.globalAlpha = 1; p.paint.rev++; needsComp = true; dirty = true; }
    } else {
      f.fillStyle = p.c; f.save(); f.translate(p.x, p.y); f.rotate(p.life * 0.3); f.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); f.restore();
    }
  }
  parts = parts.filter(p => p.life > 0 && p.y < H + 40);
  if (disco) discoStep(now);
  if (fly) flyStep(now);
  if (preview) preview(now);
  if (flash > 0) { f.fillStyle = `rgba(255,255,235,${Math.min(1, flash)})`; f.fillRect(0, 0, W, H); flash -= 0.035; }
  if (saver) saverStep(now);
  if (needsComp) composite(now);
  if (pend.size && !down && !modifying()) settle();
  if (parts.length || bombs.length || rockets.length || vacs.length || preview || flash > 0 || melting > 0 || quaking > 0 || gravity > 0 || fly || saver || disco) kick();
}
function stink(x, y, n) {
  for (let i = 0; i < n; i++) parts.push({ k: 'stink', x: x + R(-24, 24), y: y + R(-12, 12), vx: R(-0.4, 0.4), vy: R(-0.9, -0.25), g: 0, drag: 0.99, life: R(90, 160), max: 160, r: R(10, 22), ph: R(0, 6) });
  kick();
}
function shake(a = 1) { win.style.setProperty('--a', a); win.classList.remove('shake'); void win.offsetWidth; win.classList.add('shake'); }
win.addEventListener('animationend', () => win.classList.remove('shake', 'squish', 'minimizing'));

function explode(x, y, big = 1) {
  boom(big); shake(Math.min(2.5, big));
  explosions++; ach('arson'); if (explosions === 10) ach('derby');
  if (explosions % 15 === 0) setTimeout(bsod, 1300);
  const r = 55 * big;
  const sx = Math.max(0, x - r) | 0, sy = Math.max(0, y - r) | 0, sw = Math.min(W - sx, r * 2) | 0, sh = Math.min(H - sy, r * 2) | 0;
  let px = null; if (sw > 0 && sh > 0) px = flat().getImageData(sx, sy, sw, sh).data;
  for (let i = 0; i < 45 * big; i++) {
    let col = '#3a2a1a';
    if (px) { const k = ((Math.random() * sh | 0) * sw + (Math.random() * sw | 0)) * 4; col = `rgb(${px[k]},${px[k + 1]},${px[k + 2]})`; }
    const a = Math.random() * 6.283, s = R(3, 11) * Math.sqrt(big);
    parts.push({ k: 'debris', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, g: 0.35, drag: 0.99, life: R(50, 90), max: 90, r: R(3, 8), c: col });
  }
  const hole = new Path2D();
  for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, rr = r * R(0.6, 0.95); hole.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  const hit = layers.filter(l => !l.locked); touchAll();
  for (const l of hit) { l.ctx.save(); l.ctx.globalCompositeOperation = 'destination-out'; l.ctx.fill(hole); l.ctx.restore(); }
  const scorch = active().locked ? null : c;
  if (scorch) {
    const g = scorch.createRadialGradient(x, y, 0, x, y, r * 1.35);
    g.addColorStop(0, 'rgba(20,18,16,0.95)'); g.addColorStop(0.4, 'rgba(50,36,24,0.8)'); g.addColorStop(0.75, 'rgba(90,62,34,0.35)'); g.addColorStop(1, 'rgba(90,62,34,0)');
    scorch.fillStyle = g; scorch.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  }
  changedAll();
  if (hit.length < layers.length && Math.random() < 0.5) setTimeout(() => duck('The locked layer survived. Blast-proof. As advertised.'), 900);
  for (let i = 0; i < 70 * big; i++) { const a = Math.random() * 6.283, s = R(0.5, 7) * Math.sqrt(big); parts.push({ k: 'fire', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: -0.04, drag: 0.93, life: R(22, 48), max: 48, r: R(6, 16) * Math.sqrt(big) }); }
  for (let i = 0; i < 22 * big; i++) { parts.push({ k: 'smoke', x: x + R(-r / 2, r / 2), y: y + R(-r / 2, r / 2), vx: R(-0.8, 0.8), vy: R(-1.6, -0.3), g: 0, drag: 0.99, life: R(60, 110), max: 110, r: R(10, 22) * Math.sqrt(big) }); }
  flash = Math.max(flash, 0.35 * big);
  say(pick(['KABOOM. Nice.', 'Explosion successful. Art improved by 40%.', 'That was load-bearing.', 'Crater added. Very contemporary.', 'The neighbors have been notified.']));
  kick();
}
function nuke(x, y) {
  flash = 1.6; shake(3);
  touchAll(() => true); layers.forEach(l => l.ctx.clearRect(0, 0, W, H)); changedAll();
  explode(x, y, 3); flash = 1.6; ach('mad');
  for (let i = 0; i < 90; i++) parts.push({ k: 'smoke', x: x + R(-14, 14), y: y - R(0, 30), vx: R(-0.3, 0.3), vy: R(-5, -1.5), g: 0.02, drag: 0.985, life: R(90, 150), max: 150, r: R(14, 26) });
  for (let i = 0; i < 60; i++) { const a = R(3.4, 6.0); parts.push({ k: 'fire', x, y: y - 120, vx: Math.cos(a) * R(1, 5), vy: Math.sin(a) * R(0.5, 2) - 1.5, g: 0.01, drag: 0.97, life: R(50, 90), max: 90, r: R(12, 22) }); }
  setTimeout(() => {
    const bg = layers[0].ctx; touch(layers[0]);
    bg.save(); bg.fillStyle = '#7f7f7f'; bg.font = '700 30px "Comic Neue", "Comic Sans MS", cursive'; bg.textAlign = 'center';
    bg.fillText("it's fine. everything is fine.", W / 2, H - 40); bg.restore(); changed(layers[0]);
  }, 1800);
  say('All layers cleared, including the locked ones. Nukes do not respect padlocks.'); duck('I said thorough. I did not say proportionate.');
}
function burst(x, y, col, paint) {
  boom(0.35);
  for (let i = 0; i < 8; i++) tone('square', R(2000, 4200), R(900, 1800), 0.03, 0.05, 0.25 + i * 0.06);
  const cols = [col, pick(COLORS)[0], pick(COLORS)[0]];
  for (let i = 0; i < 110; i++) {
    const a = Math.random() * 6.283, s = R(1, 6.5);
    parts.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.06, drag: 0.97, life: R(45, 85), max: 85, c: pick(cols), paint });
  }
  say(pick(['Ooooh.', 'Aaaaah.', 'The sparks are now part of your art. Permanently.']));
}

/* ---------------- whole-layer effects (they act on the active layer) ---------------- */
function snapshot() { tc.clearRect(0, 0, W, H); tc.drawImage(c.canvas, 0, 0); }
function meltStep() {
  snapshot();
  for (let k = 0; k < 40; k++) { const x = Math.random() * W | 0, w = R(4, 26) | 0, dy = R(1, 5) | 0; c.clearRect(x, dy, w, H - dy); c.drawImage(tmp, x, 0, w, H - dy, x, dy, w, H - dy); }
}
function quakeStep() {
  snapshot();
  for (let k = 0; k < 6; k++) { const y = Math.random() * H | 0, h = R(6, 50) | 0, dx = R(-14, 14) | 0; c.clearRect(0, y, W, h); c.drawImage(tmp, 0, y, W, h, dx, y, W, h); }
}
// Falling-sand pass: every solid pixel drops one row if there's room, or slides diagonally to pile up.
// "Empty" means transparent or near-white (so white paint counts as air, which is funnier).
function gravityStep() {
  const img = c.getImageData(0, 0, W, H), u = new Uint32Array(img.data.buffer), WHITE = 0;
  const empty = v => (v >>> 24) < 40 || ((v & 0xff) > 238 && ((v >>> 8) & 0xff) > 238 && ((v >>> 16) & 0xff) > 238);
  for (let y = H - 2; y >= 0; y--) {
    const row = y * W, below = row + W, ltr = (y & 1) === 0;
    for (let i = 0; i < W; i++) {
      const x = ltr ? i : W - 1 - i, k = row + x, v = u[k];
      if (empty(v)) continue;
      if (empty(u[below + x])) { u[below + x] = v; u[k] = WHITE; continue; }
      const nx = x + (Math.random() < 0.5 ? -1 : 1);
      if (nx >= 0 && nx < W && empty(u[below + nx]) && Math.random() < 0.6) { u[below + nx] = v; u[k] = WHITE; }
    }
  }
  c.putImageData(img, 0, 0);
}
function invert() { const img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } c.putImageData(img, 0, 0); }

/* ---------------- Robo-Vac ---------------- */
function vacStep(v, now) {
  v.a += R(-0.09, 0.09);
  let nx = v.x + Math.cos(v.a) * 2.7, ny = v.y + Math.sin(v.a) * 2.7, bumped = false;
  if (nx < 20 || nx > W - 20) { v.a = Math.PI - v.a + R(-0.6, 0.6); bumped = true; }
  if (ny < 20 || ny > H - 20) { v.a = -v.a + R(-0.6, 0.6); bumped = true; }
  if (bumped) { if (now - v.lastBump > 400) { tone('square', 420, 300, 0.06, 0.07); v.lastBump = now; } nx = Math.max(20, Math.min(W - 20, nx)); ny = Math.max(20, Math.min(H - 20, ny)); }
  v.x = nx; v.y = ny; v.life--;
  for (const l of layers) if (!l.locked) { l.ctx.save(); l.ctx.globalCompositeOperation = 'destination-out'; l.ctx.beginPath(); l.ctx.arc(v.x, v.y, 17, 0, 7); l.ctx.fill(); l.ctx.restore(); }
  f.save(); f.translate(v.x, v.y); f.rotate(v.a);
  f.fillStyle = '#2b2b2b'; f.beginPath(); f.arc(0, 0, 19, 0, 7); f.fill();
  f.strokeStyle = '#c3c3c3'; f.lineWidth = 3; f.beginPath(); f.arc(0, 0, 13, 0, 7); f.stroke();
  f.fillStyle = (now / 300 | 0) % 2 ? '#22b14c' : '#b5e61d'; f.beginPath(); f.arc(11, 0, 3, 0, 7); f.fill();
  f.restore();
  if (v.life <= 0) { beep(); say(`Robo-Vac finished. It cleaned ${R(20, 95) | 0}% of your art and 0% of the floor.`); }
}

/* ---------------- the fly ---------------- */
function spawnFly() {
  if (fly || !overlay.hidden || saver || document.hidden) return;
  const fromLeft = Math.random() < 0.5;
  fly = { x: fromLeft ? -10 : W + 10, y: R(60, H - 60), vx: fromLeft ? 3 : -3, vy: 0, tx: R(100, W - 100), ty: R(80, H - 80), end: performance.now() + 15000, buzz: startBuzz() };
  if (Math.random() < 0.6) duck('Is that a fly? Swat it! Click on it!');
  kick();
}
function killFly() { if (!fly) return; stopBuzz(fly.buzz); fly = null; }
function flyStep(now) {
  if (Math.random() < 0.03) { fly.tx = R(40, W - 40); fly.ty = R(40, H - 40); }
  if (now > fly.end) { fly.tx = fly.x < W / 2 ? -80 : W + 80; }
  fly.vx += (fly.tx - fly.x) * 0.0025 + R(-0.9, 0.9); fly.vy += (fly.ty - fly.y) * 0.0025 + R(-0.9, 0.9);
  const sp = Math.hypot(fly.vx, fly.vy); if (sp > 5.5) { fly.vx *= 5.5 / sp; fly.vy *= 5.5 / sp; }
  fly.x += fly.vx; fly.y += fly.vy;
  if (fly.buzz && fly.buzz.pan) fly.buzz.pan.pan.value = Math.max(-1, Math.min(1, fly.x / W * 2 - 1));
  if (now > fly.end && (fly.x < -40 || fly.x > W + 40)) { killFly(); say('The fly got bored and left. Even the fly.'); return; }
  const flap = Math.abs(Math.sin(now / 12));
  f.save(); f.translate(fly.x, fly.y); f.scale(1.5, 1.5);
  f.fillStyle = 'rgba(200,225,255,0.75)';
  f.beginPath(); f.ellipse(-3, -4, 4, 2 + flap * 2, -0.5, 0, 7); f.fill();
  f.beginPath(); f.ellipse(3, -4, 4, 2 + flap * 2, 0.5, 0, 7); f.fill();
  f.fillStyle = '#111'; f.beginPath(); f.ellipse(0, 0, 5, 3.5, 0, 0, 7); f.fill();
  f.fillStyle = '#880015'; f.beginPath(); f.arc(4, -1, 1.6, 0, 7); f.fill();
  f.restore();
}
function swat() {
  touch();
  const { x, y } = fly; killFly(); slap(); shake(0.4);
  c.save();
  c.fillStyle = 'rgba(136,0,21,0.75)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(x + R(-12, 12), y + R(-12, 12), R(1.5, 4), 0, 7); c.fill(); }
  c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) { const a = R(0, 6.28); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R(7, 12), y + Math.sin(a) * R(7, 12)); c.stroke(); }
  c.fillStyle = '#1a1a1a'; c.beginPath(); c.ellipse(x, y, 7, 4, R(0, 3), 0, 7); c.fill();
  c.restore(); changed();
  ach('flies'); say(pick(['SPLAT. Got him.', 'Fly neutralized. He had a family.', 'Swatted. That is now part of the art.']));
  duck('Honestly the best thing on this canvas.');
}
(function scheduleFly() { setTimeout(() => { spawnFly(); scheduleFly(); }, R(35000, 70000)); })();
setTimeout(spawnFly, 20000);

/* ---------------- screensaver ---------------- */
let lastAct = performance.now();
function activity() {
  lastAct = performance.now();
  if (saver && lastAct - saver.started > 1200) { saver = null; say('Welcome back. Your art missed you. It did not.'); }
}
['pointermove', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, activity, { passive: true }));
function startSaver() {
  if (saver) return;
  saver = { started: performance.now(), ducks: Array.from({ length: 14 }, () => ({ x: R(0, W + 300), y: R(-250, H), s: R(1.4, 3.4), sz: R(24, 54) | 0, ph: R(0, 6) })) };
  closeMenus(); ach('sleep'); kick();
}
function saverStep(now) {
  f.fillStyle = 'rgba(0,0,40,0.78)'; f.fillRect(0, 0, W, H);
  f.textAlign = 'center'; f.textBaseline = 'middle';
  for (const d of saver.ducks) {
    d.x -= d.s; d.y += d.s * 0.55;
    if (d.x < -60 || d.y > H + 60) { d.x = W + R(20, 260); d.y = R(-200, H * 0.6); }
    f.save(); f.translate(d.x, d.y); f.rotate(Math.sin(now / 180 + d.ph) * 0.18); f.font = `${d.sz}px serif`; f.fillText('🦆', 0, 0); f.restore();
  }
  f.fillStyle = '#ffffff'; f.font = '600 26px "Pixelify Sans", "Courier New", monospace';
  f.fillText("Pain't is resting its eyes.", W / 2, H / 2 - 14);
  f.font = '400 17px "Pixelify Sans", "Courier New", monospace';
  f.fillText('Move the mouse to resume suffering.', W / 2, H / 2 + 18);
}
setInterval(() => { if (!saver && !disco && !down && overlay.hidden && $('bsod').hidden && performance.now() - lastAct > 60000) startSaver(); }, 2000);

/* ---------------- DISCO ----------------
   A 16-step sequencer at 118 BPM in A minor (Am Am F G). Notes are scheduled ~120 ms ahead on the
   audio clock so timing stays tight even when the page is busy. Bars 7 and 8 of every 8 swap the
   octave bassline for fart bass, rendered by the same fart synth at the bass note's pitch. */
const BPM = 118, SPB = 60 / BPM, STEP = SPB / 4;
const PROG = [[110, [220, 261.63, 329.63]], [110, [220, 261.63, 329.63]], [87.31, [174.61, 220, 261.63]], [98, [196, 246.94, 293.66]]];
const DISCO_LINES = ["This is my jam. I have a jam now.", "Don't look at me. Look at the ball.", "Every 8th bar is fart bass. That's not a bug. That's art.",
  "Your strokes are rainbow now. You're welcome.", "If you fart on the dance floor, the bass covers it. Science.", "I was born for this. Specifically, hatched."];
function decayGain(a, t, peak, dur, out) { const g = a.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out); return g; }
function kickAt(a, t, out) { const o = a.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(decayGain(a, t, 1, 0.26, out)); o.start(t); o.stop(t + 0.3); }
function hatAt(a, t, open, out) {
  const n = noise(a), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
  n.connect(hp); hp.connect(decayGain(a, t, open ? 0.2 : 0.08, open ? 0.18 : 0.04, out)); n.start(t, R(0, 1)); n.stop(t + 0.2);
}
function clapAt(a, t, out) {
  const n = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.8;
  const g = a.createGain(); g.gain.setValueAtTime(0, t);
  [0, 0.012, 0.024].forEach(o => { g.gain.setValueAtTime(0.5, t + o); g.gain.exponentialRampToValueAtTime(0.05, t + o + 0.01); });
  g.gain.setValueAtTime(0.45, t + 0.036); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  n.connect(bp); bp.connect(g); g.connect(out); n.start(t, R(0, 1)); n.stop(t + 0.22);
}
function bassAt(a, t, fq, out) {
  const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.18);
  o.connect(lp); lp.connect(decayGain(a, t, 0.32, 0.22, out)); o.start(t); o.stop(t + 0.24);
}
function stabAt(a, t, chord, out) {
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(decayGain(a, t, 0.09, 0.2, out));
  chord.forEach(fq => [1, 1.006].forEach(dt => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq * dt; o.connect(lp); o.start(t); o.stop(t + 0.22); }));
}
function fartBassAt(a, t, fq, out) {
  if (!disco.cache.has(fq)) disco.cache.set(fq, renderFart(a, FARTS.trumpet, { dur: 0.24, f0: fq, end: 1 }));
  playBuf(disco.cache.get(fq), FARTS.trumpet, 0.75, t, out);
}
function playStep(s, t) {
  const a = ac, out = disco.bus, i = s % 16, bar = Math.floor(s / 16), [root, chord] = PROG[bar % 4], fartBar = bar % 8 >= 6;
  if (i % 4 === 0) kickAt(a, t, out);
  if (i % 4 === 2) hatAt(a, t, true, out); else if (i % 2 === 1) hatAt(a, t, false, out);
  if (i === 4 || i === 12) clapAt(a, t, out);
  if (i % 2 === 0) { const fq = root * ((i / 2) % 2 ? 2 : 1); fartBar ? fartBassAt(a, t, fq, out) : bassAt(a, t, fq, out); }
  if (!fartBar && (i === 3 || i === 10)) stabAt(a, t, chord, out);
  if (bar % 8 === 6 && i === 0) setTimeout(() => { if (disco) say('FART BASS DROP.'); }, Math.max(0, (t - a.currentTime) * 1000));
}
function scheduleDisco() {
  if (!disco || !ac) return;
  if (!disco.bus) { disco.bus = ac.createGain(); disco.bus.gain.value = 0.5; disco.bus.connect(master); }
  if (!disco.next) {
    // Audio started late (e.g. sound was off): line the music up with the beat the lights are already on.
    const off = ac.currentTime - performance.now() / 1000;
    disco.step = Math.max(0, Math.ceil((performance.now() - disco.t0) / 1000 / STEP));
    disco.next = disco.t0 / 1000 + disco.step * STEP + off;
  }
  while (disco.next < ac.currentTime - 0.05) { disco.next += STEP; disco.step++; }  // tab was asleep: skip, don't burst
  while (disco.next < ac.currentTime + 0.12) { if (!muted) playStep(disco.step, disco.next); disco.next += STEP; disco.step++; }
}
function scratch(a) {
  const t = a.currentTime, n = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
  bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(3500, t + 0.08); bp.frequency.exponentialRampToValueAtTime(400, t + 0.17); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.25);
  n.connect(bp); bp.connect(decayGain(a, t, 0.7, 0.3, master)); n.start(t); n.stop(t + 0.32);
}
function tapeStop(a) {
  const t = a.currentTime, lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(decayGain(a, t, 0.22, 0.9, master));
  [220, 330].forEach(fq => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fq, t); o.frequency.exponentialRampToValueAtTime(fq / 8, t + 0.85); o.connect(lp); o.start(t); o.stop(t + 0.92); });
}
function setDiscoUi(on) {
  document.body.classList.toggle('disco', on);
  const b = $('discoBtn'); b.textContent = on ? 'Disco: ON' : 'Disco: OFF'; b.setAttribute('aria-pressed', on);
}
function startDisco() {
  if (disco) return;
  const a = audio();
  disco = { t0: performance.now() + 150, next: a ? a.currentTime + 0.15 : 0, step: 0, bus: null, cache: new Map(), timer: 0, nextLine: performance.now() + 9000 };
  if (a) scratch(a);
  disco.timer = setInterval(scheduleDisco, 25); scheduleDisco();
  setDiscoUi(true); closeMenus(); saver = null;
  say('Disco mode. Strokes are rainbow. Every 8th bar is fart bass.'); duck("Finally. Something I'm good at."); ach('disco'); kick();
}
function stopDisco(quiet) {
  if (!disco) return;
  clearInterval(disco.timer);
  if (disco.bus && ac) {
    const bus = disco.bus, t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 0.25);
    setTimeout(() => bus.disconnect(), 800);
    if (!quiet && !muted) tapeStop(ac);
  }
  disco = null; setDiscoUi(false);
  if (!quiet) { say('Disco is dead. Long live disco.'); duck('Nooo. I was in the zone.'); }
}
function discoStep(now) {
  const beat = Math.max(0, (now - disco.t0) / 1000 / SPB), ph = beat % 1, pulse = Math.pow(1 - ph, 3), bi = Math.floor(beat);
  const cols = 12, th = 38, tw = W / cols, bx = W / 2, by = 46;
  for (let r = 0; r < 2; r++) for (let k = 0; k < cols; k++) {
    const hs = Math.sin((k * 7 + r * 13 + bi * 31) * 12.9898) * 43758.5453, v = hs - Math.floor(hs);
    f.fillStyle = `hsla(${v * 360 | 0},100%,55%,${0.16 + 0.32 * pulse * (v > 0.5 ? 1 : 0.4)})`;
    f.fillRect(k * tw + 1, H - th * (2 - r) + 1, tw - 2, th - 2);
  }
  f.save(); f.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    const a = now / 1400 + i * Math.PI / 6;
    f.fillStyle = `hsla(${(i * 30 + beat * 12) % 360},100%,60%,${0.09 + 0.06 * pulse})`;
    f.beginPath(); f.moveTo(bx, by);
    f.lineTo(bx + Math.cos(a - 0.05) * 1100, by + Math.sin(a - 0.05) * 1100); f.lineTo(bx + Math.cos(a + 0.05) * 1100, by + Math.sin(a + 0.05) * 1100); f.fill();
  }
  for (let i = 0; i < 4; i++) {
    const x = W / 2 + Math.sin(now / 1300 + i * 1.7) * W * 0.38, y = H / 2 + Math.cos(now / 1700 + i * 2.3) * H * 0.32, hue = (i * 90 + beat * 20) % 360;
    const g = f.createRadialGradient(x, y, 0, x, y, 120);
    g.addColorStop(0, `hsla(${hue},100%,60%,${0.3 + 0.25 * pulse})`); g.addColorStop(1, `hsla(${hue},100%,60%,0)`);
    f.fillStyle = g; f.fillRect(x - 120, y - 120, 240, 240);
  }
  f.restore();
  f.strokeStyle = '#7f7f7f'; f.lineWidth = 2; f.beginPath(); f.moveTo(bx, 0); f.lineTo(bx, by - 26); f.stroke();
  f.save(); f.beginPath(); f.arc(bx, by, 26, 0, 7); f.clip();
  const spin = Math.floor(now / 110);
  for (let yy = -26; yy < 26; yy += 6) for (let xx = -26; xx < 26; xx += 6) {
    const h = Math.sin((xx * 3 + yy * 7 + spin * 5) * 1.37) * 0.5 + 0.5;
    f.fillStyle = `rgb(${150 + h * 105 | 0},${150 + h * 105 | 0},${170 + h * 85 | 0})`; f.fillRect(bx + xx, by + yy, 5, 5);
  }
  f.restore();
  f.fillStyle = `rgba(255,255,255,${0.06 * pulse})`; f.fillRect(0, 0, W, H);
  if (now > disco.nextLine) { disco.nextLine = now + R(9000, 15000); if ($('bubble').hidden) duck(pick(DISCO_LINES)); }
}

/* ---------------- blue screen ---------------- */
function bsod() {
  stopDisco(true);
  $('bsodN').textContent = explosions; $('bsod').hidden = false; ach('bsod');
  closeDialog(); tone('square', 220, 220, 0.4, 0.15);
}
function dismissBsod() { if ($('bsod').hidden) return false; $('bsod').hidden = true; ding(); say('Rebooted. Nothing was learned.'); duck('That was your fault, by the way.'); return true; }
$('bsod').addEventListener('pointerdown', dismissBsod);

