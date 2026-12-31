export function marketplace(raw: string) {
  try {
    const u = new URL(raw);
    if (
      !/^https:\/\/(www\.)?fiverr\.com$/.test(u.origin) ||
      u.username ||
      u.password
    )
      return null;
    const path = u.pathname.replace(/\/$/, "");
    const search = path === "/search/gigs";
    const gig =
      /^\/[a-z0-9_]{2,40}\/[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(path) &&
      !/^\/(users|settings|orders|inbox|dashboard|support|search|categories|account|manage_gigs|billing|seller|buyer|business|login|messages|profile)\//i.test(
        path,
      );
    if (!search && !gig && path) return null;
    const keyword = search ? u.searchParams.get("query")?.trim() || null : null;
    if (keyword && keyword.length > 200) return null;
    return {
      kind: search ? "Search" : gig ? "Gig candidate" : "Marketplace",
      url:
        u.origin +
        path +
        (keyword ? "?query=" + encodeURIComponent(keyword) : ""),
      keyword,
    };
  } catch {
    return null;
  }
}
