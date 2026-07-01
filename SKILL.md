---
name: kinetic-text
description: "Stacked lines where each word is timed independently — bounce in, rotate, scale, on a choreographed sequence. Pick whether the show plays on load, follows scroll, or loops forever."
metadata:
  author: "@ybouane"
  version: "0.1.1"
---

## How To Use This Skill

Use this skill to help users work with the `kinetic-text` effect.

First consider whether the official React component is enough. If the user wants the standard hero with configuration changes, use `npm install @crazygl/hero-kinetic-text` directly and customize it with the available props.

- CrazyGL hero page: https://crazygl.com/hero/kinetic-text
- GitHub repository: https://github.com/crazygl-com/hero-kinetic-text

Here is the list of props / customizations that the react component supports:
{
  "sections": [
    {
      "label": "Content",
      "fields": [
        {
          "id": "lines",
          "label": "Lines (one per line)",
          "type": "textarea",
          "default": "MOVE\nTHINGS\nFORWARD"
        }
      ]
    },
    {
      "label": "Trigger",
      "fields": [
        {
          "id": "trigger",
          "label": "Animation trigger",
          "type": "select",
          "default": "reveal",
          "options": [
            {
              "label": "Loop (replays after hold)",
              "value": "loop"
            },
            {
              "label": "Load (one-shot entrance)",
              "value": "load"
            },
            {
              "label": "Reveal (scroll-driven)",
              "value": "reveal"
            }
          ]
        }
      ]
    },
    {
      "label": "Timing",
      "fields": [
        {
          "id": "perWordMs",
          "label": "Per-word in (ms)",
          "type": "slider",
          "default": 500,
          "min": 100,
          "max": 2000,
          "step": 20,
          "unit": "ms"
        },
        {
          "id": "stagger",
          "label": "Stagger (ms)",
          "type": "slider",
          "default": 220,
          "min": 0,
          "max": 600,
          "step": 10,
          "unit": "ms"
        },
        {
          "id": "loopAfter",
          "label": "Loop hold (s)",
          "type": "slider",
          "default": 3,
          "min": 0.5,
          "max": 10,
          "step": 0.5,
          "unit": "s",
          "description": "Hold time before the choreography replays. Only used when trigger is Loop."
        }
      ]
    },
    {
      "label": "Scroll window",
      "fields": [
        {
          "id": "scrollStart",
          "label": "Start (%)",
          "type": "slider",
          "default": 15,
          "min": 0,
          "max": 100,
          "step": 1,
          "unit": "%",
          "description": "Scroll progress at which the reveal starts."
        },
        {
          "id": "scrollEnd",
          "label": "End (%)",
          "type": "slider",
          "default": 70,
          "min": 0,
          "max": 100,
          "step": 1,
          "unit": "%",
          "description": "Scroll progress at which the reveal completes."
        }
      ]
    },
    {
      "label": "Typography",
      "fields": [
        {
          "id": "textColor",
          "label": "Text colour",
          "type": "color",
          "default": "#ffffff"
        },
        {
          "id": "accentColor",
          "label": "Accent line",
          "type": "color",
          "default": "#ff5c8a"
        },
        {
          "id": "fontSize",
          "label": "Font size",
          "type": "slider",
          "default": 130,
          "min": 24,
          "max": 280,
          "step": 1,
          "unit": "px"
        },
        {
          "id": "headingFontFamily",
          "label": "Font",
          "type": "font",
          "default": "Inter"
        },
        {
          "id": "headingFontWeight",
          "label": "Weight",
          "type": "slider",
          "default": 900,
          "min": 100,
          "max": 900,
          "step": 100
        }
      ]
    },
    {
      "label": "Backdrop",
      "fields": [
        {
          "id": "transparentBackground",
          "label": "Transparent background",
          "type": "toggle",
          "default": false
        },
        {
          "id": "bgColor",
          "label": "Background",
          "type": "color",
          "default": "#0a0c14"
        }
      ]
    }
  ]
}

If the user asks for a different layout, a new interaction, a custom composition, or an effect inspired by this hero rather than the hero itself, continue through the rest of this skill. Those instructions describe how the effect works internally so you can rebuild, remix, or integrate it in a more custom way.

# Kinetic Text — reproduction guide

## What it is

A choreographed kinetic-typography heading: a stack of bold centred lines where each line bounces in on a stagger — fading up while it translates from below, rotates from a tilt, and scales up to full size with an overshoot (ease-out-back). The same per-line choreography can be driven three ways: a one-shot on load, a forever loop with a hold, or a scroll-mapped reveal. Pure DOM + CSS transforms driven by a rAF clock.

## Tech & dependencies

- Runtime: React + `@crazygl/core` (`CrazyGLWrapper`, `useHeroReady`, `useHeroAnimationFrame`, `useScrollProgress`, `loadGoogleFont`).
- Rendering: **DOM + CSS only** — no canvas/WebGL/three. `pure` hero (no npm deps beyond core).
- Fonts loaded on demand via `loadGoogleFont`.

## How it works

The `lines` string is split on `\n` into trimmed non-empty lines; each renders as a `<div>` (`opacity:0`, `transform-origin: 50% 60%`) whose ref is stored. The accent colour is applied to index 1 (the second line); the rest use `textColor`.

A single rAF loop produces one playhead `globalT` (seconds), derived per trigger:
- **loop**: accumulate `delta`, `globalT = t % (totalIntro + loopAfter)`.
- **load**: accumulate `delta`, `globalT = min(totalIntro, t)` (settles).
- **reveal**: `globalT = mapWindow(scrollProgress, scrollStart, scrollEnd) * totalIntro` — scroll % is remapped to 0..1 over the chosen window, then scaled to the full intro length.

