/* Pain't — the document.
   Layers are offscreen canvases stacked over white paper and flattened into the visible canvas once per
   animation frame when something changed. Undo records only what changed: when an edit starts, the
   layer is snapshotted (touch); when things settle, the snapshot is diffed against the result and only
   the changed rectangle is kept. Structural edits (add/delete/reorder/merge) store the layer list. */

/* ---------------- layers ---------------- */
const BLENDS = [['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['darken', 'Darken'],
  ['lighten', 'Lighten'], ['difference', 'Difference'], ['hue', 'Hue'], ['vibes', 'Vibes (random)']];
const VIBE_OPS = ['multiply', 'screen', 'overlay', 'difference', 'exclusion', 'hue', 'color-dodge', 'color-burn', 'hard-light', 'luminosity'];
const MAX_LAYERS = 8;
let layers = [], activeIdx = 0, layerSeq = 0, needsComp = true, thumbT = 0;

function makeLayer(name) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const thumb = document.createElement('canvas'); thumb.width = 64; thumb.height = 40;
  layerSeq++;
  return { id: layerSeq, name: name || `Layer ${layerSeq}`, canvas: cv, ctx: cv.getContext('2d', { willReadFrequently: true }), thumb,
    visible: true, locked: false, opacity: 1, blend: 'source-over', rev: 0, savedRev: -1, url: null, vibe: 'multiply', vibeT: 0 };
}
const active = () => layers[activeIdx];
function setActive(i) { activeIdx = clamp(i, 0, layers.length - 1); c = active().ctx; renderLayers(); }
function changed(l = active()) { if (l) l.rev++; needsComp = true; dirty = true; kick(); }
function changedAll() { layers.forEach(l => l.rev++); needsComp = true; dirty = true; kick(); }

function composite(now = performance.now()) {
  needsComp = false;
  mc.globalCompositeOperation = 'source-over'; mc.globalAlpha = 1; mc.fillStyle = '#ffffff'; mc.fillRect(0, 0, W, H);
  for (const l of layers) {
    if (!l.visible || l.opacity <= 0) continue;
    if (l.blend === 'vibes' && now - l.vibeT > 900) { l.vibe = pick(VIBE_OPS); l.vibeT = now; }
    mc.globalAlpha = l.opacity; mc.globalCompositeOperation = l.blend === 'vibes' ? l.vibe : l.blend;
    mc.drawImage(l.canvas, 0, 0);
  }
  mc.globalAlpha = 1; mc.globalCompositeOperation = 'source-over';
  if (now - thumbT > 400) { thumbT = now; drawThumbs(); }
}
// The flattened picture, guaranteed current. Use for anything that "looks at" the art.
function flat() { if (needsComp) composite(); return mc; }
function drawThumbs() {
  for (const l of layers) { const t = l.thumb.getContext('2d'); t.clearRect(0, 0, 64, 40); t.drawImage(l.canvas, 0, 0, 64, 40); }
}

/* ---------------- undo history ---------------- */
let undoStack = [], redoStack = [], undoBytes = 0;
const pend = new Map();          // layer -> full ImageData from before the current edit
const UNDO_BUDGET = 96e6, UNDO_MAX = 150;

