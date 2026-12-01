---
name: update-numbers
description: Re-measure the numbers trackparse publishes (fixture counts, vitest and pytest counts, gzip sizes, version types, the pinned C release URLs) and bring every README, site page and AGENTS.md in line. Use after adding or removing fixtures, tests, version types or generator scenarios, after a change that moves the bundle size, after a release, or when `node scripts/numbers.mjs` or the "Published numbers" CI step fails.
---

# Update the published numbers

The same numbers are written in about 25 files. `scripts/numbers.mjs` measures them, and
`scripts/numbers.json` holds the values the docs were last written with. Never edit a count by
hand in one file: measure, let the script replace, then do the few things it cannot.

## 1. Measure

From the repo root:

```sh
node scripts/numbers.mjs
```

It builds `js/dist`, runs vitest (about 15 s), collects pytest, counts the fixtures and prints
`ok` or `CHANGED old -> new` per number, then the files that still hold an old value. Run it
alone: a busy machine can fail a timing test in the vitest run, and then there is no count.
`--no-tests` and `--no-sizes` keep the stored values for those two groups (CI uses both).

| Key | What is measured |
|---|---|
| `fixtures.total`, `.handwritten`, `.generated` | cases in `spec/fixtures/handwritten/*.json` and `generated/*.json` |
| `fixtures.tracklist`, `.tracklistHandwritten`, `.tracklistGenerated` | cases in the `tracklist*.json` files of both folders (the root README's "of them on tracklists" row) |
| `fixtures.handwrittenFiles` | fixture files in `handwritten/` |
| `versionTypes` | the `type` enum of a version in `spec/schema/parsed-track.schema.json` |
| `tests.vitest` | tests in a full `vitest run` in `js/` |
| `tests.pytest` | tests `pytest --collect-only` finds in `python/` |
| `size.coreGzipBytes` | gzip of `js/dist/index.cjs`, written "about N kB" (1 kB = 1,000 B) |
| `size.tracklistGzipBytes` | gzip of `js/dist/tracklist.js`, written "about N KiB" (1 KiB = 1,024 B); the budget is 9 KiB |

## 2. Replace

```sh
node scripts/numbers.mjs --write
git diff --stat
```

This rewrites every form of each changed number (`13,565`, the anchors `#handwritten-1280-cases`
and `#generated-12285-cases`, `27 version types`, `about 19 kB`, ...) in the tracked `.md`,
`.mdx` and `.astro` files and a few source comments, and updates `scripts/numbers.json`.
Changelogs, release notes and fixtures are history and stay as they are. Read the diff: every
changed line should be the number you meant.

If it prints `AMBIGUOUS`, two numbers were written with the same text and only one changed.
Nothing is written. Edit those places by hand, set the new values in `scripts/numbers.json`, and
run the check again.

A `note  no doc file writes X as "..."` line means a page was reworded so the script no longer
recognizes the number there. Find the new wording and add it to that metric's `forms` in
`scripts/numbers.mjs`.

## 3. What the script does not know

Check these by hand when the matching thing changed:

- **Per-topic tables.** The handwritten and generated tables in `README.md` ("How it's tested")
  and `site/src/content/docs/project/testing.md` list cases per topic and per scenario. Their rows
  must add up to the new totals. `spec/fixtures/generated/summary.json` has the generated counts
  per scenario; count handwritten files with
  `node -e 'for (const f of require("fs").readdirSync("spec/fixtures/handwritten")) console.log(JSON.parse(require("fs").readFileSync("spec/fixtures/handwritten/"+f)).cases.length, f)'`.
- **Headings with a count.** `## Handwritten: 1,280 cases` and `## Generated: 12,285 cases` in
  `testing.md` make the anchors that `README.md`, `spec/fixtures/README.md` and
  `spec/generator/README.md` link. The script renames heading and links together; build the site
  and check that the anchors exist in `site/dist/project/testing/index.html`.
- **The generated fixtures' size** ("about 8.1 MB" in `spec/generator/README.md`):
  `du -sb spec/fixtures/generated`.
- **Exact-case and other small counts** in `testing.md` (for example "65 exact cases").
- **Timings and ceilings** (the "What the docs may and may not claim" table in `AGENTS.md`):
  only after a benchmark run on a quiet machine, with the machine and the command named.
- **CI matrices** (Node, Python, Rust, Go versions, the C jobs): when a workflow matrix changes,
  grep the old version in `README.md`, `AGENTS.md`, `project/testing.md` and `project/ports.mdx`.
- **`AGENTS.md`.** The script updates the numbers in it, but the sentence around them ("Numbers
  that appear in many files") should still be true.

## 4. After a release

Version numbers are bumped by release-please, never by hand. Two things follow a release:

- **The C download URLs are pinned by hand.** Point the `URL` lines in `README.md`,
  `c/README.md` and `site/src/content/docs/start/getting-started.mdx` (also the `URL_HASH` comment
  and the amalgamation file name there) at the new `c-vX.Y.Z` files, once both answer 200:
  `curl -sIL -o /dev/null -w '%{http_code}\n' https://github.com/4matic/trackparse/releases/download/c-vX.Y.Z/trackparse-c-X.Y.Z.tar.gz`.
  `git grep -n 'releases/download/c-v'` lists them. This commit touches `c/README.md`, so it opens
  the next release PR; that PR can wait for the next real change.
- **After a minor release, the examples that name a minor version.** `find_package(trackparse
  0.8 CONFIG REQUIRED)` and the soname `libtrackparse.so.0.8` in `c/README.md` (the CMake package
  is `SameMinorVersion` while 0.x, so an old minor there rejects the installed library), and the
  pin examples `~0.8.0` in `js/README.md`, `~=0.8.0` in `python/README.md` and `"0.8"` in
  `rust/README.md`.
- **The changelog page needs nothing.** `site/scripts/sync-changelog.mjs` builds
  `project/changelog` from the six `CHANGELOG.md` files, and the site is rebuilt when one changes.
  Check the registries by API, not by badge (`AGENTS.md`, "Versioning and release").

## 5. Verify and commit

```sh
node scripts/numbers.mjs          # every line "ok", ends with "The docs agree with the repo."
pnpm docs:build                   # fails on a broken page
```

Commit with a conventional message. A count that changed because fixtures or tests were added
belongs in the same PR as that change. A numbers-only commit is `docs:`; remember that a `docs:`
commit touching a package README (`js/`, `python/`, `rust/`, `go/`, `c/`) or `spec/` opens a
release PR. Agents never merge it.
