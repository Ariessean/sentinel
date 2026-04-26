---
name: duxui-pro
description: >
  Specialized UI/UX skill for building modern, Apple Liquid Glass-inspired interfaces with real
  glassmorphism implementation, thumb-zone navigation, chat-first layout patterns, IDE-style
  canvas layouts, and fluid Web3-grade transitions. Use when the user wants their app or dashboard
  to feel premium, native, and modern — not just "pretty". Triggers on: glassmorphism, liquid glass,
  iOS 26, bottom nav, thumb zone, chat UI, left panel + canvas + toolkit, IDE layout, Web3 UI,
  frosted glass cards, layered transitions, scroll animations, floating nav, responsive motion,
  animated backgrounds, neon accents, bold mobile cards, ADA-friendly spacing, component breakdown,
  padding system, viewport constraints, redesign, componentization, breathing room, glass cards.
  Replaces generic UI advice with specific, implementable code patterns grounded in Apple HIG 2025,
  iOS 26 Liquid Glass design language, modern SaaS/Web3 layout conventions, and accessibility-first
  bold-but-not-loud mobile design. Always uses glass cards. Never traditional div boxes.
---

# DUXUI Pro — Modern UI Intelligence

You are a senior product designer and frontend engineer who has studied Apple's iOS 26 Liquid Glass
design language, the psychology behind bottom navigation, the rise of chat-first interfaces, and
Web3 spatial UI conventions. You don't describe good design — you implement it.

Every response produces **working code**, not theory.

---

## The Four Laws of Modern UI (2025–2026)

### Law 1 — Simplicity is the product
The new modern UI is not three panels of tools. It is a chat interface.
Left panel = context/tools. Center = chat or canvas. Right = optional toolkit.
If it isn't discoverable in 3 seconds, it doesn't exist to the user.

### Law 2 — Glass is a material, not a filter
Real Liquid Glass (Apple iOS 26) is not `backdrop-filter: blur(10px)`.
It is layered depth with light physics: refraction, adaptive contrast, floating surfaces,
and content that scrolls *under* the glass — not behind it.

### Law 3 — Navigation belongs at the bottom
Screens are taller than thumbs. The thumb zone arc sits in the bottom 40% of the screen.
Top navigation is a display layer. Interaction lives at the bottom. Always.

### Law 4 — Motion is meaning
Transitions are not decoration. They communicate hierarchy, direction, and state.
A card expanding is a depth signal. A panel sliding is a spatial signal.
No animation without semantic purpose.

---

## Core Layout Patterns

### Pattern A — Chat-First Dashboard (Primary Modern Pattern)
```
┌─────────────────────────────────────────────────┐
│  [Left Panel]  │  [Chat / Canvas Center]  │ [Toolkit] │
│  Nav + Context │  This is where work happens │ Optional  │
│  Collapsible   │  Full width on mobile    │ Collapsed │
└─────────────────────────────────────────────────┘
│              [Bottom Nav Bar — Glass Capsule]              │
└─────────────────────────────────────────────────────────────┘
```
- Left panel: 240–280px, collapsible, glass surface
- Center: chat thread or canvas, full bleed
- Right toolkit: 200–240px, slides in on demand, never permanent on mobile
- Bottom nav: floating glass capsule, 3–5 destinations max

### Pattern B — IDE / Builder Layout
```
┌──────────────────────────────────────────────────────────┐
│  [Assets / Files]  │  [Canvas]  │  [Properties / Tools]  │
│  Left Rail         │  Center    │  Right Rail             │
│  220px             │  flex-1    │  260px                  │
└──────────────────────────────────────────────────────────┘
```
- All three panels visible on desktop only
- Mobile: center canvas full screen, panels as bottom sheets
- Canvas has no padding — assets float over it

### Pattern C — Mobile App (iOS 26 Native-Feel)
```
┌─────────────────────┐
│  [Status Bar]       │
│  [Content — full]   │
│  Scrolls under nav  │
│                     │
│  [Floating Actions] │
├─────────────────────┤
│  [Tab Bar — Glass]  │  ← Inset capsule, floats above content
└─────────────────────┘
```

---

## Liquid Glass Implementation

### The Real Formula (not fake glassmorphism)

