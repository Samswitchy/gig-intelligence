# Security and recovery

The only Chrome permissions are sidePanel and storage. No host access, content scripts, account tokens, analytics or network research. Use business labels and public URLs you have permission to record. Omit personal information, query tokens and private links. The application stores URLs as text without visiting them. HTTPS syntax validation cannot establish URL safety.

Treat CSV and backups as untrusted. CSV uses Papa Parse with bounded file size, explicit column and numeric validation and rejection of formula-like names. Review exports before opening in spreadsheets. React renders text without raw HTML. JSON restore validates the complete schema before confirming replacement. The file picker limits JSON to 12 MB. Browser quota can be smaller. Backups have no signature or encryption.

## Incident handling

1. If loading fails, retry. Download raw data before resetting. A malformed raw dump may require manual repair outside the repository. Keep the original untouched.
2. Restore a trusted JSON export only after checking its origin. Confirmation replaces all records. A concurrent write during restore blocks replacement. Reset is a last resort and requires explicit confirmation.
3. If saving pauses, export the pending local workspace before reloading. Use a separate backup of the persisted workspace to reconcile competing changes. Do not restore a stale file over newer work without comparing them.
4. Keep exports and browser profiles private. Never attach real research to an issue, CI artifact or test fixture. Revoke credentials if sensitive data is inadvertently shared.
