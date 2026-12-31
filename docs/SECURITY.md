# Security and recovery

Permissions are sidePanel, storage, activeTab and scripting. Optional HTTPS access for www.fiverr.com and fiverr.com can persist until revoked. No blanket host access, registered content scripts, account tokens, analytics or network research. Use business labels and public URLs you have permission to record. Omit personal information, query tokens and private links. The application stores URLs as text without visiting them. HTTPS syntax validation cannot establish URL safety.

Treat CSV and backups as untrusted. CSV uses Papa Parse with bounded file size, explicit column and numeric validation and rejection of formula-like names. Review exports before opening in spreadsheets. React renders text without raw HTML. JSON restore validates the complete schema before confirming replacement. The file picker limits JSON to 12 MB. Browser quota can be smaller. Backups have no signature or encryption.

## Incident handling

1. If loading fails, retry. Download raw data before resetting. A malformed raw dump may require manual repair outside the repository. Keep the original untouched.
2. Restore a trusted JSON export only after checking its origin. Confirmation replaces all records. A concurrent write during restore blocks replacement. Reset is a last resort and requires explicit confirmation.
3. If saving pauses, export the pending local workspace before reloading. Use a separate backup of the persisted workspace to reconcile competing changes. Do not restore a stale file over newer work without comparing them.
4. Keep exports and browser profiles private. Never attach real research to an issue, CI artifact or test fixture. Revoke credentials if sensitive data is inadvertently shared.

## Marketplace boundary

Chrome grants temporary page access through a toolbar gesture. This provides no marketplace authorization. Review only public pages. URL checks restrict HTTPS origins to fiverr.com and www.fiverr.com, drop credentials by rejecting the URL and retain only the search query on search pages. Gig detection is heuristic. Confirm the page yourself. Quick View rechecks the tab and URL before rendering text in closed shadow roots. It reads placement links, never requests remote metrics and never interprets imported strings as markup. A closed shadow root is no confidentiality guarantee. Only display public information.

The selection provider accepts bounded labelled lines or markup in a detached HTML template. It excludes scripts, frames, styles, inputs and explicitly hidden nodes, extracts text and never mounts the fragment. It cannot establish visibility from external stylesheets or verify authenticity. Unsupported formats, repeated fields and malformed numbers require manual review. Never paste an entire page. Synthetic browser fixtures exercise missing fields, hidden content, changed structure and a remote image without contacting the source.

Import only authorized gig-research-v1 JSON. Validation enforces strict field types, ID uniqueness and known source categories. It cannot verify the claims inside an import. Cancellation, duplicate IDs or invalid files leave existing sessions untouched. Session downloads are plaintext. Keep all real data out of Git. The package check rejects expanded permissions, external HTML scripts and invalid asset paths.

0.4.2 also allows a user-triggered preview of one visible listing and an exact public count. The optional site grant persists across tabs until removed. It does not grant contractual permission. No external requests are required. A mutation observer repositions already requested badges without collecting new observations. Do not display private imports on public pages.

0.4.3 introduces a separate opt-in display-only mode for public search URLs under the existing optional grant. The injected script does not use marketplace APIs, credentials, background data collection or persistence of displayed metrics. Page scripts may detect the added badge containers. Site permission is separate from authorization to use marketplace data.
