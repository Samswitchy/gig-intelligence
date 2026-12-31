# Personal research workspace

An independent freelancer can organize evidence, compare offers, test a draft and measure outcomes without granting access to marketplace pages. The primary surface is Chrome’s side panel. The same responsive UI runs full width in development with isolated storage.

## 0.3 reliability plan

1. Audit the shipped 0.2 build and retain the existing seven views and scoring behavior.
2. Validate typed research and explicit unknowns. Migrate on first read. Serialize writes across panels and refuse conflicting changes.
3. Persist the optimizer buffer between edits. Add private JSON export, confirmed restore and a recovery screen.
4. Capture richer manual offers and support independently attributed daily totals.
5. Gate review with regression tests, browser checks, CI and reproducible packaging.

## Acceptance workflows

- Open a previous workspace and verify collections, imports, sellers, drafts, performance and preferences survive. Editing two different gigs from separate panels must preserve both changes. Competing edits must be visible.
- Open a keyword, transfer it into the optimizer, type, wait for save and reload. The unfinished text must return. Explicit save must preserve existing performance.
- Record an observed offer with unknown prices or queue. Display missing facts as unknown and exclude them from averages. Mark sample data and estimates visibly.
- Record orders without same-day clicks. Preserve the orders and leave conversion undefined.
- Export, change and restore the workspace. Cancel or select invalid JSON and verify nothing is replaced. Recover an unreadable workspace without automatically discarding it.
- Build with only sidePanel and storage. No automatic collection, external credentials or live marketplace connection.
