import { build } from "esbuild";
import { cp, mkdir, readdir, copyFile, rm } from "node:fs/promises";
await mkdir("static", { recursive: true });
await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: "static",
  chunkNames: "chunk-[name]",
  minify: true,
  legalComments: "eof",
  target: "es2022",
});
await copyFile("node_modules/three/LICENSE", "static/three-LICENSE.txt");
for (const font of ["space-grotesk", "inter", "jetbrains-mono"]) {
  await copyFile(
    "node_modules/@fontsource-variable/" +
      font +
      "/files/" +
      font +
      "-latin-wght-normal.woff2",
    "static/" + font + ".woff2",
  );
  await copyFile(
    "node_modules/@fontsource-variable/" + font + "/LICENSE",
    "static/" + font + "-LICENSE.txt",
  );
}
await rm("dist", { recursive: true, force: true });
await mkdir("dist");
for (const entry of await readdir(".")) {
  if (
    [
      "assets",
      "static",
      ".nojekyll",
      "style.css",
      "robots.txt",
      "sitemap.xml",
    ].includes(entry) ||
    entry.endsWith(".html")
  )
    await cp(entry, "dist/" + entry, { recursive: true });
}
