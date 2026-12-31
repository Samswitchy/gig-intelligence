# Workspace schema 4

The original gigWorkspaceV1 key is retained. The version field inside it controls migration. JSON backups contain format gig-intelligence and a workspace. Restore accepts schemas 3 and 4 and generates a new epoch. A raw recovery dump is for diagnosis, not a validated backup.

| Record | Meaning |
|---|---|
| Workspace | Version, epoch, compact rows, month preference, import selection, saved names, collections, imports, rivals, gigs and buffer |
| Buffer | Current title, description, target phrase and optional edited gig ID |
| Gig | Stable ID, draft fields and one history record per ISO calendar date |
| Daily metric | Nullable integer impressions, clicks and orders, nullable nonnegative USD revenue and source. At least one known measure |
| Keyword | Name, 30-day volume, percentage growth, competition and ordered trend samples. Question mark in CSV means null |
| Competitor | ID, business label, service, seller level, rating, review count, visible queue, HTTPS URL, package list and source |
| Package | Tier, USD price, delivery days, revision count and service scope |
| Source | Mock, observed, imported, estimated or unknown. Includes reference, observedAt, recordedAt and unknown/low/medium/high confidence |
| Future contracts | Market observation, technical skill and gig revision schemas exist without tracking or recommendation features |

Timestamps are ISO UTC. Manual observation time is optional. Import time records ingestion only. Unknown is null, never an inferred zero. Blank required labels are invalid.

Valid unversioned snapshots migrate on first load. Earlier string gigs become drafts with generated IDs. Legacy manual prices become a single package. Missing package details, timestamps and queue remain null. Prior CSV provenance can only establish import. Mock rows in old files cannot be recognized reliably. The migrator validates the replacement before one write. It leaves unsupported, invalid and failed writes intact. Never downgrade a live profile in place.

## Session format

Opening schema 3 validates the old shape and appends an empty sessions array. The existing key, epoch, buffer, observations, preferences, drafts, collections, imports and histories remain. Legacy unversioned data follows the original conversion directly to 4. New optional profile fields may be absent on legacy records. This means unknown. Unsupported versions and invalid records are never replaced by defaults.

Session JSON wraps a session in an object with format gig-research-v1 and property session. The strict schemas in src/features/market/model.ts define the interchange contract. Use a session export as a template.

| Entity | Fields and semantics |
|---|---|
| Session | Version 1, unique ID, keyword, market, scope, method, UTC createdAt, nullable importedAt and up to 1,000 observations |
| Observation | Unique snapshot ID, gig, provider (manual, selection or import), original source (observed or imported), reference, confidence, nullable observation time and required recording time |
| Gig | Stable listing ID, title, HTTPS URL, seller, tags, favorites, visible queue, one-based search position, packages, rating and review count |
| Seller | Nullable ID, country and level. A display label alone does not establish identity |
| Metric scope | Independent ratingScope and reviewScope values of listing, seller or unknown |
| Package | Tier, price in USD, scope, delivery days and revision count. The UI uses Basic, Standard and Premium |

Null means unobserved. An empty tag list means explicitly no tags. Zero means observed zero. Import retains the snapshot source and records local ingestion time separately. Source declarations are user assertions. Full backup includes all session data. Storage quota may prevent saving large imports.

0.4.1 keeps workspace 4 and session 1 readable. Optional context holds canonical URL, reviewed source, ISO observation time, nullable count and unit (results, listings or freelancers). Optional nullable startingUSD records the explicitly displayed starting price. Missing legacy fields are unknown. Existing backups remain readable. Older strict clients can reject newer records, so back up before upgrading and avoid downgrades.

0.4.2 extends snapshot provider values with page, adds optional nullable seller.name and optional nullable context.displayedLabel. Existing version 4 sessions load without a rewrite. Names are separate from identity. The public URL remains the page evidence reference. A captured label can coexist with a corrected count. Use a fresh backup before upgrading as older strict readers may reject these additions.

## 0.4.5 additive fields

Session version 1 and workspace version 4 continue to accept prior records. Optional source.pageUrl holds a cleaned search or gig URL. source.reference retains the listing URL. An optional nullable gig.startingPrice contains the original normalized label, numeric amount and nullable currency. Validation re-parses the label and checks agreement with startingUSD. Bare dollar and pound symbols retain their amounts with unknown currency. US$, CA$, AU$, € and ₹ and explicit USD, CAD, AUD, EUR, GBP and INR codes are recognized for English numeric formats. No conversion or retroactive inference. Older strict readers may reject backups containing new fields.

Optional nullable seller.queue holds an explicitly reported seller-wide active count. gig.queue remains listing-specific. seller.status stores an observed Online or Offline label. Existing sessions can omit both seller fields. CSV imports become low-confidence imported snapshots with separate observation and recording times. Unknown counts remain null.

0.4.6 adds optional nullable seller.reviews for explicit seller totals alongside the existing scoped gig.reviews. Existing seller-scoped records remain readable. Optional snapshot.inherited records the original provider and source for each saved field reused in a batch. The main source describes the card review. Use individual evidence timestamps for reused values. Session freshness describes the observation, not each fallback field. Workspace version 4 and session version 1 remain readable. Back up before upgrades since older strict readers can reject these additions.

Optional seller.ratingCount stores an explicitly indicated count of seller ratings. It does not enter review concentration. Optional source.annotationFields names the annotated fields that filled gaps on the card. They retain observed time, page URL and low confidence, including when reused through inherited evidence. The existing workspace and session versions remain readable.
