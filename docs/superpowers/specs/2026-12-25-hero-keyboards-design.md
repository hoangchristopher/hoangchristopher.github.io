# Hero keyboards (v2) — design

Approved 2026-12-25. Replaces the hero saddle on /v2/; the saddle stays as the cloth project's icon.

## What it is
- A wireframe keyboard to the right of the name, drawn on a canvas in a fixed isometric view: floating keys, no case, no legends.
- Seven boards, newest first; a click on a key (or Enter/Space when the board has focus) lifts the keys away and assembles the next board, wrapping to the first:
  1. YUNZII AL68, 2024 – Present (with its dial and light strip)
  2. Royal Kludge RK68 (RK855), 2023 – 2025
  3. KBDfans KBD67 Lite, 2020 – 2024
  4. KBDfans KBD75 V2, 2020 – 2024
  5. KBDfans DZ60RGB ANSI, 2019 – 2020
  6. Razer BlackWidow Chroma V2, 2019 – 2020
  7. Corsair Strafe, 2018 – 2019
- Hovering a key presses it. With the pointer off the board, random keys type one at a time; typing pauses while the pointer is over the board. Physical key presses show on the matching keys while the pointer is over the board or the board has focus.
- The AL68's dial: smooth cylinder with an indicator line; it spins while hovered and turns with the wheel over it. The light strip left of the left arrow is a flat filled bar at the base and never presses.
- Caption under the board: calendar icon + date range, keyboard icon + name, and a small "n/7". It fades out and in (160 ms) as boards change.

## Behaviour details
- The board fills the hero's existing `#sculpture` box; desktop and phone placement are unchanged. Boards wider than 16.7 units are drawn smaller.
- After the intro aperture, assembly starts once the aperture opens; replaying the intro reassembles the current board.
- Reduced motion: boards appear at once, no drop-in, lift-away, idle typing or dial spin. Hover-press and switching still work.
- The animation stops when the hero is off screen, the tab is hidden or the project dialog is open.
- Accessibility: the canvas is a focusable button whose label names the board shown, e.g. "YUNZII AL68, 2024 to present. Press to show the next keyboard."

## Cloth icon
- `saddle(canvas,'icon')` runs the cloth alone in one compact, grabbable view (same camera and look as before). The cloth project's hover/focus/arrow nudges go to it.
