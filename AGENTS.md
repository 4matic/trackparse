# AGENTS.md

Guide for AI agents and human contributors working on trackparse. `CLAUDE.md` is a symlink to this
file. Read it before changing behaviour.

trackparse is a spec-driven parser for music track strings. The spec and its fixtures define
behaviour; each language port implements them. The JS package is the reference port.

## Repo map

```
spec/
  SPEC.md                 the contract: rules R0–R13 with stable IDs, invariants, glossary
  VERSION                 spec version (MAJOR.MINOR.PATCH); ports share MAJOR.MINOR
  data/*.json             every word list (feat markers, joiners, version keywords, junk, genres...)
  schema/*.json           JSON Schemas: parsed-track, tracklist, options, fixture-file
  fixtures/README.md      fixture format and matching semantics
  fixtures/handwritten/   curated cases by topic (edit by hand)
  fixtures/generated/     combinatorial cases (NEVER edit by hand)
  generator/              @trackparse/fixture-gen: writes fixtures/generated
                          (src/tracklist.ts + scenarios/tracklist.ts, tracklist-emphasis.ts:
                          multi-line tracklist cases)
  proposals/tracklist.md  the platform proposal behind R13 (historical; SPEC.md wins)
  corpus/                 git-ignored: private real-world corpora (platform data, never commit)
js/                       npm package `trackparse`, reference implementation
  src/index.ts            public API exports
  src/tracklist/          the `trackparse/tracklist` subpath entry (R13):
    index.ts              exports parseTracklist, applyEdits and the tracklist types
    types.ts              public tracklist types (mirror tracklist.schema.json)
    options.ts            R13.10     split.ts     R13.1 lines + eol    times.ts  R13.2, R13.9.2
    emphasis.ts           R13.12 Markdown emphasis markers (pairing) and runs next to the time
    kinds.ts              R13.3, R13.4.2 candidate lines           positions.ts  R13.5
    warnings.ts           R13.7 + out-of-order suggestion search   parse.ts  R13.1–R13.8
    edits.ts              R13.9 applyEdits
  src/types.ts            public types (mirror the schemas)
  src/parser.ts           pipeline R1 → R2 → R4 → R3/R6 → R7 → R8 → R9, plus parseArtists (R10)
                          and the internal ListParser (probe + parse with list context) for R13
  src/normalize.ts        R1          src/mode.ts        R2
  src/scanner.ts          R3          src/prefix.ts      R4
  src/classify.ts         R5          src/separator.ts   R6
  src/artists.ts          R7          src/credits.ts     R7.3–R7.5 credit-list splitting
  src/title.ts            R8          src/assemble.ts    R9
  src/format.ts           R11, allArtists
  src/words.ts            R0 word keys, dedup keys, whitespace set
  src/digits.ts           ASCII digit runs shared by R4.1 and the R13.2 time scanner
  src/tables.ts           vocabulary tables built from data + options.keywords (R12)
  src/context.ts          per-call context: resolved options, tables, warnings
  src/data.generated.ts   GENERATED from spec/data + spec/VERSION (never edit)
  scripts/gen-data.ts     codegen for data.generated.ts
  scripts/conformance.ts  pass-rate report per file and per rule
  scripts/compat.mjs      every fixture against dist/ (ESM + CJS) with plain Node 18+
  scripts/size-check.mjs  size budget: the tracklist entry may add at most 9 KiB gzip
  test/runner.ts          loads and runs shared fixtures
  test/match.ts           partial/exact matcher (spec/fixtures/README.md)
  test/fixtures.test.ts   every fixture + schema validation + xfail/skip handling
  test/properties.test.ts SPEC invariants with fast-check
  test/api.test.ts        API surface
  test/match.test.ts      matcher unit tests
  test/tracklist.*.test.ts  tracklist API tests and R13.11 invariants (fast-check)
  test/skip.json          port-specific known failures (only ever shrinks)
python/                   PyPI package `trackparse` (Python 3.9+, zero deps, uv project)
  src/trackparse/         one module per js/src file, same rule IDs in comments:
    __init__.py           public API (`__all__`: parse, parse_artists, format_track, normalize,
                          all_artists, create_parser, Parser, SPEC_VERSION, __version__, types)
    types.py, options.py  frozen dataclasses + Literal aliases; option TypedDicts (snake_case)
    _parser.py            pipeline + Parser          _normalize.py  R1     _mode.py      R2
    _scanner.py           R3     _prefix.py    R4     _classify.py   R5     _separator.py R6
    _artists.py           R7     _credits.py   R7.3–R7.5             _title.py      R8
    _assemble.py          R9     _format.py    R11, all_artists      _words.py      R0
    _digits.py            digit runs (js/src/digits.ts)
    tracklist.py          public `trackparse.tracklist` (parse_tracklist, apply_edits, types)
    _tracklist_*.py       one per js/src/tracklist file: _types, _options, _split, _times,
                          _kinds, _positions, _warnings, _parse, _edits, _emphasis
    _tables.py            R12    _context.py   per-call context
    _data.py              GENERATED from spec/data + spec/VERSION (never edit)
  scripts/gen_data.py     codegen for _data.py (--check for CI)
  scripts/conformance.py  pass-rate report per file and per rule
  tests/                  runner.py, match.py, test_fixtures.py, test_properties.py (Hypothesis),
                          test_api.py, test_match.py, test_tracklist_api.py,
                          test_tracklist_properties.py, skip.json (only ever shrinks)
rust/                     crates.io package `trackparse` (Rust 1.74+, one dependency, no unsafe;
                          a release-please component, on crates.io since 0.4.0)
  src/lib.rs              public API: parse, parse_with, parse_artists(_with), format_track(_with),
                          normalize, all_artists, Parser, SPEC_VERSION; re-exports every type and
                          option at the crate root (`types` and `options` are private modules)
  src/types.rs            public structs and enums (mirror the schemas): to_json(), and
                          as_str() / from_name() / ALL / Display / FromStr on the enums
  src/options.rs          ParseOptions, FormatOptions, KeywordOptions (#[non_exhaustive], chained
                          setters from ::new()) + resolved forms
  src/*.rs                one module per js/src file, same rule IDs in comments: parser, normalize,
                          mode, scanner, prefix, classify, separator, artists, credits, title,
                          assemble, format, words, digits, tables, context
  src/tracklist/          public `trackparse::tracklist` (parse_tracklist(_with), apply_edits(_with)),
                          one module per js/src/tracklist file (mod.rs is index.ts)
  src/json.rs             hand-written JSON value, parser and writer with JS number formatting
  src/wire.rs             the JSON door (doc-hidden): every function with loose JSON arguments,
                          for the fixtures and the cross-port diff
  src/serde_support.rs    serde impls behind the `serde` feature
  src/data.rs             GENERATED from spec/data + spec/VERSION (never edit)
  src/unicode_tables.rs   GENERATED: categories L and Lu, the lowercase mapping (never edit)
  src/value.rs            the static value type data.rs is written in
  scripts/gen_data.mjs    codegen for data.rs and unicode_tables.rs (--check for CI)
  scripts/dump_primitives.mjs  expected R0 primitive values from JS, into tests/data/
  examples/dump.rs        Rust side of compare-ports (JSONL in, JSON out, through wire)
  tests/                  fixtures.rs (every shared fixture + the conformance report), api.rs,
                          properties.rs (SPEC invariants), tracklist_api.rs,
                          tracklist_properties.rs (R13.11 invariants), serde.rs,
                          data/primitives.json (from dump_primitives.mjs), skip.json (only ever shrinks)
go/                       Go module `github.com/4matic/trackparse/go`, package `trackparse` (Go 1.22+,
                          no dependencies, no unsafe or cgo; a release-please component, tagged
                          go/vX.Y.Z, served by the Go module proxy)
  trackparse.go           public API: Parse, ParseWith, ParseArtists(With), Format(With), Normalize,
                          AllArtists, Parser/NewParser, ParseTracklist(With), ApplyEdits(With);
                          invalid UTF-8 is sanitized here (WHATWG maximal subparts to U+FFFD)
  doc.go                  package overview shown on pkg.go.dev
  LICENSE                 a copy of the root MIT license: the module zip holds only go/, and
                          pkg.go.dev hides the docs of a module without a license it can detect
  types.go                public structs and typed-string enums (mirror the schemas); nullable
                          fields are pointers
  options.go              ParseOptions, FormatOptions, Keywords, TracklistOptions (zero value = the
                          defaults; FeatMarker and AudioSeconds are pointers), Ptr, the Edit
                          constructors, and the resolved forms
  json.go                 MarshalJSON / UnmarshalJSON with JSON.stringify's bytes, and the JSON reader
  *.go                    one file per js/src file, same rule IDs in comments: parser, normalize,
                          mode, scanner, prefix, classify, separator, artists, credits, title,
                          assemble, format, words, digits, tables, context
  tl_*.go                 one file per js/src/tracklist file: tl_split, tl_times, tl_emphasis,
                          tl_kinds, tl_positions, tl_warnings, tl_parse, tl_edits, tl_options
  unicode.go              L and Lu (R0.6), JS toLowerCase (R0.4), NFC/NFD (R1) over the generated tables
  wire.go                 the JSON door: every function with loose JSON arguments (fixtures and
                          fuzzers call it in tests), not public API
  wire_hook.go            //go:build trackparse_wire: the only init(), it fills in internal/wire for
                          internal/cmd/dump; without the tag no user binary links the JSON door
  data_gen.go             GENERATED from spec/data + spec/VERSION (never edit); SpecVersion carries
                          the x-release-please-version marker
  unicode_gen.go          GENERATED from Node: L, Lu, the lowercase map, combining class ranks,
                          composition and decomposition tables (never edit)
  scripts/gen_data.mjs    codegen for data_gen.go (--check for CI)
  scripts/gen_unicode.mjs codegen for unicode_gen.go and the committed sample testdata/unicode/
                          (under 300 KB, it ships in the module zip; --check for CI)
  scripts/dump_artist_cases.mjs  JS values for the artist-side unit tests, into
                          testdata/artist_cases.json (git-ignored, written on demand)
  internal/cmd/dump/      Go side of compare-ports (JSONL in, JSON out, through internal/wire);
                          go run -tags trackparse_wire ./internal/cmd/dump
  internal/wire/          the JSON door's package
  *_test.go               fixtures_test.go (every shared fixture + the conformance report; skipped
                          when ../spec is absent, as in the module zip), match_test.go, schema_test.go,
                          primitives_test.go (R0 values from rust/tests/data/primitives.json),
                          unicode_test.go, properties_test.go (SPEC invariants and R13.11),
                          example_test.go (the pkg.go.dev examples, checked by go test),
                          fuzz_test.go (fuzz targets seeded from the fixture inputs),
                          concurrency_test.go (16 goroutines against sequential results, under
                          -race in CI), bench_test.go (the time ceilings and the benchmarks),
                          options_test.go (typed options against the JSON door on every fixture),
                          race_test.go / norace_test.go (raceEnabled: fewer property cases and
                          ten times the ceilings under -race), unit tests per area
  testdata/               skip.json (only ever shrinks), unicode/ (cases dumped from Node),
                          artist_cases.json (git-ignored: dump_artist_cases.mjs writes it; the
                          tests skip without it, CI writes it and requires it), fuzz/ (failing
                          fuzz inputs land here)
c/                        C11 library `libtrackparse` plus a header-only C++17 wrapper (GCC, Clang,
                          MSVC; no dependencies beyond libc, libm and the system's threads; a
                          release-please component, tagged c-vX.Y.Z, released as files attached
                          to the GitHub Release: no registry)
  include/trackparse.h    the whole public C API with doc comments; TRACKPARSE_VERSION and
                          _MAJOR/_MINOR/_PATCH carry the x-release-please markers
  include/trackparse.hpp  header-only C++17 wrapper (namespace trackparse: move-only owners,
                          string_view, optional, chained option builders; throws only bad_alloc)
  src/rt.h, src/rt.c      the internal runtime: arenas and out-of-memory scopes (setjmp/longjmp),
                          tp_str, runes, TP_VEC vectors, tp_buf, tp_map, tp_sort_stable, tp_once,
                          and the TP_PRIVATE / TP_PRIVATE_DATA linkage macros
  src/internal.h          every internal type and prototype, one section per Go file
  src/digits.h, words.h, unicode.h  small internal headers shared by a few files
  src/PORTING.md          Go file to C file map and the translation rules (integer widths, nil and
                          empty, slices, maps, closures, names that deviate)
  src/*.c                 one file per go/*.go file, same rule IDs in comments: parser, normalize,
                          mode, scanner, prefix, classify, separator, artists, credits, title,
                          assemble, format, words, digits, tables, context, options, types
  src/tl_*.c              one file per go/tl_*.go file
  src/trackparse.c        the public functions: input sanitizing (WHATWG), scopes, result blocks,
                          option handles
  src/json.c              the JSON writer (JSON.stringify's bytes)
  src/num.c               correctly rounded decimal to double, JS Number#toString, half-up rounding,
                          all by hand (no strtod, no float printf)
  src/unicode.c           L and Lu (R0.6), JS toLowerCase (R0.4), NFC/NFD (R1) over the generated tables
  src/data_gen.h, .c      GENERATED from spec/data + spec/VERSION (never edit); TP_SPEC_VERSION in
                          data_gen.h carries the x-release-please-version marker
  src/unicode_gen.h, .c   GENERATED from Node with the derivation of go/unicode_gen.go (never edit)
  wire/                   the JSON door, a static library that is never installed: json_read.c (the
                          JSON reader), wire.c (every function with loose JSON arguments),
                          wire_line.c (one JSONL case in, one JSON result out)
  tools/dump.c            C side of compare-ports and fuzz-ports (JSONL in, JSON out, through wire/),
                          built as trackparse-dump
  tests/                  runner.c + match.c (every shared fixture and the conformance report; the
                          `schema` test checks its TRACKPARSE_OUTPUT file), test_match.c,
                          test_rt.c, test_num.c (numbers against Node), test_unicode.c,
                          test_primitives.c (R0 values from rust/tests/data/primitives.json),
                          test_api.c, test_properties.c (SPEC invariants, R13.11, time ceilings),
                          test_threads.c (16 threads against a sequential run), test_locale.c,
                          test_oom.c (allocation failure at every n), test_bench.c (benchmarks, not
                          a CTest test), test_cpp.cpp (the wrapper in C++17 and C++20),
                          hardening.c (the generator and checks shared with fuzz/), data/
                          (numbers_sample.jsonl, unicode/), skip.json (only ever shrinks)
  fuzz/                   libFuzzer targets: fuzz_parse, fuzz_parse_artists, fuzz_format,
                          fuzz_parse_tracklist, fuzz_apply_edits, fuzz_wire
  examples/               basic.c, options.c, tracklist.c, json.c, cpp.cpp, each with a .expected
                          file that CTest compares its output with
  cmake/                  hardening.cmake (properties, threads, locale, oom, bench, the fuzz targets,
                          the TSan and MSan options), package.cmake (the installed library, built
                          from the amalgamation; install rules, CMake package, pkg-config, the C++
                          tests, examples, exports and consumer checks), check_exports.cmake,
                          consumer_check.cmake, run_example.cmake, trackparseConfig.cmake.in
  scripts/gen_data.mjs    codegen for src/data_gen.* (--check for CI)
  scripts/gen_unicode.mjs codegen for src/unicode_gen.* and the sample tests/data/unicode/ (--check
                          for CI), through unicode_derive.mjs (a copy of Go's derivation; c_lit.mjs
                          writes the C literals)
  scripts/amalgamate.mjs  writes dist/trackparse.c, .h and .hpp (git-ignored): one translation unit
                          with every internal name static; fails when two files define the same
                          file-local name
  scripts/fuzz_corpus.mjs the seed corpus of fuzz/ from every fixture input
  scripts/dump_numbers.mjs  number cases from Node for test_num (the committed sample is --n 2000)
  scripts/validate_outputs.mjs  the `schema` test: the runner's outputs against spec/schema, with
                          the ajv of js/
  CMakeLists.txt          project(trackparse VERSION X.Y.Z) # x-release-please-version; the options
                          TRACKPARSE_WERROR, _SANITIZE, _FUZZ, _BUILD_TESTS (_SHARED, _INSTALL in
                          package.cmake; _SANITIZE_THREAD, _SANITIZE_MEMORY in hardening.cmake)
  VERSION                 the component's version file (release-type simple)
  LICENSE                 a copy of the root MIT license: the tarball and the amalgamation hold only c/
  trackparse.pc.in        the pkg-config template
site/                     documentation site + playground (Astro + Starlight, GitHub Pages)
  astro.config.mjs        base /trackparse, sidebar
  src/content/docs/       the pages (Markdown/MDX, JS + Python + Rust + Go + C tabs on every example);
                          reference/spec.md is generated from spec/SPEC.md, project/changelog.md
                          from the six CHANGELOG.md files (both git-ignored)
  src/components/         HeroDemo, Playground (runs js/ in the browser), Install (the install
                          switch), Features, Compare, Stats, SocialIcons
  src/lib/                trackview.ts (highlight + field rendering), icons.ts (Lucide SVG strings),
                          lang.ts (one language choice for docs tabs, install switch, playground),
                          codegen.ts (the playground's JS, Python, Rust, Go and C code panels)
  scripts/sync-spec.mjs   copies spec/SPEC.md into the docs at build time
  scripts/sync-changelog.mjs  merges js/, python/, rust/, go/, c/ and spec/CHANGELOG.md into
                          project/changelog.md at build time: one section per version, an entry
                          listed by several packages once, "Synchronize versions" lines left out
scripts/compare-ports.mjs every fixture through js/dist, the Python port, the Rust crate, the Go
                          module and the C library, diffs the full outputs (parseTracklist and
                          applyEdits included); --only=python, --only=rust, --only=go or --only=c
                          for one port. C runs c/build/trackparse-dump, rebuilt (Release, tests off)
                          when a source is newer; without a `cmake` on PATH it runs `uvx cmake`
scripts/fuzz-ports.mjs    random differential run: single tracks and tracklists with edits through
                          all five ports (--n, --lists, --seed, --only=go|rust|python|c, --out)
scripts/lib/ports.mjs     runners and the JSON diff shared by compare-ports and fuzz-ports
scripts/numbers.mjs       the numbers the docs publish (fixture, test and version-type counts, gzip
                          sizes), measured and compared with scripts/numbers.json; --write replaces
                          the old values in every doc file (see the update-numbers skill)
scripts/numbers.json      the values the docs were last written with (written by numbers.mjs)
.claude/skills/           project skills for agents: update-numbers (what to do when a published
                          number changes, and after a release)
scripts/corpus-check.mjs  R13 against a private tracklist corpus (JSONL in spec/corpus/), via js/dist
scripts/dump_py.py        Python side of compare-ports (JSONL in, to_dict() JSON out)
.github/workflows/        js.yml (full suite on Node 22/24; compat: fixtures vs built dist on Node 18/20),
                          python.yml (lint, mypy, pytest on 3.9–3.14; build: fixtures vs installed wheel),
                          rust.yml (codegen drift, fmt, clippy, cargo test on stable and 1.74,
                          publish dry run; compare: Rust vs built JS on every fixture),
                          go.yml (codegen drift, gofmt, vet, staticcheck, the sort.Slice and
                          no-require greps, go test -race on stable and 1.22, the full Unicode
                          sweep on stable; compare: Go vs built JS; module-zip: go/ alone, as the
                          proxy serves it; fuzz: each target, weekly and by hand),
                          c.yml (codegen drift, the Unicode sample against Go's, the bans grep,
                          clang-format, the amalgamation; ctest with -Werror on GCC, Clang, ARM64,
                          shared, macOS, MSVC, 32-bit x86, GCC 9 with CMake 3.16; ASan + UBSan on
                          GCC and Clang, TSan, MSan; Valgrind and the de_DE / tr_TR locales;
                          compare: C vs built JS on every fixture and 50,000 random tracks; fuzz:
                          each libFuzzer target, weekly and by hand),
                          spec.yml (fixture validation, generated/codegen drift, generator tests,
                          the published counts with numbers.mjs, js/python/rust/go/c/spec version
                          link), release.yml (release-please + npm,
                          PyPI and crates.io publish, Go tag checks through the module proxy, C
                          tarball and amalgamation on the GitHub Release),
                          pages.yml (build site/, deploy to GitHub Pages),
                          pr-title.yml (conventional PR titles)
.github/dependabot.yml    one grouped pull request per ecosystem and week (npm, cargo, actions),
                          titled `chore(deps)` (opens no release PR), versions at least 7 days old.
                          Not python/uv.lock: its updater fails on packages that dropped Python
                          3.9, so refresh that file with `uv lock --upgrade`
.github/release-notes/    optional hand-written highlights prepended to a GitHub Release
release-please-config.json, .release-please-manifest.json   release automation (never hand-edit the manifest)
CHANGELOG.md              index of the per-component changelogs (by hand; links the site's page)
js/CHANGELOG.md, spec/CHANGELOG.md, python/CHANGELOG.md, rust/CHANGELOG.md, go/CHANGELOG.md,
c/CHANGELOG.md            generated by release-please
```

