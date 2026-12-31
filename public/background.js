chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// Optional search display. No tab contents are returned to this worker.
const origins = ["https://www.fiverr.com/*", "https://fiverr.com/*"];
function search(url) {
  return /^https:\/\/(?:www\.)?fiverr\.com\/search\/gigs\/?(?:[?#]|$)/.test(
    url ?? "",
  );
}
async function apply(tab) {
  if (!tab.id || !search(tab.url) || tab.status === "loading") return;
  try {
    if (!(await chrome.storage.local.get("autoBadges")).autoBadges) return;
    if (!(await chrome.permissions.contains({ origins }))) return;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["auto.js"],
    });
  } catch {
    /* Tab closed or site access changed. */
  }
}
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (change.url || change.status === "complete") void apply(tab);
});
chrome.storage.local.onChanged.addListener(async (changes) => {
  if (changes.autoBadges?.newValue === true) {
    for (const tab of await chrome.tabs.query({ url: origins }))
      void apply(tab);
  }
});
chrome.permissions.onRemoved.addListener((removed) => {
  if (removed.origins?.some((o) => origins.includes(o)))
    void chrome.storage.local.set({ autoBadges: false });
});