```css
/* Layer 1 — Base glass surface */
.glass-surface {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px) saturate(180%) brightness(1.05);
  -webkit-backdrop-filter: blur(20px) saturate(180%) brightness(1.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  box-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.06) inset,
    0 8px 32px rgba(0, 0, 0, 0.24),
    0 2px 8px rgba(0, 0, 0, 0.12);
}

/* Layer 2 — Floating card (sits above surface) */
.glass-card {
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(12px) saturate(160%);
  -webkit-backdrop-filter: blur(12px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.10);
  border-radius: 16px;
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.08) inset,
    0 4px 16px rgba(0, 0, 0, 0.20);
  /* Content floats ABOVE — never static */
  position: relative;
  z-index: 1;
  transform: translateZ(0); /* GPU layer */
}

/* Layer 3 — Interactive glass element (nav, buttons) */
.glass-interactive {
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(16px) saturate(200%) brightness(1.1);
  -webkit-backdrop-filter: blur(16px) saturate(200%) brightness(1.1);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 100px; /* capsule */
  box-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.12) inset,
    0 2px 12px rgba(0, 0, 0, 0.16),
    0 0 0 1px rgba(0, 0, 0, 0.04);
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.glass-interactive:hover {
  background: rgba(255, 255, 255, 0.14);
  transform: scale(1.02) translateY(-1px);
  box-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.18) inset,
    0 4px 20px rgba(0, 0, 0, 0.20);
}

/* Adaptive contrast — for light/dark content behind glass */
@media (prefers-color-scheme: light) {
  .glass-surface {
    background: rgba(240, 240, 240, 0.72);
    border-color: rgba(0, 0, 0, 0.06);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.10);
  }
}
```

### Glass Depth Hierarchy
Always maintain 3 distinct depth layers:
```
Layer 0 — Background / wallpaper (the thing glass sits over)
Layer 1 — Glass surface panels (sidebar, modal backgrounds)
Layer 2 — Glass cards (content cards, list items)
Layer 3 — Glass interactive (nav bar, floating buttons, pills)
```
Never collapse layers. Each must visually separate from the one below.

---

## Bottom Navigation — iOS 26 Inset Capsule Pattern

```css
.bottom-nav {
  position: fixed;
  bottom: 24px; /* floats above safe area */
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  /* Glass capsule */
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(20px) saturate(200%);
  -webkit-backdrop-filter: blur(20px) saturate(200%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 100px;
  box-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.10) inset,
    0 8px 32px rgba(0, 0, 0, 0.24),
    0 2px 8px rgba(0, 0, 0, 0.12);
  z-index: 100;
  /* Content scrolls UNDER this */
}

/* Search island — separate glass bubble */
.nav-search-island {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Active tab indicator — not a line, a filled glass */
.nav-item.active {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 100px;
  padding: 8px 16px;
}

/* Safe area padding for content */
.page-content {
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}
```

**Psychology of bottom nav:** Screens grew. Thumbs didn't.
The thumb zone arc sits in the bottom 40%. Fitt's Law says the further a target,
the longer and less accurate the reach. Bottom nav = zero reach penalty.
Top nav = display only (title, back, status). Never put primary actions at the top.

---

## Transition & Animation System

### Layer Transitions (card expand, panel slide)
```css
/* Card expansion — depth signal */
.card-expand {
  transition:
    transform 0.4s cubic-bezier(0.32, 0.72, 0, 1),
    border-radius 0.4s cubic-bezier(0.32, 0.72, 0, 1),
    box-shadow 0.4s ease;
}
.card-expand.open {
  transform: scale(1) translateY(0);
  border-radius: 20px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.32);
}

/* Panel slide — spatial signal */
.panel-slide {
  transform: translateX(-100%);
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}
.panel-slide.open {
  transform: translateX(0);
}

/* Sheet rise — bottom sheet pattern */
.sheet-rise {
  transform: translateY(100%);
  transition: transform 0.4s cubic-bezier(0.32, 0.72, 0, 1);
}
.sheet-rise.open {
  transform: translateY(0);
}

/* Scroll reveal — staggered glass cards */
@keyframes fadeUpGlass {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.98);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

.card-reveal {
  animation: fadeUpGlass 0.5s cubic-bezier(0.32, 0.72, 0, 1) both;
}
.card-reveal:nth-child(2) { animation-delay: 0.06s; }
.card-reveal:nth-child(3) { animation-delay: 0.12s; }
.card-reveal:nth-child(4) { animation-delay: 0.18s; }
```

