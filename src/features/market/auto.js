import { inspectVisible, normalizeCard, parsePrice } from "./reader.ts";
// A display-only overlay. Keep all page text in the isolated world of this tab.
(() => {
  const onSearch = () =>
    /^https:\/\/(?:www\.)?fiverr\.com\/search\/gigs\/?(?:[?#]|$)/.test(
      location.href,
    );
  if (!onSearch() || globalThis.stopAutoBadges) return;
  globalThis.clearGigBadges?.();
  const cards = 'article,.gig-card-layout,.gig-card,[data-testid="gig-card"]';
  const mounted = new Map();
  let hidden = [],
    timer,
    disposed = false;
  const visible = (e) =>
    e.getClientRects().length > 0 &&
    !e.closest(
      '[hidden],[aria-hidden="true"],[inert],form,[contenteditable]',
    ) &&
    getComputedStyle(e).visibility === "visible" &&
    (!e.checkVisibility ||
      e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
  let saved = new Map(),
    ticket = 0;
  async function loadSaved(enabled) {
    const token = ++ticket;
    saved.clear();
    if (enabled) {
      const entries = await chrome.runtime
        .sendMessage("saved-gig-badges")
        .catch(() => []);
      if (disposed || ticket !== token) return;
      saved = new Map(entries);
    }
    schedule();
  }
  function values(card, gig, path) {
    const anchor = Array.from(
      card.querySelectorAll("a,span,p,div,strong"),
    ).find(
      (e) => visible(e) && parsePrice(e.innerText.trim().replace(/\s+/g, " ")),
    );
    const chips = (tags) => tags.map((t) => "#" + t);
    const parts = [];
    const result = new Map();
    function field(key, value) {
      if (value == null || hidden.includes(key)) return;
      result.set(key, value);
      parts.push(...(Array.isArray(value) ? chips(value) : [value]));
    }
    field("name", gig.seller.name);
    field("level", gig.seller.level);
    field("price", gig.startingPrice?.label);
    if (gig.rating !== null)
      field("ratings", gig.ratingScope + " ★ " + gig.rating);
    if (gig.reviews !== null)
      field("ratings", gig.reviews + " reviews (" + gig.reviewScope + ")");
    if (gig.queue !== null) field("queue", "In queue " + gig.queue);
    if (gig.favorites !== null)
      field("favorites", gig.favorites + " favorites");
    field("country", gig.seller.country);
    if (gig.seller.queue != null)
      field("sellerQueue", "Seller queue " + gig.seller.queue);
    field("status", gig.seller.status);
    field("tags", gig.tags);
    const record = saved.get(path);
    const groups = new Map();
    for (const [key, item] of Object.entries(record ?? {})) {
      if (hidden.includes(key) || result.has(key)) continue;
      const label =
        "Saved · " +
        item.date +
        " · " +
        item.provider +
        " · " +
        item.confidence;
      const group = groups.get(label) ?? [];
      const v = item.value;
      if (key === "tags") group.push(...chips(v));
      else
        group.push(
          key === "queue"
            ? "In queue " + v
            : key === "sellerQueue"
              ? "Seller queue " + v
              : key === "favorites"
                ? v + " favorites"
                : v,
        );
      groups.set(label, group);
    }
    for (const [label, group] of groups)
      if (group.length) parts.push(label, ...group);
    return {
      parts,
      anchor: anchor ? (anchor.closest('a,[role="link"]') ?? anchor) : null,
    };
  }
  function draw(card, parts, anchor) {
    const previous = mounted.get(card);
    const signature = JSON.stringify(parts);
    if (
      previous?.signature === signature &&
      (anchor
        ? anchor.nextElementSibling === previous.host
        : previous.host.parentElement === card)
    )
      return;
    previous?.host.remove();
    const host = document.createElement("div");
    host.style.cssText =
      "pointer-events:none;display:block;min-width:0;grid-column:1/-1;flex:none;clear:both;margin:5px 0 12px;width:100%";
    const row = document.createElement("div");
    row.style.cssText =
      "display:flex;flex-wrap:wrap;gap:4px;padding:6px;border:1px solid #cde5df;background:#f4fbf9;border-radius:8px;font:600 12px/1.4 system-ui;overflow-wrap:anywhere";
    for (const label of ["GI", ...parts]) {
      const chip = document.createElement("span");
      chip.style.cssText =
        "padding:3px 6px;border-radius:7px;" +
        (label.startsWith("#")
          ? "color:#065f46;background:#d1fae5"
          : "color:#164e63;background:#ecfeff");
      if (label === "GI")
        chip.style.cssText += ";background:#047857;color:white";
      if (label.startsWith("Saved ·"))
        chip.style.cssText += ";width:100%;color:#92400e;background:#fff5d8";
      chip.textContent = label;
      row.append(chip);
    }
    host.attachShadow({ mode: "closed" }).append(row);
    if (anchor) anchor.after(host);
    else card.append(host);
    mounted.set(card, { host, signature });
  }
  function refresh() {
    if (disposed) return;
    if (!onSearch()) return stop();
    observer.disconnect();
    const keep = new Set(),
      seen = new Set();
    for (const card of document.querySelectorAll(cards)) {
      if (
        card.matches("a,button") ||
        card.closest('a,button,form,[role="button"]') ||
        card.querySelector(cards)
      )
        continue;
      const rect = card.getBoundingClientRect();
      if (
        rect.bottom < 0 ||
        rect.top > innerHeight ||
        rect.right < 0 ||
        rect.left > innerWidth ||
        !visible(card)
      )
        continue;
      const input = inspectVisible(location.href, false, card);
      const gig = input && normalizeCard(input);
      if (!gig || seen.has(gig.id)) continue;
      const { parts, anchor } = values(card, gig, gig.id);
      if (parts.length) {
        draw(card, parts, anchor);
        keep.add(card);
        seen.add(gig.id);
      }
    }
    for (const [card, { host }] of mounted)
      if (!keep.has(card)) {
        host.remove();
        mounted.delete(card);
      }
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "href",
        "class",
        "hidden",
        "style",
        "aria-hidden",
        "aria-label",
        "data-testid",
        "inert",
      ],
    });
  }
  function schedule() {
    if (!timer)
      timer = setTimeout(() => {
        timer = undefined;
        refresh();
      }, 120);
  }
  const observer = new MutationObserver(schedule);
  function changed(changes) {
    if (changes.autoBadges && !changes.autoBadges.newValue) return stop();
    if (changes.savedOverlay || changes.gigWorkspaceV1) {
      void chrome.storage.local
        .get("savedOverlay")
        .then((s) => loadSaved(s.savedOverlay));
    }
    if (changes.hiddenBadgeFields) {
      hidden = changes.hiddenBadgeFields.newValue ?? [];
      schedule();
    }
  }
  function stop() {
    disposed = true;
    clearTimeout(timer);
    observer.disconnect();
    for (const { host } of mounted.values()) host.remove();
    mounted.clear();
    chrome.storage.local.onChanged.removeListener(changed);
    removeEventListener("scroll", schedule, true);
    removeEventListener("resize", schedule);
    removeEventListener("pagehide", stop);
    delete globalThis.stopAutoBadges;
  }
  globalThis.stopAutoBadges = stop;
  chrome.storage.local.onChanged.addListener(changed);
  addEventListener("scroll", schedule, true);
  addEventListener("resize", schedule);
  addEventListener("pagehide", stop);
  chrome.storage.local
    .get(["autoBadges", "hiddenBadgeFields", "savedOverlay"])
    .then((settings) => {
      if (disposed) return;
      if (!settings.autoBadges) return stop();
      if (settings.savedOverlay) void loadSaved(true);
      hidden = settings.hiddenBadgeFields ?? [];
      refresh();
    })
    .catch(stop);
})();