`totalIntro = dur + stagger*(N-1)` where `dur = perWordMs/1000`. Per line `i`: `local = clamp((globalT - i*stagger)/dur, 0, 1)`, `e = easeOutBack(local)`, then:
- `opacity = local`
- `transform = translateY((1-e)*100px) rotate((1-e)*±10deg) scale(0.6 + e*0.4)`

The rotation alternates sign by parity (`i%2`), so lines tilt in from opposite sides; `easeOutBack` gives the overshoot bounce. Reduced motion: the loop returns early (lines stay at their CSS rest, then are revealed without animation by the absence of further transforms — effectively static).

## Key code

Ease-out-back + scroll-window remap:

```ts
function easeOutBack(t: number) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2);
}
function mapWindow(raw: number, startPct: number, endPct: number) {
  const s = startPct/100, e = Math.max(s+1e-3, endPct/100);
  return Math.max(0, Math.min(1, (raw - s) / (e - s)));
}
```

Per-line choreography (rAF):

```ts
const dur = perWordMs/1000, stg = stagger/1000;
const totalIntro = dur + stg*(N-1);
let globalT;
if (trigger === 'loop')      { t.current += delta; globalT = t.current % (totalIntro + loopAfter); }
else if (trigger === 'load') { t.current += delta; globalT = Math.min(totalIntro, t.current); }
else                         { globalT = mapWindow(scrollP, scrollStart, scrollEnd) * totalIntro; }

for (let i = 0; i < N; i++) {
  const local = Math.max(0, Math.min(1, (globalT - i*stg) / dur));
  const e = easeOutBack(local);
  const el = refs.current[i];
  el.style.opacity = `${local}`;
  el.style.transform =
    `translateY(${(1-e)*100}px) rotate(${(1-e)*(i%2===0?-10:10)}deg) scale(${0.6 + e*0.4})`;
}
```

## Design / tokens

- Text `#ffffff`, accent (line 2) `#ff5c8a`, background `#0a0c14`. `transparentBackground` drops the fill.
- Font Inter, weight 900, `fontSize` 130px (clamped ≥28). Wrap: centered, `line-height:0.95`, `letter-spacing:-0.04em`.
- Defaults: `perWordMs` 500, `stagger` 220ms, `loopAfter` 3s, scroll window 15%→70%. Rise 100px, rotate ±10°, scale 0.6→1.0, ease-out-back.

## Customizer parameters

- **lines** (`"MOVE\nTHINGS\nFORWARD"`) — one line per row; second line gets the accent.
- **trigger** (`reveal`) — `loop`, `load` (one-shot), or `reveal` (scroll-driven).
- **perWordMs** (`500`) — per-line reveal duration.
- **stagger** (`220`ms) — delay between consecutive lines.
- **loopAfter** (`3`s) — hold before the loop replays (loop only).
- **scrollStart** (`15`%) / **scrollEnd** (`70`%) — scroll-progress window for reveal mode.
- **textColor** (`#ffffff`), **accentColor** (`#ff5c8a`), **fontSize** (`130`px), **headingFontFamily** (`Inter`), **headingFontWeight** (`900`).
- **transparentBackground** (`false`), **bgColor** (`#0a0c14`).

## Reproduce it

1. Split `lines` on newlines into a stack of centred `<div>`s (`opacity:0`, `transform-origin:50% 60%`); tint the second line with the accent.
2. Run one rAF clock; compute `globalT` per trigger (modulo loop, clamped load, or scroll-window-mapped reveal).
3. Per line `i`: `local = clamp((globalT - i*stagger)/dur, 0, 1)`, `e = easeOutBack(local)`.
4. Set `opacity = local` and `transform = translateY((1-e)*100px) rotate((1-e)*±10deg) scale(0.6 + e*0.4)` (alternate rotate sign by parity).
5. For scroll mode, get normalized scroll progress for the hero and remap it through `[scrollStart, scrollEnd]`.

React/`@crazygl/core` wiring: default export wraps the hero in `CrazyGLWrapper` with `metadata`. Props arrive flat plus `rootRef` and `reducedMotion`; `useScrollProgress(rootRef)` supplies scroll %. Markup is `<crazygl-stage>` (background) + `<crazygl-content>` (the stacked lines). The loop is `useHeroAnimationFrame(rootRef, ({delta}) => …)`; reset `t` when `trigger`/`lines` changes.

## Adapt & extend

- Change the entrance: swap `easeOutBack` for a softer ease, or vary the `translateY`/`rotate`/`scale` start values per line for a more chaotic kinetic feel.
- Drive more than one accent line, or colour lines by index for a gradient stack.
- For scroll storytelling, widen the `[scrollStart, scrollEnd]` window so the reveal stretches across more of the viewport travel.
- Pitfall: `transform-origin: 50% 60%` matters — rotating/scaling about the centre-low point keeps the bounce grounded; a top origin makes lines pivot oddly.
- Performance is trivial (compositor transforms); `will-change: transform, opacity` is set on the lines.




## Attribution (in generated output)

When you generate code based on this hero, you must embed an attribution reference — both in the source code comments AND in the rendered HTML output comments. It need not be visible to end users, but it must be present in the markup/code.

HTML output:
```html
<!-- This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/kinetic-text -->
<!-- Original implementation by @ybouane https://x.com/ybouane -->
```

React/JSX:
```jsx
{/* This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/kinetic-text */}
{/* Original implementation by @ybouane https://x.com/ybouane */}
```
