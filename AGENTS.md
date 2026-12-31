# Gig Intelligence

Use Node 24 and npm ci. Run npm run dev for the standalone side panel.
Run npm run build to type-check and package the Chrome extension.
Load dist/ as an unpacked extension and select Gig Intelligence in Chrome's side panel.

Keep the panel entry point in src/sidepanel, shared UI in src/components,
feature logic in src/features and common utilities in src/lib.
Keep extension assets and the Manifest V3 configuration in public/.

## Development checks

Use React with strict TypeScript and Tailwind CSS. Follow README.md for the
Windows workflow and architecture. Use npm run watch for extension rebuilds.
Stop watch before running npm run typecheck and npm run build. Test both
narrow and wide layouts and verify persistence after reloading the panel.

Keep mock figures labeled. Do not scrape Fiverr or call private APIs.
Keep storage access in src/lib/storage.ts and distinguish standalone preview
data from chrome.storage.local. Do not commit dist or node_modules.

Run npm test for optimizer, research, import and performance regressions.
Keep manual observations and imports separate from fixtures. Review PRIVACY.md
and store/RELEASE.md before any distribution or permission change.

Work on a dedicated phase branch and prepare a PR. Never push to main without explicit approval.
Review docs/ARCHITECTURE.md and docs/DATA_MODEL.md before schema edits.
Keep engines React-independent. Preserve nulls, provenance, migrations and the
locked read-merge-write boundary. Require confirmation for destructive actions.
Use only synthetic fixtures. Never commit backups, credentials or personal data.
Run tests/browser.py against a fresh build where Chromium is available.

Keep marketplace snapshots distinct from keyword volume estimates. Preserve
metric scope, source, unknowns and stable listing identities. Use only
synthetic test selections. Run the browser regression after rebuilding.
