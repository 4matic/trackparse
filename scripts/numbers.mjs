#!/usr/bin/env node
/**
 * The numbers the docs publish (fixture counts, test counts, bundle sizes, version types),
 * measured from the repo and compared with scripts/numbers.json, the values the docs were last
 * written with.
 *
 *   node scripts/numbers.mjs            measure, compare, and check that every doc file agrees
 *   node scripts/numbers.mjs --write    replace the old values in the docs and in numbers.json
 *   --no-tests   skip the vitest run and the pytest collection (about 15 s), keep their values
 *   --no-sizes   skip the build and the gzip sizes, keep their values (CI: zlib can differ)
 *
 * Exit code 1 when a measured value differs from numbers.json or a doc file still holds an old
 * form. The skill .claude/skills/update-numbers/SKILL.md says what to do then.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const write = args.has("--write");
const registryPath = join(root, "scripts/numbers.json");

const fmt = (n) => n.toLocaleString("en-US");
const read = (path) => readFileSync(join(root, path), "utf8");
const run = (cmd, argv, cwd) =>
  execFileSync(cmd, argv, { cwd: join(root, cwd), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function fixtures(dir, prefix = "") {
  // generated/summary.json is the generator's report, not a fixture file.
  const lists = readdirSync(join(root, "spec/fixtures", dir))
    .filter((f) => f.endsWith(".json") && f.startsWith(prefix))
    .map((f) => JSON.parse(read(`spec/fixtures/${dir}/${f}`)).cases)
    .filter(Array.isArray);
  return { files: lists.length, cases: lists.reduce((n, c) => n + c.length, 0) };
}

let built = false;
function gz(file) {
  if (!built) {
    run("pnpm", ["--filter", "trackparse", "build"], ".");
    built = true;
  }
  return gzipSync(readFileSync(join(root, "js/dist", file))).length;
}

function vitestCount() {
  const dir = mkdtempSync(join(tmpdir(), "trackparse-numbers-"));
  const out = join(dir, "vitest.json");
  try {
    run("pnpm", ["exec", "vitest", "run", "--reporter=json", `--outputFile=${out}`], "js");
    const report = JSON.parse(readFileSync(out, "utf8"));
    if (!report.success) throw new Error("the vitest run failed: fix the tests first");
    return report.numTotalTests;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function pytestCount() {
  const out = run("uv", ["run", "pytest", "--collect-only", "-q"], "python");
  let total = 0;
  for (const m of out.matchAll(/^tests\/\S+: (\d+)$/gm)) total += Number(m[1]);
  if (total === 0) throw new Error("pytest collected nothing");
  return total;
}

// Each metric: how to measure it, and every way the docs write it. `--write` replaces form i of
// the old value with form i of the new one, so a new way of writing a number needs a form here.
const METRICS = [
  {
    key: "fixtures.total",
    measure: () => fixtures("handwritten").cases + fixtures("generated").cases,
    // The second form is the README badge.
    forms: (n) => [fmt(n), `fixtures-${fmt(n).replace(",", "%2C")}%20passing`],
  },
  {
    key: "fixtures.tracklist",
    measure: () => fixtures("handwritten", "tracklist").cases + fixtures("generated", "tracklist").cases,
    forms: (n) => [`**${fmt(n)}** of them on tracklists`],
  },
  {
    key: "fixtures.tracklistHandwritten",
    measure: () => fixtures("handwritten", "tracklist").cases,
    forms: (n) => [`${fmt(n)} handwritten, `],
  },
  {
    key: "fixtures.tracklistGenerated",
    measure: () => fixtures("generated", "tracklist").cases,
    forms: (n) => [`, ${fmt(n)} generated.`],
  },
  {
    key: "fixtures.handwritten",
    measure: () => fixtures("handwritten").cases,
    forms: (n) => [fmt(n), `handwritten-${n}-cases`],
  },
  {
    key: "fixtures.generated",
    measure: () => fixtures("generated").cases,
    forms: (n) => [fmt(n), `generated-${n}-cases`],
  },
  {
    key: "fixtures.handwrittenFiles",
    measure: () => fixtures("handwritten").files,
    forms: (n) => [`cases in ${n} files`],
  },
  {
    key: "versionTypes",
    measure: () =>
      JSON.parse(read("spec/schema/parsed-track.schema.json")).$defs.version.properties.type.enum
        .length,
    forms: (n) => [`**${n}** version types`, `${n} version types`, `the-${n}-types`, `${n} types`, `n: "${n}"`],
  },
  {
    key: "tests.vitest",
    group: "tests",
    measure: vitestCount,
    forms: (n) => [fmt(n)],
  },
  {
    key: "tests.pytest",
    group: "tests",
    measure: pytestCount,
    forms: (n) => [fmt(n)],
  },
  {
    // gzip(dist/index.js) + its shared chunk would count the core twice: the docs give index.cjs,
    // the whole core in one file.
    key: "size.coreGzipBytes",
    group: "sizes",
    measure: () => gz("index.cjs"),
    forms: (n) => [`${fmt(n)} B`, `about ${Math.round(n / 1000)} kB`],
  },
  {
    key: "size.tracklistGzipBytes",
    group: "sizes",
    measure: () => gz("tracklist.js"),
    forms: (n) => [`${fmt(n)} B`, `about ${(n / 1024).toFixed(1)} KiB`],
  },
];

// Files that publish numbers. History (changelogs, release notes) and fixtures keep theirs.
const docs = run("git", ["ls-files", "*.md", "*.mdx", "*.astro", "c/include/*.h", "c/src/*.c", "c/src/internal.h", "go/types.go"], ".")
  .split("\n")
  .filter(
    (f) =>
      f &&
      !f.endsWith("CHANGELOG.md") &&
      !f.startsWith(".github/release-notes/") &&
      !f.startsWith("spec/proposals/") &&
      !f.startsWith("spec/fixtures/handwritten/") &&
      !f.startsWith("spec/fixtures/generated/") &&
      !f.startsWith(".claude/") &&
      !f.includes("_gen."),
  );

const registry = JSON.parse(readFileSync(registryPath, "utf8"));
const skipped = (m) => (m.group === "tests" && args.has("--no-tests")) || (m.group === "sizes" && args.has("--no-sizes"));

const now = {};
const changed = [];
for (const m of METRICS) {
  now[m.key] = skipped(m) ? registry[m.key] : m.measure();
  const mark = skipped(m) ? " (not measured)" : "";
  if (now[m.key] === registry[m.key]) console.log(`ok       ${m.key} = ${fmt(now[m.key])}${mark}`);
  else {
    console.log(`CHANGED  ${m.key}: ${fmt(registry[m.key])} -> ${fmt(now[m.key])}`);
    changed.push(m);
  }
}

// The replacements: old form -> new form. Two metrics that wrote the same old text and now
// differ cannot be told apart in a file, so that needs a person.
const swaps = new Map();
let ambiguous = false;
for (const m of changed) {
  const [oldForms, newForms] = [m.forms(registry[m.key]), m.forms(now[m.key])];
  oldForms.forEach((from, i) => {
    if (from === newForms[i]) return;
    if (swaps.has(from) && swaps.get(from) !== newForms[i]) ambiguous = true;
    swaps.set(from, newForms[i]);
  });
}
for (const m of METRICS) {
  if (changed.includes(m)) continue;
  for (const form of m.forms(now[m.key])) {
    if (swaps.has(form)) {
      console.log(`AMBIGUOUS  "${form}" is also the unchanged ${m.key}: edit those places by hand`);
      ambiguous = true;
    }
  }
}

// Longest first, in one pass, so "1,280" inside a longer form is not replaced twice.
const order = [...swaps.keys()].sort((a, b) => b.length - a.length);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A number form must not be part of a longer number ("1,280" inside "11,280" or "1,280,000").
const pattern = order.length
  ? new RegExp(order.map((s) => (/^\d/.test(s) ? "(?<![\\d,])" : "") + escape(s) + (/\d$/.test(s) ? "(?![\\d,]*\\d)" : "")).join("|"), "g")
  : null;

let stale = 0;
if (pattern) {
  for (const file of docs) {
    const text = read(file);
    const hits = text.match(pattern);
    if (!hits) continue;
    stale += hits.length;
    if (write && !ambiguous) writeFileSync(join(root, file), text.replace(pattern, (m) => swaps.get(m)));
    console.log(`  ${write && !ambiguous ? "updated" : "stale  "} ${file}: ${[...new Set(hits)].join(", ")}`);
  }
}

// Every form should be written somewhere: a form no file holds is a doc that was reworded.
const all = docs.map((f) => read(f)).join("\n");
for (const m of METRICS) {
  if (changed.includes(m) && !(write && !ambiguous)) continue;
  for (const form of m.forms(now[m.key])) {
    if (!all.includes(form) && !(write && swaps.has(form))) console.log(`note     no doc file writes ${m.key} as "${form}"`);
  }
}

if (ambiguous) {
  console.log("\nNothing written: resolve the ambiguous forms by hand, then update scripts/numbers.json.");
  process.exit(1);
}
if (write) {
  writeFileSync(registryPath, `${JSON.stringify(now, null, 2)}\n`);
  console.log(changed.length ? `\nWrote ${stale} replacement(s) and scripts/numbers.json. Review the diff.` : "\nNothing to write.");
  process.exit(0);
}
if (changed.length) {
  console.log("\nThe docs are behind: run `node scripts/numbers.mjs --write`, then follow .claude/skills/update-numbers/SKILL.md.");
  process.exit(1);
}
console.log("\nThe docs agree with the repo.");
