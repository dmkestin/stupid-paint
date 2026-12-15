/* ---------------- appraisal (the duck is a licensed appraiser, allegedly) ---------------- */
function appraise() {
  const d = flat().getImageData(0, 0, W, H).data, buckets = new Map(); let ink = 0;
  for (let i = 0; i < d.length; i += 16) {
    const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 238 && g > 238 && b > 238) continue;
    ink++; const key = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4); buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const cov = ink / (d.length / 16);
  let dom = null, dc = 0; buckets.forEach((v, k) => { if (v > dc) { dc = v; dom = k; } });
  const domName = dom == null ? 'Nothing (vacant lot)' : nearest(rgbHex(((dom >> 8) & 15) * 17, ((dom >> 4) & 15) * 17, (dom & 15) * 17)).name;
  const unitMix = [...buckets.values()].filter(v => v > 25).length;
  const value = Math.max(0.02, cov * 2400 + unitMix * 41 + mustaches * 350 + farts * 2.5 + ducksSprayed * 1.5 - explosions * 180);
  const cap = R(6.1, 9.4), noi = value * cap / 100;
  const comps = [
    ['Refrigerator drawing, 3 magnets, minor juice damage', 0.25],
    ['Gas station bathroom mural, "as is"', 41],
    ['Napkin sketch, lightly used', 0.03],
    ['Motel painting of a boat, bolted to wall', 12.5],
    ['Courtroom sketch of a raccoon', 88],
  ].sort(() => Math.random() - 0.5).slice(0, 3);
  const rows = [
    ['Subject property', esc($('docname').textContent.replace(" - Pain't", ''))],
    ['Property type', 'Mixed-use (art / crime scene)'],
    ['Zoning', pick(['R-FART', 'C-2 Commercial Duck', 'PUD (Planned Unhinged Development)'])],
    ['Occupancy (ink coverage)', (cov * 100).toFixed(1) + '%'],
    ['Unit mix (distinct colors)', unitMix],
    ['Dominant finish', esc(domName)],
    ['Floors (layers)', `${layers.length}, of which ${layers.filter(l => l.locked).length} blast-proof`],
    ['Amenities', `${mustaches} mustache${mustaches === 1 ? '' : 's'}, ${ducksSprayed} duck${ducksSprayed === 1 ? '' : 's'}`],
    ['Environmental (Phase I)', `${explosions} blast crater${explosions === 1 ? '' : 's'}; ${farts} documented gas events`],
    ['Comparable sales', comps.map(([n, v]) => `${n}: ${money(v)}`).join('<br>')],
    ['Cap rate', cap.toFixed(2) + '%'],
    ['NOI', money(noi) + ' / yr (licensing to a cereal box)'],
    ['Highest and best use', pick(['Kindling', 'Placemat', 'Evidence', 'Bird cage liner', 'NFT (2021 only)', 'Hostage photo'])],
    ['Indicated value', `<span class="val">${money(value)}</span>`],
  ];
  dialog({
    title: 'Appraisal Report', icon: '🏢', wide: true,
    html: `<p><b>Prepared by Duckworth, MAI</b> (Mallard Appraisal Institute). Measured from your actual canvas; valued using no recognized method.</p>
      <div class="report-wrap"><table class="report">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table></div>`,
    buttons: [{ label: 'Appeal', fn: () => { say('Appeal denied. The duck has spoken.'); quack(); } }, { label: 'Accept' }],
  });
  ach('mai'); say('Appraisal complete. The bank has stopped returning our calls.');
}

