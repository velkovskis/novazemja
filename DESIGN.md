---
name: Нова земја
description: A hiking map of North Macedonia, waymarked like its mountain trails.
colors:
  ground-limestone: "oklch(0.965 0.008 100)"
  plate-white: "oklch(0.995 0.003 100)"
  ink: "oklch(0.24 0.02 250)"
  ink-soft: "oklch(0.42 0.02 250)"
  blaze-red: "oklch(0.55 0.2 27)"
  blaze-red-deep: "oklch(0.47 0.18 27)"
  field-wood: "oklch(0.7 0.085 155)"
  field-wool: "oklch(0.86 0.09 125)"
  field-wheat: "oklch(0.86 0.12 88)"
  field-marble: "oklch(0.885 0.018 255)"
  field-ore: "oklch(0.72 0.085 48)"
  field-lake: "oklch(0.8 0.07 228)"
  storm-slate: "oklch(0.36 0.03 260)"
  storm-bolt: "oklch(0.88 0.16 95)"
  player-blue: "oklch(0.5 0.14 255)"
  player-orange: "oklch(0.75 0.15 65)"
  player-purple: "oklch(0.62 0.17 330)"
  player-black: "oklch(0.3 0.02 260)"
typography:
  title:
    fontFamily: "Fira Sans Condensed, Roboto Condensed, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Fira Sans Condensed, Roboto Condensed, Arial Narrow, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Fira Sans Condensed, Roboto Condensed, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
rounded:
  plate: "12px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "32px"
components:
  button-secondary:
    backgroundColor: "{colors.plate-white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 16px"
  fact-plate:
    backgroundColor: "{colors.plate-white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.plate}"
    padding: "16px 20px 20px"
---

# Design System: Нова земја

## Overview

The board is a hiking map of the country, waymarked the way Macedonian mountain trails are: a red ring around a white centre. Fields are flat, unoutlined colour separated by bare ground, like a printed map; red and white is reserved for the waymarks (number tokens) and the striped border barriers (Премини). Everything is flat vector SVG drawn in-house. Light, calm, readable by an 8-year-old on a phone in the evening.

## Colors

### Primary
- **Blaze red** (`blaze-red`): number tokens' rings, solid 6 and 8 tokens, the Премин barrier stripes, links. Nothing decorative.

### Neutral
- **Limestone ground** (`ground-limestone`): the page and the gaps between Полиња.
- **Plate white** (`plate-white`): signpost plates, the fact plate, token centres, secondary buttons.
- **Ink** (`ink`) for text and the selection ring; **ink-soft** for secondary text.

### Terrain
One flat field colour per terrain (`field-*`), mid-light so ink text passes 4.5:1 on all of them. A terrain is never told by colour alone: each field also carries its in-house glyph (tree, ball of wool, wheat ear, marble block, pick, waves).

### Players
Four player colours (`player-*`): сина, портокалова, виолетова, црна. Their lightness steps apart (black 0.3, blue 0.5, purple 0.62, orange 0.75), so the four stay apart under the common colour blindnesses; none is red or white, which the waymarks own. Pieces sit on fields with an ink edge, and a player is always named next to their swatch.

### Named Rules
- Red and white belong to waymarks and border barriers only.
- The Невреме darkens its field by mixing in `storm-slate`; it never hides the name.

## Typography

One family, Fira Sans Condensed, self-hosted from `@fontsource/fira-sans-condensed` (Cyrillic + Latin subsets, weights 500/600/700). No other font requests.

### Hierarchy
- Board names: 600, sized in board units (35, or 32 for 10-letter words, squeezed to fit at most 158 units); at 360 px they render at ~11 px or more.
- Number tokens: 700, tabular figures; ~13 px at 360 px.
- Signpost plates: 700 crossing name over 500 rate.
- Fact plate: title 1.5rem/700, body 1.125rem/500, line-height 1.5, ≤ 60ch.

## Layout

- Phone (from 360 px): header, the board edge to edge, the fact plate under it.
- From 60rem: board column plus a 22rem fact column (sticky); the board is capped to the viewport height. Content max width 80rem, centred.
- Премин signposts are placed by hand into the empty ground around the map (`signAt` in `src/web/board/Board.tsx`) so the board stays narrow on phones.

## Elevation & Depth

Flat. No shadows. Plates sit on the ground with a hairline `ink` border at 18% opacity.

## Shapes

Pointy-top hexagons drawn at 95% of their size so the ground shows between them; plates with 8–12 px corners; tokens are discs; pill buttons.

## Components

### Board (`src/web/board/Board.tsx`)
- Field: flat terrain fill, glyph on top, name in the middle, token below. Hover lightens (pointer devices only); keyboard focus draws a dashed ink outline; selection draws a 9-unit ink ring over the full hex.
- Number token: white disc with a red ring; 6 and 8 are solid red with white numerals.
- Премин: red/white striped barrier along its edge, a post line to a white signpost plate with the crossing name and its rate.
- Невреме: slate cloud with a yellow bolt, sitting at the top of its field.
- Corner and edge targets (for later tickets): white dots with an ink ring; translucent ink bars.

### Buttons
Secondary pill: white, 2 px ink border, 44 px tall; hover and active tint with ink. Primary pill (`.button-primary`): solid ink with white text, 48 px tall; one per screen, for the step that moves the Соба on (Направи Соба, Влези, Почни ја играта). Quiet (`.button-quiet`): underlined ink-soft text, for the Домаќин's „Заврши ја Собата“, which always asks once more inline. Disabled: no border, faint ink tint, ink-soft text.

### Fact plate
White plate, place name as title, terrain glyph in a terrain-coloured disc, terrain word and number, the fact sentence, and „Извор“ when the fact has a source. Empty state invites the player to tap a Поле.

### Соба screens (`src/web/App.tsx`, `src/web/room/`)
One white panel per step (create, join, waiting, full, started, ended, missing), with the map and fact plate under it on a phone and beside it on a laptop, so players can explore the country while they wait. Colours are picked from four tiles (swatch, colour word; a taken one is dashed and names its owner). The waiting list is four ruled rows with a swatch, nickname and pill tags („ти“, „Домаќин“); a free seat is a dashed swatch. The link sits on a ground-tinted strip with one Share (or Copy) button. Refusals show on a faint slate strip; a lost connection is a slate bar at the top.

### Развојни карти and awards (`src/web/game/cards/`)
Each card kind has an in-house mark on the terrain glyphs' 40-unit box (sun, road, basket, funnel, tower), on a small ground plate; the Сонце plate is `storm-bolt` yellow, a Знаменитост `field-marble`. The hand is ruled rows (mark, name, what it does, then „Одиграј“ under the text); a card bought this turn keeps its row with a faded mark and a dashed „нова“ pill. Playing opens its form inside the row: Берба and Откуп reuse the trade tiles. Award holders: a small ink disc with the award's mark in the holder's score tile, and pill chips (mark, name, swatch, holder) under the scores. At the end, the Знаменитости are revealed as rows with owner, fact and „Извор“.

## Do's and Don'ts

- Do keep every place name readable at 360 px; check it after any board change.
- Do keep art flat, in-house SVG; no AI images, no third-party assets or requests.
- Don't add pip dots under numbers, a beige token disc, or anything else that evokes another hex board game.
- Don't use red and white for anything but waymarks and border barriers.
