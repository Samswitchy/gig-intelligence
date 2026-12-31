import { stars, reviews } from "./display.ts";
import {
  applyNotes,
  inspectVisible,
  normalizeCard,
  parsePrice,
} from "./reader.ts";
import { flag } from "./flags.ts";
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
  let annotations = false,
    repeat = false;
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
  let visits = new Map(),
    activePort;
  function connectVisits(port) {
    if (
      port.name !== "gi-visible-gigs" ||
      port.sender?.id !== chrome.runtime.id ||
      port.sender.tab
    )
      return;
    activePort?.disconnect();
    activePort = port;
    visits.clear();
    schedule();
    port.onMessage.addListener((entries) => {
      if (activePort !== port || disposed || !onSearch()) return;
      visits = new Map(entries);
      schedule();
    });
    port.onDisconnect.addListener(() => {
      if (activePort === port) {
        activePort = undefined;
        visits.clear();
        schedule();
      }
    });
  }
  function evidence(path) {
    const fields = { ...saved.get(path) };
    for (const [key, item] of Object.entries(visits.get(path) ?? {})) {
      if (
        item.time > Date.now() - 1800000 &&
        (!fields[key] || fields[key].time <= item.time)
      )
        fields[key] = item;
    }
    return fields;
  }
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
  function values(card, gig, path, used) {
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
    if (repeat) {
      field("name", gig.seller.name);
      field("level", gig.seller.level);
      field("price", gig.startingPrice?.label);
      field("ratings", stars(gig));
      field("ratings", reviews(gig));
    }
    if (gig.seller.ratingCount != null)
      field("ratings", gig.seller.ratingCount + " seller ratings");
    if (!repeat && gig.reviewScope === "seller" && gig.reviews != null)
      field("ratings", gig.reviews + " seller reviews");
    if (gig.queue !== null) field("queue", "In queue " + gig.queue);
    if (gig.favorites !== null)
      field("favorites", gig.favorites + " favorites");
    if (gig.seller.reviews != null && gig.reviewScope !== "seller")
      field("ratings", gig.seller.reviews + " seller reviews");
    if (gig.seller.country)
      field("country", flag(gig.seller.country) + " " + gig.seller.country);
    if (gig.seller.queue != null)
      field("sellerQueue", "Seller queue " + gig.seller.queue);
    field("status", gig.seller.status);
    field("tags", gig.tags);
    if (
      used.some((k) => !hidden.includes(k === "sellerRatings" ? "ratings" : k))
    )
      parts.push("Visible annotation");
    const record = evidence(path);
    const groups = new Map();
    for (const [key, item] of Object.entries(record ?? {})) {
      if (hidden.includes(key) || result.has(key)) continue;
      if (
        key === "sellerRatings" &&
        (hidden.includes("ratings") || gig.seller.ratingCount != null)
      )
        continue;
      if (key.endsWith("Reviews") && hidden.includes("ratings")) continue;
      if (
        key === "sellerReviews" &&
        (gig.reviewScope === "seller" || gig.seller.reviews != null)
      )
        continue;
      if (key === "listingReviews" && gig.reviewScope === "listing") continue;
      const label =
        (item.provider === "gig page" ? "Visited · " : "Saved · ") +
        item.date +
        " · " +
        item.provider +
        " · " +
        (item.confidence === "unknown"
          ? "confidence unrated"
          : item.confidence);
      const group = groups.get(label) ?? [];
      const v = item.value;
      if (key === "tags") group.push(...chips(v));
      else if (key === "sellerRatings") group.push(v + " seller ratings");
      else if (key === "country") group.push(flag(v) + " " + v);
      else if (key === "sellerReviews") group.push(v + " seller reviews");
      else if (key === "listingReviews") group.push(v + " listing reviews");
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
      if (/favorites$/.test(label))
        chip.style.cssText += ";background:#ffe4e6;color:#9f1239";
      if (/^(In queue|Seller queue)/.test(label))
        chip.style.cssText += ";background:#dcfce7;color:#166534";
      if (/seller (reviews|ratings)/.test(label))
        chip.style.cssText += ";background:#fef3c7;color:#92400e";
      if (label === "GI")
        chip.style.cssText += ";background:#047857;color:white";
      if (/^(Saved|Visited) ·/.test(label))
        chip.style.cssText += ";width:100%;color:#92400e;background:#fff5d8";
      chip.textContent = label;
      row.append(chip);
    }
    host.attachShadow({ mode: "closed" }).append(row);
    if (anchor) anchor.after(host);
    else card.append(host);
    mounted.set(card, { host, signature });
  }
  const focus = document.createElement("details");
  focus.style.cssText =
    "position:fixed;bottom:12px;left:12px;z-index:9999;background:#083d37;color:white;border-radius:10px;padding:10px;font:13px/1.6 system-ui;max-width:260px;max-height:45vh;overflow:auto";
  const summary = document.createElement("summary"),
    list = document.createElement("div");
  summary.style.cursor = "pointer";
  focus.append(summary, list);
  function refresh() {
    if (disposed) return;
    if (!onSearch()) return stop();
    observer.disconnect();
    const counts = new Map();
    let tagged = 0,
      fromSaved = 0;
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
      const input = inspectVisible(location.href, false, card, annotations);
      const gig = input && normalizeCard(input);
      if (!gig || seen.has(gig.id)) continue;
      const used = applyNotes(gig, input);
      const tags = gig.tags ?? evidence(gig.id).tags?.value;
      if (!hidden.includes("tags") && tags?.length) {
        tagged++;
        if (!gig.tags) fromSaved++;
        for (const t of new Set(
          tags.map((t) =>
            t.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " "),
          ),
        ))
          counts.set(t, (counts.get(t) ?? 0) + 1);
      }
      const { parts, anchor } = values(card, gig, gig.id, used);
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
    if (tagged) {
      summary.textContent = "Top focus keywords · " + tagged + " tagged gigs";
      list.replaceChildren();
      for (const [tag, n] of [...counts]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 10)) {
        const line = document.createElement("div");
        line.textContent = tag + " · " + n;
        list.append(line);
      }
      list.append(
        "Listings per tag · " + fromSaved + " from prior observations",
      );
      if (!focus.isConnected) document.body.append(focus);
    } else focus.remove();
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
        "title",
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
    if (changes.readAnnotations) {
      annotations = changes.readAnnotations.newValue === true;
      schedule();
    }
    if (changes.repeatBasics) {
      repeat = changes.repeatBasics.newValue === true;
      schedule();
    }
    if (changes.hiddenBadgeFields) {
      hidden = changes.hiddenBadgeFields.newValue ?? [];
      schedule();
    }
  }
  function stop() {
    disposed = true;
    chrome.runtime.onConnect?.removeListener(connectVisits);
    activePort?.disconnect();
    activePort = undefined;
    visits.clear();
    clearTimeout(timer);
    observer.disconnect();
    for (const { host } of mounted.values()) host.remove();
    mounted.clear();
    focus.remove();
    chrome.storage.local.onChanged.removeListener(changed);
    removeEventListener("scroll", schedule, true);
    removeEventListener("resize", schedule);
    removeEventListener("pagehide", stop);
    delete globalThis.stopAutoBadges;
  }
  globalThis.stopAutoBadges = stop;
  chrome.runtime.onConnect?.addListener(connectVisits);
  chrome.storage.local.onChanged.addListener(changed);
  addEventListener("scroll", schedule, true);
  addEventListener("resize", schedule);
  addEventListener("pagehide", stop);
  chrome.storage.local
    .get([
      "autoBadges",
      "hiddenBadgeFields",
      "savedOverlay",
      "readAnnotations",
      "repeatBasics",
    ])
    .then((settings) => {
      if (disposed) return;
      if (!settings.autoBadges) return stop();
      if (settings.savedOverlay) void loadSaved(true);
      annotations = settings.readAnnotations === true;
      repeat = settings.repeatBasics === true;
      hidden = settings.hiddenBadgeFields ?? [];
      refresh();
    })
    .catch(stop);
})();
