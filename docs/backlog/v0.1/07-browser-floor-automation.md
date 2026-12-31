---
title: Keep the browser support floor current automatically
labels: size:m,area:tooling,ready-for-agent
blocked_by: 02
milestone: 5
---

## What to build

Every package supports the same moving browser floor: Baseline widely available, plus Firefox ESR. Today (Dec 2026) that resolves to Chrome and Edge 125+, Firefox 127+, Safari and iOS 17.5+. The floor must move forward on its own as browser data updates, CSS outside the floor must fail CI, and any change to the floor must show up in review and in the changelog rather than slipping through silently. Managed networks often lock browsers, so a dropped version has to be a visible decision.

## Design

Nothing visual. The CSS on the `docs/design/*.html` pages is what components start from, so run the new check over their `<style>` blocks once and list anything outside the floor in the PR.

## Acceptance criteria

- [ ] Root `package.json` has `"browserslist": ["baseline widely available", "Firefox ESR"]`, and no package defines its own browser targets.
- [ ] Dependabot config (`.github/dependabot.yml`) updates `browserslist`, `caniuse-lite` and `baseline-browser-mapping` together as one weekly grouped PR.
- [ ] Lightning CSS reads its targets from the shared browserslist query.
- [ ] `stylelint` + `stylelint-plugin-use-baseline` runs in `pnpm lint` on all package CSS and fails on features outside the floor (Biome stays the formatter and JS/TS linter).
- [ ] `pnpm browsers:check` writes the resolved minimum version per browser to `docs/browser-support.md`; CI fails if the committed file is out of date.
- [ ] When the browser-data PR changes `docs/browser-support.md`, the PR needs a changeset noting the new floor.
- [ ] Storybook/Vitest browser tests run in Chromium, Firefox and WebKit.

## Scope and limits

- Packages: repo root and `.github/`. No component code.
- Out of scope: polyfills, IE or legacy Edge.
- Related: Oriole spec (browser support decision), ADR 0001 (monorepo tooling).
