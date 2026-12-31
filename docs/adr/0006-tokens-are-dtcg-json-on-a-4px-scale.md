# 6. Tokens are DTCG JSON on a 4px scale

Date: 2026-12-11
Status: Accepted (amended 2026-12-12: control sizes per density, no `sm`; amended 2026-12-30: marking colors removed, ADR 0009)

## Context

ADR 0005 makes Oriole read only semantic `--ptp-*` tokens. Those values also have to reach Raven's WebGL layers (which can't read CSS variables), Tailwind users, and future brand packages, and they must stay accessible and work offline. We wanted dense sizing that stays readable and easy to click through a long shift.

## Decision

- Tokens are authored as **W3C Design Tokens (DTCG) JSON** and built into `tokens.css`, a Tailwind v4 `@theme inline` file, and a typed list of names with a runtime `readToken` helper.
- Two layers: **primitive tokens** (twelve-step OKLCH scales output as hex, plus data colors) and **semantic tokens**, which are the only layer Oriole reads.
- **Theme** and **density** switch by attribute. Defaults: dark and compact.
- One brand ships, **Patapsco**. Future brands are separate packages validated against the same token list and checks.
- Sizing is **dense, on a 4px base**: controls 24px compact and 30px comfortable at `md`, one step up (30px and 40px) at `lg`, with no `sm`; 12/14/16px text; 16/20px icons; 4px corners; 100ms motion; five elevation levels. No interactive target below 24px (WCAG 2.2 AA).
- Fonts are **IBM Plex Sans and IBM Plex Mono**, shipped in the package with an opt-in stylesheet.
- The build fails on a missing semantic token, a failing contrast pairing, or intents that read alike.

## Consequences

- One source feeds CSS, Tailwind and JavaScript, so WebGL layers and the UI can't drift apart.
- Accessibility rules are enforced by CI rather than review.
- Every size comes from one short scale, so components line up without per-component tuning.
- Adding a brand means writing a complete set of semantic values; partial brands fail the build.
- Style Dictionary builds the DTCG files. Its built-in transforms and CSS formatter can emit hex colors, keep semantic references as `var(...)` and target the theme and density selectors. This needs no custom token transforms or Terrazzo CSS plugin/resolver configuration. Style Dictionary is a build-time dependency only; DTCG source remains portable.
