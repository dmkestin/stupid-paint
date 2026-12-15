/* ---------------- pointer handling ---------------- */
let down = false, last = null, start = null, dist = 0, lastFart = 0, lastQuack = 0, tick = 0, sprayTimer = 0, cur = null;
let prevPt = null, panning = null, spaceHeld = false, touchSnap = null, pinch = null;
const touches = new Map();
// Tools that put paint on the active layer (and so respect its lock).
const PAINT_TOOLS = new Set(['pencil', 'brush', 'rect', 'noodle', 'bucket', 'eraser', 'text', 'duck', 'stache', 'firework']);

function pos(e, r = main.getBoundingClientRect()) { return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
const isTyping = () => { const a = document.activeElement; return !!a && ((a.tagName === 'INPUT' && a.type === 'text') || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); };
const cursorFor = () => spaceHeld || tool === 'hand' ? 'grab' : tool === 'zoom' ? 'zoom-in' : '';
function sprayDucks(p) {
  const spread = [38, 60, 100][sizeIdx], n = [2, 3, 4][sizeIdx];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, rr = R(0, spread);
    c.save(); c.translate(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); c.rotate(R(-0.6, 0.6));
    c.font = `${R(14, 28) * [1, 1.4, 2][sizeIdx] | 0}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🦆', 0, 0); c.restore();
    ducksSprayed++;
  }
  changed();
  const now = performance.now(); if (now - lastQuack > 260) { quack(); lastQuack = now; }
}
const eraserW = () => [22, 36, 64][sizeIdx];
const mirror = p => ({ x: W - p.x, y: H - p.y });
function eraserGhost(p) {
  const ex = W - p.x, ey = H - p.y, r = eraserW() / 2;
  preview = () => { f.strokeStyle = '#ed1c24'; f.lineWidth = 2; f.setLineDash([5, 4]); f.beginPath(); f.arc(ex, ey, r, 0, 7); f.stroke(); f.setLineDash([]); };
  kick();
}
// Drunk Brush: the point wanders on two slow sine waves plus jitter; width breathes in and out.
const brushPt = q => ({ x: q.x + Math.sin(tick * 0.17) * 16 + R(-3, 3), y: q.y + Math.cos(tick * 0.12) * 14 + R(-3, 3) });
const brushW = (e, p) => { const base = [5, 12, 24][sizeIdx]; return (base + Math.sin(tick * 0.3) * base * 0.7) * strokeWidth(e, 1, p, prevPt); };
function rectPts(a, b) { return [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)]; }
function noodlePath(ctx, a, b, now) {
  const dd = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.strokeStyle = color; ctx.lineWidth = sz() + 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo((a.x + b.x) / 2 + Math.sin(now / 90) * 18, (a.y + b.y) / 2 + dd * 0.45 + Math.cos(now / 70) * 12, b.x, b.y); ctx.stroke();
}

/* panning and pinch-zooming */
function startPan(e) { panning = { x: e.clientX, y: e.clientY, px: panX, py: panY }; main.style.cursor = 'grabbing'; }
function startPinch() {
  const [a, b] = [...touches.values()], r = sheet.getBoundingClientRect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  // Remember which image point sits under the fingers' midpoint, and keep it there.
  pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: zoom, lx: r.left - panX, ly: r.top - panY, ux: (mx - r.left) / zoom, uy: (my - r.top) / zoom };
}
function movePinch() {
  const [a, b] = [...touches.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  zoom = clamp(pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0, 0.25, 16);
  panX = mx - pinch.lx - zoom * pinch.ux; panY = my - pinch.ly - zoom * pinch.uy;
  clampPan(); applyView(); if (zoom >= 8) ach('enhance');
}
// A second finger landed, so this was a pinch all along: take back whatever the first finger drew.
function abortStroke() {
  if (!down) return;
  down = false; stroke = null; clearInterval(sprayTimer); preview = null;
  if (touchSnap) { c.putImageData(touchSnap, 0, 0); changed(); }
  touchSnap = null;
}

main.addEventListener('contextmenu', e => e.preventDefault());
main.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { abortStroke(); panning = null; startPinch(); main.setPointerCapture(e.pointerId); return; }
    if (touches.size > 2) return;
  }
  const p = pos(e);
  if (textEl) { commitText(); return; }
  if (saver) return;
  main.setPointerCapture(e.pointerId);
  if (spaceHeld || e.button === 1 || tool === 'hand') { startPan(e); return; }
  if (tool === 'zoom') { const out = e.shiftKey || e.altKey || e.button === 2; zoomAt(zoom * (out ? 0.5 : 2), e.clientX, e.clientY); tone('sine', out ? 700 : 500, out ? 500 : 700, 0.08, 0.12); return; }
  if (e.button === 2) return;
  if (fly && Math.hypot(p.x - fly.x, p.y - fly.y) < 32) { swat(); return; }
  const lay = active(), paints = PAINT_TOOLS.has(tool);
  if (paints && lay.locked) { hmm(); say(`"${lay.name}" is locked. Click its padlock in the Layers panel to unlock it.`); return; }
  if (paints && !lay.visible) say(`Heads up: "${lay.name}" is hidden. You're painting blind.`);
  if (paints && tool !== 'text') { touch(); if (e.pointerType === 'touch') touchSnap = c.getImageData(0, 0, W, H); }
  down = true; last = p; start = p; cur = p; dist = 0; tick = 0; prevPt = { x: p.x, y: p.y, t: e.timeStamp };
  switch (tool) {
    case 'pencil': strokeStart(c, p, strokeWidth(e, sz(), p, null), ink); fart(0.3); break;
    case 'brush': strokeStart(c, brushPt(p), brushW(e, p), ink, { alpha: 0.85 }); break;
    case 'rect': preview = () => { f.strokeStyle = color; f.lineWidth = sz(); f.strokeRect(...rectPts(start, cur)); }; kick(); break;
    case 'duck': sprayDucks(p); sprayTimer = setInterval(() => cur && sprayDucks(cur), 70); break;
    case 'bucket':
      if (floodFill(p.x, p.y, color)) { drips(p.x, p.y, color); glug(); say(pick(['Filled. Also spilled.', 'Regret dispensed.', 'Oops. Bucket tipped.'])); }
      else { hmm(); say('That area is already that color. The bucket is judging you.'); }
      break;
    case 'eraser': eraserGhost(p); strokeStart(c, mirror(p), strokeWidth(e, eraserW(), p, null), '#000', { comp: 'destination-out' }); say('Erasing... somewhere.'); break;
    case 'noodle': preview = now => noodlePath(f, start, cur, now); kick(); break;
    case 'text': down = false; openText(p); break;
    case 'eyedrop': {
      const d = flat().getImageData(p.x | 0, p.y | 0, 1, 1).data, hex = rgbHex(d[0], d[1], d[2]), nn = nearest(hex);
      const name = nn.dist < 12 ? nn.name : `${nn.name}-adjacent`;
      setColor(hex, name); tone('triangle', 1200, 500, 0.12, 0.2); say(`Yoink. Stole "${name}".`); down = false; break;
    }
    case 'stache': addStache(p.x, p.y, R(0.5, 1.2) * [0.7, 1.2, 2][sizeIdx], color); hmm(); say(pick(['Distinguished.', 'Magnificent.', 'Hmm, yes. Quite.'])); break;
    case 'vac':
      if (vacs.length >= 6) { hmm(); say('Robo-Vac union rules: six at a time, maximum.'); break; }
      touchAll(); vacs.push({ x: p.x, y: p.y, a: R(0, 6.28), life: 600, lastBump: 0 }); beep(); kick();
      say('Robo-Vac deployed. It cleans every unlocked layer. It does not know what art is.');
      if (vacs.length >= 3) { ach('takeover'); duck("They're unionizing."); }
      break;
    case 'firework':
      rockets.push({ x: p.x, y: H + 10, ty: p.y, col: color, paint: lay }); tone('sine', 500, 1900, Math.max(0.2, (H - p.y) / 9 / 60), 0.12); kick();
      say('Fwoooosh.'); break;
    case 'dynamite': bombs.push({ x: p.x, y: p.y, t: performance.now() + 900, icon: '🧨', size: 42, fn: (x, y) => explode(x, y, R(0.8, 1.4)) }); hiss(0.9); say('Fuse lit. Stand back.'); kick(); break;
    case 'nuke': bombs.push({ x: p.x, y: p.y, t: performance.now() + 2200, icon: '☢️', size: 56, label: true, fn: nuke }); siren(); say('Clearing canvas. Please evacuate the canvas.'); duck('Oh no. Oh no no no.'); kick(); break;
  }
  if (paints) changed();
});
function moveTo(e, r) {
  const p = pos(e, r); cur = p;
  if (!down) return;
  const d = Math.hypot(p.x - last.x, p.y - last.y);
  if (d < 0.25) return;
  switch (tool) {
    case 'pencil': {
      strokeTo(p, strokeWidth(e, sz(), p, prevPt)); dist += d;
      const now = performance.now();
      if (dist > 45 && now - lastFart > 120) { fart(Math.min(1, d / 25) * 0.4 + 0.15); dist = 0; lastFart = now; }
      break;
    }
    case 'brush': tick++; strokeTo(brushPt(p), brushW(e, p)); break;
    case 'eraser': strokeTo(mirror(p), strokeWidth(e, eraserW(), p, prevPt)); eraserGhost(p); dist += d; if (dist > 80) { squeak(); dist = 0; } break;
  }
  last = p; prevPt = { x: p.x, y: p.y, t: e.timeStamp };
}
main.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' && touches.has(e.pointerId)) { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch) { movePinch(); return; } }
  if (panning) { panX = panning.px + e.clientX - panning.x; panY = panning.py + e.clientY - panning.y; clampPan(); applyView(); return; }
  const r = main.getBoundingClientRect();
  // Coalesced events carry the extra pointer samples the browser batched into this frame: smoother lines.
  const evs = down && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of evs.length ? evs : [e]) moveTo(ev, r);
  if (stroke) changed();
  $('coords').textContent = `x ${(cur.x / 17.8).toFixed(1)}, y ${(cur.y / 17.8).toFixed(1)} bananas`;
});
function endStroke(e) {
  if (e && e.pointerType === 'touch') { touches.delete(e.pointerId); if (pinch) { if (touches.size < 2) pinch = null; return; } }
  if (panning) { panning = null; main.style.cursor = cursorFor(); return; }
  if (!down) return; down = false; touchSnap = null; clearInterval(sprayTimer);
  if (stroke) strokeEnd();
  switch (tool) {
    case 'pencil': fart(1.3); say(pick(['A beautiful line. A beautiful smell.', 'Pfffrrt. Stroke complete.', 'The room has been informed.'])); break;
    case 'brush': if (Math.random() < 0.6) burp(); say(pick(['*hic*', 'Drunk Brush would like to talk about its ex.', 'Wobbly, but heartfelt.'])); break;
    case 'eraser': preview = null; break;
    case 'noodle': noodlePath(c, start, cur, performance.now()); preview = null; boing(); say('Perfectly straight. Do not check.'); break;
    case 'rect': {
      preview = null;
      const [x, y, w, h] = rectPts(start, cur); if (w < 3 && h < 3) break;
      c.strokeStyle = color; c.lineWidth = sz(); c.lineJoin = 'miter';
      if (Math.random() < 0.1) {
        c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w / 2, y); c.lineTo(x + w, y + h); c.closePath(); c.stroke();
        boing(); say('The rectangle identifies as a triangle today. Please respect that.');
      } else {
        c.strokeRect(x, y, w, h); tone('sine', 660, 660, 0.08, 0.12); ach('sober');
        say(pick(['A rectangle. A real one. Unsettling.', 'Four corners. All present. Suspicious.', 'Rectangle drawn correctly. Please report this bug.']));
      }
      break;
    }
  }
  changed();  // the frame loop files the undo step once nothing is still animating
  if (Math.random() < 0.18) duck(pick(DUCK));
}
main.addEventListener('pointerup', endStroke);
main.addEventListener('pointercancel', endStroke);
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || isTyping()) return;
  e.preventDefault(); if (!spaceHeld) { spaceHeld = true; if (!panning) main.style.cursor = 'grab'; }
});
document.addEventListener('keyup', e => {
  if (e.code !== 'Space') return;
  if (!isTyping()) e.preventDefault();
  spaceHeld = false; if (!panning) main.style.cursor = cursorFor();
});

