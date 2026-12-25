import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { cp, readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
await cp("public", "dist", { recursive: true });
await cp(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  "dist/font.woff2",
);
await cp(
  "node_modules/@fontsource-variable/dm-sans/LICENSE",
  "dist/FONT-LICENSE.txt",
);
await cp("LICENSE", "dist/LICENSE.txt");
await cp("THIRD_PARTY_NOTICES.md", "dist/THIRD_PARTY_NOTICES.md");
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  sourcemap: true,
  outfile: "dist/app.js",
  banner: {
    js: "/*! Carrier Tycoon | SPDX-License-Identifier: LicenseRef-MITNC-1.0 */",
  },
});
execFileSync("tar", [
  "-czf",
  "dist/source.tar.gz",
  ".github",
  "releases",
  ".gitignore",
  "public",
  "src",
  "tests",
  "tools",
  "build.mjs",
  "serve.mjs",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "README.md",
  "LICENSE",
  "FONT-LICENSE.txt",
  "CONTRIBUTING.md",
  "THIRD_PARTY_NOTICES.md",
]);
const files = (await readdir("dist")).filter(
  (f) => !["sw.js", "app.js.map", "source.tar.gz"].includes(f),
);
const hash = createHash("sha256");
const sw = await readFile("tools/sw.js", "utf8");
for (const f of files) hash.update(await readFile("dist/" + f));
await writeFile(
  "dist/sw.js",
  sw
    .replace("BUILD_ID", hash.update(sw).digest("hex").slice(0, 12))
    .replace("ASSET_LIST", JSON.stringify(["./", ...files])),
);
// A self-contained offline copy is useful on desktops without a local server.
const read = (f) => readFile("dist/" + f, "utf8");
const uri = async (file, type) =>
  "data:" +
  type +
  ";base64," +
  (await readFile("dist/" + file)).toString("base64");
const logo = await uri("icon.svg", "image/svg+xml");
const styles = (await read("style.css"))
  .replace("font.woff2", await uri("font.woff2", "font/woff2"))
  .replace("skyline.svg", await uri("skyline.svg", "image/svg+xml"));
const code = (await read("app.js")).replaceAll("./icon.svg", logo);
const page = (await read("index.html"))
  .replace("./icon.svg", logo)
  .replace(
    '<link rel="manifest" href="./manifest.webmanifest" />',
    '<meta id="portable">',
  )
  .replace(
    '<link rel="stylesheet" href="./style.css" />',
    () => "<style>" + styles + "</style>",
  )
  .replace('<script defer src="./app.js"></script>', "")
  .replace("</body>", () => "<script>" + code + "</script></body>");
await writeFile(
  "Carrier-Tycoon.html",
  page +
    "\n<!--\n" +
    (await read("THIRD_PARTY_NOTICES.md")) +
    "\n" +
    (await read("FONT-LICENSE.txt")) +
    "\n" +
    (await read("LICENSE.txt")) +
    "\n-->",
);
