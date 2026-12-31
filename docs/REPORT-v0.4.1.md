# 0.4.1 implementation report

## Findings and changes

The 0.4.0 dashboard hardcoded volume and growth. App and keyword research selected fixtures without an import, and competitor comparison used examples without profiles. These fallbacks are removed. The optional Settings demo renders a separate read-only dashboard until reload. Historical CSV rows marked mock remain in backups and cannot feed production estimates. Legacy unlabeled CSV provenance cannot be recovered.

App and Dashboard share the active session with the workspace, Keywords, Competitors and Opportunities. Observed tag transfers preserve draft text. The market model, provider, Capture and engine add explicit starting prices, reviewed context, quartiles and a sample completeness heuristic. Existing schema 4 records need no rewrite. See DATA_MODEL.md for downgrade risks and SCORING.md for limits.

Context, page and quick implement URL review and optional temporary display. Manual input, a single copied selection, authorized research JSON and keyword CSV remain the data providers. Users must verify the displayed count, unit, gig URLs and licensing. There is no authorized live metrics feed. The manifest and packaging allowlist add activeTab for temporary URL review and scripting for badge placement. No persistent hosts, registered content scripts or external requests were added.

## Verification

Node 24 npm run package passed 36 tests including migration, merge, restore, evidence, URL normalization and mock exclusion. TypeScript, Vite production build and ZIP verification passed with nine packaged files. The Chromium production preview passed tests/browser.py with synthetic data, including demo isolation, draft and performance persistence, observation review, unknown and zero values, optimizer transfer, simulated Chrome tab changes and the serialized badge renderer on a fixture. Chrome APIs were simulated for that workflow.

Managed browser policy prevented native unpacked verification. Action grants, extension storage, real marketplace layout compatibility and native control behavior remain unverified. Quick View relies on matching article links or a gig heading, may shift layout and may require re-enabling after dynamic rendering. Public route detection is heuristic. No live Fiverr testing was performed. Follow the Windows procedure in DEVELOPMENT.md before release.