/* ---------------- images in: open, paste, drop (each lands on its own new layer) ---------------- */
function loadImage(file) {
  if (!file || !/^image\//.test(file.type)) { hmm(); say("That's not a picture. Pain't only ruins pictures."); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const nm = (file.name || 'pasted image').replace(/\.[a-z0-9]+$/i, '').slice(0, 32) || 'Photo';
    const l = addLayer(nm, layers.length); if (!l) return;
    const s = Math.min(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
    l.ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); changed(l);
    $('docname').textContent = `${nm} (vandalized) - Pain't`;
    say('Image added on its own layer. Lock it to keep it safe, or don\'t, and blow it up.');
    duck("Oh good, a real photo. Let's ruin it. Try the mustache. Then the dynamite."); ach('deface'); ding();
  };
  img.onerror = () => { URL.revokeObjectURL(url); hmm(); say("Couldn't read that image. It may be too powerful."); };
  img.src = url;
}
$('fileIn').addEventListener('change', e => { loadImage(e.target.files[0]); e.target.value = ''; });
document.addEventListener('paste', e => {
  if (isTyping()) return;
  const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/'));
  if (item) { e.preventDefault(); loadImage(item.getAsFile()); }
});
const stage = $('stage');
stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('dropping'); });
stage.addEventListener('dragleave', () => stage.classList.remove('dropping'));
stage.addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('dropping'); loadImage(e.dataTransfer.files[0]); });

