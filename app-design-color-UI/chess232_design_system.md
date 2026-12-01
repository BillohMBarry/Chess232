---
name: "Chess232 — Salone Chess Design System"
description: "Editorial, data-driven light-mode design system for Chess232, the national chess ranking and community platform for Sierra Leone."
---

## Overview

Chess232 ("The Home of Sierra Leone Chess") combines the institutional credibility of a national chess federation, the clarity of a modern data-driven leaderboard, and the restraint of a premium editorial publication. The interface is light-mode first, anchored in warm off-white paper surfaces and deep forest green institutional sections, punctuated sparingly by muted gold for top-tier competitive recognition. It avoids neon accents, glassmorphism, heavy shadows, and decorative clutter in favor of crisp borders, disciplined typography, and generous whitespace.

## Colors

The palette is built around Sierra Leone's deep forest green (`#173D32`) and warm off-white (`#F7F6F0`), paired with charcoal ink (`#202521`) and muted gold (`#B99A56`). Forest green anchors primary actions, active navigation states, and contrast bands; muted gold marks podium positions and verification highlights without visual noise. Rating movements use a restrained forest-emerald for gains and a muted crimson for losses, always paired with directional icons or +/- prefixes so color is never the sole indicator.

```yaml
colors:
  primary: "#173D32"
  on-primary: "#FFFFFF"
  primary-container: "#D0FAE9"
  on-primary-container: "#002018"
  secondary: "#284E42"
  on-secondary: "#FFFFFF"
  accent: "#B99A56"
  on-accent: "#251A00"
  accent-container: "#FFEFD3"
  on-accent-container: "#3F2E00"
  surface: "#F7F6F0"
  on-surface: "#202521"
  surface-container-low: "#FDFCF6"
  surface-container: "#FFFFFF"
  surface-container-high: "#F2F1EB"
  on-surface-variant: "#58605C"
  outline: "#777E78"
  outline-variant: "#E5E6DF"
  success: "#1F5E43"
  on-success: "#FFFFFF"
  success-container: "#EBF3ED"
  on-success-container: "#10372C"
  error: "#9E2A2B"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690005"
```

## Typography

**Gelasio** provides editorial authority for page titles, hero statements, and player names. **Lato** handles all interface copy, table cells, navigation, and controls with clean legibility across desktop and mobile. **Spline Sans Mono** is reserved for ratings, ranking positions, timestamps, and Chess.com handles, ensuring tabular alignment in leaderboards and analytics.

```yaml
typography:
  display-lg:
    fontFamily: "Gelasio"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Gelasio"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Gelasio"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Lato"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Lato"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Spline Sans Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts use a centered 12-column fixed-max-width container (`1200px` max width) with `24px` page margins and generous vertical rhythm (`48px` to `64px` between major sections). Mobile layouts (`390px`) collapse multi-column grids to single-column stacks with `16px` horizontal padding and horizontally scrollable filter/tab strips. All spacing follows a strict `4px` / `8px` grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Chess232 relies on tonal surface contrast and crisp `1px` neutral borders (`#E5E6DF`) rather than drop shadows. Primary cards and data tables sit on crisp white (`#FFFFFF`) against the warm off-white page ground (`#F7F6F0`), while subtle alternating table rows or secondary stat strips use `#F2F1EB`. No glassmorphism, backdrop blurs, or glowing shadows are permitted.

## Shapes

Corner radii are disciplined and architectural—never overly rounded or pill-heavy on data containers. Cards, tables, and inputs use subtle `4px` to `8px` corners; `full` is reserved strictly for player avatars and status dots.

```yaml
rounded:
  none: 0px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, immediate, and understated. Hover and focus transitions resolve quickly without bouncy springs or decorative loops. Tab switches and filter updates feel instantaneous.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is authoritative, welcoming, and plain-spoken—matching a respected national chess federation.
- **Terminology:** Always refer to ratings by their Chess.com time control (`Rapid`, `Blitz`, `Bullet`). Refer to players' handles with an `@` prefix or clean monospace username. Always state clearly that Chess.com is where games are played and Chess232 tracks Sierra Leone community rankings.
- **Formatting:** All ratings are integers (`1,942` or `1942`), rating changes carry explicit `+` or `-` signs (`+18`, `-9`), and synchronization timestamps use clear relative or UTC/GMT times (`Synced 14 mins ago`).
- **Action Labels:** Use clear, specific verbs (`Explore Leaderboard`, `Join Community`, `View Profile`, `View on Chess.com`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
