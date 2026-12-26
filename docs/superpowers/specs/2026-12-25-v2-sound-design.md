# v2 interaction sounds — design

Status: approved in chat (sections 1–3), awaiting spec review.

## Goal

Simple, satisfying sounds on interaction across the v2 site, in the spirit of alidinov.dev: every sound is synthesised in the browser (no audio files), on by default, with a remembered on/off switch. The sounds are our own, not copies of alidinov's.

## 1. Engine and switch

### `public/portfolio-v3/sound.js` (new)

- Loaded on all five v2 pages from `src/layouts/V2Page.astro`, right after `intro.js` and before the drawing scripts, so every later script can call it. Like the other files it is a deferred classic script; it declares one top-level global, `sfx`, and no other top-level names.
- Web Audio synthesis only: short oscillator tones and filtered noise bursts. Every voice runs through one master gain (low) and one gentle low-pass filter, so sounds read as soft clicks, not beeps.
- The `AudioContext` is created lazily on the first `pointerdown`, `keydown` or `touchend` (browsers block audio before a gesture). Before that, every call is a silent no-op. The first gesture's own sound plays once the context is running.
- No Web Audio support (`AudioContext` and `webkitAudioContext` both missing): every call is a silent no-op and nothing throws.
- Public interface:
  - `sfx.on` — boolean, current setting.
  - `sfx.toggle()` — flips the setting, saves it, returns the new value; plays one `tap` when turning on.
  - Named sounds (each takes an optional `strength` 0..1 where noted): `tap()`, `open()`, `close()`, `tick()`, `thock()`, `key()`, `whump(strength)`, `shimmer()`, `ping()`, `chime()`, `lock()`, `blip(i)` with `i` 0, 1, 2 rising and 2 also ending on the shared note.
- Guards on every named sound:
  - nothing plays when `sfx.on` is false or `document.hidden` is true;
  - every play is its own one-shot voice, so quick repeats overlap; the only floor is 25 ms between plays of the same sound (each blip separately), and a call inside it is dropped (revised after listening; was 40/80/150 ms)
  - a `tap` within 60 ms after any other sound is dropped (the same click already made a sound);
  - at most 10 sounds sound at once; extra calls are dropped until one ends;
  - every play varies a little: all of a sound's frequencies shift together by a random ±4% (±1% for `blip` and `chime`, so the notes stay in tune), and its volume is scaled by a random 85–100% (never louder than the base level).
- Volume tiers: `tap`, `tick`, `ping`, `open`, `close`, `blip`, `key` quietest; `thock`, `whump`, `shimmer`, `chime`, `lock` a little louder. Nothing louder than a quiet click.
- The setting is saved in `localStorage` under `v2-sound` as `on` or `off`. Missing or unreadable storage means on. Storage errors are caught.

### The switch

- A `<button id="sound">` inside the bar's `<nav>` in `V2Page.astro`, after the page links and before Résumé, so on phones it appears in the menu with the links.
- It shows a small speaker icon (inline SVG, line style like the other line icons); when off, the speaker has a slash.
- `aria-pressed` reflects the setting; its accessible name is "Sound" so screen readers announce "Sound, on/off" (toggle button), with `title` "Sound on" / "Sound off".
- Clicking calls `sfx.toggle()` and repaints. The choice holds across pages and visits.
- Hidden in the noscript style along with the other script-only controls.

### Never noisy

- Only user actions make sound. Idle breathing, the auto-scrolling project row and affiliation strip, timers and the intro play nothing.

## 2. Sound map

### Clicks and overlays

- `tap`: bar nav links, the mark, Résumé, Next, All projects / All experience, the pause toggles, the contact icons, Replay intro, Close, the résumé's Print button, View résumé on About.
- `open`: whenever the `#detail` overlay opens (project, job, résumé, "Previously" logos, hero icons). It uses the same sound as `tick` (chosen after listening).
- `close`: whenever it closes (Close, Escape, backdrop). It uses the same sound as `ping` (chosen after listening).
- Page changes: links to another page on the site play `tap` and hold the page change about 90 ms so the tap is heard before the page unloads (no hold when sound is off or the tap was dropped, or for new-tab and modified clicks). "All projects" / "All experience" to another page plays `close` and holds the same way.
- One action, one sound: every way into the overlay plays only `open`, every way out only `close`; a `tick` within 60 ms after `open`/`close` is dropped (focus returning to the opener).

### Hero toys

Only deliberate actions make sound: clicks, taps, presses and key presses. Hovering, focusing by mouse, touch holds and scrolling are silent (revised 2026-12-25 at Christopher's request).

- Ray Tracer: one `tick` per arrow-key press on the Home icon. Moving the pointer over it is silent. In the overlay study the light slider and canvas drag `tick` whenever the angle crosses a 15 degree step (about 0.26 rad).
- Cloth: `whump(strength)` on an arrow-key ripple and on the study's Ripple button; a bigger ripple is a little louder and deeper. Pressing or dragging the cloth is silent, so clicking the cloth icon plays only `open`.
- Keyboard: `thock` when a click or Enter/Space shows the next board; `key` for each real key press while the pointer rests on the board or it has focus, with slight random pitch (kept deliberately). The knob wheel is silent.
- Diffusion, NeRF, stitching and RGB sound only when a click turns them on: the overlay study's button (Denoise, Cast rays, Stitch, Align). Hovering, focus and touch holds on the Home icons, the Projects preview or the study are silent.
  - Diffusion: `shimmer` when it turns on.
  - NeRF: `ping` as each teapot piece is built; `chime` when the tenth piece completes.
  - Stitching: `lock` when the photos lock together.
  - RGB: `blip(0)`, `blip(1)`, `blip(2)` as the red, green and blue layers line up.
  - With reduced motion the drawings jump to their end state, so only the final sound plays: `lock`, `chime`, or `blip(2)`; diffusion still plays `shimmer`.

### Lists

- Projects list: `tick` when a row takes keyboard focus (Tab or arrows, `:focus-visible`). Hovering rows is silent.
- Work timeline: scrolling is silent.
- Home project row: silent; it only pauses under the mouse.

## 3. Testing

- `tests/v2/test-sound.mjs` (node) with a fake `AudioContext` that records tones:
  - silent before the first gesture;
  - each named sound schedules tones once unlocked;
  - silent with sound off;
  - the setting is saved and read back;
  - the 25 ms floor drops machine-gun repeats while repeats 25 ms apart overlap;
  - pitch and volume vary per play within their ranges;
  - the cap of 6 voices holds;
  - silent while `document.hidden`;
  - with no Web Audio, every call is silent and nothing throws.
- `tests/v2/pages-check.mjs`: an injected recording stand-in for `AudioContext` plus a hook that logs which named sound played. Each interaction asserts its sound:
  - nav `tap`, overlay `open` and `close`;
  - keyboard `thock` and real-key `key`, cloth `whump`, ray tracer arrow `tick`, each study button's sound;
  - hovering the hero drawings, the Projects list and the Home row, and scrolling Work, are silent;
  - Projects list keyboard-focus `tick`;
  - the switch in the bar and in the phone menu, its label, and the choice holding across a reload and another page;
  - with sound off, all of the above are silent;
  - idle breathing and auto-scrollers stay silent over 10 s.
- The existing node tests, browser checks and the Home one-screen fit still pass with the new icon in the bar.
- A scratch listening page with one button per sound, for Christopher to hear and tune before merging. No merge until he has listened.
