import type { Gig } from "./model.ts";
import { marketplace } from "./page.ts";
// Serialized by Chrome. Review a visible card, a requested viewport or a gig header.
export function inspectVisible(
  expected: string,
  detail: boolean,
  target?: HTMLElement | "batch" | null,
  annotations = false,
  activeDetail = false,
) {
  if (location.href !== expected) return null;
  if (activeDetail) {
    if (!detail || document.visibilityState !== "visible") return null;
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (
      canonical &&
      new URL(canonical.href).pathname.replace(/\/$/, "") !==
        location.pathname.replace(/\/$/, "")
    )
      return null;
  }
  const visible = (e: HTMLElement) =>
    e.getClientRects().length > 0 &&
    !e.closest(
      '[hidden],[aria-hidden="true"],[inert],form,[contenteditable]',
    ) &&
    getComputedStyle(e).visibility === "visible" &&
    (!e.checkVisibility ||
      e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
  const text = (e: HTMLElement) => (visible(e) ? e.innerText.trim() : "");
  function details(root: HTMLElement, lines: Set<string>) {
    const tags = new Set<string>();
    for (const tag of root.querySelectorAll<HTMLElement>(
      '[data-testid="gig-tag"],.gig-tags a,.gig-tags li,[data-testid="gig-tags"] a,.related-tags a,.gig-tags-container a',
    )) {
      if (
        detail &&
        tag.closest(
          'article,.gig-card,.gig-card-layout,[data-testid="gig-card"],aside,.recommendations',
        )
      )
        continue;
      const label = text(tag);
      if (label && label.length <= 100 && !label.includes(",")) tags.add(label);
    }
    if (tags.size && tags.size <= 50)
      lines.add("Gig tags: " + [...tags].join(", "));
    const selectors =
      '.seller-country,[data-testid="seller-country"],.seller-status,[data-testid="seller-status"],.orders-in-queue,[data-testid="orders-in-queue"],.collect-count,.collect-wrapper .collect-counter,[data-testid="gig-favorites"],[data-testid="favorite-count"],.seller-stats li,.seller-card li,.about-seller li,[data-testid="seller-card"] li,button[aria-label]';
    for (const e of root.querySelectorAll<HTMLElement>(selectors)) {
      if (
        !visible(e) ||
        (detail &&
          e.closest(
            '.gig-card,.gig-card-layout,[data-testid="gig-card"],aside,.recommendations',
          ))
      )
        continue;
      const t = text(e).replace(/\s+/g, " ");
      if (e.matches("button")) {
        const label = e.getAttribute("aria-label")?.trim() ?? "";
        if (
          /^(?:[\d,]+ (?:favorites?|saves?|collections?)|(?:favorites?|saves?|collections?):? [\d,]+)$/i.test(
            label,
          )
        )
          lines.add(label);
      } else if (
        e.matches(
          '.collect-count,.collect-wrapper .collect-counter,[data-testid="gig-favorites"],[data-testid="favorite-count"]',
        ) &&
        /^[\d,]+$/.test(t)
      )
        lines.add(t + " favorites");
      else if (e.matches('.orders-in-queue,[data-testid="orders-in-queue"]'))
        lines.add(t);
      else if (
        e.matches('.seller-status,[data-testid="seller-status"]') &&
        /^(online(?: now)?|offline)$/i.test(t)
      )
        lines.add("Seller status: " + t);
      else {
        const country = e.matches("li")
          ? t.match(/^(?:from|country|located in):? (.+)$/i)?.[1]
          : t;
        if (country && /^[\p{L}][\p{L} .’'-]{1,69}$/u.test(country))
          lines.add("Seller country: " + country);
      }
    }
  }
  function fields(root: HTMLElement, path: string) {
    const lines = new Set<string>();
    if (!detail) details(root, lines);
    for (const e of root.querySelectorAll<HTMLElement>(
      "a,span,small,p,b,strong,div,h3,h4,[data-testid]",
    )) {
      if (
        e.closest("button,textarea") ||
        e.childElementCount > 5 ||
        !visible(e)
      )
        continue;
      const t = text(e).replace(/\s+/g, " ");
      if (!t || t.length > 200) continue;
      if (
        e.matches(
          '.seller-name,[data-testid="seller-name"],.seller-info .username',
        ) ||
        (e instanceof HTMLAnchorElement &&
          e.origin === location.origin &&
          e.pathname.replace(/\/$/, "") === "/" + path.split("/")[1])
      ) {
        lines.add("Seller: " + t);
      } else if (
        e.matches('[data-testid="gig-reviews"]') &&
        /^[\d,]+$/.test(t)
      ) {
        lines.add(t + " listing reviews");
      } else if (
        e.matches('[data-testid="gig-rating"],.rating-score,.rating-value') &&
        /^\d(?:\.\d+)?$/.test(t)
      ) {
        const scope = e.dataset.testid === "gig-rating" ? "Listing " : "";
        lines.add((scope ? "Listing rating: " : "Rating: ") + t);
        const next = e.nextElementSibling;
        const n =
          next instanceof HTMLElement
            ? text(next).match(/^\(([\d,]+)\)$/)?.[1]
            : null;
        if (n) lines.add(n + " " + scope + "reviews");
      } else if (
        /^(?:orders? in queue|favorites?|favourites?|saves?|collections?|[\d,]+ (?:favourites?|saves?|collections?)|from\s|starting at |(?:seller |listing )?rating|★|[0-5](?:\.\d+)?\s*\(|[\d,]+ (?:favorites?|orders?|(?:listing |seller )?reviews?)\b|seller[: ]|gig tags:|level |top rated|vetted pro|new seller)/i.test(
          t,
        )
      )
        lines.add(t);
      if (lines.size >= 60) break;
    }
    return [...lines];
  }

  if (detail) {
    const heading = document.querySelector<HTMLElement>("main h1,h1");
    if (!heading || !text(heading)) return null;
    const header =
      heading.closest<HTMLElement>(
        '[data-testid="gig-header"],.gig-header,header',
      ) ?? heading.parentElement;
    const extra = new Set<string>();
    const root =
      heading.closest("main") ??
      heading.closest<HTMLElement>(".gig-page") ??
      header ??
      heading;
    details(root, extra);
    for (const group of root.querySelectorAll<HTMLElement>(
      ".seller-stats,.seller-card,[data-testid=seller-card],.about-seller",
    )) {
      if (
        group.closest(
          "aside,.recommendations,.gig-card,.gig-card-layout,[data-testid=gig-card]",
        )
      )
        continue;
      for (const key of group.querySelectorAll<HTMLElement>("dt,span,small")) {
        if (!/^(from|country|located in):?$/i.test(text(key))) continue;
        const sibling = key.nextElementSibling;
        const value = sibling instanceof HTMLElement ? text(sibling) : "";
        if (/^[\p{L}][\p{L} .’'-]{1,69}$/u.test(value))
          extra.add("Seller country: " + value);
      }
    }
    return {
      labels: [],
      url: location.origin + location.pathname,
      title: text(heading).slice(0, 200),
      lines: [
        ...extra,
        ...(header && !header.matches("body,main")
          ? fields(header, location.pathname)
          : []),
      ].slice(0, 60),
    };
  }
  const labels: string[] = [];
  if (!target || target === "batch")
    for (const el of document.querySelectorAll<HTMLElement>(
      'main h2,main h3,[data-testid*="result-count"],[class*="results-count"],[class*="services-count"],main span,main p',
    )) {
      if (
        el.children.length > 3 ||
        el.closest(
          'article,.gig-card,.gig-card-layout,[data-testid="gig-card"]',
        )
      )
        continue;
      const value = text(el);
      if (
        value.length < 85 &&
        /\d\s+(?:freelancers?|results?|services?|gigs?)\b/i.test(value)
      )
        labels.push(value);
      if (labels.length >= 10) break;
    }
  const selector =
    'article,[data-testid="gig-card"],.gig-card-layout,.gig-card';
  function visibleNotes(card: HTMLElement) {
    const layout = card.closest<HTMLElement>(".gig-card-layout") ?? card;
    if (layout !== card && layout.querySelectorAll(selector).length !== 1)
      return;
    // Require a single visible row of icon counts with user-facing tooltips.
    const rows = Array.from(layout.querySelectorAll<HTMLElement>("div")).filter(
      (row) =>
        visible(row) &&
        Array.from(row.children).some(
          (c) =>
            c instanceof HTMLElement &&
            c.matches("span[title]") &&
            /^(🚚|❤️?|🌟)\s*\d/u.test(text(c)),
        ),
    );
    if (rows.length !== 1) return;
    const row = rows[0];
    const counts: Record<string, number[]> = {
      queue: [],
      favorites: [],
      sellerRatings: [],
    };
    for (const el of row.querySelectorAll<HTMLElement>(
      ":scope > span[title]",
    )) {
      const m = text(el).match(
        /^(🚚|❤️?|🌟)\s*([0-9]+(?:\.[0-9]+)?)([km]?)$/iu,
      );
      if (!m || !/^\d{1,10}$/.test(el.title.trim())) continue;
      const n = Number(el.title);
      const scale = m[3].toLowerCase() === "k" ? 1000 : m[3] ? 1000000 : 1;
      if (
        n > 1e9 ||
        (scale === 1
          ? n !== Number(m[2])
          : Number((n / scale).toFixed(1)) !== Number(m[2]))
      )
        continue;
      counts[
        m[1] === "🚚" ? "queue" : m[1] === "🌟" ? "sellerRatings" : "favorites"
      ].push(n);
    }
    if (!Object.values(counts).some((a) => a.length === 1)) return;
    const flags = Array.from(
      row.querySelectorAll<HTMLElement>(":scope > img[title]"),
    ).filter(visible);
    const code = flags.length === 1 ? flags[0].title.toUpperCase() : "";
    const country =
      /^[A-Z]{2}$/.test(code) && code !== "ZZ"
        ? new Intl.DisplayNames(["en"], {
            type: "region",
            fallback: "none",
          }).of(code)
        : undefined;
    const group = row.previousElementSibling;
    const tags =
      group?.matches("div") &&
      group.children.length <= 50 &&
      Array.from(group.children).every(
        (c) => c.matches("span") && !c.childElementCount,
      )
        ? Array.from(group.querySelectorAll<HTMLElement>(":scope > span"))
            .map(text)
            .filter((t) => t && t.length <= 100 && !/^[=+@-]/.test(t))
        : [];
    const single = (a: number[]) => (a.length === 1 ? a[0] : undefined);
    return {
      tags: tags.length ? tags : undefined,
      queue: single(counts.queue),
      favorites: single(counts.favorites),
      sellerRatings: single(counts.sellerRatings),
      country,
    };
  }
  type Card = {
    annotation?: ReturnType<typeof visibleNotes>;
    labels: string[];
    url: string;
    title: string;
    lines: string[];
  };
  if (target === "batch") {
    if (
      detail ||
      !/^https:\/\/(www\.)?fiverr\.com\/search\/gigs\/?$/.test(
        location.origin + location.pathname,
      )
    )
      return null;
    const cards: Card[] = [];
    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
      if (element.closest('a,button,form,[role="button"]')) continue;
      const item = read(element);
      if (item.url) cards.push(item);
      if (cards.length === 100) break;
    }
    return { labels, url: "", title: "", lines: [], cards };
  }
  return read(target ?? undefined);
  function read(target?: HTMLElement): Card {
    const selection = target ? null : window.getSelection();
    const node = selection?.isCollapsed ? null : selection?.anchorNode;
    const selected = node?.parentElement?.closest<HTMLElement>(selector);
    const card =
      target ??
      selected ??
      Array.from(document.querySelectorAll<HTMLElement>(selector)).find((e) => {
        const rect = e.getBoundingClientRect();
        return (
          !e.querySelector(selector) &&
          visible(e) &&
          rect.bottom > 0 &&
          rect.top < innerHeight &&
          rect.right > 0 &&
          rect.left < innerWidth &&
          e.querySelector("a[href]")
        );
      });
    const empty = { labels, url: "", title: "", lines: [] as string[] };
    if (!card || !visible(card) || card.querySelector(selector)) return empty;
    const bounds = card.getBoundingClientRect();
    if (
      bounds.bottom <= 0 ||
      bounds.top >= innerHeight ||
      bounds.right <= 0 ||
      bounds.left >= innerWidth
    )
      return empty;
    const links = Array.from(
      card.querySelectorAll<HTMLAnchorElement>("a[href]"),
    ).filter(
      (a) =>
        a.origin === location.origin &&
        /^\/[\w]+\/[\w]+(?:-[\w]+)+\/?$/.test(a.pathname) &&
        visible(a),
    );
    if (new Set(links.map((a) => a.pathname.replace(/\/$/, ""))).size !== 1)
      return empty;
    const title = links
      .map(text)
      .find((t) => t && !/^(from\s|starting at )/i.test(t));
    if (!title) return empty;
    const lines = fields(card, links[0].pathname);
    return {
      labels,
      url: location.origin + links[0].pathname,
      ...(annotations ? { annotation: visibleNotes(card) } : {}),
      title: title?.slice(0, 200) ?? "",
      lines,
    };
  }
}

const currencies: Record<string, string> = {
  US$: "USD",
  CA$: "CAD",
  AU$: "AUD",
  "€": "EUR",
  "₹": "INR",
  USD: "USD",
  CAD: "CAD",
  AUD: "AUD",
  EUR: "EUR",
  GBP: "GBP",
  INR: "INR",
};
export function parsePrice(line: string) {
  const m = line.match(
    /^(?:from|starting at)\s+((?:US|CA|AU)?\$|[€£₹]|USD|EUR|GBP|CAD|AUD|INR)\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?)$/i,
  );
  if (!m) return null;
  const amount = Number(m[2].replaceAll(",", ""));
  return amount <= 1e9
    ? { amount, currency: currencies[m[1].toUpperCase()] ?? null, label: line }
    : null;
}

export function applyNotes(
  gig: Gig,
  input: NonNullable<ReturnType<typeof inspectVisible>>,
) {
  const notes = "annotation" in input ? input.annotation : undefined;
  const used: string[] = [];
  if (notes) {
    if (gig.tags == null && notes.tags) {
      gig.tags = notes.tags;
      used.push("tags");
    }
    if (gig.queue == null && notes.queue != null) {
      gig.queue = notes.queue;
      used.push("queue");
    }
    if (gig.favorites == null && notes.favorites != null) {
      gig.favorites = notes.favorites;
      used.push("favorites");
    }
    if (gig.seller.country == null && notes.country) {
      gig.seller.country = notes.country;
      used.push("country");
    }
    if (notes.sellerRatings != null) {
      gig.seller.ratingCount = notes.sellerRatings;
      used.push("sellerRatings");
    }
  }
  return used;
}
export function normalizeCard(
  input: NonNullable<ReturnType<typeof inspectVisible>>,
): Gig | null {
  const page = marketplace(input.url);
  if (page?.kind !== "Gig candidate") return null;
  const path = new URL(page.url).pathname;
  if (path.length > 200) return null;
  const lines = input.lines;
  function one<T>(items: T[]) {
    return new Set(items.map((item) => JSON.stringify(item))).size === 1
      ? items[0]
      : null;
  }
  function labelledCount(noun: string) {
    const re = new RegExp(
      "^(?:([\\d,]+) " +
        noun +
        "|" +
        noun +
        ":? (?:([\\d,]+)|\\(([\\d,]+)\\)))$",
      "i",
    );
    return one(
      lines.flatMap((line) => {
        const m = line.match(re);
        return m ? [count(m[1] ?? m[2] ?? m[3])] : [];
      }),
    );
  }
  function field(re: RegExp) {
    return one(lines.flatMap((line) => line.match(re)?.slice(1) ?? []));
  }
  function count(v: string | null) {
    if (!v || !/^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(v)) return null;
    const n = Number(v.replaceAll(",", ""));
    return n <= 1e9 ? n : null;
  }
  type Metric = { value: number; scope: "seller" | "listing" | "unknown" };
  const ratings: Metric[] = [],
    reviews: Metric[] = [];
  for (const line of lines) {
    const scope = /\bseller\b/i.test(line)
      ? "seller"
      : /\blisting\b/i.test(line)
        ? "listing"
        : "unknown";
    const match = line.match(
      /^(?:(?:seller |listing )?rating:?\s*|★\s*)?([0-4](?:\.\d+)?|5(?:\.0+)?)(?:\s*\(([\d,.]+[kKmM]?\+?)\))?$/i,
    );
    if (match && (match[2] || /rating|★/i.test(line)))
      ratings.push({ value: Number(match[1]), scope });
    const n = count(
      match?.[2] ??
        line.match(/^([\d,]+) (?:listing |seller )?reviews?$/i)?.[1] ??
        null,
    );
    if (n !== null) reviews.push({ value: n, scope });
  }
  function metric(items: Metric[]) {
    const value = one(items.map((x) => x.value));
    const scope =
      value === null
        ? null
        : one(items.map((x) => x.scope).filter((s) => s !== "unknown"));
    return { value, scope: scope ?? ("unknown" as const) };
  }
  const rating = metric(ratings),
    review = metric(
      reviews.some((r) => r.scope !== "seller")
        ? reviews.filter((r) => r.scope !== "seller")
        : reviews,
    );
  const price = one(lines.map(parsePrice).filter((p) => p !== null));
  const tags = field(/^gig tags:\s+(.+)$/i)
    ?.split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  return {
    id: path,
    url: page.url,
    title: input.title || null,
    seller: {
      id: path.split("/")[1],
      name: field(/^seller:\s+(.+)$/i),
      reviews: metric(reviews.filter((r) => r.scope === "seller")).value,
      queue: labelledCount("seller orders? in queue"),
      status: one(
        lines.flatMap((line) =>
          /^seller status: online(?: now)?$/i.test(line)
            ? ["Online" as const]
            : /^seller status: offline$/i.test(line)
              ? ["Offline" as const]
              : [],
        ),
      ),
      country: field(/^seller country:\s+(.+)$/i),
      level: field(
        /^(?:seller level:\s*)?(level [12]|top rated(?: seller)?|vetted pro|new seller)$/i,
      ),
    },
    tags: tags?.length && tags.length <= 50 ? [...new Set(tags)] : null,
    queue: labelledCount("orders? in queue"),
    favorites: labelledCount("(?:favou?rites?|saves?|collections?)"),
    startingPrice: price,
    startingUSD: price?.currency === "USD" ? price.amount : null,
    rating: rating.value,
    ratingScope: rating.scope,
    reviews: review.value,
    reviewScope: review.scope,
    position: null,
    packages: null,
  };
}
