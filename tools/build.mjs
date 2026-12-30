// Builds dist/index.html: ONE self-contained file (css, js, sprites and voices
// embedded). No dependencies. Usage: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = f => readFileSync(join(root, f), "utf8");
const MIME = { png: "image/png", wav: "audio/wav" };
const embed = code =>
  code.replace(
    /(["'])(assets\/[\w./-]+\.(png|wav))\1/g,
    (_, q, file, ext) =>
      `${q}data:${MIME[ext]};base64,${readFileSync(join(root, file)).toString("base64")}${q}`
  );

let html = read("index.html");
html = html.replace(
  /<link rel="stylesheet" href="([^"]+)">/g,
  (_, f) => `<style>\n${read(f)}</style>`
);
html = html.replace(
  /<script src="([^"]+)"><\/script>/g,
  (_, f) => `<script>\n${embed(read(f)).replace(/<\/script>/g, "<\\/script>")}</script>`
);
if (/(src|href)="(js|css)\//.test(html)) throw new Error("something was left out of the bundle");

html += `\n<!--\n${read("LICENSE")}\nKAPLAY Crew assets: CC0 1.0 https://github.com/kaplayjs/crew\n-->\n`;

mkdirSync(join(root, "dist"), { recursive: true });
writeFileSync(join(root, "dist/index.html"), html);
console.log(`dist/index.html  ${Math.round(html.length / 1024)} KB`);
