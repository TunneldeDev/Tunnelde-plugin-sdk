import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ui = new URL("./ui/built/", import.meta.url);
const entryUrl = new URL("index.mjs", ui);
let entry = await readFile(entryUrl, "utf8");
function replaceExactlyOnce(pattern, replacement, label) {
  const matches = entry.match(pattern) ?? [];
  if (matches.length !== 1) throw new Error(`Expected one ${label} class in the generated bundle.`);
  entry = entry.replace(pattern, replacement);
}
// Shoelace's bundled lit-html carries raw control whitespace inside template
// strings; spell it as escapes so generated source has no trailing whitespace.
replaceExactlyOnce(/ = `\[ \t\n\\f\\r\]`/, " = `[\\x20\\t\\n\\f\\r]`", "lit-html whitespace");
replaceExactlyOnce(/\[\^ \t\n\\f\\r/, "[^\\x20\\t\\n\\f\\r", "lit-html attribute whitespace");
await writeFile(entryUrl, entry);
if (/from\s*["']react(?:\/[^"']*)?["']/.test(entry)) {
  throw new Error("The example must use the host React instance, not a bare React import.");
}
const manifest = JSON.parse(await readFile(new URL("./tunnelde-plugin.json", import.meta.url), "utf8"));
if (manifest.frontend?.entry !== "ui/built/index.mjs" || !manifest.views?.some((view) => view.id === "main" && view.styles?.includes("built/index.css"))) {
  throw new Error("The install manifest must reference the generated entry and its isolated stylesheet.");
}
const supported = new Set(["mjs", "js", "css", "json", "png", "jpg", "jpeg", "gif", "webp", "svg", "woff2"]);
async function measure(directory) {
  let total = 0;
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (item.isDirectory()) total += await measure(path);
    else {
      const extension = item.name.split(".").at(-1);
      if (!supported.has(extension)) throw new Error(`Unsupported frontend asset: ${path}`);
      total += (await stat(path)).size;
    }
  }
  return total;
}
const bytes = await measure(fileURLToPath(new URL("./ui/built/", import.meta.url)));
console.log(`Trusted UI bundle: ${(bytes / 1024 / 1024).toFixed(2)} MiB (all UI assets)`);
if (bytes > 32 * 1024 * 1024) throw new Error("Bundle exceeds the 32 MiB frontend package limit.");
