# Gig Intelligence 0.4.6 submission checklist

## Proposed listing

**Gig Intelligence** helps independent sellers research and improve service listings in one local side panel.

Explore fictional examples or import your own authorized keyword CSV. Compare starting prices, group keywords into collections and move a phrase into a draft. Review writing suggestions and log daily metrics to track performance. No account connection is required. Scores are local estimates. This independent tool has no marketplace affiliation.

## Publisher steps

1. With Node 24, run `npm.cmd ci` and `npm.cmd run package`. Use release/gig-intelligence-0.4.6.zip. Check the manifest is at the archive root.
2. On Windows Chrome 116 or later load the extracted package unpacked. Test toolbar opening, resizing, all navigation, CSV download/import, editing, local persistence across a Chrome restart, and deletion. Inspect extension errors and verify no external requests. Resolve any failures before submission.
3. Sign into the Chrome Web Store Developer Dashboard with a registered publisher account. Confirm contact details, account security, distribution regions and any required business disclosures. Publish PRIVACY.md at a public HTTPS URL and provide a support contact.
4. Upload the ZIP as a new item. Review current store requirements. Use the manifest summary and the description above. The icon is public/icon128.png. The old dashboard screenshot is obsolete. Capture the new empty state before submission. Verify it against the installed panel and replace it with an installed screenshot if needed. Use promo.png for the small promotional tile.
5. Explain the single purpose as local gig research and optimization. The sidePanel permission opens the workspace beside a tab. Storage retains local drafts, settings, observations and metrics. Explain temporary activeTab for URL review and scripting for optional badges. Disclose optional HTTPS site access on fiverr.com and www.fiverr.com for reviewed context and automatic display. No remote code is used. Disclose local handling of user-entered content and business figures accurately in the privacy questionnaire.
6. Review the listing, privacy disclosures and distribution settings before submitting. Record the item ID and review result. A local package does not establish approval or publication.