const HELP = [
  "Have you tried being better at drawing?",
  "To draw a circle, think about a circle very hard.",
  "Pain't does not support layers. It supports regret, which is similar.",
  "Pressing Ctrl+S harder does not make it save more.",
  "If your drawing looks bad, add a mustache. If it still looks bad, add dynamite.",
  "The Wrong Eraser erases the exact opposite point of the canvas. Aim accordingly.",
  "Duck Spray contains real ducks. Do not spray near bread.",
  "You can paste or drag a photo onto the canvas. Your coworkers will understand.",
  "Undo works 80% of the time. The other 20% is character building.",
  "Your art autosaves in this browser. Reload the page and it comes back. Like a rash.",
  "Thickness affects most tools. Log-sized Duck Spray is a war crime.",
  "The Farts menu is a soundboard. Seven species, all synthesized fresh. No two are alike, like snowflakes.",
  "In disco mode, every 8th bar the bassline is played entirely on farts. This is the future of music.",
  "Roughly one fart in sixty is Legendary. You will know.",
  "Layers: draw on a new layer and the dynamite can't hurt what's below it, if you lock it. Padlock icon, Layers panel.",
  "Zoom with Ctrl + mouse wheel or a trackpad pinch. Hold Space and drag to pan. At 600% you get a pixel grid, for precision vandalism.",
  "Got a drawing pen or an iPad pencil? Lines get thicker the harder you press. With a mouse, fast strokes come out thinner.",
];
const ACTIONS = {
  newCalm: () => { resetDoc(); resetView(); $('docname').textContent = "untitled_FINAL_final3.bmp - Pain't"; ding(); say('Blank canvas. Very brave. Very boring.'); duck('Coward. The nuclear option was right there.'); },
  new: () => { bombs.push({ x: W / 2, y: H / 2, t: performance.now() + 2200, icon: '☢️', size: 64, label: true, fn: nuke }); siren(); say('New file requested. Removing old file the hard way.'); kick(); },
  open: () => $('fileIn').click(),
  save: saveDialog,
  exit: exitDialog,
  undo, redo,
  melt: () => { if (lockedGuard()) return; touch(); melting = 110; slide(); say('Melting. It was always going to end this way.'); duck("Is it hot in here, or is it your art?"); kick(); },
  quake: () => { if (lockedGuard()) return; touch(); quaking = 45; boom(0.7); shake(2); say('Magnitude 7.1 on the Richter scale. Magnitude 2 on the art scale.'); kick(); },
  saver: () => { startSaver(); },
  zoomIn: () => zoomAt(zoom * 1.5),
  zoomOut: () => zoomAt(zoom / 1.5),
  zoomReset: () => resetView(),
  layerNew: () => { if (addLayer()) { ding(); say(`Added "${active().name}".`); } },
  layerDup: () => { duplicateLayer(); ding(); },
  layerDel: () => { deleteLayer(); hmm(); },
  layerMerge: () => { mergeDown(); glug(); },
  layerFlatten: () => {
    if (layers.length === 1) { hmm(); say('Already flat. Like my jokes.'); return; }
    docOp(() => { const l = makeLayer('Flattened'); flat(); l.ctx.drawImage(main, 0, 0); layers = [l]; activeIdx = 0; });
    say('Flattened. Every layer is now one layer. Like a pancake, or a mistake.');
  },
  gravity: () => { if (lockedGuard()) return; touch(); gravity = 260; tone('sine', 900, 60, 2.5, 0.3); boom(0.5); ach('newton'); say('Gravity enabled. Your art has realized it is heavy.'); duck('Everything falls eventually. Mostly your art.'); kick(); },
  invert: () => { if (lockedGuard()) return; touch(); invert(); changed(); ding(); say('Colors inverted. Still bad, but backwards.'); },
  stacheall: () => { if (lockedGuard()) return; touch(); for (let i = 0; i < 12; i++) addStache(R(60, W - 60), R(40, H - 40), R(0.4, 1.3), '#000000'); changed(); hmm(); say('Everything has been mustached.'); },
  carpet: () => { for (let i = 0; i < 6; i++) bombs.push({ x: R(80, W - 80), y: R(60, H - 60), t: performance.now() + 500 + i * 280, icon: '🧨', size: 36, fn: (x, y) => explode(x, y, R(0.7, 1.1)) }); hiss(2.2); say('Carpet bombing in progress. Please hold.'); kick(); },
  appraise,
  disco: () => disco ? stopDisco() : startDisco(),
  fart_random: () => { const s = fart(1); if (s !== LEGEND) say(`Now playing: ${s.name}.`); },
  fart_legendary: () => legendaryFart(),
  help:() => dialog({ title: "Pain't Help", icon: '❓', html: `<p><b>Tip of the day:</b></p><p>${pick(HELP)}</p>`, buttons: [{ label: 'Another tip', fn: () => setTimeout(ACTIONS.help, 50) }, { label: 'OK' }] }),
  achievements: () => dialog({
    title: `Achievements (${got.size}/${Object.keys(ACH).length})`, icon: '🏆',
    html: `<ul class="achs">${Object.entries(ACH).map(([id, [n, d]]) => got.has(id) ? `<li><span>✔</span><span><b>${n}</b> ${d}</span></li>` : `<li class="locked"><span>🔒</span><span><b>???</b> ${d}</span></li>`).join('')}</ul>`,
    buttons: [{ label: 'OK' }],
  }),
  about: () => dialog({ title: "About Pain't", icon: '🎨', html: `<p><b>Pain't</b> version 0.1.0 beta (forever)</p><p>Licensed to: whoever is holding the mouse<br>Memory: 640K of farts<br>Now with layers, zoom and pressure-sensitive farting</p>`, buttons: [{ label: 'OK', dodge: 1 }] }),
};