## Golden rule

**Spec first, then fixtures, then ports.**

- Never change a port's behaviour without a fixture that pins the new behaviour. If a fix needs no
  fixture change, it is a bug fix; if an existing `expected` changes, it is a behaviour change.
- Never hand-edit `spec/fixtures/generated/**`, `js/src/data.generated.ts`,
  `python/src/trackparse/_data.py`, `rust/src/data.rs`, `rust/src/unicode_tables.rs`,
  `go/data_gen.go`, `go/unicode_gen.go`, `c/src/data_gen.*` or `c/src/unicode_gen.*`. Regenerate
  them.
- Word lists live **only** in `spec/data/`. Ports compile them into source with codegen; never copy
  a list into port code by hand, never hard-code a keyword in a scanner.
- The fixtures, not any one implementation, are the source of truth. When SPEC.md and a fixture
  disagree, fix both in the same change.
- Principle: **extract, don't delete.** Anything recognised goes into a field; anything not
  recognised stays in the title verbatim. A rule that silently drops input is wrong.
- **The website and the READMEs ship with the change.** A PR that changes behaviour, API, options,
  output fields, warnings, commands or published numbers updates the matching pages in
  `site/src/content/docs` and the README sections in the same PR. See
  [Documentation site and READMEs](#documentation-site-and-readmes).

## Workflow: add or change a rule

1. **Spec.** Edit `spec/SPEC.md`. Add or amend a rule with an ID (`R8.3`); never renumber or reuse
   existing IDs. If the rule needs words, add them to the right `spec/data/*.json` file.
2. **Handwritten fixtures.** Add cases to the topical file in `spec/fixtures/handwritten/` that
   cite the rule in `rules`. Cover the positive case, the near-miss that must *not* trigger, and
   one `match: "exact"` case if the rule touches many fields.
3. **Generator** (if the rule is combinatorial: a new joiner, version word, junk phrase, prefix
   form...). Add atoms to `spec/generator/src/atoms.ts` or the pools in
   `spec/generator/src/scenarios/pools.ts`, and teach `model.ts` the expected contribution. The
   expected output must come from the atoms, never from running a parser. If a combination becomes
   ambiguous, reject it in `model.ts` (`problem()`) instead of guessing. Then
   `pnpm gen:fixtures` and commit the output.
4. **Codegen.** If `spec/data` or `spec/VERSION` changed: `pnpm gen:data`, in `python/`
   `uv run python scripts/gen_data.py`, in `rust/` `node scripts/gen_data.mjs`, in `go/`
   `node scripts/gen_data.mjs`, and in `c/` `node scripts/gen_data.mjs`.
5. **Implementation.** Change every port (JS, Python, Rust, Go and C). Cite rule IDs in comments.
   The C change usually mirrors the Go diff file for file (`c/src/PORTING.md`).
6. **Conformance.** `pnpm test` and `pnpm conformance` must be green: 100% of fixtures, schema-valid
   output, property tests passing, `pnpm gen:check` clean. Same for Python (`uv run pytest`,
   `uv run python scripts/conformance.py`), Rust (`cargo test`, and the report with
   `TRACKPARSE_REPORT=1`), Go (`go test ./...`, and the report with
   `TRACKPARSE_REPORT=1 go test -run TestFixtures -v`) and C (`ctest` in a build directory, and
   the report with `TRACKPARSE_REPORT=1 <build>/trackparse-fixtures spec/fixtures/*/*.json`), then
   `node scripts/compare-ports.mjs` must report 0 differences.
7. **Docs.** Update the site pages and README sections that describe the rule (see
   [Documentation site and READMEs](#documentation-site-and-readmes)), with JavaScript, Python,
   Rust, Go and C examples whose outputs you ran, and `pnpm docs:build` green.
8. **Commit message.** Conventional commits; the message *is* the changelog entry (see
   [Versioning and release](#versioning-and-release)). Any change to an existing `expected` value is
   a behaviour change and must be a `feat` (or carry `!`), never a `fix`/`chore`. Don't touch
   versions or changelogs by hand.

## R0 portability constraints

Every port must produce byte-identical output. The full text is SPEC.md R0; in short:

- **No regex lookaround, backreferences or `\p{…}` classes.** Recognition is done by hand-written
  scanners over code points. Small anchored regexes only for fixed shapes (digits, timestamps).
  (The first exception, R0.6 "letter", is general category L: JS `/\p{L}/u`, Python
  `str.isalpha()`. Not `\p{Alphabetic}` and not Rust `char::is_alphabetic()`, which also accept Nl
  and combining marks. The second, R0.6 "uppercase letter" used only by R6.10, is category Lu: JS
  `/\p{Lu}/u`, Python `unicodedata.category(c) == "Lu"`. Go's `unicode.IsLetter` and `IsUpper`
  are category L and Lu, but of Go's Unicode version, so the Go port uses tables generated from
  Node instead. C's `isalpha` and `isupper` follow the locale and know only one byte; the C port
  generates the same tables as Go, with the same derivation.)
- **Explicit whitespace set** (R0.2): U+0009–U+000D, U+0020, U+0085, U+00A0, U+1680,
  U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000. Never use a language's `\s` or `trim()`
  semantics without checking they match.
- **ASCII word keys** (R0.3): keyword comparison lowercases only A–Z and strips one trailing
  `. , ! ? : ;` (unless the vocabulary entry ends with it). Dedup keys (R0.4) are the only place
  with full Unicode lowercasing + NFD + mark stripping.
- **Iterate by code point** (R0.5), not UTF-16 unit or byte. No offsets in the output.
- *Digit* means ASCII `0`–`9` only.
- **Total** (R0.8): any string returns a ParsedTrack. Never throw or panic, including on bad
  options. No backtracking blowups: a 10,000-code-point input takes tens of milliseconds at most in
  JS, Rust, Go and C and well under a second in Python (the suites enforce 1 s in JS and Python, 2 s
  in Rust, Go and C). In C, running out of memory is the one failure: the call returns `NULL`.

## Commands

Run from the repo root (pnpm workspace; Node 22.18 or newer on the 22 line, or Node 24, for development: pnpm 11, tsup and vitest need it; building the site needs 22.23.4 or newer).

| Command | What it does |
|---|---|
| `pnpm install` | Install everything |
| `pnpm test` | `pnpm -r test`: JS fixtures + properties + API tests, generator tests |
| `pnpm build` | Build the npm package (`js/dist`) |
| `pnpm lint` | Biome lint + format check |
| `pnpm conformance` | JS pass rate per fixture file and per rule ID |
| `pnpm docs` · `pnpm docs:build` | Run the documentation site locally / build it into `site/dist` |
| `pnpm --filter trackparse compat` | After `build`: every fixture against `dist/` (ESM + CJS) with plain Node; runs on Node 18+ |
| `pnpm --filter trackparse size` | After `build`: fail if `trackparse/tracklist` adds more than 9 KiB gzip (ESM and CJS) |
| `pnpm gen:data` | Regenerate `js/src/data.generated.ts` from `spec/data` + `spec/VERSION` |
| `pnpm gen:fixtures` | Regenerate `spec/fixtures/generated/*.json` |
| `pnpm gen:check` | Fail if generated fixtures or JS codegen are stale |
| `node scripts/numbers.mjs` | Measure the published numbers (counts, sizes) and fail if the docs were written with other values; `--write` updates the docs and `scripts/numbers.json` |

Per package:

| Package | Command |
|---|---|
| `js/` (`trackparse`) | `pnpm --filter trackparse build` · `test` · `typecheck` · `lint` · `conformance` · `gen:data` · `gen:data:check` · `check:package` (publint + attw) · `size` |
| `spec/generator/` (`@trackparse/fixture-gen`) | `pnpm --filter @trackparse/fixture-gen gen` · `check` · `validate` (schema + unique ids for all fixtures) · `test` · `typecheck` |

Python (run inside `python/`; uv picks up `.python-version` and `uv.lock`):

| Command | What it does |
|---|---|
| `uv sync` | Install the dev environment (CI uses `uv sync --locked`) |
| `uv run python scripts/gen_data.py` | Regenerate `src/trackparse/_data.py`; `--check` fails if stale |
| `uv run ruff check .` · `uv run ruff format --check .` | Lint and format check |
| `uv run mypy --strict src` | Type check |
| `uv run pytest` | Every fixture, schema checks, Hypothesis properties, API tests |
| `uv run python scripts/conformance.py` | Pass rate per fixture file and per rule ID |
| `uv build` | Build the sdist and wheel into `dist/` |

Rust (run inside `rust/`; Rust 1.74 or newer, Node for the codegen):

| Command | What it does |
|---|---|
| `cargo test` | Every fixture, the R13.11 invariants, API tests, doc tests (CI also runs `--all-features`) |
| `TRACKPARSE_REPORT=1 cargo test --test fixtures -- --nocapture` | Pass rate per fixture file and per rule ID |
| `node scripts/gen_data.mjs` | Regenerate `src/data.rs` and `src/unicode_tables.rs`; `--check` fails if stale |
| `cargo fmt --check` · `cargo clippy --all-targets --all-features -- -D warnings` | Format check and lint (the panic lints are in `Cargo.toml`) |
| `cargo publish --dry-run` | The crate packages cleanly |

Go (run inside `go/`; Go 1.22 or newer, Node for the codegen):

| Command | What it does |
|---|---|
| `go test ./...` | Every fixture, the primitives, the invariants, the examples, API and unit tests (CI adds `-race`) |
| `TRACKPARSE_REPORT=1 go test -run TestFixtures -v` | Pass rate per fixture file and per rule ID |
| `node scripts/gen_data.mjs` · `node scripts/gen_unicode.mjs` | Regenerate `data_gen.go` / `unicode_gen.go` (and `testdata/unicode/`); `--check` fails if stale |
| `gofmt -l .` · `go vet ./...` · `go run honnef.co/go/tools/cmd/staticcheck@2026.2.2 ./...` | Format check (must print nothing) and lint; CI runs vet and staticcheck again with `-tags trackparse_wire` |
| `go run -tags trackparse_wire ./internal/cmd/dump < cases.jsonl` | The JSON door on JSONL (what compare-ports and fuzz-ports run); without the tag it stops with a message |
| `go test -run '^$' -fuzz '^FuzzParse$' -fuzztime 60s` | Fuzz one target (`go test -list Fuzz` lists them: Parse, ParseArtists, Format, ParseTracklist, ApplyEdits, Run, UnmarshalTrack); a failing input lands in `testdata/fuzz/` |
| `pnpm --filter trackparse build && node scripts/dump_artist_cases.mjs` | Write `testdata/artist_cases.json` (2.3 MB, git-ignored) for the artist-side tests; without it they skip, and `TRACKPARSE_REQUIRE_ARTIST_CASES=1` (set in CI) makes that a failure |
| `TRACKPARSE_UNICODE_FULL=1 go test -run TestUnicodeFull` | The full NFC/NFD and lowercase sweep against Node (about 20 s; CI runs it on stable). The committed sample in `testdata/unicode/` is a small subset |

C (run inside `c/`; CMake 3.16 or newer and a C11 compiler, C++17 for the wrapper tests, Node for
the codegen, the amalgamation and the `schema` test). This machine has no `cmake` install: run
`uvx cmake` (and `uvx cmake --build`, `uvx --from cmake ctest`) wherever the table says `cmake`:

| Command | What it does |
|---|---|
| `cmake -S . -B build-<name>` · `cmake --build build-<name> -j4` · `ctest --test-dir build-<name> --output-on-failure` | Configure (RelWithDebInfo by default), build and run every test: fixtures, schema, match, rt, num, unicode, primitives, api, properties, threads, locale, oom, cpp17, cpp20, example_*, exports, and the `consumer` checks (install, find_package, pkg-config, amalgamation, FetchContent; `-LE consumer` skips them, they are the slow part). Use a directory of your own: `c/build` belongs to compare-ports (below) |
| `TRACKPARSE_REPORT=1 build-<name>/trackparse-fixtures ../spec/fixtures/*/*.json` | Pass rate per fixture file and per rule ID |
| `TRACKPARSE_ONLY=<text> build-<name>/trackparse-fixtures ../spec/fixtures/*/*.json` | Only the cases whose id or file name contains the text |
| `cmake -S . -B build-asan -DTRACKPARSE_SANITIZE=ON` | Everything under ASan + UBSan (`-fno-sanitize-recover=all`) |
| `cmake -S . -B build-tsan -DTRACKPARSE_SANITIZE_THREAD=ON` | ThreadSanitizer, for `threads`; it cannot be combined with another sanitizer option |
| `CC=clang CXX=clang++ cmake -S . -B build-msan -DTRACKPARSE_SANITIZE_MEMORY=ON`, then `cmake --build build-msan --target trackparse-fixtures test_api test_properties test_oom test_rt test_num` and `ctest --test-dir build-msan -R '^(fixtures\|api\|properties\|oom\|rt\|num)$'` | MemorySanitizer (Clang). Only the C programs: the C++ targets would need an instrumented libc++ |
| `CC=clang CXX=clang++ cmake -S . -B build-fuzz -DTRACKPARSE_FUZZ=ON -DTRACKPARSE_BUILD_TESTS=OFF` · `cmake --build build-fuzz --target fuzz_parse` · `node scripts/fuzz_corpus.mjs corpus` · `build-fuzz/fuzz_parse -max_total_time=60 corpus/parse` | Fuzz one libFuzzer target (parse, parse_artists, format, parse_tracklist, apply_edits, wire), seeded from every fixture input; crashes land as `crash-*` files in the working directory |
| `node scripts/gen_data.mjs` · `node scripts/gen_unicode.mjs` | Regenerate `src/data_gen.*` / `src/unicode_gen.*` (and `tests/data/unicode/`); `--check` fails if stale. CI also `cmp`s the sample with `go/testdata/unicode/cases.jsonl` |
| `node scripts/amalgamate.mjs --out <dir>` | Write `trackparse.c`, `.h`, `.hpp` (default `c/dist`); fails on a file-local name defined in two files |
| `git ls-files '*.c' '*.h' '*.cpp' '*.hpp' \| grep -vE '_gen\.(c\|h)$' \| xargs uvx clang-format==19.1.7 --dry-run --Werror` | The format check CI runs (clang-format 19.1.7, the pinned version; `-i` instead of `--dry-run --Werror` fixes). Generated files are left as the generators write them |
| `build-<name>/test_bench [-benchtime <s>] [--fixtures ../spec/fixtures/*/*.json]` | Benchmarks printed like `go test -bench` (ns/op, allocs/op), the 10k inputs, tracklists and the scaling ratios. Not a CTest test; use a Release build |
| `TRACKPARSE_SHORT=1 valgrind --error-exitcode=1 --leak-check=full --errors-for-leak-kinds=definite,indirect build-<name>/test_properties` | What the Valgrind job runs (also on `trackparse-fixtures` with the handwritten files and on `test_api`); `TRACKPARSE_SLOWDOWN=40` widens the ceilings |
| `TRACKPARSE_UNICODE_FULL=1 ctest --test-dir build-<name> -R unicode` | The full NFC/NFD and lowercase sweep against Node (runs `gen_unicode.mjs --cases`; not in CI) |
| `build-<name>/trackparse-dump < cases.jsonl` | The JSON door on JSONL (what compare-ports and fuzz-ports run) |

Cross-port check, from the repo root (needs `uv`, `cargo`, `go`, and CMake with a C compiler):

```sh
pnpm --filter trackparse build && node scripts/compare-ports.mjs   # five ports; must print "differences: 0"
node scripts/compare-ports.mjs --only=go                           # one port against JS (or python, rust, c)
```

For C, compare-ports and fuzz-ports configure `c/build` (Release, `TRACKPARSE_BUILD_TESTS=OFF`)
the first time and rebuild `trackparse-dump` there when a file in `c/src`, `c/wire`, `c/tools` or
`c/include` is newer than the binary. Keep test builds out of `c/build`. To keep out of each
other's way, set `TRACKPARSE_C_BUILD=c/build-<name>` and the scripts build and run the C port there.

Corpus check for R13 changes, when you have the private corpus (JSONL, one object per tracklist
with `title` and `track_list`, kept in the git-ignored `spec/corpus/`):

```sh
pnpm --filter trackparse build && node scripts/corpus-check.mjs spec/corpus/neuropunk-podcast.jsonl
```

It asserts losslessness (`raw` + `eol` and `lead + time + gap + rest`), the platform regex's seconds on every line, the 81 bare positions, the 10
out-of-order warnings and their 2 suggestions, and lists the lines still `line-unparsed` (2 today).
Never commit the corpus itself. Fixture cases taken from it carry a `source`
(`neuropunk podcast corpus: <list title>`).

Run a single fixture case (tests are named by case id):

```sh
pnpm --filter trackparse exec vitest run test/fixtures.test.ts -t "brackets-version-001"
cd python && uv run pytest tests/test_fixtures.py -k "brackets-version-001"
cd go && TRACKPARSE_ONLY=brackets-version-001 go test -run TestFixtures -v
cd c && TRACKPARSE_ONLY=brackets-version-001 build-<name>/trackparse-fixtures ../spec/fixtures/*/*.json
```

Before pushing, mirror CI: `pnpm lint && pnpm --filter trackparse typecheck && pnpm test &&
pnpm build && pnpm --filter trackparse size && pnpm --filter trackparse check:package &&
pnpm --filter trackparse compat && pnpm gen:check && pnpm --filter @trackparse/fixture-gen validate`, and in `python/`
`uv run python scripts/gen_data.py --check && uv run ruff check . && uv run ruff format --check . &&
uv run mypy --strict src && uv run pytest && uv build`, and in `rust/`
`node scripts/gen_data.mjs --check && cargo fmt --check &&
cargo clippy --all-targets --all-features -- -D warnings && cargo test && cargo test --all-features`, and in `go/`
`node scripts/gen_data.mjs --check && node scripts/gen_unicode.mjs --check && test -z "$(gofmt -l .)" &&
go vet ./... && go vet -tags trackparse_wire ./... && go run honnef.co/go/tools/cmd/staticcheck@2026.2.2 ./... &&
go test -race ./...`, and in `c/`
`node scripts/gen_data.mjs --check && node scripts/gen_unicode.mjs --check &&
cmp tests/data/unicode/cases.jsonl ../go/testdata/unicode/cases.jsonl`, the clang-format check
from the table, the bans grep of `c.yml` (its "No locale-dependent or unstable calls" step, run from
the root), `node scripts/amalgamate.mjs --out /tmp/amal`, then
`cmake -S . -B build-ci -DTRACKPARSE_WERROR=ON && cmake --build build-ci -j4 &&
ctest --test-dir build-ci --output-on-failure`, and the same `ctest -LE consumer` in an ASan build
(`-DTRACKPARSE_SANITIZE=ON`). MSVC, macOS, ARM64, 32-bit x86, TSan, MSan and Valgrind only run in
CI unless you set them up.

## Fixture authoring

Format and matcher: [`spec/fixtures/README.md`](spec/fixtures/README.md). Schema:
[`spec/schema/fixture-file.schema.json`](spec/schema/fixture-file.schema.json).

- **Partial matching is the default.** Assert what the case is about plus `artists` and `title`.
  Unlisted keys are ignored; arrays must match in length and order; strings compare exactly.
  An artist can be written as a bare string (name only) or an object (name, role, joiner, source).
- **Exact cases** (`"match": "exact"`) spell out the whole ParsedTrack. Keep a few per file to pin
  the schema; don't make every case exact.
- **Status:** `pass` (default); `xfail` for a known-wrong result out of scope for this release (add
  a `note`; the runner fails when an xfail case starts passing, so it gets promoted); `ambiguous`
  with `expectedAny` when several answers are acceptable.
- **IDs** are unique across the repo and never reused. Handwritten: `<file-stem>-NNN` (next free
  number, don't renumber). Generated: `gen:<scenario>:<atoms>`.
- Always fill `rules` with the SPEC rule IDs exercised. Add `source` when a case comes from
  somewhere (a bug report, another project's tests) and respect that project's license
  (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- Defaults (`fn`, `options`) go in the file's `defaults`; options merge shallowly per case.
- `js/test/skip.json` (and `python/tests/skip.json`, `rust/tests/skip.json`,
  `go/testdata/skip.json`, `c/tests/skip.json`) is for port-specific gaps only, keyed by case id with a reason. It can only
  shrink: a skip-listed case that passes fails the run. Shared "known wrong" belongs in `xfail`.

## Documentation site and READMEs

The site at <https://4matic.github.io/trackparse/> (`site/`) is the user documentation; the READMEs
are short entry points that link into it. Both must describe the code as it is on `main`.

**Keep them in sync.** Whenever a change touches one of these, update the listed places in the same
PR:

| Change | Update |
|---|---|
| a rule's behaviour (R1–R12) | the guide for that area (`guides/what-it-understands`, `artists`, `versions`, `junk-and-flags`, `modes`, `formatting`), the root README tables |
| tracklists (R13) | `guides/tracklists`, `guides/editing-tracklists`, `reference/tracklist`, `reference/warnings` |
| a function, option, field or type | `reference/parse`, `reference/options`, `reference/functions` or `reference/tracklist`; the API sections of `js/README.md`, `python/README.md`, `rust/README.md`, `go/README.md` and `c/README.md`, the Go doc comments and `go/example_test.go`, the comments in `c/include/trackparse.h`, the C++ wrapper `trackparse.hpp` and `c/examples/` (each with its `.expected` output) |
| a warning code | `reference/warnings` |
| fixture counts, file counts, the size budget | `components/Stats.astro`, `index.mdx`, `start/introduction`, `project/testing`, `project/ports`, the root README "At a glance" and "How it's tested" |
| a port, a command, CI or the release flow | `project/ports`, `project/contributing`, `project/testing` ("Run it yourself") |
| `spec/SPEC.md` | nothing by hand: `reference/spec` is generated from it at build time |
| a release | nothing by hand for the changelog: `project/changelog` is generated from the six `CHANGELOG.md` files at build time, and `pages.yml` rebuilds the site when one changes. The pinned C download URLs are by hand (see [Versioning and release](#versioning-and-release)) |

**Every code example is in five languages.** There are no per-language pages. Each example on the
site is five synced tabs, in the order JavaScript, Python, Rust, Go, C:

````mdx
<Tabs syncKey="lang">
<TabItem label="JavaScript">

```js
parse("Noisia - Stigma (2015)").year;   // 2015
```

</TabItem>
<TabItem label="Python">

```python
parse("Noisia - Stigma (2015)").year   # 2015
```

</TabItem>
<TabItem label="Rust">

```rust
parse("Noisia - Stigma (2015)").year;   // Some(2015)
```

</TabItem>
<TabItem label="Go">

```go
fmt.Println(*trackparse.Parse("Noisia - Stigma (2015)").Year)   // 2015
```

</TabItem>
<TabItem label="C">

```c
trackparse_track *t = trackparse_parse("Noisia - Stigma (2015)", TRACKPARSE_NUL_TERMINATED);
printf("%d\n", *t->year);   // 2015
trackparse_track_free(t);
```

</TabItem>
</Tabs>
````

- Keep the `syncKey` and the labels exactly as above; they make one choice apply site-wide.
  Pages with tabs are `.mdx` and import `Tabs, TabItem` from `@astrojs/starlight/components`.
- Write the Python version in Python terms: snake_case functions, options and attributes
  (`format_track`, `known_artists=`, `full_title`), tuples, `None`/`True`, and results as the
  dataclass `repr` (`Junk(raw='HD', kind='quality')`).
- Write the Rust version in Rust terms: `use trackparse::…;`, the `_with` functions with option
  builders (`parse_with(s, &ParseOptions::new().known_artists([…]))`), snake_case fields
  (`version_type`, `full_title`), `Option` and `Vec`, and results as their `Debug` output
  (`Junk { raw: "HD", kind: Quality }`, `Some(2015)`).
- Write the Go version in Go terms: the package name `trackparse` (import path
  `github.com/4matic/trackparse/go`), exported CamelCase functions and fields (`ParseWith`,
  `FormatWith`, `VersionType`, `FullTitle`), options as struct literals
  (`trackparse.ParseWith(s, trackparse.ParseOptions{KnownArtists: []string{…}})`), and nullable
  fields as pointers (`*t.Year`, after a `nil` check in real code). Go has no expression results,
  so every output is printed: the example is a `fmt` call and the output its comment. Use
  `fmt.Println` for numbers and plain values, `%q` for strings and string slices (`"Stigma"`,
  `["Chase" "Status"]`), `%+v` for structs and slices of structs
  (`[{Raw:HD Kind:quality}]`), and `json.Marshal` when the page is about the JSON form. Don't
  print a pointer field without `*`: `%+v` writes its address.
- Write the C version in C terms: statements from inside a `main`, with `#include <trackparse.h>`
  in the first block of a page that shows includes. Strings go in with `TRACKPARSE_NUL_TERMINATED`
  as the length; the `_with` functions take option handles built with setters
  (`trackparse_parse_options_new()`, `trackparse_parse_options_set_mode(o, TRACKPARSE_MODE_YOUTUBE)`,
  `_add_known_artist`), and every result and handle is freed with its own `_free` in the same
  block. Fields are snake_case (`full_title`, `type_name`, `explicit_`), arrays are a pointer and
  a `_count` (`t->artists_count`, `list->count` / `list->items` for `trackparse_artists`), and
  nullable fields are pointers (`*t->year`, `e->time ? … : …`). Every output is printed with
  `printf` and written as a `//` comment after it, one comment line per output line: `%s` on
  `.ptr`, `%d` for ints, `%g` for seconds, `%zu` for counts, `%lld` for edit line numbers, and the
  enum's `trackparse_<enum>_name()` for roles, modes, warnings and codes (`trackparse_role_name(a->role)`
  prints `featured`). Use `trackparse_track_to_json` when the page is about the JSON form. Leave
  out the `NULL` checks (`start/getting-started` and `c/README.md` say once to check for it in
  real code); a variable declared in one block (`t`, `list`)
  is reassigned in a later one on the same page. Type listings (`typedef struct … {…}`) go in
  their own block with the field comments of the header. The C++ wrapper has no tab: its examples
  live in `c/README.md` and `c/examples/cpp.cpp`.
- Run every example and paste the real output; never write an output by hand. For Rust, a scratch
  cargo project that depends on the crate by path (`trackparse = { path = "…/rust" }`) is enough. For Go,
  a scratch module with `go mod edit -replace=github.com/4matic/trackparse/go=…/go` and
  `GOFLAGS=-mod=mod`. For C, the amalgamation (`node c/scripts/amalgamate.mjs --out <dir>`)
  compiled next to the program is enough. Language-specific
  notes (typing, `to_dict()`, `TypeError`) go on the page they concern, not on a separate page.
- The playground and the landing demo import `js/` directly, so they follow the code automatically;
  check them in a browser when the output shape changes. The playground's code panels generate
  JS, Python, Rust, Go and C (`trackCode()` and `listCode()` in `site/src/lib/codegen.ts`, laid out
  as each language's formatter writes it, plus `apiUrl()` for the API links): when an option or an
  edit changes, update all five generators and compile a generated Rust, Go and C snippet.

**READMEs link to the site.** Each README section opens with a `**Docs:**` line that links the
matching site pages (`README.md`, `js/README.md`, `python/README.md`, `rust/README.md`,
`go/README.md`, `c/README.md`, `spec/fixtures/README.md`, `spec/generator/README.md`). Add one for a new section, and fix the links
when a page or heading moves. Use full `https://4matic.github.io/trackparse/...` URLs: npm, PyPI,
crates.io and pkg.go.dev render the package READMEs where relative links break, and the C README
is read from the release tarball and on GitHub.

**Link the first mention.** In each section of a README or a site page, link the first mention of
a rule, option, field, warning or function to the place that explains it, and only the first:

- a site page and heading anchor (`reference/functions/#formattrack-options`,
  `guides/artists/#knownartists`); warnings use the text fragments described under
  [Site internals](#site-internals-worth-knowing);
- a spec rule on the generated spec page, `reference/spec/#r6-artisttitle-separator`. Only the
  rule groups (`## R6 …`) and the R13 subsections (`#r132-times`, `#r1310-options`) have anchors;
  a rule such as R6.10 links its group;
- the API docs of that language: docs.rs item pages
  (`https://docs.rs/trackparse/latest/trackparse/fn.parse_with.html`,
  `…/tracklist/enum.Edit.html`, `…/struct.ParsedTrack.html#method.to_json`) and pkg.go.dev
  anchors (`https://pkg.go.dev/github.com/4matic/trackparse/go#ParseWith`, `#Track.MarshalJSON`).
  Check the anchor on the live page; pkg.go.dev ids are the identifier, `Type.Method` for methods.
  C has no hosted API reference yet: link the header on GitHub
  (`https://github.com/4matic/trackparse/blob/main/c/include/trackparse.h`, no line anchor,
  since lines move) once per page, at the first C name, and the site reference pages for the
  rest. The playground's C links (`C_REF` in `codegen.ts`) point at the site's reference.

Give an example a prefilled playground link when seeing the whole output helps ("try it", "open
this list in the playground"). The hash is `#track=<input>` with optional `mode`, `splitAnd`,
`known` and `uploader`, or `#list=<text>` with optional `audioSeconds` and `known`; each value is
`encodeURIComponent`-encoded, and in Markdown also encode `(`, `)` and `'` (`%28`, `%29`, `%27`)
so the link target stays intact. Open the link once to check it shows what the text claims.

**Moving or removing a page.** npm (`homepage`), PyPI (`[project.urls]`) and published READMEs point
at site URLs that can't be changed after a release. When a page moves or disappears, add a
`redirects` entry in `site/astro.config.mjs` so the old URL keeps working, then update the
links in the repo. The sidebar is in the same file.

**Design.** The visual rules (neutral greys, one orange accent, Geist type, hairlines, no decorative
icons or gradients, data colours only for parsed output) are written at the top of
`site/src/styles/custom.css`. Keep new pages and components to them.

**Check before pushing:** `pnpm docs:build` passes (it fails on broken MDX), and you looked at the
changed pages with `pnpm docs`. Site-only commits (`docs(site)`, `fix(site)`, `feat(site)`) don't
trigger a release; changes under `js/`, `python/`, `rust/`, `go/`, `c/` or `spec/` do, even `docs:` ones.

### What the docs may and may not claim

Each of these was written wrong at least once and caught in review. Check them when you touch docs.

| Don't write | Write instead, and why |
|---|---|
| "linear time" | Hand-written scanners, no regex backtracking. Every rule is linear on the repeated shapes the suites time (suffixes, credit markers, duplicate names, tight dashes, trailing junk), but a long `knownArtists` name is slow on a long input in every port (see Known gaps), so no page may promise linear time for any options. |
| "under 100 ms" for every port | True for JS (10 to 70 ms on 10,000 code points) and Rust (under 20 ms, release build). Python takes 40 to 170 ms. The suites enforce 1 s (JS, Python) and 2 s (Rust). Go: 3 to 7 ms (`go test -bench Parse10k` in `go/`, on an i7-4770S, Go 1.24, with other jobs running; JS on the same inputs 4 to 18 ms), ceiling 2 s. C: 1.4 to 5.7 ms (`test_bench` from a CMake Release build, GCC 9 at `-O3`, same i7-4770S, load average 6 from other jobs), ceiling 2 s. So "at most tens of milliseconds" holds for JS, Rust, Go and C, not Python. A 10,000-line tracklist: Go 0.33 to 0.38 s, C 0.34 to 0.39 s, JS 0.8 to 0.9 s. |
| "identical output for any input" | Identical on every fixture input. The Rust crate takes NFC from `unicode-normalization` (Unicode 18), Node 24 has Unicode 17, so 32 new combining marks can be ordered differently. Link `project/ports/#what-the-rust-port-taught`. |
| "zero dependencies" for the project | Zero in JS, Python and Go (the Go tables are generated from Node, not taken from `golang.org/x/text`). Rust has one, `unicode-normalization`. C needs only the C standard library, `libm` and the system's threads (pthreads, or Windows SRW locks); C++ is needed only for the wrapper's tests. |
| "on vcpkg / Conan", "install the C library with a package manager" | No package manager carries it. FetchContent from the release tarball, the amalgamation, or an install from source with `find_package` and pkg-config, the tarball and the amalgamation from 0.7.1, the first C release with files. |
| "no recursion" for C | One recursive function, the JSON writer `tp_json_write`, bounded by the reader's `TP_JSON_MAX_DEPTH` (200). The pipeline has none. |
| a size in mixed units | Core: about 19 kB gzip (18,972 B). Tracklist entry: about 8.4 KiB (8,606 B), budget 9 KiB. Re-measure with `pnpm --filter trackparse build && pnpm --filter trackparse size`. |
| every suite checks "no word goes missing" | Only `rust/tests/properties.rs`, `go/properties_test.go` and `c/tests/test_properties.c` (the check is in `c/tests/hardening.c`) have that test today. |
| "Neuropunk" on the site | "a private corpus of real podcast tracklists". Fixture file names and `source` values keep the name; the site and READMEs don't. |

Numbers that appear in many files are measured by `node scripts/numbers.mjs`; when one changes,
`--write` replaces it everywhere, and the `update-numbers` skill
(`.claude/skills/update-numbers/SKILL.md`) lists what is left to do by hand. They are: fixture counts (13,565 =
1,280 handwritten + 12,285 generated), test counts (vitest 1,436, pytest 1,428), CI matrices
(Node 22/24 + 18/20, Python 3.9 to 3.14, Rust stable + 1.74, Go stable + 1.22, C: GCC, Clang,
ARM64, shared, macOS, MSVC, 32-bit x86 and GCC 9 with CMake 3.16), the 27 version types, the sizes
above. `spec/generator/README.md` links the site anchor `#generated-12285-cases`, which changes
with the count.

### Checking examples and links

- **Run every block, in every language.** A harness that extracts the fenced `js` / `python` /
  `rust` / `go` / `c` blocks per file, runs them and compares each `expr // output` line takes minutes to
  write and has caught every wrong output so far. JS runs against `js/dist` after a build, Python
  with `uv run python`, Rust in a scratch cargo project with a path dependency
  (`features = ["serde"]`, plus `serde_json`), Go in a scratch module with a `replace` to `go/`,
  C compiled against the amalgamation (below).
- **Rust blocks must compile as written, in page order.** A bare `value;` moves a non-`Copy`
  value, so a later line that uses it fails (E0382, E0507). Borrow instead: `&track.artists;`,
  `&list.warnings;`, `&parse(…).versions[0];`. Type listings (`pub struct …`) go in their own block,
  apart from runnable code.
- **`rust/README.md` is compiled.** `lib.rs` includes it as crate docs, so every Rust block in it is
  a doc test: run `cargo test --doc --all-features` after editing it.
- **Go blocks are statements, not a program.** Wrap them in `func main()` with the imports to
  run them, in page order; a variable declared with `:=` in one block is reassigned with `=` in a
  later one on the same page. The pkg.go.dev examples are `Example` functions in
  `go/example_test.go` with an `// Output:` block, so `go test` checks them.
- **C blocks are statements too.** Concatenate a page's `c` blocks in page order into one
  `int main(void) { … return 0; }` with `<stdio.h>`, `<string.h>` and `<trackparse.h>` included
  (skip the type listings and drop a repeated `#include` line), compile it with
  `cc -std=c11 -ffp-contract=off -I<amal> page.c <amal>/trackparse.c -lm -pthread`, run it, and
  compare its stdout line by line with the `//` comments that follow the `printf` calls. A block
  that redeclares a variable an earlier block declared fails to compile, which is the point:
  later blocks reassign. Build with `-fsanitize=address,undefined` to catch a missing `_free` or a
  read through a `NULL` the example forgot. The README examples run the same way, and
  `c/examples/` is built and compared by CTest (`example_*`).
- **Python examples need their imports** (`from trackparse import ParsedTrack`). Functions that
  take a string raise `TypeError` on other input; `format_track` and `all_artists` take a
  `ParsedTrack` unchecked.
- **Links.** Package READMEs use full `https://` URLs. Check site URLs against the built HTML
  (`site/dist`), ids included. `curl` gets 403 from npmjs.com and 404 from crates.io pages without
  `Accept: text/html`: use `registry.npmjs.org/trackparse` and `crates.io/api/v1/crates/trackparse`.
  For Go, `proxy.golang.org/github.com/4matic/trackparse/go/@v/list` lists the published versions.
  Shields badges can lag a release by some hours.
- **Renaming a heading breaks published links.** Keep the old id with an `<a id="…">` alias, as
  `reference/parse.mdx` does for `serialising-to-json` and `json-and-python-objects`.
- **Spelling** in docs is American (`normalize`, `serialize`, `recognize`, `catalog`), except
  "behaviour", which the spec uses throughout.

### Site internals worth knowing

- **One language choice.** `site/src/lib/lang.ts` reads and writes Starlight's own
  `starlight-synced-tabs__lang` localStorage entry (the value is the tab label). The docs tabs, the
  install switch (`Install.astro`) and the playground code panels all follow it. It must keep
  working when storage is blocked.
- **Playground state is in the URL hash** (input, mode, options, `known`, edits), so a docs page can
  link to a prefilled example. Look at an existing link before writing one.
- **Warning names link to `reference/warnings`** with a text fragment
  (`#tracklist-warnings:~:text=<code>`); dashes in the code are encoded as `%2D`. The section ids
  are `track-warnings`, `tracklist-warnings` and `edit-warnings`.
- **`scopedStyleStrategy: "where"` in `astro.config.mjs` is needed.** Starlight 0.43 stopped
  setting it. Without it a component's scoped rule gains specificity and beats `custom.css` and
  the media-query resets (the comparison table, the stats block, the playground's tracklist table).
- **Astro 7's Markdown processor rejects rehype plugins.** Small DOM fixes are head scripts in
  `astro.config.mjs` (the `nowrap` class on space-free code in tables).
- **Building somewhere else.** `astro build --outDir` into `/tmp` fails with `EXDEV` (rename across
  filesystems). Build into a folder under `site/node_modules/.cache/` when `site/dist` is in use.
- `pnpm lint` covers `js/` only, and `astro check` stops at an install prompt. The build and a
  browser are the checks for the site. Look at 1280 and 375 px, light and dark; a headless Chrome
  over the DevTools protocol is enough.

## Working with several agents

- Give each agent its own files and say so. The split that worked for a docs pass: root README;
  the package READMEs and `spec/**/README.md`; `site/src/content/docs/**`; components, `lib/`,
  styles, `index.mdx` and `playground.mdx`. Then one reviewer that edits nothing, then one fixer.
- Agents never commit, push or switch branches. The session that started them commits.
- Two agents building the site at once must not share `site/dist`.
- Timings measured while other agents run are too high, and
  `test_ten_thousand_lines_are_fast` in the Python suite can fail on a busy machine. Re-run it alone
  before believing it.
- A reviewer should run the examples, not read them. Ask for file, line and the concrete fix.
- What worked for the C port: header first. One session wrote the runtime (`c/src/rt.h`), the
  public header and `c/src/internal.h` with every internal type and prototype (one section per Go
  file) plus `c/src/PORTING.md` with the translation rules, and the harness (runner, dump tool,
  compare-ports runner) so the conformance report worked as a progress bar. Then agents worked in
  parallel tracks by area (artist side, title side, tracklists, API) against those fixed
  prototypes, each owning its `.c` files and changing no header without asking. Then a reviewer
  that ran compare-ports, the fuzz-ports run and the sanitizer builds, and a fixer.
- Agents in the same tree each use their own CMake build directory (`c/build-<name>`); the
  build trees are git-ignored. `c/build` belongs to compare-ports and fuzz-ports, which configure
  it with tests off and rebuild only `trackparse-dump`: don't run test builds there, and don't
  delete it while another agent's compare run is going.
- Timings from a sanitizer build are several times those of a Release build (8.7 s against 2.5 s
  on the `knownArtists` reproducer under Known gaps); benchmark only a Release build
  (`test_bench` warns when it was built with sanitizers).

## Known gaps (not yet fixed)

- `knownArtists` is slow with a long name on a long input, in every port: at each start position
  `matchKnownAt` (R7.3a, `js/src/context.ts`) builds the dedup key of every slice that ends at a
  boundary inside the `2 * longest + 8` window, so the cost grows with the input length times
  about the square of the window. The reproducer is
  `{"fn":"parseArtists","input":<"a feat. B & C (x) - " repeated 500 times, 10,000 code points>,
  "options":{"knownArtists":[<its first 300 characters>]}}` through each dump tool. Measured on
  the i7-4770S under load: C 2.3 to 4.1 s (Release, 5 MB peak memory), Rust 1.9 s, Go 4.2 s,
  JS 5.3 to 7.2 s, all with the same output. Half the input halves the time. (C peaked at 1 GB
  here until `tp_match_known_at` gave each candidate key back with `tp_arena_mark` /
  `tp_arena_release`.) The fuzz targets met it too: with the input as its own known artist, 3,890
  characters of commas took minutes in Go's `FuzzParse`. So the totality checks pass the input as
  a known artist only up to 256 code points (`knownSelf` in `go/properties_test.go`, `known_self`
  in `c/tests/hardening.c`); a faster search would let them drop that limit.
  The R6.7 tight-dash scan (`unspacedDash`, modes `youtube` and `filename`) has the same
  dependence on the name's length: it builds the dedup key of the text before a dash only while
  that text has no more "solid" code points (not whitespace, not U+0300–U+036F) than the longest
  known key, so with short names the scan is linear, and with a name of n code points it can
  build up to n / 2 keys of up to n code points each. Text made of combining marks is not
  counted, so `"a" + U+0301 × 40,000 + "-ab" × 3,000` with any known artist still takes seconds
  (Go 17 s). Both need an incremental dedup key to fix.
- Python takes "letter" (R0.6) from the interpreter's Unicode data (`str.isalpha()`), so a code
  point newer than that data is not a letter there: Python 3.12 has Unicode 15, Node 24 has 17,
  and `\u2012` + U+330AC (a CJK ideograph added later) is a tight-dash candidate in JS, Rust, Go
  and C but not in Python (found by `scripts/fuzz-ports.mjs --seed=5`). Every fixture input
  agrees. Generated tables, as in Go and C, would close it.
- `format(track, { feat: "nope" })` drops the featured artists in JS and Python (and in Go, which
  matches JS: `FormatOptions{Feat: "nope"}`, and in C's JSON door, which matches JS too) instead of
  falling back to the default, unlike other bad options. The typed C setter takes an enum, so a
  C program cannot ask for it. Needs a spec decision and a fixture first.
- `format(track, { featMarker: null })` writes the literal marker `null` in JS, Rust, Go and C's
  JSON door; Python falls back to the input's marker (found by `scripts/fuzz-ports.mjs`). The
  typed C API has no way to pass null. Needs a spec decision and a fixture.
- Python's format options treat `[]` and `{}` as false, JS treats them as true (truthiness), so
  `{"producers": []}` or `{"label": []}` drops the producers or the label in Python only. The
  typed APIs take a bool; only the JSON-like door differs, and fuzz-ports never sends those values.
- R13.9.5: `insert` next to a bare CR can merge the new line with an empty LF line on re-read
  (`"\r\r\n\n\r"`, insert after 2 gives 4 lines). All ports agree; no fixture pins it yet.
- Python tracklist types have `to_dict()` but no `from_dict()`; `ParsedTrack` has both.
- JS and Python do not test invariant 6 ("no word goes missing"); only Rust, Go and C do.
- C has no `trackparse_apply_edits_with`. JS `applyEdits(text, edits, options)`, Python's keyword
  options, Rust `apply_edits_with` and Go `ApplyEditsWith` accept tracklist options and ignore them
  (R13.10: edits do not depend on them), so nothing is lost, but the C API is not symmetric with
  `trackparse_parse_tracklist_with`. Adding it later is ABI compatible.
- The C library has no hosted API reference (the plan's Doxygen pages were not built): docs link
  the header on GitHub.
- The npm, PyPI and crates.io publish jobs use actions by tag (only the crates.io auth action is
  pinned by SHA); the Go job and `go.yml` pin every action by SHA.
- The playground's Rust, Go and C snippets are whole programs, the JS and Python ones are bare
  expressions.
- The C full Unicode sweep (`TRACKPARSE_UNICODE_FULL=1`) is not in CI, while Go's is. CI checks
  the C tables with `gen_unicode.mjs --check` and the committed sample (equal to Go's, `cmp` in
  `c.yml`), so C's own normalization and lowercasing code meets every code point only when someone
  runs the sweep by hand.

<a id="porting-guide-rust-go-others"></a>

## Porting guide (Rust, Go, C, others)

A port is done when it passes every fixture and every invariant. The Python, Rust, Go and C ports
are done and are good second references next to JS: the Python, Rust and Go modules map one to one
onto `js/src`, and the C files onto the Go files (`c/src/PORTING.md`). A port to a language without
garbage collection or generics should start from the C port. Checklist:

1. **Codegen from `spec/data` and `spec/VERSION`** into a source file (like
   `js/scripts/gen-data.ts`), with a `--check` mode wired into CI. Expose `SPEC_VERSION`.
2. **Word/whitespace primitives** per R0: whitespace set, word key, dedup key, code-point
   iteration, letter/digit tests.
3. **Pipeline** in the order of `js/src/parser.ts`: normalize (R1), mode prelude (R2), prefixes
   (R4), group scanner and skeleton (R3), separator (R6), artist side (R7), title side (R8),
   assembly and dedup (R9), then `parse_artists` (R10), `format` (R11), options (R12).
   Then tracklists (R13) as a separate module/entry, in the order of `js/src/tracklist/parse.ts`
   (see the R13 notes below).
4. **Matcher** (~40 lines) implementing partial/exact matching and the artist shorthand exactly as
   in `spec/fixtures/README.md`.
5. **Fixture runner** over `spec/fixtures/handwritten` and `spec/fixtures/generated`: validate each
   file against the fixture schema, each output against `parsed-track.schema.json` (or
   `tracklist.schema.json` for `fn: "parseTracklist"`; `applyEdits` cases also check `text`), honour
   `status` (pass / xfail / ambiguous), and keep a port-local skip list that can only shrink.
6. **Property tests** for the SPEC invariants (Hypothesis for Python; the Rust crate, the Go
   module and the C library use a small seeded generator of their own, to stay free of dev
   dependencies; Go adds `go test -fuzz` targets, C libFuzzer targets).
7. **API** idiomatic for the language but equivalent: Python `parse`, `parse_artists`,
   `format_track`, `normalize` (snake_case fields are fine only if the JSON output keeps the spec's
   keys); Rust with `serde` behind a feature flag and `unicode-normalization` as the only required
   dependency; Go with exported fields, option structs whose zero value is the default (a pointer
   where the zero value is also a real setting), and `MarshalJSON` writing the spec's JSON; C
   with read-only result structs in one block per result, opaque option handles with setters (so
   "not set" and "set to zero" differ), enums plus `_name()` functions and the name strings for
   keyword-made values, and `_to_json` writing the spec's JSON.
8. **Conformance report** script and a CI workflow mirroring `js.yml`.
9. **Cross-port diff.** Extend `scripts/compare-ports.mjs` (or write the same thing) so every
   fixture's full output is compared with JS, not only the fields the fixture asserts.
10. Update the Ports table in `README.md`, and add the port as a component in
    `release-please-config.json` (+ `.release-please-manifest.json`, and the `linked-versions`
    group) with its own publish job in `release.yml`.

Hazards the Python port ran into. Fixtures alone did not catch all of them; compare-ports did:

- **UTF-16 positions.** Some internal positions are in UTF-16 units in JS (junk offsets used to
  order ties, the `knownArtists` search window `2 * longest + 8`). Count astral characters as two
  there, or ordering differs on emoji and other non-BMP input (`utf16_len` in `_words.py`).
- **JS `trim()` on raw keyword keys.** `options.keywords` entries are trimmed with JS `trim()`
  semantics, not the R0.2 set (`js_trim` in `_words.py`). The two sets differ (U+FEFF, U+0085).
- **`Object.entries` order.** For `keywords.versionHeads` / `junk` maps, integer-like keys come
  first in ascending order, then insertion order. A plain dict iteration does not do that.
- **Python 3.9 at runtime.** `X | None` in annotations evaluated at runtime (dataclasses,
  `get_type_hints`) breaks on 3.9; use `Optional[X]`. Ruff's UP007/UP045 are disabled for this.

Hazards the Rust port ran into. Again the fixtures passed first; compare-ports and random
differential runs against JS (about 500,000 single-track inputs, 290,000 tracklists with edits)
found these:

- **Letter and uppercase need generated tables.** R0.6 is general category L and Lu.
  `char::is_alphabetic()` and `char::is_uppercase()` test the wider `Alphabetic` and `Uppercase`
  properties (Nl, some marks, Other_Uppercase). The crate generates range tables
  (`unicode_tables.rs`).
- **`str::to_lowercase` follows the compiler's Unicode version**, not Node's. The dedup key (R0.4)
  uses a generated lowercase mapping instead, with JS's final-sigma rule.
- **The normalisation crate has its own Unicode version.** `unicode-normalization` ships Unicode 18
  while Node 24 has 17, so 32 new combining marks are ordered differently in NFC. Any port that
  takes NFC from a library inherits that library's Unicode version.
- **Keyword option values are arbitrary strings.** JS passes any string given as a version type or
  junk kind in `options.keywords` through to the output. Typed enums cannot hold them, so the
  pipeline keeps types and kinds as strings (`RawTrack`), `wire` writes that form, and the typed
  API maps unknown names to `VersionType::Version` / `JunkKind::Other`.
- **JS number-to-string rules reach the output.** Edit warnings echo the `line` an edit named, so
  the JSON writer must format numbers as JS does (`1e+21`, no `.0` on whole values, `-0` as `0`).
- **Lone surrogates.** A Rust `str` cannot hold them; the crate's JSON reader (`json.rs`) turns an
  unpaired `\uD800` escape into U+FFFD.

Hazards the Go port ran into. Most were found by probing Go and the x/text sources before the
port started, the rest by compare-ports and the differential run against JS:

- **The user's Go version picks the Unicode tables.** `unicode.IsLetter` / `IsUpper` and
  `strings.ToLower` use the toolchain's Unicode (15.0 in Go 1.24), and `golang.org/x/text`'s
  `norm` package ships Unicode 15 tables for Go before 1.27 and 17 from 1.27 (build tags). Two
  users of the same module version would get different output. The module generates L, Lu, the
  lowercase map and the NFC/NFD tables from Node instead (`scripts/gen_unicode.mjs`,
  `unicode_gen.go`), so its Unicode version is the reference engine's, and it has no dependency.
- **Combining classes are ranks.** Node has no API for canonical combining classes, so
  `gen_unicode.mjs` derives them from `normalize()` as ranks: normalization only compares classes
  for order and equality, and ranks keep both. The real Unicode values are not in the tables.
- **`strings.ToLower` has no final-sigma rule** (`ΟΔΟΣ` gives `οδοσ`, JS `οδος`), and
  **`strings.TrimSpace` is not JS `trim()`**: it strips U+0085 and keeps U+FEFF, the opposite of
  JS on both. Use `jsToLower` and `jsTrim`.
- **Invalid UTF-8.** JS strings are UTF-16 and cannot hold it; Go strings can. `for range` gives
  one U+FFFD per bad byte, while `TextDecoder` and Rust's `from_utf8_lossy` give one per maximal
  ill-formed subpart (WHATWG). The public functions sanitize input with the WHATWG rule first
  (`sanitize` in `words.go`), so Go and Rust read the same bytes as the same text.
- **`at()` returns -1, not 0.** Out-of-range lookups return `noRune` (-1), which is not a code
  point and fails every class test. Returning 0 would be wrong: U+0000 is real input and must be
  treated as a character.
- **Typed strings remove Rust's `RawTrack` split.** Enums are `type VersionType string` and so on,
  so a version type or junk kind introduced by `Keywords` travels to the output unchanged; the
  typed API needs no "unknown name" mapping.
- **Zero-value options must not hide a setting.** An option struct's zero value means the
  default, so a field whose zero value is also a real JS setting is a pointer: `FeatMarker
  *string` (a pointer to `""` is JS `featMarker: ""`) and `AudioSeconds *float64` (a pointer to 0
  is JS `audioSeconds: 0`), set with `trackparse.Ptr`. `ModeAuto` is `"auto"` and `""` means the
  function's default (auto for a parse, tracklist for a tracklist), so both can be asked for. JS
  reads an empty string as an unknown name; in Go any other unknown name says that.
  `TestTypedOptionsExpressEveryFixture` (`options_test.go`) maps every fixture's JSON options to
  the typed structs and requires the same output bytes as the JSON door.
- **Ordered slices for the two keyword maps.** `Keywords.VersionHeads` and `Keywords.Junk` are
  slices, read in JS `Object.entries` order (integer-like keys first, ascending, then insertion
  order; a repeated key keeps its first place and the last value). A Go map has no insertion order.
- **Stable sorts and no map iteration on output paths.** JS `sort` is stable, `sort.Slice` is not:
  use `slices.SortStableFunc` (go.yml greps for `sort.Slice(`). Never `range` over a map where the
  order can reach the output.
- **JSON bytes.** `encoding/json` escapes `<`, `>`, `&` and U+2028/U+2029 even inside a
  `MarshalJSON` result, so `json.Marshal(track)` is not byte-identical to `JSON.stringify` (the
  values are equal). `json.go` writes JS's bytes; `MarshalJSON` called directly, or an encoder with
  `SetEscapeHTML(false)`, keeps them.
- **Rounding.** Half up is `math.Floor(v*10^d + 0.5)`. `math.Round` differs on values such as
  `0.49999999999999994` and on negatives.

Hazards the C port ran into. Some were planned for before the port started, the rest were found by the
sanitizers, the 32-bit, ARM64 and MSVC builds, the amalgamation, compare-ports and fuzz-ports:

- **FMA contraction.** GCC in GNU mode defaults to `-ffp-contract=fast`, so
  `floor(v * 10^d + 0.5)` can become a fused multiply-add (ARM64, or x86 with FMA) and round
  differently. GCC also ignores `#pragma STDC FP_CONTRACT OFF`. CMake passes `-ffp-contract=off`
  (`/fp:precise` on MSVC), `num.c` sets the pragma for Clang and `fp_contract(off)` for MSVC, and
  `tp_half_up_units` stores the product in a `volatile` before the add (as `tl_times.c` does for
  its scaled whole seconds), so an amalgamation compiled without the flag rounds the same.
- **Locale.** `strtod`, `printf("%g")`, `isalpha` and `tolower` follow `LC_NUMERIC` / `LC_CTYPE`:
  a German locale writes `3167,5`, a Turkish one lowercases `I` to dotless `ı`. `src/` has no
  `<ctype.h>`, no `strto*` / `ato*`, no `printf` family and no `setlocale` (the bans grep in
  `c.yml`; comments are exempt). `test_locale` compares every fixture output after
  `setlocale(LC_ALL, "")` and under `de_DE.UTF-8` / `tr_TR.UTF-8` with the `C` locale's.
- **Numbers by hand.** No C function writes JavaScript's shortest round-trip digits, and `strtod`
  is out (locale). `num.c` parses decimal strings to the correctly rounded double (a fast path
  when the digits fit in 2^53 and the power of ten is exact, exact big-integer arithmetic
  otherwise, the dropped digits as one sticky digit) and writes `Number#toString` (shortest
  digits, then JS's exponent rules: `1e+21`, `5e-324`, `-0` as `0`). `test_num` checks both
  against Node (`scripts/dump_numbers.mjs`; the committed sample is 2,000 cases, run it with a
  larger `--n` after touching `num.c`).
- **x87 excess precision.** 32-bit x86 without SSE2 computes in 80 bits (`FLT_EVAL_METHOD == 2`)
  and double-rounds. `num.c` has an `#error` unless `FLT_EVAL_METHOD` is 0, CMake adds
  `-msse2 -mfpmath=sse` on 32-bit x86, and CI has an `-m32` job.
- **`char` signedness.** `char` is signed on x86 and unsigned on ARM. Every byte the pipeline
  inspects is `unsigned char`; ARM64 CI catches a slip.
- **`qsort` is not stable.** `tp_sort_stable` (a merge sort) everywhere; the bans grep rejects
  `qsort(`.
- **Out of memory with `setjmp` / `longjmp`, not sticky arenas.** The plan had arenas that stay
  failed and a pipeline that finishes on empty data. What shipped: each public call opens a
  `tp_scope` (an arena plus a `jmp_buf`), `tp_alloc` never returns `NULL` and `longjmp`s to the
  scope when the system allocator fails, and the scope frees the arena and returns `NULL`. So the
  pipeline has no `NULL` checks and no `free`, and must never hold anything but arena memory (no
  `malloc`, no `FILE *`). Scratch memory is not freed within a call, except where a loop
  builds throwaway values: `tp_arena_mark` / `tp_arena_release` rewind the arena (the
  `knownArtists` search in `context.c` peaked at 1 GB without it). A function that calls `setjmp` must keep no
  local that changes between `setjmp` and the `longjmp` (GCC's `-Wclobbered`): put the armed body
  in a function of its own, or make the local `volatile` (`void *volatile built` in
  `tp_once_get`). Setters build what they add under a scope and commit only when every allocation
  succeeded. `test_oom` fails the n-th allocation for every n on about 50 inputs, also with the
  default tables not built yet ("cold"), and checks the result or `NULL` and that every block is
  freed.
- **Result blocks in two passes.** Each result is one allocation that its `_free` releases: the
  same fill code runs once to measure (its writes land in the scratch arena) and once into a block
  of exactly that size. Nothing in a result points into another result or into the input.
- **Lazy tables without `pthread_once`.** `PTHREAD_ONCE_INIT` is not all-zero bytes everywhere
  (macOS), and a table build that ran out of memory must be retried by a later call. `tp_once_get`
  uses one process-wide mutex (an SRW lock on Windows) to read and publish the value, runs the
  build outside the lock, and lets the loser of a race free its arena. `test_threads` runs under
  ThreadSanitizer in CI.
- **One translation unit.** The installed library is built from the amalgamation, where
  `TP_PRIVATE` is `static`, so only `trackparse_*` leaves even a static library (the `exports` test
  checks with `nm`, CI with the shared build too). Consequences: two files may not define the same
  file-local name, struct tag or typedef (`amalgamate.mjs` fails and names both files); unused
  static functions need `TP_UNUSED` (and MSVC's C4505 is off there); and the generated tables use
  `TP_PRIVATE_DATA`, because a `static` tentative declaration in a header needs the complete type,
  so the arrays are declared with their `_N` sizes.
- **Source charset and trigraphs.** MSVC reads source files in the system code page, so every
  generated string and every non-ASCII literal is a `\xNN` escape (and the build passes `/utf-8`
  anyway). A hex escape swallows the hex digits after it, so `c_lit.mjs` splits the literal
  (`"\xc3" "a"`). GCC in ISO mode (`-std=c11`) reads trigraphs, and the data has `??` (the
  unknown tokens `?`, `??`, `???`), so `c_lit.mjs` writes every `?` as `\?`.
- **C++ keywords in a C header.** The header is also compiled as C++ (by the wrapper and by C++
  users), so no name may be a C++ keyword: the flag is `explicit_`, the wrapper's enum values are
  `auto_`, and its delete edit is `delete_line()`.
- **Name clashes inside the API.** `trackparse_version` is the type of a track's version, so the
  library's version function is `trackparse_library_version()`; check a new function name
  against the type names first.
- **Unicode tables shared with Go.** `unicode_derive.mjs` is a copy of the derivation in
  `go/scripts/gen_unicode.mjs`; both generators write the same sample, and `c.yml` `cmp`s
  `c/tests/data/unicode/cases.jsonl` with `go/testdata/unicode/cases.jsonl`. Change both together.
- **Typed edits to loose ones.** Go turns a typed edit into its JSON form and parses it back; C
  has no JSON reader in the library, so `tp_edit_json` builds that value directly: a NaN or
  infinite `seconds` becomes null (`edit-invalid`, as `JSON.stringify` would make it), `-0`
  becomes `0`, and `lines` is present only when `has_lines` is set.
- **32-bit widths.** Go's `int` is `ptrdiff_t`, the JS-number edit fields are `int64_t`; they
  differ on 32-bit, so every mix needs a cast, and `-Wconversion` with `-Werror` on the `-m32` job
  holds the line.
- **Sanitizer combinations.** ThreadSanitizer cannot run with ASan, and MemorySanitizer needs an
  instrumented C++ standard library for the C++ targets, so TSan and MSan are separate CMake
  options and the MSan job builds the C programs only.

R13 (tracklists) notes for a new port:

- **Two passes per text.** First a cheap *probe* per line: the R13.2 time scan, then R1, R2 and R4
  only (`probe` in `js/src/parser.ts`), to learn whether R4.2 took a position and whether the
  skeleton R6 would search has a spaced dash. Those facts decide the list context (R13.4.2: at
  least half of the candidate lines have a spaced dash) and the bare positions (R13.5). Only then
  is each line parsed once, with the list-context flag passed into R6.10. Testing ` - ` on `raw`
  instead of the skeleton gets `00:00 - Intro` and `01 - Title` wrong.
- **Line split is LF / CRLF / CR only.** U+2028, U+2029 and U+0085 are R0.2 whitespace but not
  line breaks. `raw` is never normalized; R1 runs inside the per-line `parse` only.
- **Suggestion search** (R13.7) is two steps: the out-of-order line's own time between its timed
  neighbours, then, only if that found no candidate at all, the previous timed line's time. Change
  1 digit, then 2 (never fraction digits); only the smallest digit count with any candidate counts,
  and exactly one candidate gives a suggestion. On the real corpus this second step is what finds
  `01:22:21` → `01:02:21`.
- **Numbers.** Fractional seconds are the correctly rounded double of the decimal string (JS
  `Number()`, Python `float()`); whole values must serialize as integers (`3167`, not `3167.0`).
  Rewriting rounds half up with `floor(v · 10^d + 0.5)`, never a language `round()` (Python's is
  banker's rounding). Edit fields follow JS number semantics: a bool is not a number, `null` and
  non-finite values make the edit `edit-invalid` (`js_number` in `_tracklist_options.py`).
- **Uppercase** for R6.10's tight dash is general category Lu (`unicodedata.category(c) == "Lu"`).
- **No UTF-16 positions** in R13: everything is strings and line numbers, so the `utf16_len`
  hazard above does not apply here.
- **Time ceilings.** R13.11 asks for linear time; each port's suite picks its own 10,000-line
  ceilings: `parseTracklist` JS 3 s, Python 15 s; `applyEdits` (shift + sort, 2,000 edits) JS 1 s,
  Python 2 s / 5 s; Go 3 s and 1 s, ten times that under `-race` (`go/bench_test.go`); C 3 s and
  1 s, ten times that in a sanitizer build or with `TRACKPARSE_SLOWDOWN=<n>`
  (`c/tests/test_properties.c`). The Rust ceilings are in `rust/tests/tracklist_properties.rs`.

## Versioning and release

Releases are automated with [release-please](https://github.com/googleapis/release-please):

1. Feature PRs are **rebase-merged**, so every commit lands on `main` and becomes its own
   changelog line: each commit message must be a conventional commit, and so must the PR title
   (`pr-title.yml` enforces the title). Release PRs (`chore: release main`) are squash-merged. Types: `feat`, `fix`, `perf`, `revert`, `docs` (shown in the changelog) and `refactor`,
   `test`, `build`, `ci`, `chore` (hidden). Scopes: `js`, `python`, `rust`, `go`, `c`, `spec`, `generator`, `fixtures`, `site`, `ci`, `deps`…
2. On every push to `main`, `release.yml` updates a **release PR** (`chore: release main`) that
   bumps `js/package.json`, `spec/VERSION`, `SPEC_VERSION` in `js/src/data.generated.ts`, the
   Python, Rust, Go and C version files (below), and writes `js/CHANGELOG.md` / `spec/CHANGELOG.md` /
   `python/CHANGELOG.md` / `rust/CHANGELOG.md` / `go/CHANGELOG.md` / `c/CHANGELOG.md`.
3. **Merging the release PR** creates tags `js-vX.Y.Z`, `spec-vX.Y.Z`, `python-vX.Y.Z`,
   `rust-vX.Y.Z`, `go/vX.Y.Z` and `c-vX.Y.Z`, GitHub Releases with the changelog as notes, then publishes
   `trackparse` to npm and to PyPI via trusted publishing (OIDC, no stored token), attaches the
   tarball / wheel + sdist and appends install instructions to each release. The crates.io job
   (`publish-crates`) runs only when the repository variable `CRATES_PUBLISH` is `true` (see
   below). The Go module needs no upload: the tag is the release (see below). The C library has
   no registry: `publish-c` attaches its files to the GitHub Release (see below). For a bigger
   release, add `.github/release-notes/X.Y.Z.md` beforehand: it is prepended to the notes.

Version rules:

- `js` (the reference implementation) and `spec` are **linked**: always the same version.
  `spec.yml` fails if `js/package.json` and `spec/VERSION` differ.
- While 0.x: `feat` and breaking changes bump the **minor**, `fix`/`perf` bump the patch. Changing an
  existing fixture expectation is a behaviour change → `feat`. Adding fixtures for behaviour that
  already passes is not.
- `python` is **linked** too: same version as `js` and `spec`. The release PR also bumps
  `python/pyproject.toml`, `__version__` in `python/src/trackparse/__init__.py`, `SPEC_VERSION`
  in `python/src/trackparse/_data.py` and the package's own entry in `python/uv.lock`, and writes `python/CHANGELOG.md`. Merging it tags
  `python-vX.Y.Z` and publishes to PyPI via trusted publishing (environment `pypi`), with the wheel
  and sdist attached to the release. `spec.yml` checks that all six versions match (js, spec,
  python, rust, go, c; for c it reads `c/VERSION`, `CMakeLists.txt`, `TRACKPARSE_VERSION`, the
  `_MAJOR` / `_MINOR` / `_PATCH` macros and `TP_SPEC_VERSION`).
- `rust` is **linked** as well: a release-please component (`release-type: rust`) in the same
  `linked-versions` group. The release PR bumps `rust/Cargo.toml` (the line marked
  `x-release-please-version`) and `SPEC_VERSION` in `rust/src/data.rs`, and writes
  `rust/CHANGELOG.md`. Merging it tags `rust-vX.Y.Z` and creates the GitHub Release. The release PR
  also bumps the crate's own entry in the committed `rust/Cargo.lock`.
- **crates.io publishing** is the `publish-crates` job in `release.yml` (environment `crates`:
  version check, `cargo test --all-features`, `cargo package`, `cargo publish` with a token from
  crates.io trusted publishing, the `.crate` file attached to the release). It runs only when the
  repository variable `CRATES_PUBLISH` is `true`, which it has been since 0.5.0. The trusted
  publisher on crates.io is `4matic/trackparse`, workflow `release.yml`, environment `crates`.
  0.4.0 was published by hand, because crates.io can only configure trusted publishing for a
  crate that already exists. With the variable off, a release still tags `rust-vX.Y.Z` but skips
  the job.
- `go` is **linked** as well: a release-please component (`release-type: go`, which bumps no
  version file of its own) in the same `linked-versions` group. The release PR bumps `SpecVersion`
  in `go/data_gen.go` (the line marked `x-release-please-version`, which
  `go/scripts/gen_data.mjs` writes, so `--check` stays clean after the bump) and writes
  `go/CHANGELOG.md`. The component sets `"tag-separator": "/"`, so its tag is `go/vX.Y.Z` and its
  GitHub Release is named `go: vX.Y.Z`. The go command only finds a module in the `go/`
  subdirectory under tags with exactly that prefix: `go-v0.6.0` would be ignored. The release
  workflow outputs keep the path as their key (`go--release_created`, `go--tag_name`,
  `go--version`).
- **Go publishing is the tag.** There is no registry upload and no token: the module proxy
  (`proxy.golang.org`) fetches `go/vX.Y.Z` on the first request, and the checksum database
  (`sum.golang.org`) records its hash. The `publish-go` job in `release.yml` (environment `go`)
  checks out the tag, checks that `SpecVersion`, `spec/VERSION` and the tag agree and that
  `gen_data.mjs --check` passes, runs `go vet` and `go test`, makes that first request with
  retries (`GOPROXY=https://proxy.golang.org go list -m github.com/4matic/trackparse/go@vX.Y.Z`),
  runs `go get` and a small program from a clean module, requests the version's `.info` from the
  proxy (pkg.go.dev adds versions it sees there; the page can take a few minutes), and appends
  install notes to the GitHub Release. The 0.6.0 release was the first to run it, and it passed. **A published Go version is permanent**: the proxy and the
  checksum database keep the tag's content forever, even if the tag is deleted or moved. Never
  move or re-create a `go/v…` tag. A bad version can only be marked with a `retract` directive in
  `go/go.mod`, released in a new version.
- `c` is **linked** as well: a release-please component (`release-type: simple`,
  `version-file: VERSION`, so `c/VERSION`) in the same `linked-versions` group, with `extra-files`
  `CMakeLists.txt` (the `project(trackparse VERSION …)` line marked `x-release-please-version`),
  `include/trackparse.h` (`TRACKPARSE_VERSION` with `x-release-please-version`, and
  `TRACKPARSE_VERSION_MAJOR` / `_MINOR` / `_PATCH` with `x-release-please-major` / `-minor` /
  `-patch`) and `src/data_gen.h` (`TP_SPEC_VERSION`, which `c/scripts/gen_data.mjs` writes with the
  marker, so `--check` stays clean after the bump). The release PR writes `c/CHANGELOG.md`, and
  merging it tags `c-vX.Y.Z` (the default `-` separator). C was first tagged at 0.7.0, a release
  with no files (`publish-c` failed on a test, see below); 0.7.1 is the first with files. The
  manifest starts C at the linked 0.6.1, so its first changelog entry (0.7.0) links a `c-v0.6.1` tag
  that never existed, as Go's and Rust's first entries did, and lists every commit under `c/`.
- **C publishing is files on the GitHub Release.** The `publish-c` job in `release.yml`
  (environment `c`, every action pinned by SHA) checks out the tag, checks that `c/VERSION`, the
  CMake version, `TRACKPARSE_VERSION`, `TP_SPEC_VERSION`, `spec/VERSION` and the tag agree and that
  both codegen `--check`s pass, runs the CMake build and `ctest` from the repository, then builds
  `trackparse-c-X.Y.Z.tar.gz` (`git archive` of `c/` plus the amalgamation in `dist/`, so it
  builds without Node and without `../spec`, where the fixture tests skip) and
  `trackparse-c-X.Y.Z-amalgamation.zip` (`trackparse.c`, `.h`, `.hpp`, `LICENSE`), writes
  `SHA256SUMS`, builds and tests the tarball alone, installs it and builds a program with
  pkg-config, builds the amalgamation alone with `-Wall -Wextra -Werror`, attests build
  provenance, uploads the three files and appends a FetchContent snippet with the tarball's hash
  to the release notes. **Release files are permanent**: package recipes and FetchContent users
  pin the tarball's hash, so the job never replaces a file that is already attached, and a bad
  release gets a new patch version, never a re-upload.
  The FetchContent examples pin a version by hand: the `URL` lines in `README.md`,
  `c/README.md` and `start/getting-started.mdx` (and the amalgamation file name there). After a
  release, point them at the new `c-vX.Y.Z` files (the `update-numbers` skill has the steps, and
  the examples that name a minor version: `find_package(trackparse 0.8 …)` and the soname in
  `c/README.md`, the pin examples in the js, python and rust READMEs); the install switch (`site/src/lib/lang.ts`)
  follows `js/package.json` on its own.
- **A publish job failed after the tags were created?** Fix the cause on `main` with a hidden commit
  type (`ci`/`chore`, so no new release), then re-run publishing for the existing tag:
  `gh workflow run release.yml -f python_tag=python-vX.Y.Z` (PyPI) or
  `-f rust_tag=rust-vX.Y.Z` (crates.io) or `-f go_tag=go/vX.Y.Z` (the Go checks, proxy request
  and release notes; the module itself was published by the tag) or `-f c_tag=c-vX.Y.Z` (builds
  the C files again and uploads only the ones that are missing). The npm job always republishes from a fresh release; a
  failed npm publish needs the same treatment by hand.
- **Things the 0.5.0, 0.6.0 and 0.7.0 releases taught:**
  - The release PR is opened with `GITHUB_TOKEN`, so no CI runs on it and GitHub shows it as
    `UNSTABLE`. That is expected; `main` was green when it was generated. It also means a test
    whose expected output holds the version passes on `main` and fails only in the publish job,
    after the tags exist: `c/examples/json.expected` held `0.6.1`, and `publish-c` for
    `c-v0.7.0` stopped with no files attached. Write `@TRACKPARSE_VERSION@` in an expected file
    (`run_example.cmake` and `consumer_check.cmake` fill in `c/VERSION`), never a version.
  - A `docs:` commit under `js/`, `python/`, `rust/`, `go/` or `c/` (a package README) opens a release PR. A
    commit that touches only the root README, `AGENTS.md`, `site/` or `.github/` does not.
  - A component's first changelog lists every commit that ever touched its folder, because there
    is no earlier tag to start from.
  - crates.io refuses to publish until the account has a verified email address.
  - After a release, check every registry by API, not by badge: `registry.npmjs.org`,
    `pypi.org/pypi/trackparse/json`, `crates.io/api/v1/crates/trackparse`, and the Go proxy:
    `proxy.golang.org/github.com/4matic/trackparse/go/@v/list`.
  - The Go component's first changelog (0.6.0) links `go/v0.5.1...go/v0.6.0`, a tag that never
    existed (the manifest started Go at the linked 0.5.1), as rust's first entry linked
    `rust-v0.4.0`. Leave it: changelogs are not edited by hand, and the next entry links real tags.
  - pkg.go.dev shows a module's documentation only when it detects a license file in the module
    zip, and the zip of a module in `go/` holds only that folder: the root `LICENSE` is not in it.
    `go/LICENSE` is a copy of it; keep the two the same. Since the zip of a published version
    never changes, a missing license can only be fixed by a new version.
  - Go has no registry badge with a version. The root README's "go module" badge reads the GitHub
    tags (`github/v/tag/4matic/trackparse?filter=go%2Fv*`) and shows the whole tag, `go/v0.6.0`.
  - Don't force-push a PR branch to pick up `main`: GitHub's rebase-merge rebases it when there
    are no conflicts.
- **Agents never merge release PRs, publish, push tags or bump versions on their own initiative.**
  Merging the release PR is the maintainer's publish decision.

## Code style

- Small, single-purpose functions; scanners over code points instead of clever regexes.
- Cite rule IDs in comments (`// R6.2: peel version suffixes`) so code, spec and fixtures can be
  cross-referenced.
- JS: TypeScript strict, Biome formatting (2 spaces, double quotes, 100 columns), no runtime
  dependencies, ES2020 target, ESM + CJS via tsup.
- Python: ruff (100 columns), `mypy --strict`, no runtime dependencies, Python 3.9 syntax.
- Rust: rustfmt (100 columns), clippy with `-D warnings`, MSRV 1.74, `unicode-normalization` as
  the only required dependency, no `unsafe`. `unwrap`, `expect`, `panic!` and indexing are denied
  in `src/` (R0.8): use `get`, iterators and `Option`.
- Go: `gofmt`, `go vet` and staticcheck clean, `go 1.22` in `go.mod`, no `require` lines (no
  dependencies), no `unsafe`, no cgo. Sorts are stable (`slices.SortStableFunc`, never
  `sort.Slice`); no `range` over a map on a path that reaches the output. No `recover()` in the
  library: a panic is a bug to fix, found by fuzzing and the differential run, not hidden. No
  `init()` except `wire_hook.go`, which only `-tags trackparse_wire` builds. Go has
  no lint against indexing, so look up code points with `at()` (it returns -1 out of range).
  Every exported identifier has a doc comment; examples are `Example` functions with `// Output:`.
- C: C11 (`CMAKE_C_EXTENSIONS OFF`), clang-format 19.1.7 (`c/.clang-format`, 100 columns) on every
  file except the generated `_gen.c` / `_gen.h`, and warning-free under `-Wall -Wextra -Wpedantic
  -Wshadow -Wconversion -Wno-sign-conversion` (MSVC `/W4`), with `-Werror` / `/WX` in CI. The bans
  grep in `c.yml` keeps `<ctype.h>`, `qsort`, `strto*`, `ato*`, the `printf` family, `setlocale`
  and `localeconv` out of `src/`. Every internal function and global is `TP_PRIVATE` (or `static`),
  generated tables `TP_PRIVATE_DATA`; file-local names are unique across `src/` (the amalgamation
  shares one scope). Memory in `src/` comes from `tp_alloc` only (no `malloc` or `free` in the
  pipeline); look up code points with `at()`-style helpers that return `TP_NORUNE` (-1) out of
  range; no recursion except the depth-bounded JSON writer. Public names start with `trackparse_`
  / `TRACKPARSE_` and are never C++ keywords; every public declaration has a doc comment in
  `trackparse.h`, and a new result field is appended at the end of its struct (ABI). No `assert` or
  `exit` in the library, and out of memory returns `NULL`; the one `abort` is `tp_alloc` called
  outside an armed scope, which is a bug in the library, not an input.
- Public types in `js/src/types.ts`, `python/src/trackparse/types.py`, `rust/src/types.rs`,
  `go/types.go` and `c/include/trackparse.h` (plus the wrapper `trackparse.hpp`) mirror the schemas;
  change them together.
- No `throw` (or panic) on any input path. Bad options fall back to defaults.

## Definition of done

- [ ] SPEC.md updated (rule text and IDs) when behaviour changed
- [ ] Handwritten fixtures cite the rules; generator updated and regenerated if relevant
- [ ] `pnpm test`, `pnpm lint`, `pnpm --filter trackparse typecheck` pass
- [ ] `pnpm conformance` is 100%; `js/test/skip.json` did not grow
- [ ] `pnpm gen:check` and `pnpm --filter @trackparse/fixture-gen validate` pass
- [ ] Python: `gen_data.py --check`, ruff, `mypy --strict src` and `pytest` pass; conformance is
      100%; `python/tests/skip.json` did not grow
- [ ] Rust: `gen_data.mjs --check`, `cargo fmt --check`, clippy and `cargo test` pass; the
      `TRACKPARSE_REPORT=1` report is 100%; `rust/tests/skip.json` did not grow
- [ ] Go: `gen_data.mjs --check`, `gen_unicode.mjs --check`, `gofmt -l` empty, `go vet`, staticcheck
      and `go test -race ./...` pass; the `TRACKPARSE_REPORT=1` report is 100%;
      `go/testdata/skip.json` did not grow
- [ ] C: `gen_data.mjs --check`, `gen_unicode.mjs --check`, clang-format 19.1.7 and the bans grep
      clean, the amalgamation writes, `ctest` passes with `-DTRACKPARSE_WERROR=ON` and again
      under `-DTRACKPARSE_SANITIZE=ON`; the `TRACKPARSE_REPORT=1` report is 100%;
      `c/tests/skip.json` did not grow
- [ ] `node scripts/compare-ports.mjs` reports 0 differences (all five ports)
- [ ] `pnpm --filter trackparse size` and `check:package` pass
- [ ] `node scripts/numbers.mjs` says the docs agree with the repo (fixture and test counts, sizes)
- [ ] R13 changes: `node scripts/corpus-check.mjs` passes when you have the corpus
- [ ] Conventional commits and PR title; `feat` if any fixture expectation changed
- [ ] Site pages (`site/src/content/docs`) and READMEs updated in the same PR, examples in
      JavaScript, Python, Rust, Go and C tabs with real output, `**Docs:**` links still pointing at existing
      pages, `pnpm docs:build` passes