/* ---------------- undo / redo (they work, mostly) ---------------- */
function sabotage() {
  touch(); snapshot(); ding(); ach('victim');
  const n = Math.random() * 5 | 0;
  if (n === 0) { c.save(); c.clearRect(0, 0, W, H); c.translate(0, H); c.scale(1, -1); c.drawImage(tmp, 0, 0); c.restore(); say('Undid gravity.'); }
  else if (n === 1) { c.save(); c.clearRect(0, 0, W, H); c.translate(W, H); c.rotate(Math.PI); c.drawImage(tmp, 0, 0); c.restore(); say('Undid... Australia?'); }
  else if (n === 2) { invert(); say('Undid the colors.'); }
  else if (n === 3) { addStache(R(150, W - 150), R(120, H - 120), R(1.5, 3), color); say('Undo replaced with mustache. Upgrade.'); }
  else { stampText(W / 2 - 200, H / 2, 90, '#ed1c24', 'NO.'); say("Undo is not a feature. It's a mindset."); }
  changed(); settle();
  duck(pick(["Undo? In THIS economy?", "I undid it differently. You're welcome.", "Press it again. I dare you. It might even work."]));
}
function undo() {
  settle();
  if (!undoStack.length) { hmm(); say('Nothing to undo. Your life choices remain.'); return; }
  if (Math.random() < 0.2) { sabotage(); return; }
  realUndo(); tone('sine', 700, 400, 0.1, 0.15);
  say(pick(['Undone. Suspiciously normal.', 'Undo worked. Please report this bug.', 'Reverted. The duck is disappointed.']));
}
function redo() {
  settle();
  if (!redoStack.length) {
    slide(); touch(); stampText(R(150, W - 400), R(150, H - 150), 52, color, pick(PHRASES)); changed(); settle();
    say('Nothing to redo, so I redid something. Not your thing. A thing.'); return;
  }
  realRedo(); tone('sine', 400, 700, 0.1, 0.15); say('Redone. As you were.');
}
