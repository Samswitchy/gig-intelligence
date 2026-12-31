# Gig Intelligence 0.4.2 preview

Baseline b37fd06. The 0.4.1 URL reviewer required a temporary grant and a typed service scope. The renderer needed saved data, drew one line per listing and lost its placement on redraw. The manual and selection providers required form input. The dashboard and engine already used session observations, with listing identity based on user IDs.

## Changes and evidence

- Context.tsx offers temporary activeTab access or revocable optional HTTPS grants for www.fiverr.com and fiverr.com. A connection request initiates one review. Later navigation updates URL context only while this view is open. page.ts restricts routes and retains only the search term in query strings. A candidate route is a heuristic.
- visible.ts implements the page provider. Chrome scripting passes a bounded preview from one highlighted or first supported visible card or a gig heading and nearby header. It does not request other listings. Use only public information you have permission to process. The original Quick View extension was a behavioral reference only.
- provider.ts and model.ts validate the reviewed observation. Its provider is page, confidence low and source observed. Nothing is stored until confirmation. Adding an unchanged listing to the same session is rejected. Changed snapshots require confirmation. New sessions preserve separate samples. The engine groups by public gig path or stable ID and counts the latest observation once.
- Dashboard, Keywords, Competitors and Research Workspace use the same saved observations. Service scope can be omitted. Unspecified scope cannot produce a comparable package price.
- quick.ts displays keyword chips, metric badges, source and observation time. It reconciles placement after a matched card changes and cleans up on navigation, timeout or disable. If no match exists at activation, retry after content loads. Display options persist separately on the device.

## Data sources and limits

| Field | Accepted source |
| --- | --- |
| Search phrase and URL | Active tab URL or manually reviewed public URL |
| Result label | Recognized visible English results, services, gigs or freelancers label. Numeric analysis requires an exact unambiguous count |
| Listing title and URL | Visible matching gig anchor or gig heading and canonical public path |
| Seller ID and name | First gig path segment for the handle. Name requires a visible seller label or recognized seller-name element |
| Level and starting price | Recognized visible level and explicitly marked starting US dollar price. Bare dollar signs are ambiguous |
| Ratings and reviews | Visible labels or dedicated gig rating and review elements. Unscoped counts stay unscoped |
| Tags, queue, favorites, country | Explicit visible labels on the reviewed card or header, permitted manual entry, copied selection where supported or authorized gig-research-v1 JSON |

No agreement, API credentials or licensed live feed were supplied. No hidden fields, private endpoints, third-party integrations, bulk fetches or inferred sales. Layouts and labels are synthetic test contracts. Their availability on live Fiverr is unverified. A missing field remains unknown. Marketplace terms must allow the use. Chrome permission alone does not establish that.

## Verification

Run npm run package and the standalone tests/browser.py workflow. The latter simulates Chrome APIs and exercises serialized production functions against synthetic HTML. Managed Chromium blocks unpacked extensions through ExtensionInstallBlocklist. Native Chrome permission prompts, actual card layouts and interaction with live Fiverr remain open. Follow DEVELOPMENT.md for Windows checks. No Quick View parity claim.

Local Node 24 packaging passed all 38 unit and integration tests, TypeScript no-emit checks, the Vite production build and nine-file ZIP validation. The GitHub Actions preview expires after 14 days and requires a signed-in account.
