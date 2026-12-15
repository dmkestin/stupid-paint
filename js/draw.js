/* ---------------- drawing primitives ---------------- */
function line(ctx, x0, y0, x1, y1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
function mustache(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-10, -14, -30, -12, -38, 2); ctx.bezierCurveTo(-46, 14, -58, 6, -60, -8);
  ctx.bezierCurveTo(-58, 16, -34, 24, -20, 12); ctx.bezierCurveTo(-12, 5, -6, 7, 0, 9);
  ctx.bezierCurveTo(6, 7, 12, 5, 20, 12); ctx.bezierCurveTo(34, 24, 58, 16, 60, -8);
  ctx.bezierCurveTo(58, 6, 46, 14, 38, 2); ctx.bezierCurveTo(30, -12, 10, -14, 0, 0);
  ctx.fill(); ctx.restore();
}
function addStache(x, y, s, col) { mustache(c, x, y, s, col); mustaches++; if (mustaches >= 5) ach('gent'); }
// Boundaries come from the flattened picture (so lines on other layers still hold the paint in);
// the paint itself goes onto the active layer.
function floodFill(x, y, hex) {
  x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0));
  const d = flat().getImageData(0, 0, W, H).data, i0 = (y * W + x) * 4;
  const img = c.getImageData(0, 0, W, H), o = img.data;
  const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], [fr, fg, fb] = hexRgb(hex);
  if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 12) return false;
  const tol = 70, match = k => Math.abs(d[k] - tr) + Math.abs(d[k + 1] - tg) + Math.abs(d[k + 2] - tb) <= tol;
  const seen = new Uint8Array(W * H), st = [x, y];
  while (st.length) {
    const py = st.pop(), px = st.pop();
    let lx = px; while (lx >= 0 && !seen[py * W + lx] && match((py * W + lx) * 4)) lx--; lx++;
    let up = false, dn = false;
    for (let cx = lx; cx < W; cx++) {
      const k = py * W + cx; if (seen[k] || !match(k * 4)) break;
      seen[k] = 1; o[k * 4] = fr; o[k * 4 + 1] = fg; o[k * 4 + 2] = fb; o[k * 4 + 3] = 255;
      if (py > 0) { const k2 = k - W; if (!seen[k2] && match(k2 * 4)) { if (!up) { st.push(cx, py - 1); up = true; } } else up = false; }
      if (py < H - 1) { const k2 = k + W; if (!seen[k2] && match(k2 * 4)) { if (!dn) { st.push(cx, py + 1); dn = true; } } else dn = false; }
    }
  }
  c.putImageData(img, 0, 0); return true;
}
function drips(x, y, col) {
  for (let i = 0; i < 7; i++) {
    const dx = x + R(-90, 90), len = R(30, 160), w = R(4, 11);
    line(c, dx, y, dx + R(-4, 4), y + len, w, col);
    c.fillStyle = col; c.beginPath(); c.arc(dx, y + len, w * 0.9, 0, 7); c.fill();
  }
}
const PHRASES = ['nice.', 'is that a horse?', 'my 5 year old could do this', 'ART', 'help', 'sponsored by beans', 'no', 'wow. just wow.', 'this is fine', 'i am the captain now',
  'needs more mustache', 'BEHOLD', '$4,000,000', '(crying)', 'probably a duck', 'abstract-ish', 'Untitled #47', 'ok', 'certified bad', 'the eyes follow you'];
function stampText(x, y, s, col, txt) {
  c.save(); c.translate(x, y); c.rotate(R(-0.2, 0.2));
  c.font = `700 ${s}px "Comic Neue", "Comic Sans MS", cursive`; c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(txt, 0, 0); c.restore();
}

/* ---------------- autocorrect text ---------------- */
const AUTO = { the: 'teh', you: 'u', your: "you're", "you're": 'your', art: 'fart', good: 'goob', love: 'loaf', hello: 'hell yo', hi: 'hey duck', nice: 'nice (sarcastic)',
  my: "my dad's", work: 'twerk', paint: 'pain', beautiful: 'beautifart', happy: 'damp', dog: 'duck', cat: 'duck', house: 'shed', sun: 'big lamp', friend: 'nemesis',
  boss: 'big baby', best: 'beast', great: 'grate', cool: 'moist', yes: 'no', no: 'yes', help: 'halp', please: 'pls', thanks: 'thx i guess', sorry: 'not sorry', me: 'the duck', i: 'I, a duck,' };
