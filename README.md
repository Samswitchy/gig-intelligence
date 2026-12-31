# Gig Intelligence

A React and TypeScript Chrome side panel for researching keywords with reviewed observations or authorized imports, comparing service prices, drafting gigs and tracking daily performance. No account, network integration, scraping, or private API is involved.

## 0.5.0 independent search badges

No companion extension is required. On a permitted public Fiverr search, enable **Automatic search badges** and approve site access. Leave the optional annotation reader off under Badge settings.

- GI displays recognized tags, queue, favorites and country directly from visible cards.
- Enable **Use gig pages I open** and leave Dashboard open. Visit a public gig you have permission to review. Wait for the details to appear in the panel and return to search. GI automatically matches the same gig path and labels those values Visited. No manual entry or individual save is needed. Observations are temporary for 30 minutes, up to 100 records. To retain them, review visible listings and confirm a batch.
- For unopened gigs, enable **Include saved gig details** and open **Import authorized gig details**. Download the template, preview an authorized CSV, and confirm. Matching cards update automatically. Saved values are dated and may be stale.

If a field is absent from the card, visited pages and authorized local evidence, GI leaves it blank. A heart button alone does not show a count. No unattended visits, private API access or background network lookups.

## Data safety

Close earlier panels before upgrading. The extension migrates valid legacy data on first use. Wait for autosave to complete before closing the optimizer. Use Settings to export a private JSON backup and to restore it after confirmation. A failed load offers raw recovery. Never commit personal exports.