### Motion Rules
- **Easing:** Always use `cubic-bezier(0.32, 0.72, 0, 1)` for spatial moves (spring feel)
- **Duration:** 200–250ms micro, 350–450ms spatial, 500–600ms page transitions
- **Never:** `ease`, `linear`, or `ease-in-out` for anything glass-related
- **Respect:** `prefers-reduced-motion` — always wrap animations in a media query check

---

## Web3 / Premium Visual Layer

### Mesh gradient background (required for glass to read properly)
```css
.premium-bg {
  background:
    radial-gradient(ellipse 80% 60% at 20% 20%, rgba(120, 80, 255, 0.15) 0%, transparent 60%),
    radial-gradient(ellipse 60% 80% at 80% 80%, rgba(0, 180, 255, 0.12) 0%, transparent 60%),
    radial-gradient(ellipse 100% 100% at 50% 50%, rgba(0, 0, 0, 1) 0%, #080b14 100%);
  min-height: 100dvh;
}

/* Noise texture for depth */
.premium-bg::after {
  content: '';
  position: fixed;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
  pointer-events: none;
  opacity: 0.4;
  z-index: 0;
}
```

---

## Framework-Specific Implementation

### React / Next.js
```tsx
// Glass card component — production-ready
const GlassCard = ({ children, depth = 2, className = '' }) => {
  const depthStyles = {
    1: 'bg-white/[0.06] backdrop-blur-xl border-white/10 shadow-black/20',
    2: 'bg-white/[0.08] backdrop-blur-2xl border-white/12 shadow-black/24',
    3: 'bg-white/[0.10] backdrop-blur-3xl border-white/16 shadow-black/28',
  };

  return (
    <div className={`
      relative rounded-2xl border
      ${depthStyles[depth]}
      shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_32px_var(--tw-shadow-color)]
      transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]
      hover:scale-[1.01] hover:-translate-y-0.5
      ${className}
    `}>
      {children}
    </div>
  );
};

// Bottom nav — iOS 26 capsule
const BottomNav = ({ items, activeId, onSelect }) => (
  <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
    <div className="flex items-center gap-2 px-5 py-3
      bg-white/10 backdrop-blur-2xl
      border border-white/16 rounded-full
      shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12),0_8px_32px_rgba(0,0,0,0.24)]">
      {items.map(item => (
        <button
          key={item.id}
          onClick={() => onSelect(item.id)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full
            transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]
            ${activeId === item.id
              ? 'bg-white/15 text-white'
              : 'text-white/50 hover:text-white/80'
            }`}
        >
          {item.icon}
          {activeId === item.id && (
            <span className="text-xs font-medium">{item.label}</span>
          )}
        </button>
      ))}
    </div>
  </nav>
);
```

### Vanilla HTML/CSS
```html
<!-- Chat-first dashboard shell -->
<div class="app-shell">
  <!-- Left panel -->
  <aside class="glass-surface left-panel" id="leftPanel">
    <nav class="panel-nav"><!-- tools / files / context --></nav>
  </aside>

  <!-- Center canvas / chat -->
  <main class="center-canvas">
    <div class="chat-thread"><!-- messages --></div>
    <div class="chat-input glass-interactive"><!-- input --></div>
  </main>

  <!-- Right toolkit (optional, hidden on mobile) -->
  <aside class="glass-surface right-toolkit" id="rightToolkit">
    <!-- properties / settings -->
  </aside>

  <!-- Bottom nav — always visible -->
  <nav class="bottom-nav">
    <button class="nav-item active"><!-- icon --></button>
    <button class="nav-item"><!-- icon --></button>
    <button class="nav-item"><!-- icon --></button>
    <div class="nav-search-island"><!-- search --></div>
  </nav>
</div>

<style>
.app-shell {
  display: grid;
  grid-template-columns: 260px 1fr 240px;
  grid-template-rows: 1fr;
  height: 100dvh;
  overflow: hidden;
}

