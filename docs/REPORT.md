# Gig Intelligence 0.4.0 review report

## Baseline and reference

The clean branch started at d1d216e, matching origin/main and the 0.3 manifest. All 21 existing tests, standalone TypeScript check, production build and nine-file package verification passed on Linux. The [earlier report](REPORT-v0.3.md) records the preceding audit.

The 0.3 generic observation type was disconnected from stored sessions. Competitors lacked stable marketplace identity, explicit review scope and tag history. Pricing could compare unlike services, and open panels did not subscribe to changes. Whole-workspace writes, browser quota, asynchronous closure and native MV3 testing remain important constraints.

Reference review was limited to archive inventory, manifest description and popup labels for sorting, keyword, seller and engagement functionality. No archive code ran and no reference assets, source, branding, identifiers or integrations were included.

## Changes by area

- src/features/market/model.ts and provider.ts define session interchange, snapshot validation, manual observations, reviewed fragments and authorized JSON import. engine.ts calculates distinct-listing tags, clusters, overlap, gaps, scoped quantiles, evidence coverage and comparable historical deltas. See [formulas](SCORING.md).
- src/features/market/Workspace.tsx, Capture.tsx and Indicators.tsx add session management, quick review, sorting, price selection, filtering, sample summaries and observation history. src/features/competitors/Compare.tsx and src/lib/evidence.ts extend local profiles and separate the overview from same-scope price comparisons.
- src/lib/workspace.ts, src/lib/storage.ts, src/sidepanel/App.tsx and style.css integrate migrations, storage notifications, navigation and small-screen controls. See [architecture](ARCHITECTURE.md).
- package.json, package-lock.json and public/manifest.json set version 0.4.0. No new runtime dependencies. scripts/package.mjs verifies release version, asset paths and the permission boundary.
- tests/market.test.mjs, tests/chrome-storage.test.mjs, tests/storage.test.mjs, tests/browser.py and synthetic HTML files in tests/fixtures cover data and browser workflows.
- README.md, AGENTS.md, PRIVACY.md, .gitignore, store/RELEASE.md and docs cover operations, privacy, product requirements, design, scoring, verification and roadmap.

## Verification

- 32 tests passed, zero failures. These include migration, restore, concurrent sessions, nulls and zeros, seller and listing deduplication, ambiguous tiers, review scope, confidence preservation, malformed imports, old scoring and performance. The Chrome adapter test uses an in-memory API double.
- Strict TypeScript, Vite production build and release/gig-intelligence-0.4.0.zip verification passed. Nine files were checked.
- The production preview passed tests/browser.py in Linux Chromium. It exercised the legacy flows, narrow layout, live second-tab updates, recovery, synthetic fragments, missing fields, a zero queue, a scoped package, saved sessions, invalid JSON rejection and reimport. No HTTPS request was attempted during the fragment flow. The first expanded run encountered an intentionally paused second tab after the corruption test. The final test checks that warning and reloads before testing synchronization.

## Migration, permissions and limits

Export a private backup before upgrading. Close old panels. Schema 3 validates before a locked write to schema 4 that retains original records and adds empty sessions. Settings accepts both backup versions. Session files transfer one sample and preserve snapshot provenance. Confirmed restore changes the workspace epoch. See [schema](DATA_MODEL.md) and [recovery](SECURITY.md).

Only sidePanel and storage remain. No live page reader, content script, remote feed, private API or automated collection. Use permitted, reviewed input. A selection parser cannot infer arbitrary layouts or independently establish authorization. Stable IDs, comparable scopes, accurate timestamps and honest confidence depend on the user. Tag counts, queues and limited samples cannot establish demand, sales or rank. Clustering is lexical. Session limits and local quota apply. Save observations explicitly before leaving the entry form.

Installed Chrome behavior is unverified here because the managed browser blocks unpacked extensions. Follow the [Windows Chrome checklist](DEVELOPMENT.md) for upgrade, restart, toolbar, actual Chrome storage, panel resizing and permissions. Release and merge remain separate review decisions.
