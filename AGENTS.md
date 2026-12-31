# Fiverr Gig Intelligence

Use Node 24 and npm ci. Run npm run dev for the standalone side panel.
Run npm run build to type-check and package the Chrome extension.
Load dist/ as an unpacked extension and select Fiverr Gig Intelligence in Chrome's side panel.

Keep the panel entry point in src/sidepanel, shared UI in src/components,
feature logic in src/features and common utilities in src/lib.
Keep extension assets and the Manifest V3 configuration in public/.
