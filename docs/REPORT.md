# Independent research · 0.5.0

Based on release 0.4.7. The automatic display now combines supported visible card fields, optional temporary observations of active public gigs and approved local imports. Another extension is unnecessary. The legacy annotation preference remains optional under Badge settings. No remote enrichment, hidden page requests or new permissions. For a gig never visited, missing fields require matching local evidence. Missing counts remain absent.

The Dashboard switch is temporary and off by default. An active page check and two delayed retries allow rendering. The reader rejects mismatched canonical paths, keeps zero counts, excludes recommendation containers and limits temporary observations to 100 for 30 minutes. A listing match uses its path. Dates are per field. Reopening Dashboard requires enabling the temporary switch again. Existing saved data and workspace formats are unchanged.

50 Node tests, TypeScript compilation, production build, ten-file packaging and synthetic automatic badge and independent workflow tests passed. The independent test uses intercepted pages and simulated Chrome APIs to check all four fields from native cards, an opened gig and a CSV for an unopened gig. It verifies canonical mismatch rejection, no implicit workspace save, dynamic card changes and cleanup. The cloud browser policy blocks native installation. Real Chrome messaging, actual layouts and locale support require native verification. See README.md and DEVELOPMENT.md for the steps.

# Extra research badges · 0.4.7

Based on main 9bdc35a. Standard card repetition is optional. Visible annotation recognition is a separate opt-in. The annotation reader requires a single recognizable metric row with at least one verified count. It checks rendered text against user-facing tooltips, ignores ambiguous totals, and treats missing queues as absent. A seller rating count is distinct from reviews. The badge script handles delayed insertion, title changes and switching off. Sources remain unverified.

48 Node tests passed, including annotation provenance and native zero precedence. Production build, ZIP verification and synthetic automatic badge tests passed. The managed browser blocks unpacked extension installation. Verify manually in Chrome with both extensions enabled using the steps in README.md. Check that no standard details repeat by default, enable annotation reading, compare each value with its hover label, save a batch and reopen the workspace. No independent enrichment feed or live compatibility claim.

# Search research · 0.4.6

Based on main ac943d9. Added a visible search batch, multi-viewport deduplication, preview, country and text filters, sorting, top tag counts before save, automatic on-page tag summary, country flag hints and separate seller review counts. The side panel orders its comparison rows without rearranging the host site. Explicit confirmation stores the filtered set in the existing workspace. Supported fields and import instructions are in README.md.

No authorized live source for missing listing details was supplied. The extension uses only rendered cards, permitted reviewed observations and authorized local imports. No additional HTTP requests, permissions or background visits. Missing fields, unseen cards, localization, changing layouts and font support limit results. Live Chrome comparison with the reference remains unverified.

Node 24 passed 47 tests. Production TypeScript compilation, Vite build and ten-file ZIP verification passed. Synthetic Chromium verification uses local fixtures with simulated extension APIs. For native checks load the extracted ZIP in Chrome, grant access on a permitted search and compare visible values with preview rows. Scroll, add an overlapping set, filter, save and reload. Confirm hidden tags stay hidden, count zero stays zero and imported dates survive export and restore. Compare against the reference separately, on the same search and date.

## Earlier release

# Unified marketplace intelligence · 0.4.5

The requested 0.4.4 version was already released at fe01c5e. This follow-up retains its badge placement and optional saved overlay as well as the 0.4.3 functionality at dacf90e.

## Audit and implementation

| Area | Finding and change |
| --- | --- |
| Automatic cards and visible review | Separate parsers disagreed on nested prices, adjacent review counts and scope. Both now call reader.ts for visible evidence and normalizeCard for the typed Gig. Vite bundles the isolated display into auto.js. |
| Context and provider | Review still previews one permitted card or header. Confirmation stores the canonical page URL alongside the gig reference, observation and recording times, provider, source and confidence. Users can start a session or append to the matching search. |
| Saved overlay and background | Saved details remain opt-in. Only matching Fiverr paths qualify. Dates, provider and confidence accompany fallback fields. On-card values win. |
| Quick View | Automatic and reviewed overlays reject ambiguous cards and deduplicate placement by listing path. A mutation observer handles replacements. Unrecognized layouts may require retrying after load. |
| Engine and workspace | Latest listing evidence powers tag frequency, competitor views, coverage and freshness. Confirmed USD starting prices alone enter USD distributions. Equivalent packages require known matching terms. Unchanged repeat entries are guarded and historical snapshots retained. |

## Evidence boundaries

Supported sources are the active public URL, recognizable visible English labels, a manually entered observation, a user-supplied selection or authorized research JSON and gig details CSV. A public path identifies the seller handle. Names, levels, countries, tags, starting price, favorites, queue, ratings, reviews and result labels depend on visible content. A rating followed by parentheses does not establish listing scope. Ambiguous or abbreviated counts stay unknown. Seller and unscoped reviews are excluded from listing concentration. No inference of buyer search volume or completed sales.

No additional permissions or external provider. No hidden data collection, account access, private APIs or marketplace protection bypasses. Use only permitted information. A site grant alone cannot establish authorization. No independent verification of imported records or live supply of unavailable metrics. No claim of Fiverr Quick View parity.

## Verification and compatibility

Node 24 tests include migration, recovery, duplicate identity, scoped metrics, price and provenance round trips, time boundaries and ambiguous inputs. See DEVELOPMENT.md for browser and Windows checks. The cloud Chromium policy sets ExtensionInstallBlocklist to all extensions. Native unpacked installation, real toolbar grants, live markup, locale differences and interaction with real marketplace controls remain unverified. Browser fixtures exercise packaged code with simulated Chrome APIs.

Local results on Node 24 include 45 passing tests, successful TypeScript compilation and production build, and a verified ten-file ZIP. The synthetic automatic badge test passed with duplicate paths, ambiguous multi-listing markup, delayed updates, price changes, favorites, scoped review counts, saved data precedence and cleanup.

### Seller details follow-up

The reference extension obtains additional gig detail data beyond search cards. The search screenshot has a save control without a count. The reference collection count represents saves and the queue belongs to one listing. No authorized seller-wide feed was supplied.

The shared reader recognizes visible seller location and presence labels, queue labels, and explicit favorite or save counts. The CSV preview supports up to 500 authorized gig rows. Seller totals are independent of listing queues. Partial observations no longer erase earlier saved badge fields. Tests exercise distinct dates, zero counts, missing fields, seller scope and CSV round trips. No new permissions or external connections.

### Rating display correction

A card showing 5.0 (855) without scope now reads ★ 5.0 and 855 reviews. Stored scope stays unknown and does not qualify for listing-only analytics. Explicit seller counts can appear separately. The automatic badge test changes a synthetic rating and count while the card remains mounted. Country, queue, favorites and seller reviews require their own source. The reference extension's badges are not a provider.
