import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { zipSync, unzipSync } from "fflate";
import assert from "node:assert/strict";
const read = (path) => readFileSync("dist/" + path);
const manifest = JSON.parse(read("manifest.json"));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ["sidePanel", "storage"]);
assert(!manifest.host_permissions && !manifest.content_scripts);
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
  ...Object.values(manifest.icons),
  ...assets,
];
const files = Object.fromEntries(paths.map((path) => [path, read(path)]));
const zip = zipSync(files);
const check = unzipSync(zip);
for (const path of paths)
  assert(files[path].length && files[path].equals(check[path]));
mkdirSync("release", { recursive: true });
const path = "release/gig-intelligence-" + manifest.version + ".zip";
writeFileSync(path, zip);
console.log("Verified", path, paths.length, "files");
