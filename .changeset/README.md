# Changesets

Every pull request that changes a published package includes a changeset. Run `pnpm changeset`, pick the packages and the bump, and write one line for the changelog.

We are pre-1.0: use `patch` for fixes and `minor` for features. Breaking changes are also `minor` and their summary starts with "BREAKING".
