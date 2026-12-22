# KernelCraft

A cozy pixel-art computer engineering game. You've just set up a small workshop in your room: an old CRT computer, a wooden desk, a workbench and a notebook with your first challenges. Learn how computers work by building real digital logic circuits.

**V1 includes**

- An explorable 320×180 pixel-art workshop with clickable objects, a day/dusk/night cycle that follows your clock, rain on the window, a blinking CRT, a glowing desk lamp and other small idle details.
- **Circuit Lab** (the workbench). A grid board where you drag parts in, wire output pins to input pins, flip switches and watch signals travel. You can zoom and pan, see a live truth table, and change a gate's input count.
- Seven gates (AND, OR, NOT, NAND, NOR, XOR, XNOR), switches, lamps, and constants 0 and 1, all run by a real simulation engine.
- **Notebook** with five missions. A mission is complete only when your circuit's behaviour matches the target for every input combination.
- **Bookshelf** with a small reference library (binary, gates, AND, OR, NOT, NAND, truth tables) and diagrams.
- **Parts shelf** showing the components you've unlocked so far.
- **Computer**: a working terminal. Try `HELP`, `STATUS` or `TRUTH A AND NOT B`.
- Progression: each mission unlocks new gates and adds something to the room (a notebook ribbon, a finished circuit board, chip tubes, string lights, a framed certificate).
- Saving to `localStorage`, synthesized sound effects, rain ambience, optional music, and a reduced-motion setting.

## Running it

```bash
npm install
npm run dev      # play at http://localhost:5173
npm test         # engine, mission and parser tests (Vitest)
npm run build    # type-check and build to dist/
```

## Controls

| Where | What |
| --- | --- |
| Workshop | Click an object, or use <kbd>Tab</kbd> and <kbd>Enter</kbd> |
| Circuit Lab | Drag a part from the left (or click it to drop it in the middle) |
| | Drag from one pin to another to wire them; click a switch to flip it |
| | Drag a part to move it; drag the empty board to pan; mouse wheel or <kbd>+</kbd>/<kbd>-</kbd> to zoom; <kbd>0</kbd> to fit |
| | <kbd>Del</kbd> removes the selected part or wire; <kbd>Esc</kbd> deselects |
| Anywhere | <kbd>Esc</kbd> closes the notebook, library, shelf or terminal |

## How it's built

React, TypeScript, Zustand and Vite. No backend.

```
src/
  engine/      logic simulation: gates, propagation, connection rules, truth tables (UI-free, tested)
  missions/    mission data and the behaviour-based checker
  workshop/    canvas renderer for the room (native 320x180, nearest-neighbour scaling)
  lab/         Circuit Lab: SVG board editor, palette, inspector, truth table
  screens/     notebook, library, parts shelf, terminal
  content/     part descriptions, library books, terminal expression parser
  state/       persisted game store (progress + settings)
  audio/       WebAudio sound synthesis
  ui/          pixel UI primitives (9-slice panels and buttons, icons)
tools/art/     the asset pipeline that draws every sprite in code
```

### The simulation engine

`src/engine` has no UI dependencies. `simulate()` orders components topologically (Kahn's algorithm) and evaluates each gate with real Boolean logic. Multi-input XOR and XNOR use parity. An unconnected input produces an unknown signal (`null`) and is reported as an issue. The editor refuses wires that would create a loop. If a saved circuit still contains one, every component on the cycle gets an unknown output instead of looping forever.

### Art

The pixel art is not hand-placed or downloaded: `tools/art/` generates every sprite from code with the `pixel.js` library from the Codixel skill (MIT License, (c) 2026 mankidev; vendored as `tools/art/pixel.cjs`). Everything shares one hand-tuned, hue-shifted palette, light comes from the window at the top left, and all sprites use the same two-tone outline.

```bash
npm run art                      # regenerate public/assets and the layout files
node tools/art/generate.cjs --preview   # also write review sheets to tools/art/preview/
```

Fonts are [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and [VT323](https://fonts.google.com/specimen/VT323) (SIL Open Font License), bundled through Fontsource.

## Not in V1 (yet)

CPU architecture, assembly programming, memory and the operating system are planned for later versions.
