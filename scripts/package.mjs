import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";
const read = (path) => readFileSync("dist/" + path);
const manifest = JSON.parse(read("manifest.json"));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, [
  "sidePanel",
  "activeTab",
  "scripting",
  "storage",
]);
assert.deepEqual(manifest.optional_host_permissions, [
  "https://www.fiverr.com/*",
  "https://fiverr.com/*",
]);
for (const field of [
  "host_permissions",
  "optional_permissions",
  "content_scripts",
  "externally_connectable",
])
  assert(!(field in manifest), field);
assert.equal(
  manifest.version,
  JSON.parse(readFileSync("package.json", "utf8")).version,
);
assert.equal(manifest.background.service_worker, "background.js");
const entry = manifest.side_panel.default_path;
const html = read(entry).toString();
const assets = [...html.matchAll(/(?:src|href)="\.\/(assets\/[\w.-]+)"/g)].map(
  (match) => match[1],
);
assert(
  assets.some((f) => f.endsWith(".js")) &&
    assets.some((f) => f.endsWith(".css")),
);
const paths = [
  "manifest.json",
  entry,
  manifest.background.service_worker,
  "auto.js",
  ...Object.values(manifest.icons),
  ...assets,
];
assert(
  paths.every(
    (path) =>
      /^(?:assets\/)?[a-zA-Z0-9._-]+$/.test(path) && !path.includes(".."),
  ),
);
assert(!/<(?:script|link)[^>]+(?:src|href)=["'](?:https?:|\/\/)/i.test(html));
const files = Object.fromEntries(paths.map((path) => [path, read(path)]));
const zip = zipSync(files);
const check = unzipSync(zip);
for (const path of paths)
  assert(files[path].length && files[path].equals(check[path]));
mkdirSync("release", { recursive: true });
const path = "release/gig-intelligence-" + manifest.version + ".zip";
writeFileSync(path, zip);
console.log("Verified", path, paths.length, "files");