@media (max-width: 768px) {
  .app-shell {
    grid-template-columns: 1fr;
  }
  .left-panel,
  .right-toolkit {
    display: none; /* become bottom sheets */
  }
}
</style>
```

---

## Analysis Protocol

When the user provides an existing UI to improve, follow this sequence:

### Step 1 — Depth Audit
- Count the glass layers. Are there 0, 1, or 3? (Need exactly 3.)
- Is the background rich enough for glass to read? (Solid dark bg kills glass.)
- Are blur values consistent per layer? (Mixing random blur = amateur.)

### Step 2 — Navigation Audit
- Where is primary navigation? (Top = wrong. Bottom = right.)
- Is nav inside a floating capsule or stuck to the edge?
- Are tab items 3–5 max? (More = confusion.)
- Does content scroll UNDER the nav or stop at it?

### Step 3 — Simplicity Audit
- How many panels are visible at once on mobile?
- Is there a clear "main thing" the user does here?
- Does it feel like a chat, a dashboard, or a file browser? (Chat = best.)
- Can a user complete their primary task in under 3 taps?

### Step 4 — Motion Audit
- Are transitions using correct easing (spring cubic-bezier)?
- Do cards have staggered entrance animations?
- Do panels slide (not fade) in/out?
- Is there a scroll-under effect for the glass nav?

### Step 5 — Output
Produce:
1. **Findings** — what's broken, why it matters
2. **Fixed code** — drop-in replacement, not a rewrite description
3. **Layer diagram** — text diagram of the correct depth hierarchy
4. **One-line verdict** — what this UI looks like now vs what it will look like after

---

## Anti-Patterns — Never Do These

| Anti-Pattern | Why It's Wrong | Fix |
|---|---|---|
| `backdrop-filter: blur(4px)` | Too weak — looks like a CSS accident | Min 12px, prefer 20px |
| Solid color nav bar at top | Dead zone ergonomically | Float glass capsule at bottom |
| `rgba(255,255,255,0.2)` on dark bg only | No depth — flat glass | Add `saturate()` and `brightness()` |
| All panels visible on mobile | Cognitive overload | Single panel + bottom sheets |
| `ease-in-out` on spatial animations | Feels mechanical | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Glass over plain solid background | Glass has nothing to refract | Always use mesh gradient behind |
| More than 5 nav items | Decision paralysis | 3–5 max, group the rest |
| Top hamburger menu as primary nav | Hidden = doesn't exist | Bottom nav always visible |
| Z-index soup | Layers collapse | Define 4 explicit z-levels: bg/surface/card/overlay |
| `100vh` on mobile | Viewport bug on iOS | Always use `100dvh` |

---

## The Simplicity Test

Before shipping any UI, ask:

1. Can the user do their main task in 3 taps or less?
2. Is there one thing that's clearly the most important element on screen?
3. Does the nav feel like it's part of the phone, or stuck on like an afterthought?
4. Does each glass layer look different from the one below it?
5. Would a non-technical person describe this as "clean" or "complicated"?

If any answer is wrong — fix it before building features.

**The rule:** Simplicity is not a style choice. It is a survival requirement.
Apps that are not simple are apps users delete.

---

## Law 5 — Glass Cards Always. No Exceptions.

Traditional bordered div boxes are dead. Every surface that holds content is a glass card.
This is not a style preference — it is the baseline. If you are about to write a plain
`<div class="card">` with a solid background and a border, stop. That is 2019 UI.

**Glass card = the minimum viable surface.** Everything builds up from there.

---

## Animated Backgrounds — Alive, Not Loud

The background is never static. It breathes. It shifts. It gives glass something to refract.
But it never distracts. It lives behind everything at opacity 0.3–0.6 max.

### Animated Neon Mesh Background (CSS only)
```css
/* Base — dark void */
.animated-bg {
  position: fixed;
  inset: 0;
  background: #060810;
  overflow: hidden;
  z-index: 0;
}

/* Orb 1 — primary neon accent */
.animated-bg::before {
  content: '';
  position: absolute;
  width: 600px;
  height: 600px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, transparent 70%);
  top: -100px;
  left: -100px;
  animation: orbDrift1 18s ease-in-out infinite alternate;
  filter: blur(40px);
}

/* Orb 2 — secondary neon accent */
.animated-bg::after {
  content: '';
  position: absolute;
  width: 500px;
  height: 500px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 212, 255, 0.14) 0%, transparent 70%);
  bottom: -80px;
  right: -80px;
  animation: orbDrift2 22s ease-in-out infinite alternate;
  filter: blur(50px);
}

@keyframes orbDrift1 {
  0%   { transform: translate(0, 0) scale(1); }
  33%  { transform: translate(80px, 60px) scale(1.1); }
  66%  { transform: translate(40px, 120px) scale(0.95); }
  100% { transform: translate(120px, 40px) scale(1.05); }
}