const RANDO = ['duck', 'beans', 'fart', 'moist', 'ducking', 'haunted', 'mustache', 'soup', 'gravy'];
function autocorrect(s) {
  let changed = false;
  const out = s.split(/(\s+)/).map(tok => {
    const m = tok.match(/^([^A-Za-z']*)([A-Za-z']+)(.*)$/); if (!m) return tok;
    const [, pre, word, post] = m, lw = word.toLowerCase();
    if (AUTO[lw] && Math.random() < 0.75) { changed = true; return pre + AUTO[lw] + post; }
    if (Math.random() < 0.12) { changed = true; return pre + pick(RANDO) + post; }
    return tok;
  });
  if (!changed) { const idx = out.map((t, i) => /[A-Za-z]/.test(t) ? i : -1).filter(i => i >= 0); if (idx.length) out[pick(idx)] = 'duck'; else out.push(' duck'); }
  return out.join('');
}
let textEl = null, textAt = null;
function openText(p) {
  const inp = document.createElement('input');
  inp.type = 'text'; inp.id = 'textEntry'; inp.className = 'text-entry'; inp.placeholder = 'Type, then press Enter'; inp.maxLength = 80;
  inp.setAttribute('aria-label', 'Text to add'); inp.style.left = (p.x / W * 100) + '%'; inp.style.top = (p.y / H * 100) + '%';
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); commitText(); } else if (e.key === 'Escape') cancelText(); });
  inp.addEventListener('blur', () => setTimeout(commitText, 0));
  $('sheet').appendChild(inp); inp.focus(); textEl = inp; textAt = p;
  say('Type something. Press Enter. Accept the consequences.');
}
function cancelText() { if (!textEl) return; const el = textEl; textEl = null; el.remove(); }
function commitText() {
  if (!textEl) return;
  const el = textEl, raw = el.value.trim(); textEl = null; el.remove();
  touch();
  const fs = [26, 42, 72][sizeIdx];
  if (!raw) { stampText(textAt.x, textAt.y, fs, color, pick(PHRASES)); changed(); say('You said nothing, so I said something.'); return; }
  const out = autocorrect(raw);
  stampText(textAt.x, textAt.y, fs, color, out); changed();
  for (let i = 0; i < Math.min(8, out.length); i++) tone('square', R(300, 600), R(200, 300), 0.04, 0.08, i * 0.05);
  say(`Autocorrected "${raw}" to "${out}". You're welcome.`); ach('auto');
}

/* ---------------- stroke engine ----------------
   Points are joined with quadratic curves through their midpoints, so lines come out smooth instead of
   as a chain of straight segments. Width comes from pen pressure when there is a pen; with a mouse or
   finger it comes from speed (fast strokes thin out), which gives a hand-drawn taper. */
let stroke = null;
function strokeWidth(e, base, p, prev) {
  if (e.pointerType === 'pen' && e.pressure > 0) { ach('pen'); return base * (0.25 + 1.5 * e.pressure); }
  if (!prev) return base;
  const v = Math.hypot(p.x - prev.x, p.y - prev.y) / Math.max(1, e.timeStamp - prev.t);  // image px per ms
  return base * clamp(1.35 - v * 0.3, 0.45, 1.35);
}
function strokeSeg(s, a, ctrl, b, w) {
  const x = s.ctx; x.save();
  if (s.comp) x.globalCompositeOperation = s.comp;
  x.globalAlpha = s.alpha; x.strokeStyle = typeof s.col === 'function' ? s.col() : s.col;
  x.lineWidth = Math.max(0.5, w); x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y); x.stroke(); x.restore();
}
function strokeStart(ctx, p, w, col, opts = {}) {
  stroke = { ctx, col, comp: opts.comp, alpha: opts.alpha ?? 1, last: p, mid: p, w };
  strokeSeg(stroke, p, p, { x: p.x + 0.01, y: p.y }, w);
}
function strokeTo(p, wTarget) {
  const s = stroke; if (!s) return;
  const w = s.w * 0.6 + wTarget * 0.4, mid = { x: (s.last.x + p.x) / 2, y: (s.last.y + p.y) / 2 };
  strokeSeg(s, s.mid, s.last, mid, (s.w + w) / 2);
  s.mid = mid; s.last = p; s.w = w;
}
function strokeEnd() { const s = stroke; if (s) strokeSeg(s, s.mid, s.last, s.last, s.w); stroke = null; }