Object.keys(FARTS).forEach(k => { ACTIONS[`fart_${k}`] = () => { fart(1, k); say(`Now playing: ${FARTS[k].name}.`); }; });
$('discoBtn').addEventListener('click', e => { e.stopPropagation(); ACTIONS.disco(); });

/* ---------------- dialogs ---------------- */
const overlay = $('overlay');
function dialog({ title, icon = '⚠️', html, buttons = [{ label: 'OK' }], wide = false }) {
  $('dlgTitle').textContent = title; $('dlgIcon').textContent = icon; $('dlgText').innerHTML = html;
  $('dialog').classList.toggle('wide', wide);
  const bx = $('dlgBtns'); bx.innerHTML = '';
  buttons.forEach(b => {
    const el = document.createElement('button'); el.className = 'bevel-out'; el.textContent = b.label;
    let dodges = b.dodge || 0;
    el.addEventListener('pointerenter', e => {
      if (dodges > 0 && e.pointerType === 'mouse') { dodges--; el.style.transform = `translate(${R(-110, 110) | 0}px, ${R(-40, 30) | 0}px)`; tone('sine', 900, 1500, 0.1, 0.15); }
    });
    el.addEventListener('click', () => { if (!b.keep) closeDialog(); b.fn && b.fn(); });
    bx.appendChild(el);
  });
  overlay.hidden = false; ding();
  const first = bx.querySelector('button'); first && first.focus();
}
function closeDialog() { overlay.hidden = true; clearInterval(saveTimer); }
$('dlgX').addEventListener('click', closeDialog);
overlay.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialog(); });

let saveTimer = 0;
function saveDialog() {
  dialog({ title: 'Save As', icon: '💾', html: `<p id="saveMsg">Saving to Floppy Drive (A:)…</p><div class="progress bevel-in"><div id="bar"></div></div>`, buttons: [{ label: 'Cancel', fn: () => say('Save cancelled. It was never going to work.') }] });
  let pct = 0, phase = 0;
  saveTimer = setInterval(() => {
    const bar = $('bar'), m = $('saveMsg'); if (!bar) return clearInterval(saveTimer);
    if (phase === 0) { pct += R(2, 9); if (pct >= 99) { pct = 99; phase = 1; m.textContent = '99%. Almost there…'; } }
    else if (phase < 12) { phase++; if (phase === 6) m.textContent = '99%. Any second now…'; }
    else if (phase === 12) { pct = 4; phase = 13; m.textContent = 'Disk is full of soup. Retrying…'; fart(1.5); }
    else if (phase < 30) { phase++; pct += 1.5; }
    else {
      clearInterval(saveTimer); ach('shadow');
      dialog({ title: 'Save Complete', icon: '👻', html: `<p>Your masterpiece has been saved to <b>the Shadow Realm</b>.</p><p>It cannot be retrieved. This is for the best.</p>`,
        buttons: [{ label: 'OK', dodge: 2 }, { label: 'Retrieve it anyway', fn: () => setTimeout(showExport, 50) }] });
      say('File saved to the Shadow Realm.'); return;
    }
    bar.style.width = pct + '%';
  }, 110);
}
function showExport() {
  dialog({ title: 'Retrieved from the Shadow Realm', icon: '🖼️', wide: true,
    html: `<p>Fine. Here it is. Right-click the picture and choose <b>Save Image As</b>, or long-press it on a phone.</p><img id="exportImg" alt="Your drawing, as a PNG image">`,
    buttons: [{ label: 'Done' }] });
  flat(); $('exportImg').src = main.toDataURL('image/png');
  duck('It smells a little like the Shadow Realm now. That will fade.');
}
function exitDialog() {
  dialog({ title: "Exit Pain't", icon: '🚫', html: `<p>You can't leave. Pain't is a lifestyle.</p><p>Your unsaved changes will be read aloud at your funeral.</p>`,
    buttons: [{ label: 'Fine', fn: () => say('Glad you came around.') }, { label: 'Explode instead', fn: () => explode(W / 2, H / 2, 2.2) }] });
}

