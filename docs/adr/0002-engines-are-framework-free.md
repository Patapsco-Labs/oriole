# 2. Engines are framework-free

Date: 2026-12-11
Status: Accepted

## Context

The suite targets analysts on many stacks: SolidJS for our own apps, but customers also use React, Angular and plain HTML. Rewriting logic for each framework is expensive, and tying logic to one framework makes it hard to test and to run in workers or on servers.

## Decision

- **Engines** (Raven, Linnet, Pelican and future logic packages) are plain TypeScript with no UI framework imports.
- **Adapters** (`<engine>-solid`) are thin wrappers that render an engine's state with Solid. Logic that is not about rendering belongs in the engine.
- Oriole (components), Myna (AI chat UI) and Peregrine (framework) are SolidJS.
- The rule is enforced by lint configuration so agents can't drift.

## Consequences

- Most of the code can be used from any framework, or none, and tested without a DOM framework.
- Other adapters (`raven-react`, for example) can be added later without touching engines.
- Engine APIs must be designed for subscription (events or signals passed in), not for a specific framework's reactivity.
