# Fiverr Gig Intelligence

A React and TypeScript Chrome side panel for exploring **mock market data** and drafting gig titles. No account, network integration, scraping, or private API is involved.

## Windows development

Use Node.js 24 with npm and Chrome 116 or newer. From the repository root in PowerShell run

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173 in a regular tab. Vite provides React Fast Refresh and CSS hot updates. Check a narrow viewport with the navigation menu and a wide viewport with the persistent sidebar. The preview uses its own localStorage.

In a second PowerShell window at the same path run

```powershell
npm.cmd run watch
```

1. Wait for the first build. Open chrome://extensions and enable Developer mode.
2. Select **Load unpacked** and choose the project's **dist** directory.
3. Click the extension action to open the panel. After changes, wait for the rebuild, click **Reload** on the extension card and reopen the panel. Chrome reload is manual. Keep dist at the same path to retain its extension ID.
4. Stop watch with Ctrl+C before making a release build. Restart the processes after changing tooling or dependencies.

On Linux or macOS use npm in place of npm.cmd. For validation run

```powershell
npm.cmd run typecheck
npm.cmd run build
```

Build runs type checking again and produces a self-contained Manifest V3 package in dist. Watch only bundles. No development server is needed for the unpacked build.

## Smoke test

Bookmark Logo design, change the chart period, check Saved only in Keywords and browse Opportunities and Competitors. In Gig Optimizer enter “I will create a custom logo design” and save it. Enable compact rows in Settings. Reload and verify the bookmark, period, title in My Gigs and compact preference. Select a title to reuse it or use its trash button to remove it.

## Architecture

- Chrome loads public/background.js to configure the toolbar action. public/manifest.json declares only sidePanel and storage. No host permissions or content scripts are used.
- index.html loads src/sidepanel/main.ts. App.tsx controls navigation, drafts and workspace updates. Tailwind CSS and style.css handle layout. Dashboard.tsx contains the chart and shared keyword rows.
- src/features holds fictional keyword and competitor fixtures and local SEO checklist rules. Opportunities filter low-competition keywords. Dashboard chart figures are independent examples. The period selector only affects that chart. Keyword metrics always cover 30 days.
- src/lib/storage.ts validates and loads gigWorkspaceV1 before enabling edits. Changes update the UI immediately and write a complete snapshot to chrome.storage.local. Failed saves display a warning. The standalone preview has separate data. Unsaved drafts and navigation reset on reload. Concurrent panels can overwrite each other's changes. There is no cloud sync or encryption layer.

The checklist cannot predict ranking or publish gigs. Editing an existing gig updates its saved draft. The browser smoke test is manual.

## Gig Optimizer

Choose a bookmarked keyword or enter a custom phrase, then draft a title and description. Save from the editor and reopen the draft in My Gigs. Existing title-only entries become drafts with empty keyword and description fields on the next save.

The local 100-point rubric rewards the “I will” opening (10), a 20–80 character title (15), one title keyword occurrence (25), at least 50 description words (20), the keyword within the first 40 words (20), and one to three description occurrences (10). Matching ignores case and punctuation and compares whole words. These are editorial suggestions, independent of Fiverr. Word counts are approximate for languages without spaces.

Run `npm.cmd test` with Node 24 for scoring regression tests.
