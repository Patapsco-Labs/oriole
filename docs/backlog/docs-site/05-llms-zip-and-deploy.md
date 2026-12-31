---
title: Docs site: Markdown for agents, offline zip and hosting
labels: size:m,area:tooling,ready-for-agent
blocked_by: 04 v0.1/17
milestone: 5
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The docs reach people and agents: every Oriole release carries an offline copy, and the public site shows the latest release.

## Design

Nothing new to draw. The unzipped site should look the same as the hosted one and as [`docs-site.html`](../../design/docs-site.html).

## Acceptance criteria

- [ ] The build writes `llms.txt`, one Markdown file per page and `llms-full.txt` from the same sources as the pages, with relative links; a test checks that Button's props match the page
- [ ] Each Oriole release attaches `oriole-docs-<version>.zip`, with a README giving a one-line command to serve it
- [ ] The site tests pass against the unzipped file
- [ ] The Pages workflow publishes the site from the latest release's docs zip, at `/oriole/`
- [ ] Deployment runs only on release
- [ ] Workflow permissions are limited to what deployment needs
