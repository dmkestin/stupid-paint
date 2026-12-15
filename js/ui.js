/* ---------------- UI: status, duck, mood ---------------- */
const MOODS = ['Moist', 'Unwell', 'Concerned', 'Thriving', 'Legally Distinct', 'Crunchy', 'Haunted', 'Damp', 'Sponsored', 'Feral'];
function say(m) { $('msg').textContent = m; $('mood').textContent = 'Mood: ' + pick(MOODS); }
let bubbleTimer = 0;
function duck(line) {
  const b = $('bubble'); b.textContent = line; b.hidden = false;
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, 6500);
}
const DUCK = [
  "I'm a duck. I have no hands and I'd still do better.",
  "Bold choice. Wrong, but bold.",
  "That's either a horse or a cry for help.",
  "Every pixel you place was happy before you got here.",
  "My lawyer says I can't comment on that brushstroke.",
  "Have you tried turning your art off and on again?",
  "I've seen better composition in a microwave burrito.",
  "Is it finished? Please say it's finished.",
  "Respectfully: no.",
  "The museum called. They said 'please don't'.",
  "Try the dynamite. Trust me.",
  "Have you considered getting it appraised? It's under Image. Brace yourself.",
  "I secretly autosave your work. Don't tell anyone. Especially the Save button.",
  "Pro tip: lock a layer and it becomes blast-proof. Then the dynamite only hurts the others.",
];
const TOOLS = [
  { id: 'pencil',   icon: '✏️', name: 'Fart Pencil',      line: "The Fart Pencil. Every stroke is a little gift to the room." },
  { id: 'brush',    icon: '🍸', name: 'Drunk Brush',      line: "Drunk Brush has had four margaritas and believes in you." },
  { id: 'rect',     icon: '▭',  name: 'Sober Rectangle',  line: "The Sober Rectangle works perfectly. I find that suspicious." },
  { id: 'noodle',   icon: '🍝', name: 'Noodle Line',      line: "Straight lines are a government conspiracy." },
  { id: 'bucket',   icon: '🪣', name: 'Bucket of Regret', line: "The Bucket of Regret fills things. It also spills. It's a bucket." },
  { id: 'eraser',   icon: '🧽', name: 'Wrong Eraser',     line: "The eraser works great. Just not where you're pointing." },
  { id: 'text',     icon: '💬', name: 'Autocorrect Text', line: "Type whatever you want. I'll fix it for you." },
  { id: 'eyedrop',  icon: '🫳', name: 'Color Thief',      line: "The Color Thief steals any color off the canvas. Not admissible in court." },
  { id: 'duck',     icon: '🦆', name: 'Duck Spray',       line: "Ah, my family. Spray responsibly." },
  { id: 'stache',   icon: '🥸', name: 'Mustache Stamp',   line: "Everything is improved by a mustache. Everything." },
  { id: 'vac',      icon: '🤖', name: 'Robo-Vac',         line: "Robo-Vac cleans your canvas. It has no idea what art is." },
  { id: 'firework', icon: '🎆', name: 'Firework',         line: "Fireworks! Legal on this canvas only. The sparks paint as they fall." },
  { id: 'dynamite', icon: '🧨', name: 'Dynamite',         line: "Ah yes. The editing tool." },
  { id: 'nuke',     icon: '☢️', name: 'Clear Canvas',     line: "This is the Clear Canvas button. It's very thorough." },
  { id: 'hand',     icon: '✋', name: 'Hand (Pan)',       line: "The Hand tool moves your view around. It does not touch the art. It has boundaries." },
  { id: 'zoom',     icon: '🔍', name: 'Zoom',             line: "Click to zoom in, Shift-click to zoom out. Enhance. Enhance. ENHANCE." },
];
const toolsEl = $('tools');
TOOLS.forEach((t, i) => {
  const b = document.createElement('button');
  b.className = 'tool bevel-out'; b.textContent = t.icon; b.title = t.name + (i < 10 ? ` (${(i + 1) % 10})` : '');
  b.setAttribute('aria-label', t.name); b.setAttribute('aria-pressed', t.id === tool);
  b.addEventListener('click', () => setTool(t.id));
  toolsEl.appendChild(b);
});
function setTool(id) {
  cancelText();
  main.style.cursor = id === 'hand' ? 'grab' : id === 'zoom' ? 'zoom-in' : '';
  tool = id; const t = TOOLS.find(x => x.id === id);
  [...toolsEl.children].forEach((b, i) => b.setAttribute('aria-pressed', TOOLS[i].id === id));
  $('toolname').textContent = t.name; duck(t.line); say(t.name + ' selected. God help us.');
  fart(0.25);
}

const sizesEl = $('sizes');
SIZES.forEach((s, i) => {
  const b = document.createElement('button'); b.className = 'size bevel-out'; b.title = s.name; b.setAttribute('aria-label', s.name);
  b.setAttribute('aria-pressed', i === sizeIdx);
  const bar = document.createElement('i'); bar.style.height = [2, 6, 12][i] + 'px'; b.appendChild(bar);
  b.addEventListener('click', () => {
    sizeIdx = i; [...sizesEl.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i));
    say(`Thickness: ${s.name}.`); tone('sine', [900, 500, 220][i], [700, 380, 160][i], 0.12, 0.2);
  });
  sizesEl.appendChild(b);
});

