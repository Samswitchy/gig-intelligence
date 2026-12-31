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
  function values(card) {
    const result = new Map();
    const add = (key, value) => {
      if (hidden.includes(key) || !value || value.length > 150) return;
      if (result.has(key) && result.get(key) !== value) result.set(key, null);
      else result.set(key, value);
    };
    for (const e of card.querySelectorAll(
      'span,small,p,strong,div,[data-testid="gig-rating"],.rating-score',
    )) {
      if (e.childElementCount || !visible(e) || e.closest("button")) continue;
      const t = e.innerText.trim();
      if (!t || t.length > 200) continue;
      const rating = t.match(
        /^(?:(?:listing |seller )?rating:?\s*|★\s*)([0-4](?:\.\d+)?|5(?:\.0+)?)$/i,
      );
      if (rating)
        add("ratings", (/seller/i.test(t) ? "Seller " : "") + "★ " + rating[1]);
      else if (
        e.matches('[data-testid="gig-rating"],.rating-score,.rating-value') &&
        /^(?:[0-4](?:\.\d+)?|5(?:\.0+)?)$/.test(t)
      )
        add("ratings", "★ " + t);
      const queue = t.match(/^(\d+) orders? in queue$/i);
      if (queue) add("queue", "In queue " + queue[1]);
      const country = t.match(/^seller country:\s+(.+)$/i);
      if (country) add("country", country[1]);
      const tags = t.match(/^gig tags:\s+(.+)$/i);
      if (tags) add("tags", tags[1]);
    }
    return [...result].flatMap(([key, value]) =>
      !value
        ? []
        : key === "tags"
          ? value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((s) => "#" + s)
          : [value],
    );
  }
  function draw(card, parts) {
    const previous = mounted.get(card);
    const signature = JSON.stringify(parts);
    if (
      previous?.signature === signature &&
      previous.host.parentElement === card
    )
      return;
    previous?.host.remove();
    const host = document.createElement("div");
    host.style.cssText =
      "pointer-events:none;display:block;min-width:0;grid-column:1/-1";
    const row = document.createElement("div");
    row.style.cssText =
      "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;font:12px/1.4 system-ui;overflow-wrap:anywhere";
    for (const label of ["GI · On card", ...parts]) {
      const chip = document.createElement("span");
      chip.style.cssText =
        "padding:3px 6px;border-radius:7px;" +
        (label.startsWith("#")
          ? "color:#065f46;background:#d1fae5"
          : "color:#164e63;background:#ecfeff");
      chip.textContent = label;
      row.append(chip);
    }
    host.attachShadow({ mode: "closed" }).append(row);
    card.append(host);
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
      const gig = Array.from(card.querySelectorAll("a[href]")).some(
        (a) =>
          a.origin === location.origin &&
          /^\/[\w]+\/[\w]+(?:-[\w]+)+\/?$/.test(a.pathname),
      );
      if (!gig) continue;
      const parts = values(card);
      if (parts.length) {
        draw(card, parts);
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
    .get(["autoBadges", "hiddenBadgeFields"])
    .then((settings) => {
      if (disposed) return;
      if (!settings.autoBadges) return stop();
      hidden = settings.hiddenBadgeFields ?? [];
      refresh();
    })
    .catch(stop);
})();
