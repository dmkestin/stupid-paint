# Pain't

A deeply unhelpful retro paint program. Fart pencil, drunk brush, wrong eraser, dynamite, a swattable fly, gravity, achievements, a disco mode with fart bass, and Duckworth, a judgmental duck who will also appraise your art.

Under the jokes it is now a half-decent editor:

- **Layers** (up to 8): show/hide, lock, rename (double-click), reorder, duplicate, merge down, flatten, opacity, and blend modes, including one called "Vibes". Locked layers survive dynamite.
- **Zoom and pan**: Ctrl/⌘ + wheel or pinch to zoom (25% to 1600%), Space-drag, middle-drag or the Hand tool to pan, and a pixel grid from 600% up.
- **Strokes**: pen pressure on a stylus, speed-tapered width on mouse and touch, and smoothed curves built from coalesced pointer events.
- **Undo** stores only the changed rectangle of each layer, so history is long and cheap. It still refuses to cooperate one time in five.
- **Autosave** keeps the whole layer stack in your browser between visits.

No build step and no dependencies beyond Google Fonts. All sounds are synthesized in the browser with the Web Audio API, including seven species of fart, each rendered sample by sample from a pulse-train model, and the disco track.

## Layout

```
index.html       markup
css/paint.css    styles
js/core.js       shared state and helpers
js/audio.js      fart synthesis and sound effects
js/doc.js        layers, compositing, undo, zoom/pan, autosave
js/ui.js         tools, colours, achievements, Duckworth
js/fx.js         particles, explosions, the fly, screensaver, disco
js/draw.js       fill, text, stamps, stroke engine
js/input.js      pointer, pen, pinch and keyboard input
js/app.js        menus, dialogs, appraisal, boot
```

They are plain scripts sharing globals (not ES modules), loaded in that order, so the page also works straight from `file://`.

## Run it

Open `index.html` in a browser, or serve it with GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.

Sound starts after your first click. There's a mute button in the menu bar.
