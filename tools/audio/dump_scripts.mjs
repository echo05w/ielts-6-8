// Run from web/: writes the listening transcripts (from the app's own sources) to scripts.json.
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";

const src = path.resolve(process.cwd(), "src");
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(spec, ctx, next) {
        if (spec.startsWith("@/")) {
          return next(${JSON.stringify(pathToFileURL(src).href)} + "/" + spec.slice(2) + ".ts", ctx);
        }
        return next(spec, ctx);
      }`),
);
const imp = (p) => import(pathToFileURL(path.join(src, p)).href);
const { ALL_LISTENING_SETS } = await imp("lib/listening-items.ts");
const diag = await imp("lib/diagnostic.ts");

const out = ALL_LISTENING_SETS.map((s) => ({ file: s.audioFile, lines: s.transcript }));
for (const v of Object.values(diag)) {
  const forms = Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : [];
  for (const f of forms) {
    const l = f && f.listening;
    if (l && l.audioFile && !out.some((o) => o.file === l.audioFile)) out.push({ file: l.audioFile, lines: l.transcript });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 2));
console.log(out.map((o) => `${o.file}: ${o.lines.length} lines, speakers ${[...new Set(o.lines.map((x) => x.split(":")[0]))].join("/")}`).join("\n"));
