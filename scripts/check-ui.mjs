#!/usr/bin/env node
// UI consistency check (npm run lint:ui). Enforces the rules in docs/ui-rules.md that a machine can check:
//   colors only through design tokens, square corners, fonts only through --f-* tokens, no unknown tokens.
// Skip one line with a comment containing `ui-check-ignore` on it, or `ui-check-ignore-next` on the line above,
// and say why in that comment. No dependencies: plain Node 18+.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const SRC = join(ROOT, "src");
// Files allowed to hold colour literals: the VIMMA tokens and the Đại hội X theme (docs/design-tokens.md).
const TOKEN_FILES = ["tokens.css", "tokens-dai-hoi.css"].map((f) => join(SRC, "styles", f));
// Mock backend data (club colours etc.) is data, not UI.
const SKIP_DIRS = [join(SRC, "mocks")];

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return SKIP_DIRS.includes(p) ? [] : walk(p);
    return [p];
  });

const files = walk(SRC);
const code = files.filter((f) => /\.(tsx?|jsx?)$/.test(f));
const css = files.filter((f) => f.endsWith(".css"));

// Every custom property defined anywhere in our CSS, plus the ones next/font injects.
const defined = new Set(["--font-barlow", "--font-barlow-condensed"]);
for (const f of css) for (const m of readFileSync(f, "utf8").matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);

const COLOR = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\b(?:rgba?|hsla?)\(/;
const problems = [];

function check(file, rules) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes("ui-check-ignore") || (i > 0 && lines[i - 1].includes("ui-check-ignore-next"))) return;
    for (const [id, test, msg] of rules) if (test(line)) problems.push(`${relative(ROOT, file).split(sep).join("/")}:${i + 1}  [${id}] ${msg}\n    ${line.trim().slice(0, 140)}`);
  });
}

const unknownTokens = (line) => [...line.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((t) => !defined.has(t));

const tokenRule = ["T1", (l) => unknownTokens(l).length > 0, "unknown design token — add it to src/styles/tokens.css or fix the name"];

for (const f of code)
  check(f, [
    // `href="#…"` anchors are not colours.
    ["C1", (l) => COLOR.test(l.replace(/href="#[^"]*"/g, "")), "colour literal — use var(--token) (docs/design-tokens.md)"],
    ["R1", (l) => /\bborderRadius\b/.test(l), "borderRadius — the VIMMA design has square corners"],
    ["F1", (l) => /fontFamily\s*[=:]\s*["'`](?!var\(--f-)/.test(l), "font literal — use var(--f-display) / var(--f-body) / var(--f-mono)"],
    tokenRule,
  ]);

for (const f of css) {
  if (TOKEN_FILES.includes(f)) continue;
  check(f, [
    ["C2", (l) => /#[0-9a-fA-F]{3,8}\b/.test(l.replace(/url\([^)]*\)/g, "")), "hex colour outside the token files — add a token"],
    ["R2", (l) => [...l.matchAll(/border-radius:\s*([^;!}]+)/g)].some((m) => !/^(0|50%)$/.test(m[1].trim()) && !l.includes(".switch")), "border-radius other than 0 / 50% (circles)"],
    ["F2", (l) => [...l.matchAll(/font-family:\s*([^;!}]+)/g)].some((m) => !/^(var\(--f-|inherit)/.test(m[1].trim())), "font-family literal — use a --f-* token"],
    tokenRule,
  ]);
}

// X1 · a modifier class (`.x` in `.a.x`) must not also be a component class used on its own: `.modal.md` broke every
// medium dialog once `.md` became a grid, `.bout.main` picked up the shell's `.main`. Name modifiers so they cannot
// collide (`is-…`, or the component prefix). Existing safe pairs are listed; do not add to this list lightly.
const MODIFIER_OK = new Set(["r", "b", "done", "side", "dark", "sm", "lg", "tbd", "empty", "go", "stack", "s", "top"]);
{
  const roots = new Map();
  const mods = new Map();
  for (const f of css) {
    if (TOKEN_FILES.includes(f)) continue;
    const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/:not\([^()]*\)/g, "").replace(/:(?:is|where|has)\(([^()]*)\)/g, " $1 ");
    for (const m of text.matchAll(/([^{}@]+)\{/g))
      for (const sel of m[1].split(","))
        for (const comp of sel.trim().split(/[\s>+~]+/)) {
          if (!comp.startsWith(".")) continue; // tag-qualified (span.l, tr.clk) is not a modifier
          const cls = [...comp.matchAll(/\.([\w-]+)/g)].map((x) => x[1]);
          if (!roots.has(cls[0])) roots.set(cls[0], comp);
          for (const c of cls.slice(1)) if (!mods.has(c)) mods.set(c, comp);
        }
  }
  for (const [c, comp] of mods)
    if (roots.has(c) && !MODIFIER_OK.has(c)) problems.push(`src/styles  [X1] modifier ".${c}" in "${comp}" is also a component class ("${roots.get(c)}") — rename the modifier (e.g. is-${c})`);
}

if (problems.length) {
  console.error(`UI check: ${problems.length} problem(s)\n\n${problems.join("\n")}\n\nRules: docs/ui-rules.md · tokens: docs/design-tokens.md`);
  process.exit(1);
}
console.log(`UI check: OK (${code.length} code files, ${css.length} CSS files, ${defined.size} tokens)`);