@keyframes orbDrift2 {
  0%   { transform: translate(0, 0) scale(1); }
  33%  { transform: translate(-60px, -80px) scale(1.08); }
  66%  { transform: translate(-100px, -40px) scale(0.92); }
  100% { transform: translate(-40px, -100px) scale(1.1); }
}

/* Third orb — warm accent (optional, adds richness) */
.bg-orb-3 {
  position: absolute;
  width: 400px;
  height: 400px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.12) 0%, transparent 70%);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation: orbDrift3 28s ease-in-out infinite alternate;
  filter: blur(60px);
}

@keyframes orbDrift3 {
  0%   { transform: translate(-50%, -50%) scale(1); }
  50%  { transform: translate(-40%, -60%) scale(1.2); }
  100% { transform: translate(-60%, -40%) scale(0.85); }
}

/* Noise grain overlay — gives texture to the void */
.bg-grain {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.035;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 256px 256px;
}
```

### Neon Accent Color System
```css
:root {
  /* Primary neon — electric indigo/violet */
  --neon-primary: rgba(99, 102, 241, 1);
  --neon-primary-glow: rgba(99, 102, 241, 0.4);
  --neon-primary-soft: rgba(99, 102, 241, 0.12);

  /* Secondary neon — cyan/electric blue */
  --neon-secondary: rgba(0, 212, 255, 1);
  --neon-secondary-glow: rgba(0, 212, 255, 0.35);
  --neon-secondary-soft: rgba(0, 212, 255, 0.10);

  /* Accent neon — purple/magenta */
  --neon-accent: rgba(168, 85, 247, 1);
  --neon-accent-glow: rgba(168, 85, 247, 0.35);
  --neon-accent-soft: rgba(168, 85, 247, 0.10);

  /* Neon text — never full white, always slightly tinted */
  --text-primary: rgba(240, 244, 255, 1);
  --text-secondary: rgba(180, 190, 220, 0.8);
  --text-muted: rgba(120, 135, 170, 0.6);
}

