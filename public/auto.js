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
  function values(card, path) {
    let anchor;

    const result = new Map();
    const add = (key, value) => {
      if (
        hidden.includes(key === "reviews" ? "ratings" : key) ||
        !value ||
        value.length > 150
      )
        return;
      if (result.has(key) && result.get(key) !== value) result.set(key, null);
      else result.set(key, value);
    };
    const read = (e) => e?.innerText?.replace(/\s+/g, " ").trim() ?? "";
    for (const e of card.querySelectorAll(
      "a,span,small,p,b,strong,div,h3,h4,[data-testid]",
    )) {
      if (!visible(e) || e.closest("button") || e.childElementCount > 5)
        continue;
      const t = read(e);
      if (!t || t.length > 200) continue;
      const price = t.match(/^from\s*((?:US|CA|AU)?[$€£₹]\s*[\d,.]+)$/i);
      if (price) {
        add("price", "From " + price[1]);
        anchor = e.closest('a,[role="link"]') ?? e;
      }
      if (
        /^(?:level [12]|top rated(?: seller)?|vetted pro|new seller)$/i.test(t)
      )
        add("level", t);
      if (
        e.matches(
          '.seller-name,[data-testid="seller-name"],.seller-info .username',
        )
      )
        add("name", t);
      if (
        e.matches("a[href]") &&
        e.origin === location.origin &&
        e.pathname.replace(/\/$/, "") === "/" + path.split("/")[1] &&
        t.length <= 60
      )
        add("name", t);
      const rating = t.match(
        /^(?:(?:listing |seller )?rating:?\s*|★\s*)?([0-4](?:\.\d+)?|5(?:\.0+)?)(?:\s*\(([\d,.]+[kKmM]?\+?)\))?$/i,
      );
      if (
        rating &&
        (rating[2] ||
          /rating|★/i.test(t) ||
          e.matches('[data-testid="gig-rating"],.rating-score,.rating-value'))
      ) {
        add("ratings", (/seller/i.test(t) ? "Seller " : "") + "★ " + rating[1]);
        const count =
          rating[2] ??
          read(
            e.nextElementSibling && visible(e.nextElementSibling)
              ? e.nextElementSibling
              : null,
          ).match(/^\(([\d,.]+[kKmM]?\+?)\)$/)?.[1];
        if (count) add("reviews", count + " reviews");
      }
      const favorites = t.match(/^([\d,]+) favorites?$/i);
      if (favorites) add("favorites", favorites[1] + " favorites");
      const queue = t.match(/^(\d+) orders? in queue$/i);
      if (queue) add("queue", "In queue " + queue[1]);
      const country = t.match(/^seller country:\s+(.+)$/i);
      if (country) add("country", country[1]);
      const tags = t.match(/^gig tags:\s+(.+)$/i);
      if (tags) add("tags", tags[1]);
    }
    const chips = (tags) =>
      tags
        .map((s) => s.trim())
        .filter(Boolean)
        .map((t) => "#" + t);
    const parts = [...result].flatMap(([key, v]) =>
      !v ? [] : key === "tags" ? chips(v.split(",")) : [v],
    );
    const record = saved.get(path);
    const extra = [];
    if (record) {
      for (const key of ["tags", "queue", "country", "favorites"]) {
        if (hidden.includes(key) || result.has(key) || record[key] == null)
          continue;
        if (key === "tags") extra.push(...chips(record.tags));
        else
          extra.push(
            key === "queue"
              ? "In queue " + record.queue
              : key === "favorites"
                ? record.favorites + " favorites"
                : record.country,
          );
      }
    }
    if (extra.length) parts.push("Saved · " + record.date, ...extra);
    return {
      parts,
      anchor:
        anchor && card.contains(anchor) && anchor !== card ? anchor : null,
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
    const keep = new Set();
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
      const gig = Array.from(card.querySelectorAll("a[href]")).find(
        (a) =>
          a.origin === location.origin &&
          /^\/[\w]+\/[\w]+(?:-[\w]+)+\/?$/.test(a.pathname),
      );
      if (!gig) continue;
      const { parts, anchor } = values(card, gig.pathname.replace(/\/$/, ""));
      if (parts.length) {
        draw(card, parts, anchor);
        keep.add(card);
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
      attributeFilter: ["href", "class", "hidden", "style", "aria-hidden"],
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