function touch(l = active()) { if (l && !pend.has(l)) pend.set(l, l.ctx.getImageData(0, 0, W, H)); }
function touchAll(pred = l => !l.locked) { layers.filter(pred).forEach(l => touch(l)); }
// Anything still animating onto the canvas keeps the current edit open.
function modifying() { return bombs.length || rockets.length || vacs.length || melting > 0 || quaking > 0 || gravity > 0 || parts.some(p => p.k === 'spark'); }
function pushUndo(e) {
  undoStack.push(e); undoBytes += e.bytes; redoStack = [];
  while (undoStack.length > UNDO_MAX || (undoBytes > UNDO_BUDGET && undoStack.length > 1)) undoBytes -= undoStack.shift().bytes;
}
function settle() {
  if (!pend.size) return;
  const partsOut = []; let bytes = 0;
  for (const [l, before] of pend) {
    if (!layers.includes(l)) continue;
    const a = new Uint32Array(l.ctx.getImageData(0, 0, W, H).data.buffer), b = new Uint32Array(before.data.buffer);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) {
      const row = y * W; let first = -1, last = -1;
      for (let x = 0; x < W; x++) if (a[row + x] !== b[row + x]) { if (first < 0) first = x; last = x; }
      if (first >= 0) { if (first < x0) x0 = first; if (last > x1) x1 = last; if (y < y0) y0 = y; y1 = y; }
    }
    if (x1 < 0) continue;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, img = new ImageData(w, h), pd = new Uint32Array(img.data.buffer);
    for (let y = 0; y < h; y++) pd.set(b.subarray((y0 + y) * W + x0, (y0 + y) * W + x0 + w), y * w);
    partsOut.push({ layer: l, x: x0, y: y0, img }); bytes += w * h * 4;
  }
  pend.clear();
  if (partsOut.length) pushUndo({ kind: 'pix', parts: partsOut, bytes });
  drawThumbs();
}
function applyEntry(e) {  // applies an undo/redo entry and returns its inverse
  if (e.kind === 'doc') return { kind: 'doc', snap: restoreDoc(e.snap), bytes: e.bytes };
  const inv = { kind: 'pix', parts: [], bytes: e.bytes };
  for (const p of e.parts) {
    inv.parts.push({ layer: p.layer, x: p.x, y: p.y, img: p.layer.ctx.getImageData(p.x, p.y, p.img.width, p.img.height) });
    p.layer.ctx.putImageData(p.img, p.x, p.y); p.layer.rev++;
  }
  needsComp = true; dirty = true; kick(); drawThumbs();
  return inv;
}
function realUndo() { settle(); const e = undoStack.pop(); if (!e) return false; undoBytes -= e.bytes; redoStack.push(applyEntry(e)); return true; }
function realRedo() {
  settle(); const e = redoStack.pop(); if (!e) return false;
  const inv = applyEntry(e); undoStack.push(inv); undoBytes += inv.bytes; return true;
}

/* ---------------- structural edits ---------------- */
function snapDoc(pixLayers = []) {
  return { layers: layers.slice(), active: activeIdx,
    props: layers.map(l => ({ l, name: l.name, visible: l.visible, locked: l.locked, opacity: l.opacity, blend: l.blend })),
    pix: pixLayers.map(l => [l, l.ctx.getImageData(0, 0, W, H)]) };
}
function restoreDoc(s) {
  const inv = snapDoc(s.pix.map(p => p[0]));
  layers = s.layers.slice();
  s.props.forEach(p => Object.assign(p.l, { name: p.name, visible: p.visible, locked: p.locked, opacity: p.opacity, blend: p.blend }));
  s.pix.forEach(([l, img]) => l.ctx.putImageData(img, 0, 0));
  setActive(s.active); changedAll();
  return inv;
}
function docOp(fn, pixLayers = []) {
  settle();
  const snap = snapDoc(pixLayers);
  fn();
  pushUndo({ kind: 'doc', snap, bytes: pixLayers.length * W * H * 4 });
  setActive(activeIdx); changedAll();
}
function addLayer(name, at = activeIdx + 1) {
  if (layers.length >= MAX_LAYERS) { hmm(); say(`Layer limit: ${MAX_LAYERS}. Duckworth can only keep track of ${MAX_LAYERS} things.`); return null; }
  let l = null;
  docOp(() => { l = makeLayer(name); layers.splice(at, 0, l); activeIdx = at; });
  if (layers.length >= 5) ach('lasagna');
  return l;
}
function duplicateLayer() {
  if (layers.length >= MAX_LAYERS) { hmm(); say(`Layer limit: ${MAX_LAYERS}.`); return; }
  const src = active();
  docOp(() => {
    const l = makeLayer(src.name + ' copy'); l.ctx.drawImage(src.canvas, 0, 0);
    Object.assign(l, { opacity: src.opacity, blend: src.blend }); layers.splice(activeIdx + 1, 0, l); activeIdx++;
  });
  if (layers.length >= 5) ach('lasagna');
}
function deleteLayer() {
  if (layers.length === 1) { hmm(); say("You can't delete the last layer. Where would the art go?"); return; }
  const name = active().name;
  docOp(() => { layers.splice(activeIdx, 1); activeIdx = Math.min(activeIdx, layers.length - 1); });
  say(`Deleted "${name}". Undo can bring it back. Probably.`);
}
function moveLayer(d) {
  const j = activeIdx + d; if (j < 0 || j >= layers.length) return;
  docOp(() => { const [l] = layers.splice(activeIdx, 1); layers.splice(j, 0, l); activeIdx = j; });
}
function mergeDown() {
  if (activeIdx === 0) { hmm(); say('Nothing below to merge into. This is rock bottom.'); return; }
  const up = active(), lo = layers[activeIdx - 1];
  docOp(() => {
    lo.ctx.save(); lo.ctx.globalAlpha = up.opacity; lo.ctx.globalCompositeOperation = up.blend === 'vibes' ? up.vibe : up.blend;
    if (up.visible) lo.ctx.drawImage(up.canvas, 0, 0);
    lo.ctx.restore(); layers.splice(activeIdx, 1); activeIdx--;
  }, [lo]);
  say(`Merged "${up.name}" into "${lo.name}". They're one now. It's beautiful.`);
}
function resetDoc() { docOp(() => { layers = [makeLayer('Background')]; activeIdx = 0; }); }

