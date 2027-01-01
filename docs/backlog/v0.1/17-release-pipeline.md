---
title: Release pipeline
labels: size:m,area:tooling,ready-for-agent
blocked_by: 02
milestone: 5
---

## What to build

Merging to `main` publishes changed packages safely, with everything an offline user or security reviewer needs. The repo is public, so npm provenance works from the first release.

## Design

Nothing visual.

## Acceptance criteria

- [ ] Changesets release workflow publishes on merge to `main` through npm trusted publishing (OIDC), with no npm token stored in GitHub; provenance is attached
- [ ] Each published `package.json` has a `repository` field pointing at this repo and its own folder
- [ ] `tokens`, `icons` and `oriole` version independently; everything publishes under the `next` tag until Ark v6 is stable (ADR 0010), with one setting to switch to `latest`
- [ ] A check runs `npm pack --dry-run` on every package and fails if anything outside `dist`, `README.md`, `LICENSE` and `package.json` would ship
- [ ] Each GitHub release attaches the `npm pack` tarballs and a CycloneDX SBOM
- [ ] Dry-run mode documented and tested without publishing
- [ ] `docs/design/` is never part of a published package

## Needs a human first

npm can only trust a package that already exists. Create the `patapsco` organization on npm, publish each package once by hand, then add this repo's release workflow as its trusted publisher.