const COLORS = [
  ['#000000','Void'],['#7f7f7f','Wet Concrete'],['#880015','Ketchup Stain'],['#ed1c24','Angry Tomato'],['#ff7f27','Traffic Cone'],['#fff200','Hi-Vis Butter'],['#22b14c','Swamp Ogre'],
  ['#00a2e8','Pool Chemical'],['#3f48cc','Bruise'],['#a349a4','Grape Soda'],['#b97a57','Gravy'],['#ffaec9','Ham'],['#ffc90e','Cheese Product'],['#efe4b0','Sad Beige'],
  ['#ffffff','Nothing'],['#c3c3c3','Dad Sneaker'],['#b5e61d','Radioactive Pickle'],['#99d9ea','Expired Milk'],['#7092be','Office Carpet'],['#c8bfe7','Grandma Perfume'],['#6b4226','Mystery Meat'],
  ['#f5deb3','Untoasted Toast'],['#40e0d0','Mall Fountain'],['#ff00ff','Magenta Emergency'],['#556b2f','Army Surplus'],['#d1105a','Raspberry Incident'],['#2f4f4f','Monday'],['#ffd700','Participation Trophy'],
];
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
function nearest(hex) {
  const [r, g, b] = hexRgb(hex); let best = COLORS[0], bd = 1e9;
  for (const col of COLORS) { const [r2, g2, b2] = hexRgb(col[0]); const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2; if (d < bd) { bd = d; best = col; } }
  return { name: best[1], dist: Math.sqrt(bd) };
}
function setColor(hex, name) { color = hex; $('curSwatch').style.background = hex; $('curName').textContent = name; $('curName').title = name; }
const swEl = $('swatches');
COLORS.forEach(([hex, name], i) => {
  const b = document.createElement('button'); b.className = 'sw bevel-out'; b.title = name; b.setAttribute('aria-label', name);
  const s = document.createElement('span'); s.style.background = hex; b.appendChild(s);
  b.addEventListener('click', () => {
    let j = i, note = '';
    if (Math.random() < 0.18) { j = (i + (Math.random() < 0.5 ? -1 : 1) + COLORS.length) % COLORS.length; note = ' Close enough.'; }
    setColor(COLORS[j][0], COLORS[j][1]);
    say(`Color: ${COLORS[j][1]}.${note}`); tone('sine', R(500, 900), R(300, 500), 0.08, 0.15);
  });
  swEl.appendChild(b);
});
const ADJ = ['Haunted', 'Moist', 'Discount', 'Forbidden', 'Suburban', 'Expired', 'Lukewarm', 'Municipal', 'Deep-Fried', 'Emotional', 'Clearance', 'Damp'];
const NOUN = ['Soup', 'Regret', 'Carpet', 'Pudding', 'Tuesday', 'Lagoon', 'Parking Lot', 'Ham', 'Sock', 'Casserole', 'Timeshare', 'Escalator'];
$('mix').addEventListener('change', e => {
  const name = `${pick(ADJ)} ${pick(NOUN)}`;
  setColor(e.target.value, name); say(`You mixed "${name}". The paint store will not be taking returns.`); ach('mixer'); glug();
});


/* ---------------- achievements ---------------- */
const ACH = {
  wind: ['Wind Section', 'Produce 50 farts.'],
  arson: ['Arsonist', 'Blow something up.'],
  derby: ['Demolition Derby', 'Cause 10 explosions in one sitting.'],
  mad: ['Mutually Assured Destruction', 'Clear the canvas the nuclear way.'],
  gent: ['Gentleman', 'Apply 5 mustaches.'],
  flies: ['Lord of the Flies', 'Swat a fly.'],
  victim: ['Victim of Undo', 'Get betrayed by Undo.'],
  shadow: ['Frequent Flyer', 'Save to the Shadow Realm.'],
  dodge: ["Can't Catch Me", 'Chase the close button 5 times.'],
  newton: ['Newton Was Right', 'Turn on gravity.'],
  takeover: ['Hostile Takeover', 'Run 3 Robo-Vacs at once.'],
  mai: ['Market Value', 'Get your art appraised.'],
  mixer: ['Mixologist', 'Mix a custom color.'],
  deface: ['Defacer', 'Bring in a real photo to ruin.'],
  bsod: ['Fatal Exception', "Crash Pain't."],
  sober: ['Suspiciously Competent', 'Draw a rectangle that is actually a rectangle.'],
  auto: ['Autocorrected', 'Type something. Regret it.'],
  sleep: ['Resting Its Eyes', 'Trigger the screensaver.'],
  connoisseur: ['Connoisseur', 'Hear all seven kinds of fart.'],
  legend: ['Legend', 'Witness the Legendary Fart.'],
  disco: ['Dance Floor Hazard', 'Turn on disco mode.'],
  lasagna: ['Lasagna', 'Use 5 layers at once.'],
  enhance: ['Enhance!', 'Zoom in to 800%.'],
  pen: ['Pressure Sensitive', 'Draw with a real pen or stylus.'],
};
let got = new Set(); try { got = new Set(JSON.parse(store.get('paint-ach') || '[]')); } catch (e) {}
let toastQ = [], toastBusy = false;
function ach(id) {
  if (got.has(id) || !ACH[id]) return; got.add(id); store.set('paint-ach', JSON.stringify([...got]));
  toastQ.push(id); nextToast();
}
function nextToast() {
  if (toastBusy || !toastQ.length) return; toastBusy = true;
  const id = toastQ.shift(); $('toastHead').textContent = `Achievement unlocked (${got.size}/${Object.keys(ACH).length})`;
  $('toastName').textContent = ACH[id][0]; $('toastDesc').textContent = ACH[id][1];
  const t = $('toast'); t.hidden = false; fanfare();
  setTimeout(() => { t.hidden = true; toastBusy = false; nextToast(); }, 3400);
}

