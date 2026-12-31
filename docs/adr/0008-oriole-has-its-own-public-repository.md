# 8. Oriole has its own public repository

Date: 2026-12-30
Status: Accepted

## Context

Oriole started inside a private monorepo with other planned packages. A GitHub repository is public or private as a whole, and Oriole is ready to be public before the rest is.

## Decision

- `tokens`, `icons`, `oriole` and the docs site live in this public repository.
- Other Patapsco packages live in their own repositories and install these from npm, like any other user.
- Nothing here may import from, link to or depend on a private package.

## Consequences

- npm provenance and GitHub Pages work from the first release.
- Oriole's API has to stand on its own, because its first users can't reach inside it.
- A change that spans Oriole and another package takes two PRs and a release. `pnpm link` covers local work.
- Decision records 0003 and 0007 covered an internal workflow and were not brought over, so those numbers are unused.