/* ---------------- layers panel ---------------- */
const blendSel = $('blend');
BLENDS.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; blendSel.appendChild(o); });
function renderLayers() {
  const list = $('layerList'); list.innerHTML = '';
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i], row = document.createElement('div');
    row.className = 'layer' + (i === activeIdx ? ' active' : ''); row.setAttribute('role', 'option'); row.setAttribute('aria-selected', i === activeIdx);
    const eye = document.createElement('button'); eye.className = 'ly-ico'; eye.textContent = '👁'; eye.title = l.visible ? 'Hide layer' : 'Show layer';
    eye.setAttribute('aria-label', 'Visible'); eye.setAttribute('aria-pressed', l.visible);
    eye.addEventListener('click', e => { e.stopPropagation(); l.visible = !l.visible; changed(l); renderLayers(); tone('sine', l.visible ? 600 : 400, l.visible ? 800 : 300, 0.06, 0.12); });
    const lock = document.createElement('button'); lock.className = 'ly-ico'; lock.textContent = '🔒'; lock.title = l.locked ? 'Unlock layer' : 'Lock layer (also makes it blast-proof)';
    lock.setAttribute('aria-label', 'Locked'); lock.setAttribute('aria-pressed', l.locked);
    lock.addEventListener('click', e => {
      e.stopPropagation(); l.locked = !l.locked; dirty = true; renderLayers(); tone('square', 300, 200, 0.05, 0.1);
      if (l.locked) duck('Locked layers are blast-proof. I tested it. For science.');
    });
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = l.name; nm.title = 'Double-click to rename';
    nm.addEventListener('dblclick', e => { e.stopPropagation(); renameLayer(l, nm); });
    row.append(eye, lock, l.thumb, nm);
    row.addEventListener('click', () => { if (activeIdx !== i) { setActive(i); tone('sine', 500, 500, 0.04, 0.08); } });
    list.appendChild(row);
  }
  const a = active();
  $('opacity').value = Math.round(a.opacity * 100); $('opacityVal').textContent = Math.round(a.opacity * 100) + '%';
  blendSel.value = a.blend;
  $('lyUp').disabled = activeIdx === layers.length - 1; $('lyDown').disabled = activeIdx === 0;
  $('lyMerge').disabled = activeIdx === 0; $('lyDel').disabled = layers.length === 1;
  $('lyAdd').disabled = $('lyDup').disabled = layers.length >= MAX_LAYERS;
  drawThumbs();
}
function renameLayer(l, span) {
  const inp = document.createElement('input'); inp.type = 'text'; inp.id = 'layerName'; inp.className = 'ly-rename'; inp.value = l.name; inp.maxLength = 40;
  inp.setAttribute('aria-label', 'Layer name');
  const done = ok => { if (!inp.isConnected) return; if (ok && inp.value.trim()) { l.name = inp.value.trim(); dirty = true; } renderLayers(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
  inp.addEventListener('blur', () => done(true));
  inp.addEventListener('click', e => e.stopPropagation());
  span.replaceWith(inp); inp.focus(); inp.select();
}
$('opacity').addEventListener('input', e => { const a = active(); a.opacity = e.target.value / 100; $('opacityVal').textContent = e.target.value + '%'; changed(a); });
blendSel.addEventListener('change', e => {
  const a = active(); a.blend = e.target.value; a.vibeT = 0; changed(a);
  if (a.blend === 'vibes') { say('Vibes mode: this layer picks a new blend whenever it feels like it.'); duck('Vibes are not a blend mode. And yet.'); }
});
$('lyAdd').addEventListener('click', () => { if (addLayer()) { ding(); say(`Added "${active().name}". Lasagna technique engaged.`); } });
$('lyDup').addEventListener('click', () => { duplicateLayer(); ding(); });
$('lyDel').addEventListener('click', () => { deleteLayer(); hmm(); });
$('lyUp').addEventListener('click', () => { moveLayer(1); tone('sine', 400, 700, 0.08, 0.12); });
$('lyDown').addEventListener('click', () => { moveLayer(-1); tone('sine', 700, 400, 0.08, 0.12); });
$('lyMerge').addEventListener('click', () => { mergeDown(); glug(); });

/* ---------------- zoom and pan ---------------- */
let zoom = 1, panX = 0, panY = 0;
const sheet = $('sheet'), stageEl = $('stage');
function applyView() {
  sheet.style.transform = zoom === 1 && !panX && !panY ? '' : `translate(${panX}px, ${panY}px) scale(${zoom})`;
  sheet.classList.toggle('zoomed', zoom > 1.01);
  sheet.style.setProperty('--gl', (1 / zoom) + 'px');
  $('gridOverlay').hidden = zoom < 6;
  $('zoomVal').textContent = Math.round(zoom * 100) + '%';
}
function clampPan() {
  const s = stageEl.getBoundingClientRect(), ox = sheet.offsetLeft, oy = sheet.offsetTop, m = 60;
  panX = clamp(panX, m - ox - sheet.offsetWidth * zoom, s.width - m - ox);
  panY = clamp(panY, m - oy - sheet.offsetHeight * zoom, s.height - m - oy);
}
// Zoom so the point under (cx, cy) stays put. With no point, zoom around the middle of the stage.
function zoomAt(z2, cx, cy) {
  z2 = clamp(z2, 0.25, 16);
  if (cx == null) { const s = stageEl.getBoundingClientRect(); cx = s.left + s.width / 2; cy = s.top + s.height / 2; }
  const r = sheet.getBoundingClientRect();
  panX += (cx - r.left) * (1 - z2 / zoom); panY += (cy - r.top) * (1 - z2 / zoom); zoom = z2;
  if (Math.abs(zoom - 1) < 0.02 && Math.abs(panX) < 2 && Math.abs(panY) < 2) { zoom = 1; panX = panY = 0; }
  clampPan(); applyView();
  if (zoom >= 8) ach('enhance');
}
function resetView() { zoom = 1; panX = panY = 0; applyView(); }
stageEl.addEventListener('wheel', e => {
  const k = e.deltaMode === 1 ? 16 : 1;
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomAt(zoom * Math.exp(-e.deltaY * k * 0.0022), e.clientX, e.clientY); }  // also trackpad pinch
  else if (zoom !== 1 || panX || panY) { e.preventDefault(); panX -= e.deltaX * k; panY -= e.deltaY * k; clampPan(); applyView(); }
}, { passive: false });
$('zoomIn').addEventListener('click', () => zoomAt(zoom * 1.5));
$('zoomOut').addEventListener('click', () => zoomAt(zoom / 1.5));
$('zoomFit').addEventListener('click', () => { resetView(); say('Zoom reset. Behold your art at its actual size. Sorry.'); });

/* ---------------- autosave ---------------- */
const DOC_KEY = 'paint-doc-v3';
let saveWarned = false;
function saveDoc() {
  const out = { v: 3, active: activeIdx, layers: layers.map(l => {
    if (l.savedRev !== l.rev || !l.url) { l.url = l.canvas.toDataURL('image/png'); l.savedRev = l.rev; }
    return { name: l.name, visible: l.visible, locked: l.locked, opacity: l.opacity, blend: l.blend, data: l.url };
  }) };
  if (!store.set(DOC_KEY, JSON.stringify(out)) && !saveWarned) { saveWarned = true; say('Autosave is full. Your art is too powerful for this browser.'); }
}
setInterval(() => { if (dirty && !down) { dirty = false; saveDoc(); } }, 4000);
// Rebuilds the layer list right away (pixels arrive a moment later). Also reads the single-image save from older versions.
function loadDoc() {
  let doc = null; try { doc = JSON.parse(store.get(DOC_KEY) || 'null'); } catch (e) {}
  const legacy = !doc && store.get('paint-autosave');
  if (!(doc && doc.layers && doc.layers.length) && !legacy) return false;
  const specs = doc ? doc.layers.slice(0, MAX_LAYERS) : [{ name: 'Background', data: legacy }];
  layers = specs.map(s => Object.assign(makeLayer(s.name), {
    visible: s.visible !== false, locked: !!s.locked, opacity: s.opacity ?? 1, blend: BLENDS.some(b => b[0] === s.blend) ? s.blend : 'source-over' }));
  setActive(doc ? doc.active | 0 : 0);
  specs.forEach((s, i) => {
    const img = new Image(), l = layers[i];
    img.onload = () => { l.ctx.drawImage(img, 0, 0); changed(l); };
    img.src = s.data;
  });
  return true;
}