/* ---------------- menus ---------------- */
const menus = [...document.querySelectorAll('.menu')];
function closeMenus() { menus.forEach(m => { m.querySelector('.dropdown').hidden = true; m.firstElementChild.setAttribute('aria-expanded', 'false'); }); }
menus.forEach(m => {
  const btn = m.firstElementChild, dd = m.querySelector('.dropdown');
  btn.addEventListener('click', e => { e.stopPropagation(); const open = dd.hidden; closeMenus(); dd.hidden = !open; btn.setAttribute('aria-expanded', open); tone('sine', 300, 200, 0.05, 0.12); });
  btn.addEventListener('pointerenter', () => { if (menus.some(o => !o.querySelector('.dropdown').hidden) && dd.hidden) btn.click(); });
  dd.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (!b) return; e.stopPropagation(); closeMenus(); ACTIONS[b.dataset.act](); });
});
document.addEventListener('click', closeMenus);

$('mute').addEventListener('click', e => {
  muted = !muted; e.currentTarget.textContent = muted ? 'Sound: OFF' : 'Sound: ON'; e.currentTarget.setAttribute('aria-pressed', muted);
  if (muted && fly) { stopBuzz(fly.buzz); fly.buzz = null; }
  say(muted ? 'Sound off. The farts continue silently. Spiritually.' : 'Sound on. Brace yourself.'); if (!muted) fart(0.6);
});

/* ---------------- title bar shenanigans ---------------- */
const closeBtn = $('btnClose'); let closeDodges = 0;
closeBtn.addEventListener('pointerenter', e => {
  if (e.pointerType !== 'mouse' || closeDodges > 7) return;
  closeDodges++; closeBtn.style.transform = `translate(${-R(30, 220) | 0}px, ${R(-2, 2) | 0}px)`;
  tone('sine', 900, 1600, 0.08, 0.12);
  if (closeDodges === 3) duck("Where do you think you're going?");
  if (closeDodges === 5) ach('dodge');
  setTimeout(() => { closeBtn.style.transform = ''; }, 1400);
});
closeBtn.addEventListener('click', exitDialog);
$('btnMin').addEventListener('click', () => { win.classList.remove('minimizing'); void win.offsetWidth; win.classList.add('minimizing'); slide(); say('Minimized. Then un-minimized. You need me.'); });
$('btnMax').addEventListener('click', () => { win.classList.remove('squish'); void win.offsetWidth; win.classList.add('squish'); boing(); say("It's already as big as it's going to get."); });

$('duck').addEventListener('click', () => { quack(); duck(pick(DUCK)); });

document.addEventListener('keydown', e => {
  if (dismissBsod()) { e.preventDefault(); return; }
  if (isTyping()) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if ((k === '=' || k === '+') && (mod || !e.altKey)) { e.preventDefault(); zoomAt(zoom * 1.5); return; }
  if (k === '-' && (mod || !e.altKey)) { e.preventDefault(); zoomAt(zoom / 1.5); return; }
  if (mod && k === '0') { e.preventDefault(); resetView(); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod && k === 'y') { e.preventDefault(); redo(); }
  else if (mod && k === 's') { e.preventDefault(); saveDialog(); }
  else if (mod && k === 'o') { e.preventDefault(); $('fileIn').click(); }
  else if (!mod && !e.altKey && /^[0-9]$/.test(e.key) && overlay.hidden) { setTool(TOOLS[(+e.key + 9) % 10].id); }
});

