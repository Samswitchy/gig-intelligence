# Development and native checks

Use Node 24 and a current npm. In Windows PowerShell run these from the repository root.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```

Open http://localhost:5173 for React Fast Refresh and CSS updates. If file notifications are unreliable set `$env:GIG_POLL="1"` before starting dev. This affects the preview only. Run `npm.cmd run watch` in a second terminal for production-mode rebuilds. The watcher tracks bundled sources and existing public files. Restart after adding public files, changing Vite settings or updating dependencies. Watch does not type-check. Stop it before a release build. On Linux use npm instead of npm.cmd.

## Chrome verification

1. Create a disposable Chrome profile. In chrome://extensions enable Developer mode and load dist unpacked. Use the same folder for every build. The path determines the unpacked ID. Use Chrome 116 or newer.
2. Click the toolbar action and check the panel on narrow and wide windows. After every rebuild reload the extension card and reopen the panel, including for worker, manifest or icon changes. Preview HMR cannot update an installed MV3 package.
3. For migration, use a synthetic 0.2 workspace with saved gigs, observations and CSV rows. Close the old panel, replace its build at the same path, reload and compare records. Do not test downgrades against personal data.
4. Edit a title and wait for Draft saved locally. Reopen after restarting Chrome. Verify Settings export, invalid-file rejection, cancellation and valid restore using disposable data. Check the worker and panel consoles and verify permissions.
5. Open two windows. Save a preference in one and a performance record in the other. Reload both and verify both changes. Competing edits to the same draft should warn. Test delayed orders and missing revenue.

## Optional browser test

After building, install Python Playwright in an isolated environment and run `python -m playwright install chromium` then `python tests/browser.py`. Set CHROMIUM to an existing executable to use a system browser. The test serves dist on an ephemeral loopback port and uses a temporary context. It tests the standalone storage path. Native toolbar and Chrome storage checks require the steps above.

Run `npm.cmd run package` to test, rebuild and verify the ZIP. GitHub Actions runs clean installation, tests, type checks, build and packaging on Ubuntu and Windows. Browser checks are separate.

## Windows Chrome 0.4 verification

1. Use a test profile and export a synthetic 0.3 backup. Close older panels, build 0.4 at the same path and reload the extension card. Verify saved work, optimizer buffer, performance records and the new empty Research Workspace. Check the toolbar and side panel console for errors.
2. Open the workspace in two windows. Create a session in one and watch it appear in the other. Record one listing twice with different dates and positions. Confirm two historical observations but only one current listing. Add a second listing with the same seller. Check the seller count stays one.
3. Try the two synthetic HTML files under tests/fixtures using Review a copied listing. Check the supported text fields, zero queue, omitted hidden favorites and the unsupported-layout warning. Inspect Network for unexpected requests. Verify nothing is saved until you click Save observation.
4. Add same-tier USD prices of 10 and 30 for the session scope. Check median 20 and quartiles 15 and 25. Change tier to verify missing prices remain unknown. Confirm seller review totals do not affect listing review concentration.
5. Create a second session with the same keyword, marketplace, scope and method. Check historical changes and coverage. Change scope in a new session to confirm incompatible comparisons disappear.
6. Export session JSON and a Settings backup. Test a canceled import, malformed file, duplicate session, confirmed removal and reimport. Restore the backup, reopen Chrome and verify source, date, confidence, tags, package terms and draft data. Confirm sidePanel, storage, activeTab and scripting permissions remain.

## Native Windows Chrome checks for 0.4.1

1. Export a backup first. Run npm.cmd ci and npm.cmd run package. Extract the ZIP to a stable folder. In chrome://extensions enable Developer mode and Load unpacked on the folder containing manifest.json. Use a clean profile for first-run testing. For upgrade testing keep the same extension ID and path, close old panels and reload after replacing files.
2. Open via toolbar, check empty state, enable demo, confirm other pages have no examples and reload to clear demo. Verify a prior backup restores drafts, history and observations.
3. On a permitted public search page review the URL, confirm the keyword and enter the exact count unit. Save, then add a listing with its public URL, zero queue and blank favorites. Check coverage, unknown favorites, tag transfer and reload persistence. Compare an equivalent Basic package and an unrelated scope.
4. On the same results page enable Quick View. Check for one badge per matching URL, normal clicks, disable, re-enable and navigate to a matching gig. Verify cleanup, review again and check the heading. Check unsupported pages and denied grants. Verify no external extension requests or worker errors. Record browser version, page layout and any failures.

## Windows 0.4.2 regression

Use a fresh profile and extract the Chrome preview artifact. Verify denied access leaves the temporary toolbar path usable. Connect on a permitted public search, check the keyword and one selected title, confirm without a scope and compare the saved URL and count. Switch searches and confirm only the URL preview refreshes. Review another card, verify that hidden or unavailable fields stay unknown, toggle badge fields, reload and check persistence. Disconnect and confirm the optional grant has been removed in Chrome.

## 0.4.3 search display

After building, run python tests/auto_badges.py alongside tests/browser.py. The synthetic test simulates Chrome APIs. In native Chrome verify opt-in on an existing search, a new search with the panel closed, scrolling, navigation, disabling and permission revocation. Check that no new research records appear and no extra network requests originate from the extension.

## Windows Chrome · 0.4.5

Run npm.cmd ci, npm.cmd run typecheck and npm.cmd run package. Run python tests/browser.py and python tests/auto_badges.py with Playwright installed. In a clean Chrome profile load the extracted build at chrome://extensions. Confirm demo is off. Grant optional access on a permitted search. Compare the same card in automatic and review modes, including a bare dollar price, explicit currency, a zero count and missing fields. Confirm once and try the same listing again. Check freshness, price coverage, tag frequency, competitor details and source URLs after export and restore. Verify dynamically replaced cards have one badge group, no overlays on ambiguous cards and cleanup on disabling. Check the extension console and network panel.

After packaging run CHROMIUM=/usr/bin/chromium python tests/independent.py on Linux. The test intercepts fixture URLs and simulates Chrome tab, storage and messaging APIs. For native verification on Windows, disable other extensions, load the extracted ZIP in Chrome, allow the optional Fiverr permission, and follow the independent workflow in README.md. Check a missing count, a known zero, another gig by the same seller and cleanup after switching off. Inspect the worker and panel for errors. Site access does not authorize data use.
