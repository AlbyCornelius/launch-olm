import { cp, mkdir, copyFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const fromDocs = (...parts) => path.join(root, "docs", ...parts);
const toDist = (...parts) => path.join(dist, ...parts);

await mkdir(dist, { recursive: true });

await rm(toDist("assets"), { recursive: true, force: true });
await rm(toDist("modules"), { recursive: true, force: true });
await rm(toDist(".well-known"), { recursive: true, force: true });

if (existsSync(fromDocs("assets"))) {
  await cp(fromDocs("assets"), toDist("assets"), {
    recursive: true,
    force: true,
    filter: (src) => !src.endsWith(".jsx"),
  });
}

if (existsSync(fromDocs("modules", "olm-location-globe"))) {
  await cp(
    fromDocs("modules", "olm-location-globe"),
    toDist("modules", "olm-location-globe"),
    { recursive: true, force: true },
  );
}

if (existsSync(fromDocs(".well-known"))) {
  await cp(fromDocs(".well-known"), toDist(".well-known"), { recursive: true, force: true });
}

for (const file of ["robots.txt"]) {
  const src = fromDocs(file);
  if (existsSync(src)) {
    await copyFile(src, toDist(file));
  }
}