/* idle heckling */
setInterval(() => { if (!down && overlay.hidden && !saver && $('bubble').hidden) duck(pick(DUCK)); }, 22000);

/* ---------------- the starting masterpiece ---------------- */
function sample() {
  const c = layers[0].ctx;
  c.fillStyle = '#22b14c'; c.beginPath(); c.moveTo(0, 470); for (let x = 0; x <= W; x += 40) c.lineTo(x, 470 + Math.sin(x * 0.03) * 10); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#fff200'; c.beginPath(); c.arc(810, 110, 56, 0, 7); c.fill();
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 0.2; line(c, 810 + Math.cos(a) * 66, 110 + Math.sin(a) * 66, 810 + Math.cos(a) * (90 + (i % 3) * 18), 110 + Math.sin(a) * (90 + (i % 2) * 22), 6, '#ffc90e'); }
  c.fillStyle = '#000'; c.beginPath(); c.arc(792, 98, 5, 0, 7); c.arc(830, 96, 5, 0, 7); c.fill();
  mustache(c, 811, 128, 0.55, '#000000');
  c.fillStyle = '#b97a57'; c.beginPath(); c.moveTo(190, 470); c.lineTo(205, 300); c.lineTo(400, 312); c.lineTo(392, 470); c.fill();
  c.fillStyle = '#ed1c24'; c.beginPath(); c.moveTo(170, 312); c.lineTo(318, 196); c.lineTo(428, 320); c.fill();
  c.fillStyle = '#6b4226'; c.fillRect(270, 395, 52, 75);
  c.fillStyle = '#99d9ea'; c.fillRect(218, 335, 44, 40); c.fillRect(335, 340, 40, 44);
  line(c, 240, 335, 240, 375, 3, '#000'); line(c, 355, 340, 355, 384, 3, '#000');
  c.fillStyle = '#7f7f7f'; c.fillRect(360, 225, 26, 55);
  c.fillStyle = 'rgba(181,230,29,.75)'; [[372, 200, 16], [388, 172, 22], [410, 140, 28]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
  const px = 560; c.strokeStyle = '#000'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(px, 330, 22, 0, 7); c.stroke();
  line(c, px, 352, px, 420, 4, '#000'); line(c, px, 372, px - 40, 350, 4, '#000'); line(c, px, 372, px + 46, 395, 4, '#000');
  line(c, px, 420, px - 26, 466, 4, '#000'); line(c, px, 420, px + 28, 466, 4, '#000');
  mustache(c, px, 338, 0.3, '#000000');
  const cap = makeLayer('Caption'), t = cap.ctx;
  t.save(); t.font = '30px serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('🦆', 680, 450); t.fillText('🦆', 716, 458); t.restore();
  t.save(); t.font = '700 40px "Comic Neue", "Comic Sans MS", cursive'; t.fillStyle = '#3f48cc'; t.translate(90, 90); t.rotate(-0.06); t.fillText('my masterpiece', 0, 0);
  t.font = '700 20px "Comic Neue", "Comic Sans MS", cursive'; t.fillStyle = '#ed1c24'; t.fillText('(please do not explode)', 30, 34); t.restore();
  layers.push(cap); setActive(layers.length - 1); changedAll();
}
function lockedGuard() {
  if (!active().locked) return false;
  hmm(); say(`"${active().name}" is locked. Effects only touch the current layer, and that one's padlocked.`); return true;
}
// The document exists from the first moment, so nothing can click into a void. The sample drawing waits
// for the comic font (up to 1.5 s) so its caption doesn't render in a fallback face.
(function boot() {
  if (loadDoc()) say('Restored your previous crimes from autosave.');
  else {
    layers = [makeLayer('Background')]; setActive(0);
    const fontWait = document.fonts && document.fonts.load ? document.fonts.load('700 40px "Comic Neue"') : Promise.resolve();
    Promise.race([fontWait, new Promise(r => setTimeout(r, 1500))]).then(sample, sample);
  }
  applyView(); changedAll();
})();
