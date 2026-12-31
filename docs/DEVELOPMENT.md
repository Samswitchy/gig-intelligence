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
