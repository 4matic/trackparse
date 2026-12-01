// Writes project/changelog.md (git-ignored) from the six CHANGELOG.md files release-please keeps
// (js, python, rust, go, c, spec), so the site always shows the releases of the commit it was
// built from. One section per version: an entry that several packages list appears once, with
// the packages that carry it. "Synchronize versions" lines are left out.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const repo = "https://github.com/4matic/trackparse";

// Page order of the packages; `tag` is the release tag of a version.
const PACKAGES = [
  { dir: "js", name: "JavaScript", tag: (v) => `js-v${v}` },
  { dir: "python", name: "Python", tag: (v) => `python-v${v}` },
  { dir: "rust", name: "Rust", tag: (v) => `rust-v${v}` },
  { dir: "go", name: "Go", tag: (v) => `go/v${v}` },
  { dir: "c", name: "C", tag: (v) => `c-v${v}` },
  { dir: "spec", name: "Spec", tag: (v) => `spec-v${v}` },
];
// Sections in page order; any other heading follows in the order it is met.
const SECTIONS = ["Features", "Bug Fixes", "Performance", "Reverts", "Documentation"];
const HIDDEN = new Set(["Miscellaneous"]);

/** @returns {{version: string, date: string, sections: Map<string, string[]>}[]} */
function readChangelog(text) {
  const releases = [];
  let release = null;
  let section = null;
  for (const line of text.split("\n")) {
    const head = /^## \[?(\d+\.\d+\.\d+)\]?(?:\([^)]*\))? \((\d{4}-\d{2}-\d{2})\)/.exec(line);
    if (head) {
      release = { version: head[1], date: head[2], sections: new Map() };
      releases.push(release);
      section = null;
      continue;
    }
    if (!release) continue;
    const sub = /^### (.+)$/.exec(line);
    if (sub) {
      section = sub[1].trim();
      if (!release.sections.has(section)) release.sections.set(section, []);
      continue;
    }
    if (!section) continue;
    const items = release.sections.get(section);
    if (/^\* /.test(line)) items.push(line.slice(2));
    // A wrapped entry: its later lines are indented.
    else if (/^\s+\S/.test(line) && items.length > 0) items[items.length - 1] += ` ${line.trim()}`;
  }
  return releases;
}

const semver = (v) => v.split(".").map(Number);
const newestFirst = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
};

// version -> { date, packages: Set<dir>, sections: Map<section, Map<key, {text, packages: Set<dir>}>> }
const versions = new Map();
for (const pkg of PACKAGES) {
  const text = readFileSync(join(root, pkg.dir, "CHANGELOG.md"), "utf8");
  for (const release of readChangelog(text)) {
    let v = versions.get(release.version);
    if (!v) {
      v = { date: release.date, packages: new Set(), sections: new Map() };
      versions.set(release.version, v);
    }
    if (release.date < v.date) v.date = release.date;
    v.packages.add(pkg.dir);
    for (const [section, items] of release.sections) {
      if (HIDDEN.has(section)) continue;
      if (!v.sections.has(section)) v.sections.set(section, new Map());
      const entries = v.sections.get(section);
      for (const text of items) {
        // The commit hash names an entry; without one, its text does.
        const key = /\/commit\/([0-9a-f]{7,40})\)/.exec(text)?.[1] ?? text;
        if (!entries.has(key)) entries.set(key, { text, packages: new Set() });
        entries.get(key).packages.add(pkg.dir);
      }
    }
  }
}

const names = (set) =>
  PACKAGES.filter((p) => set.has(p.dir))
    .map((p) => p.name)
    .join(", ");

let body = "";
for (const version of [...versions.keys()].sort(newestFirst)) {
  const v = versions.get(version);
  const links = PACKAGES.filter((p) => v.packages.has(p.dir))
    .map((p) => `[${p.name}](${repo}/releases/tag/${encodeURIComponent(p.tag(version))})`)
    .join(" · ");
  body += `## ${version}\n\n${v.date} · release notes and files: ${links}\n\n`;
  const order = [...SECTIONS, ...[...v.sections.keys()].filter((s) => !SECTIONS.includes(s))];
  let wrote = false;
  for (const section of order) {
    const entries = v.sections.get(section);
    if (!entries || entries.size === 0) continue;
    wrote = true;
    body += `### ${section === "Bug Fixes" ? "Bug fixes" : section}\n\n`;
    for (const { text, packages } of entries.values()) body += `- ${text} · ${names(packages)}\n`;
    body += "\n";
  }
  if (!wrote) body += "The same code as the release before, published again with a new version.\n\n";
}

const count = versions.size;
const page = `---
title: Changelog
description: What changed in each trackparse release, for the JavaScript, Python, Rust, Go and C packages and the spec.
tableOfContents:
  maxHeadingLevel: 2
editUrl: false
---

:::note[Generated from the repository]
This page is built from the changelogs that the release automation writes on GitHub
(${PACKAGES.map((p) => `[${p.name}](${repo}/blob/main/${p.dir}/CHANGELOG.md)`).join(", ")}),
copied in when the site is built. All six share one version number. Each entry ends with the
packages whose changelog lists it; the link after a date opens that package's GitHub Release with
its install notes and files.
:::

${body}`;

const out = join(here, "../src/content/docs/project/changelog.md");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(`changelog: ${count} versions -> ${out}`);
