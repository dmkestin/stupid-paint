/* Pain't — shared constants and state. Loaded first; every other script reads these globals.
   Scripts are plain (non-module) so the app also runs when index.html is opened straight from disk. */
const W = 960, H = 600;
const main = document.getElementById('canvas'), fxc = document.getElementById('fx');
// `main` shows the flattened picture (white paper + visible layers). Tools draw into `c`, the active layer.
const mc = main.getContext('2d', { willReadFrequently: true }), f = fxc.getContext('2d');
let c = null;
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tc = tmp.getContext('2d', { willReadFrequently: true });
const $ = id => document.getElementById(id);
const R = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const win = $('win');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
};

let color = '#000000', tool = 'pencil', muted = false, farts = 0, sizeIdx = 0;
let explosions = 0, mustaches = 0, ducksSprayed = 0, dirty = false, disco = null;
const ink = () => disco ? `hsl(${(performance.now() / 5) % 360}, 100%, 48%)` : color;
const SIZES = [{ name: 'Twig', w: 3 }, { name: 'Sausage', w: 9 }, { name: 'Log', w: 20 }];
const sz = () => SIZES[sizeIdx].w;
