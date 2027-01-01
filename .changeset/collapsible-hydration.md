---
"@patapsco/oriole": patch
---

Fix Collapsible content staying visible after closing when server-rendered markup is hydrated by a dev bundler. The content now keeps the same hydration ids in every build.
