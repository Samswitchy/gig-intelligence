# Workspace schema 3

The original gigWorkspaceV1 key is retained. The version field inside it controls migration. JSON backups contain format gig-intelligence and a workspace. Restore accepts schema 3 and generates a new epoch. A raw recovery dump is for diagnosis, not a validated backup.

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