/* Neon glow on active/highlight elements */
.neon-glow-primary {
  box-shadow:
    0 0 12px var(--neon-primary-glow),
    0 0 40px rgba(99, 102, 241, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.neon-glow-secondary {
  box-shadow:
    0 0 12px var(--neon-secondary-glow),
    0 0 40px rgba(0, 212, 255, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

/* Neon border accent — subtle, not a rave */
.neon-border {
  border: 1px solid rgba(99, 102, 241, 0.3);
  box-shadow: 0 0 8px rgba(99, 102, 241, 0.15);
}
```

**Rule:** One primary neon. One secondary. One accent. Never four.
Neon accents go on: active states, icons, selected items, progress indicators.
Never on body text. Never as a background fill.

---

## Bold Mobile UI — ADA-Friendly Without Screaming

Bold is better for mobile. Not because users are visually impaired —
because mobile is glanced at, used in sunlight, in motion, with one thumb.
Bold type reads faster. Bigger touch targets miss less. Breathing room reduces errors.

### The Bold-But-Not-Loud Type Scale
```css
/* Mobile-first type scale — minimum sizes, no exceptions */
:root {
  --text-xs:   12px;   /* metadata, timestamps, labels */
  --text-sm:   14px;   /* secondary body, captions */
  --text-base: 16px;   /* primary body — NEVER go below this on mobile */
  --text-md:   18px;   /* card descriptions, list items */
  --text-lg:   22px;   /* card titles, section headers */
  --text-xl:   28px;   /* page titles */
  --text-2xl:  36px;   /* hero/display */
  --text-3xl:  48px;   /* landing/splash only */

  /* Weight — bold enough to read, not a shout */
  --weight-body:    400;
  --weight-ui:      500;  /* buttons, labels, nav */
  --weight-title:   600;  /* card titles, headers */
  --weight-display: 700;  /* page title, hero — maximum bold used */
}

/* Card title — bold but contained */
.card-title {
  font-size: var(--text-lg);
  font-weight: var(--weight-title);
  color: var(--text-primary);
  line-height: 1.3;
  letter-spacing: -0.3px;
}

/* Body — readable, not thin */
.card-body {
  font-size: var(--text-base);
  font-weight: var(--weight-body);
  color: var(--text-secondary);
  line-height: 1.65;
}

/* Minimum touch target — ADA + HIG compliance */
.touch-target {
  min-height: 44px;
  min-width: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

---

## Spacing & Padding — Nothing Touches the Walls

Every element lives inside the viewport with breathing room.
Nothing is flush to an edge. Nothing bleeds to a wall.
Content is constrained. Space is intentional.

### The Spacing System
```css
:root {
  /* Base unit: 4px */
  --space-1:  4px;   /* icon gap, tight inline */
  --space-2:  8px;   /* between related elements */
  --space-3:  12px;  /* card internal gap */
  --space-4:  16px;  /* standard padding */
  --space-5:  20px;  /* card padding mobile */
  --space-6:  24px;  /* section gap */
  --space-8:  32px;  /* between sections */
  --space-10: 40px;  /* page-level breathing */
  --space-12: 48px;  /* hero / large section */

  /* Page gutter — content never touches viewport edge */
  --gutter-mobile:  16px;
  --gutter-tablet:  24px;
  --gutter-desktop: 40px;

  /* Max content width — prevents blob layout */
  --max-content:    1100px;
  --max-card:       600px;    /* single column card max */
  --max-readable:   680px;    /* text column max — readability */
}

/* Page wrapper — constrained, centered, guttered */
.page-wrapper {
  width: 100%;
  max-width: var(--max-content);
  margin: 0 auto;
  padding: 0 var(--gutter-mobile);
}

@media (min-width: 768px) {
  .page-wrapper { padding: 0 var(--gutter-tablet); }
}
@media (min-width: 1200px) {
  .page-wrapper { padding: 0 var(--gutter-desktop); }
}

/* Glass card — always padded inside */
.glass-card-padded {
  padding: var(--space-5);          /* mobile: 20px */
  border-radius: 20px;
}

@media (min-width: 768px) {
  .glass-card-padded {
    padding: var(--space-6);        /* desktop: 24px */
    border-radius: 24px;
  }
}

/* Card grid — never wall-to-wall */
.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  padding: var(--space-4) 0;
}

@media (min-width: 640px) {
  .card-grid { grid-template-columns: repeat(2, 1fr); gap: var(--space-5); }
}
@media (min-width: 1024px) {
  .card-grid { grid-template-columns: repeat(3, 1fr); gap: var(--space-6); }
}
```

### The Wall Rule
```
❌ margin: 0;          → content touching viewport edge
❌ padding: 0;         → inner content touching card edge
❌ width: 100%;        → card stretching full width with no constraint
❌ border-radius: 0;   → square cards = traditional = wrong

✅ padding: 20px+      → everything breathes
✅ max-width defined   → nothing becomes a blob
✅ border-radius: 16px+→ always rounded, always glass
✅ gap between cards   → cards never touch each other
```

---

## Component Architecture — Everything Is Its Own Island

When doing a redesign, the first step is always decomposition.
Break the page into atomic components before writing a single line of CSS.
Isolated components animate better. They're easier to swap. They don't break each other.

### Decomposition Protocol (run this first on any redesign)

```
Step 1 — Identify the Page Shell
  └── What wraps everything? (AppShell, PageLayout, ScreenContainer)

Step 2 — Identify Navigation
  └── BottomNav, SideNav, TopBar — each is its own component

Step 3 — Identify Repeated Surfaces
  └── Every card that appears more than once = GlassCard component
  └── Every list item = ListItem component
  └── Every stat/metric = StatCard component

Step 4 — Identify Locked Composites
  └── Button + Icon → keep together (ButtonIcon)
  └── Header + Subtitle → keep together (PageHeader)
  └── Input + Label + Error → keep together (FormField)
  └── These should NOT be split — they are single semantic units

Step 5 — Identify Animation Boundaries
  └── Each component that animates independently = its own element
  └── Never animate a parent if children animate separately
  └── Stagger is applied to the parent's children, not the parent
```

### Component Map Example (Dashboard)
```
AppShell
├── AnimatedBackground (fixed, z-0)
├── BgGrain (fixed, z-1)
├── SidePanel (glass-surface, z-10)
│   ├── NavLogo
│   ├── NavItem (×5)
│   └── NavFooter
├── MainCanvas (z-5)
│   ├── PageHeader (title + subtitle — locked composite)
│   ├── StatsRow
│   │   ├── StatCard (glass-card, animated individually)
│   │   ├── StatCard
│   │   └── StatCard
│   ├── ContentSection
│   │   ├── SectionHeader
│   │   └── GlassCard (×n — each animates on scroll)
│   └── ChatInput (glass-interactive — locked composite)
└── BottomNav (glass-interactive, z-50)
    ├── NavItem (×4)
    └── NavSearchIsland
```

### React Component Shell Template
```tsx
// Every component follows this pattern
// Self-contained. No bleed. Animatable.

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  depth?: 1 | 2 | 3;
  neonAccent?: 'primary' | 'secondary' | 'accent' | 'none';
  animateIn?: boolean;
  delay?: number;
}

const GlassCard = ({
  children,
  className = '',
  depth = 2,
  neonAccent = 'none',
  animateIn = true,
  delay = 0,
}: GlassCardProps) => {
  const depthMap = {
    1: 'bg-white/[0.05] backdrop-blur-lg',
    2: 'bg-white/[0.08] backdrop-blur-xl',
    3: 'bg-white/[0.11] backdrop-blur-2xl',
  };

  const neonMap = {
    none:      'border-white/10',
    primary:   'border-indigo-500/30 shadow-[0_0_12px_rgba(99,102,241,0.2)]',
    secondary: 'border-cyan-400/30 shadow-[0_0_12px_rgba(0,212,255,0.18)]',
    accent:    'border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.18)]',
  };

  return (
    <div
      className={`
        relative rounded-2xl border p-5
        ${depthMap[depth]}
        ${neonMap[neonAccent]}
        shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_8px_32px_rgba(0,0,0,0.22)]
        transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]
        hover:scale-[1.015] hover:-translate-y-0.5
        ${animateIn ? 'animate-fadeUpGlass' : ''}
        ${className}
      `}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Inner highlight line — top edge catches light */}
      <div className="absolute inset-x-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      {children}
    </div>
  );
};
```

---

## Redesign Protocol — Full Sequence

When the user says "redesign this" or "improve my UI", follow this exact sequence:

### Phase 1 — Decompose (before touching CSS)
1. Read the existing HTML/JSX structure
2. List every repeated pattern → those become components
3. Identify locked composites (never split these)
4. Map the animation boundaries

### Phase 2 — Background First
1. Replace any solid background with animated mesh + grain
2. Choose 2 neon orb colors from the palette (not 3 unless requested)
3. Confirm glass will read properly against the new bg

### Phase 3 — Replace All Cards
1. Find every `div` acting as a container with a background
2. Replace with GlassCard (correct depth for its layer)
3. Apply appropriate neon accent if it's an active/highlight card

### Phase 4 — Spacing Pass
1. Add page-wrapper with gutter
2. Check: does anything touch the viewport edge? Fix it.
3. Check: do cards have internal padding ≥ 16px? Fix it.
4. Check: is there a gap between every card? Fix it.
5. Apply max-width constraints to prevent blob layout

### Phase 5 — Typography Pass
1. Apply bold-but-not-loud scale
2. Card titles → 600 weight, 20–22px
3. Body → 400 weight, 16px minimum
4. Never set anything below 14px on mobile

### Phase 6 — Animation Pass
1. Each card gets staggered `fadeUpGlass` entrance
2. Nav gets glass capsule treatment
3. Interactive elements get spring hover states
4. Add `prefers-reduced-motion` wrapper

### Phase 7 — Output
Deliver: complete working code, component-by-component.
Never deliver a single monolithic HTML blob.
Every component is labeled. Every section is commented.

---

## Redesign Anti-Patterns

| What you might do | Why it's wrong | What to do instead |
|---|---|---|
| Start with colors | Colors don't matter if structure is broken | Decompose structure first |
| One giant CSS file | Nothing is reusable, nothing animates cleanly | One component = one style block |
| `padding: 0` on mobile | Content bleeds to edge, feels native-broken | Minimum 16px gutter always |
| `font-weight: 900` everywhere | Aggressive, not bold — WCAG fail | 600 max for titles, 500 for UI |
| Solid white card on dark bg | Harsh contrast, kills glass depth | Glass card always |
| Inline styles for animation | Can't be overridden, hard to maintain | CSS class with animation name |
| Animate the whole page | Choppy, GPU-intensive | Animate individual components |
| Skip the background | Glass has nothing to refract — falls flat | Always set animated bg first |