[Product](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [Scoring](docs/SCORING.md) · [Security](docs/SECURITY.md) · [Development and browser tests](docs/DEVELOPMENT.md) · [Roadmap](docs/ROADMAP.md) · [Implementation report](docs/REPORT.md)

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

Import a permitted CSV and bookmark a keyword. Save a draft and enable compact rows. Reload and check the saved keyword, draft and preferences.

## Architecture

- Chrome loads public/background.js to configure the toolbar action. public/manifest.json declares sidePanel, storage, activeTab and scripting. Two optional HTTPS Fiverr origins enable connection across tabs. No always-on content scripts are used.
- index.html loads src/sidepanel/main.ts. App.tsx controls navigation, drafts and workspace updates. Tailwind CSS and style.css handle layout. Dashboard.tsx presents the selected research sample.
- Demo fixtures appear only on the read-only dashboard enabled in Settings. Reloading clears demo mode. Only imported keyword rows can enter the score filter.
- src/lib/storage.ts validates and loads gigWorkspaceV1 before enabling edits. Changes update the UI immediately and write a complete snapshot to chrome.storage.local. Failed saves display a warning. The standalone preview has separate data. Navigation resets on reload. Web Locks serialize cooperating panels. Conflicting edits pause saving. There is no cloud sync or encryption layer.

The checklist cannot predict ranking or publish gigs. Editing an existing gig updates its saved draft. See the development guide for browser automation.

## Gig Optimizer

Choose a bookmarked keyword or enter a custom phrase, then draft a title and description. Save from the editor and reopen the draft in My Gigs. Existing title-only entries become drafts with empty keyword and description fields when first loaded.

The local 100-point rubric rewards the “I will” opening (10), a 20–80 character title (15), one title keyword occurrence (25), at least 50 description words (20), the keyword within the first 40 words (20), and one to three description occurrences (10). Matching ignores case and punctuation and compares whole words. These are editorial suggestions, independent of Fiverr. Word counts are approximate for languages without spaces.

Run `npm.cmd test` with Node 24 for scoring regression tests.

## Research and authorized data

In Keywords, select **Import authorized CSV**. Use a UTF-8 file with this header and column order. The following row is fictional.

```csv
name,volume,growth,competition,trend,source
Logo design,12800,24,High,2|5|4|7|6|10|9|13,mock
```

Use ? for unknown metrics. The optional source column accepts mock or imported. Legacy five-column files are treated as imported, with no independent verification. Use 1–500 unique names, up to 80 characters each, and a maximum file size of 500,000 bytes. Enter 30-day searches, percent change against the prior 30 days without a percent sign, Low/Medium/High competition, and 2–60 nonnegative integers at consistent intervals from oldest to newest. Quote names containing commas. Use only data you own or are licensed to analyze. Validate the source yourself. No account credentials are requested. No automatic Fiverr feed is connected.

A successful import replaces the prior dataset after confirmation. Export the filtered rows first if you need a copy. The dashboard summarizes research sessions. Rows marked mock stay excluded from production and filtered exports. Bookmarks and collections match exact keyword names across datasets. Create a collection, tick it under each desired result, then select the collection to filter. Export includes the five raw columns and source label. Selecting a phrase replaces the current optimizer target and leaves title and description intact.

src/lib/research.ts validates files and calculates scores. Difficulty maps Low, Medium and High to 20, 50 and 80. Demand is volume divided by 100. Momentum is 50 plus growth percentage. Bound each component to 0–100. Opportunity rounds 40% demand + 40% inverse difficulty + 20% momentum, with zero for no searches. The finder sorts by this estimate. Long-tail ideas use templates. Neither scores nor ideas establish actual demand.

## Comparisons and history

In Competitors, add business labels, service names and USD starting prices manually. Select matching service, tier and scope to compare your price with the arithmetic mean and median. Mock listings remain separate. In My Gigs, expand Performance for a saved draft. Enter daily counts and USD revenue. Re-enter a date to replace it after confirmation. CTR divides clicks by impressions and conversion divides orders by clicks. Undefined ratios display a dash. Daily measures are independent and optional. Enter at least one total. Orders can follow prior visits. Chart points skip unrecorded dates. Removing a gig deletes its history.

## Release

Run `npm.cmd run package` for tests, type checking, production build and ZIP verification. See [store preparation](store/RELEASE.md) and [privacy](PRIVACY.md).

## Research Workspace

1. Choose **Research Workspace** and save a keyword, marketplace label, service scope and sampling method. A useful scope describes a specific deliverable, for example one vector logo. Keep the sampling method consistent across sessions.
2. Add observations manually or reuse a local competitor. Enter one stable listing ID per gig and the same seller ID for all of that seller’s listings. Keep unknowns blank. Mark rating and review scope independently. Enter package scope exactly as in the session to include a price.
3. Alternatively choose **Review a copied listing** and paste authorized, labelled text. Review the proposed values and supply missing fields before saving. No tab or clipboard read permission is required. The parser accepts a subset of lines like the synthetic example below.

```text
Listing ID: example-1
Seller: studio-a
Tags: identity, logo design
Visible queue: 0
Listing reviews: 12
```

4. Revisit a listing by saving another observation with the same ID. Check **All observations** for past entries. Change tier, sort listings, select a baseline for tag gaps or enter your own terms. Open earlier session comparisons after recording another comparable sample.
5. Export session JSON to transfer an individual sample. Import accepts authorized gig-research-v1 files, up to 12 MB, with a new session ID. Duplicate IDs are rejected. A full workspace backup in Settings includes every session. Keep both kinds of JSON private.

See [market calculations](docs/SCORING.md) and [native verification](docs/DEVELOPMENT.md). Seller tags and queue observations do not establish buyer search demand or sales.

## Quick View in 0.4.2

On a public Fiverr search, select **Connect Fiverr** and approve optional site access. This starts one review and keeps the URL and keyword current across tabs while the Dashboard or Research Workspace is open. Disconnect removes the optional grant. For temporary access click the extension toolbar icon and use **Review active tab**.

Highlight a gig title before review to choose a specific card. Without a selection the extension tries the first supported visible card. Review only listings you have permission to use. The preview includes recognized fields and exact English result counts. A gig detail page supplies its heading, public path and supported visible header fields. Confirm to save, or add another reviewed listing to the same search. Scope is optional. Without it, scoped prices stay unknown.

Choose **Badge settings** to select fields, then **Show Quick View**. Changes to badge preferences stop the current display. Show it again to apply. Only recognized public or previously saved fields appear. Sorting and tag analysis remain in Research Workspace. No private metrics or bulk feed are connected.

## Automatic search badges in 0.4.3

On Dashboard turn on **Automatic search badges** and approve optional Fiverr site access. Use this only where permitted. Search on Fiverr and scroll normally. The display works with the panel closed. Under **Badge settings**, toggle gig tags, ratings, visible orders in queue and seller country. Switch automatic badges off to use the previous saved overlay on search results.

Only supported visible English labels and recognizable rating elements on public search cards appear. A card with no recognizable information gets no badge. No gig pages are opened, no metrics are fetched and no research is saved by this mode. Orders in queue do not establish sales. Chrome layouts and Fiverr markup may change. Native Chrome testing is still required.

## 0.4.4 card details

Automatic search badges now group recognized details directly below a detected starting price where possible. A number in parentheses next to a rating is the displayed review count. A dollar amount retains the currency symbol as shown. Tags, queue counts, favorites and seller country are often absent from search cards. Badge settings control visibility and do not grant access to missing data.

For authorized research, turn on **Include saved gig details** under Automatic search badges. The latest observation in a Fiverr session with a matching public gig URL can fill those four missing fields. The Saved marker shows the observation date when known. Visible fields take precedence. Turn it off to return to card-only display. No automatic opening of other pages or requests to hidden endpoints.

## Unified marketplace research · 0.4.5

Automatic badges and Review active tab use a shared visible-card reader. Automatic display saves nothing. Highlight a permitted title, review the preview and confirm to save. Use Add listing for another card on the same search. Check Research freshness and Known metrics on Dashboard or in Research Workspace. Review Competitors for prices and scoped counts and Keywords for observed tag frequency. Currency symbols are preserved and ambiguous dollars never enter USD statistics. Back up before upgrading. See [implementation report](docs/REPORT.md).

### Missing seller details on search cards

A heart icon alone gives no total. Favorites means saves. Reviews, completed orders and active queues are separate measures. Online or Offline requires explicit visible status text. Saved status is historical and never fills live search status.

For a permitted public gig, use **Review active tab** on the gig page and confirm the preview. Recognized visible seller location, collection count and queued orders can then appear on a matching search card.

To cover multiple listings at once, enable **Automatic search badges** and **Include saved gig details**, expand **Import authorized gig details** and download the CSV header. Use an authorized source with one row per gig and the exact columns below.

```csv
url,observedAt,country,queue,favorites,sellerQueue,tags,sellerReviews,listingReviews
```

Use public Fiverr gig URLs and UTC timestamps like 2025-01-01T12:00:00Z. Leave unknown metrics blank. Use whole numbers for counts. Only fill sellerQueue for an explicitly reported seller-wide total. Review the preview and confirm to save a separate local research session. Files are limited to 500 rows and 500 KB. Matching uses the exact gig path without query parameters. Visible card values take precedence. Each missing field uses its most recent saved evidence and shows the date, provider and confidence. Saved counts may be stale.

### Research a search page in 0.4.6

1. On a public Fiverr search where you have permission, click the extension icon. Choose **Review visible listings** on Dashboard. No previous research is required.
2. Scroll to the next cards and choose **Add visible listings**. Each click reads up to 100 supported cards intersecting the viewport. A preview holds up to 500 unique listings. A repeat replaces the earlier card for the same path. Changing tabs or navigating clears the preview.
3. Sort the side panel by queue, favorites, scoped reviews, rating or confirmed USD price. Filter by country, seller, title or tag. Fiverr's own results order stays intact. Missing numbers sort last.
4. Inspect Top focus keywords and evidence dates. A tag counts once per listing. Select **Save** to store only the filtered listings as a research session. Open Research Workspace for history and comparison.
5. With automatic badges enabled, expand **Top focus keywords** on the page when tagged cards are in view. It updates as you scroll. Turn off Gig tags to hide it.

For authorized imports, separate tags with a vertical bar. The six-column 0.4.5 template remains valid. Enable **Include saved gig details** to fill missing values on matching cards and in batch previews. No background lookup visits individual gigs. A missing country, tag, queue or favorite count requires an authorized source. Flag rendering depends on browser fonts.

### Extra research badges in 0.4.7

Automatic badges omit the standard seller name, level, starting price, stars and card review count by default. No extra evidence means no GI row. Restore the previous display with **Badge settings → Repeat standard Fiverr details**.

Where permitted, keep Quick View active and enable **Read visible Quick View annotations** on Dashboard. Enable **Automatic search badges** for immediate display. Once Quick View renders the card's metric row, GI can recognize adjacent tag chips, the gig queue, favorites, seller rating count and a country flag with an ISO country tooltip. A metric must have a numeric hover label consistent with the displayed count. Omitted counts remain missing. A seller rating count differs from written reviews and completed sales.

Choose **Review visible listings** after the annotations appear. Inspect the sources, filter and save. Enable **Include saved gig details** to reuse those observations. GI does not independently retrieve the other extension's data. Annotations are unverified, may be stale and can be imitated by page markup. Missing tooltips, unsupported layouts or absent metric rows can prevent matching.
