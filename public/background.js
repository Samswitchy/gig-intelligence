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

// Only the isolated search display may request this reduced local projection.
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    message !== "saved-gig-badges" ||
    sender.id !== chrome.runtime.id ||
    !search(sender.url) ||
    sender.frameId !== 0
  )
    return;
  async function badges() {
    const { autoBadges, savedOverlay } = await chrome.storage.local.get([
      "autoBadges",
      "savedOverlay",
    ]);
    if (!autoBadges || !savedOverlay) return [];
    const { gigWorkspaceV1: workspace } =
      await chrome.storage.local.get("gigWorkspaceV1");
    const latest = new Map();
    for (const session of workspace?.sessions ?? []) {
      if (session.market.trim().toLowerCase() !== "fiverr") continue;
      for (const {
        gig,
        source: original,
        provider: origin,
        inherited,
      } of session.observations) {
        if (!gig.url || !["observed", "imported"].includes(original.kind))
          continue;
        const url = new URL(gig.url);
        if (!/^https:\/\/(www\.)?fiverr\.com$/.test(url.origin)) continue;
        const path = url.pathname.replace(/\/$/, "");

        const fields = latest.get(path) ?? {};
        for (const [key, value] of Object.entries({
          tags: gig.tags,
          sellerRatings: gig.seller.ratingCount,
          country: gig.seller.country,
          queue: gig.queue,
          sellerQueue: gig.seller.queue,
          favorites: gig.favorites,
          sellerReviews:
            gig.seller.reviews ??
            (gig.reviewScope === "seller" ? gig.reviews : null),
          listingReviews: gig.reviewScope === "listing" ? gig.reviews : null,
        })) {
          const { source, provider } = inherited?.[key] ?? {
            source: original,
            provider: origin,
          };
          const time = Date.parse(source.observedAt ?? source.recordedAt);
          if (value == null || (fields[key]?.time ?? -Infinity) >= time)
            continue;
          fields[key] = {
            value,
            time,
            provider: source.annotationFields?.includes(key)
              ? "annotation"
              : (provider ?? source.kind),
            confidence: source.confidence ?? "unknown",
            date: source.observedAt?.slice(0, 10) ?? "undated",
          };
        }
        latest.set(path, fields);
      }
    }
    return [...latest];
  }
  badges().then(reply, () => reply([]));
  return true;
});
