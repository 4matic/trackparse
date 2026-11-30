/** R8: the title side. */
import { classify, junkKindOf, phraseKindOf, type VersionDraft } from "./classify.js";
import type { Ctx } from "./context.js";
import { type Credit, type PositionedYear, splitCredits } from "./credits.js";
import type { PositionedJunk } from "./mode.js";
import {
  groupsOf,
  isSpacedBulletAt,
  isSpacedDashAt,
  PH,
  removeGroups,
  renderSkel,
  type Segment,
  type Skel,
  sliceSkel,
  splitAtSpacedDashes,
  trimSkel,
} from "./scanner.js";
import { type Peeled, peelSuffixes } from "./separator.js";
import { isUnknownToken } from "./tables.js";
import type { Flags } from "./types.js";
import { collapseSpaces, splitWords, type WordSpan, wordSpans } from "./words.js";

/** Everything the title side (and R6.2 peeling) can extract. */
export interface Extracted {
  credits: Credit[];
  versions: VersionDraft[];
  junk: PositionedJunk[];
  years: PositionedYear[];
  flags: Pick<Flags, "explicit" | "clean" | "unknownArtist">;
}

export function emptyExtracted(): Extracted {
  return {
    credits: [],
    versions: [],
    junk: [],
    years: [],
    flags: { explicit: false, clean: false, unknownArtist: false },
  };
}

/** Record R6.2 / R8.2 peeled dash suffixes. */
export function addPeeled(out: Extracted, peeled: readonly Peeled[]): void {
  for (const p of peeled) {
    const c = p.cls;
    if (c.kind === "versions") out.versions.push(...c.versions);
    else if (c.kind === "junk") out.junk.push({ raw: p.raw, kind: c.junkKind, pos: p.pos });
    else if (c.kind === "flag") out.flags[c.flag] = true;
    else out.years.push({ year: c.year, pos: p.pos });
  }
}

export interface TitleSideInput {
  skel: Skel;
  /** An artist side was split off (R8.2 peels without conditions). */
  relaxed: boolean;
  youtube: boolean;
}

export interface TitleSideResult {
  title: string;
  unknownTitle: boolean;
}

export function parseTitleSide(input: TitleSideInput, out: Extracted, ctx: Ctx): TitleSideResult {
  let skel = input.skel;
  const removed = extractGroups(skel, out, ctx); // R8.1

  // R8.2
  const segments = splitAtSpacedDashes(skel);
  const { remaining, peeled } = peelSuffixes(segments, input.relaxed, ctx);
  addPeeled(out, peeled);
  const lastKept = remaining[remaining.length - 1] as Segment;
  skel = sliceSkel(skel, 0, lastKept.end);

  skel = extractUnbracketedCredits(skel, out, ctx); // R8.3
  skel = removeGroups(skel, removed);
  if (input.youtube) skel = stripTrailingJunk(skel, out, ctx); // R8.4

  const title = cleanupTitle(renderSkel(skel)); // R8.5
  return { title, unknownTitle: title.length > 0 && isUnknownToken(title, ctx.t) }; // R8.6
}

/** R8.1: classify every group; returns the positions of the groups to remove. */
function extractGroups(skel: Skel, out: Extracted, ctx: Ctx): Set<number> {
  const removed = new Set<number>();
  for (const { group } of groupsOf(skel)) {
    const site = { source: "title" as const, delimiter: group.open, pos: group.pos };
    const c = classify(group.inner, site, ctx);
    switch (c.kind) {
      case "versions":
        out.versions.push(...c.versions);
        break;
      case "junk":
        out.junk.push({ raw: group.inner, kind: c.junkKind, pos: group.pos });
        break;
      case "flag":
        out.flags[c.flag] = true;
        break;
      case "year":
        out.years.push({ year: c.year, pos: group.pos });
        break;
      case "feat":
      case "producer":
        out.credits.push(...c.credits);
        out.years.push(...c.years);
        if (c.unknown) out.flags.unknownArtist = true;
        break;
      case "unknown":
        continue;
    }
    removed.add(group.pos);
  }
  return removed;
}

interface MarkerHit {
  start: number;
  end: number;
  marker: string;
  role: "featured" | "producer";
}

/**
 * R8.3 markers, left to right, each with a space on both sides: feat markers from
 * `#titleMarkers` (`feat.`, `ft.`, `featuring` — undotted `feat`/`ft` stay text) and
 * producer markers from `#titleProducer` (`prod.`, `prod. by`, `produced by`, `prod.by`).
 */
function titleMarkers(s: Skel, ctx: Ctx): MarkerHit[] {
  const spans = wordSpans(s.text);
  const words = spans.map((w) => w.text);
  const hits: MarkerHit[] = [];
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i] as WordSpan;
    if (s.text[span.start - 1] !== " ") continue;
    let role: MarkerHit["role"] = "featured";
    let lastIndex = -1;
    const feat = ctx.t.titleFeatMarkers.matchAt(words, i);
    if (feat) {
      lastIndex = i + feat.length - 1;
    } else {
      const prod = ctx.t.titleProducerMarkers.matchAt(words, i);
      if (!prod) continue;
      role = "producer";
      lastIndex = i + prod.length - 1;
    }
    const last = spans[lastIndex] as WordSpan;
    if (s.text[last.end] !== " ") continue;
    hits.push({
      start: span.start,
      end: last.end,
      marker: s.text.slice(span.start, last.end),
      role,
    });
    i = lastIndex;
  }
  return hits;
}

/**
 * R8.3: `Title feat. X`, `Title prod. by Y` → credits, removed from the title. A list runs to
 * the next placeholder, the next marker of the other kind, or the end; later feat markers
 * inside a featured list are joiners (R7.2).
 */
function extractUnbracketedCredits(input: Skel, out: Extracted, ctx: Ctx): Skel {
  const markers = titleMarkers(input, ctx);
  if (markers.length === 0) return input;
  const n = input.text.length;
  // R0.8: both lookups below are tables built once, so thousands of markers stay linear.
  // nextGroup[k] is the first placeholder at or after k, or n.
  const nextGroup: number[] = new Array<number>(n + 1);
  nextGroup[n] = n;
  for (let k = n - 1; k >= 0; k--)
    nextGroup[k] = input.text[k] === PH ? k : (nextGroup[k + 1] as number);
  // nextOther[k] is the first marker after k of the other kind, or markers.length. Markers are
  // in text order and do not overlap, so every later marker starts after this one ends.
  const nextOther: number[] = new Array<number>(markers.length);
  for (let k = markers.length - 1; k >= 0; k--) {
    const after = markers[k + 1];
    nextOther[k] =
      after && after.role === (markers[k] as MarkerHit).role ? (nextOther[k + 1] as number) : k + 1;
  }
  const cuts: [number, number][] = [];
  let i = 0;
  while (i < markers.length) {
    const hit = markers[i] as MarkerHit;
    let listEnd = nextGroup[hit.end] as number;
    const other = markers[nextOther[i] as number];
    if (other && other.start < listEnd) listEnd = other.start;
    const list = trimSkel(sliceSkel(input, hit.end, listEnd));
    if (list.text.length > 0) {
      const r = splitCredits(
        list,
        {
          role: hit.role,
          source: "title",
          lead: hit.marker,
          splitWith: false,
          featMarkersJoin: hit.role === "featured",
        },
        ctx,
      );
      out.credits.push(...r.credits);
      out.years.push(...r.years);
      if (r.unknown) out.flags.unknownArtist = true;
      cuts.push([hit.start, listEnd]);
    } else {
      listEnd = hit.end;
    }
    while (i < markers.length && (markers[i] as MarkerHit).start < listEnd) i++;
  }
  // The cuts are in text order and do not overlap: copy what lies between them in one pass.
  cuts.push([n, n]);
  let text = "";
  const pos: number[] = [];
  let from = 0;
  for (const [start, end] of cuts) {
    text += input.text.slice(from, start);
    for (let k = from; k < start; k++) pos.push(input.pos[k] as number);
    from = end;
  }
  return { text, pos, groups: input.groups };
}

/**
 * R8.4: strip trailing unbracketed junk phrases (optionally after a lone `-` / `|`). Word spans are
 * computed once and walked backwards, so repeated junk stays linear (R0.8).
 */
function stripTrailingJunk(input: Skel, out: Extracted, ctx: Ctx): Skel {
  const skel = trimSkel(input);
  const spans = wordSpans(skel.text);
  const words = spans.map((s) => s.text);
  let end = spans.length; // words still in the title
  for (;;) {
    const m = ctx.t.junkPhrases.matchEnding(words, end);
    if (!m) break;
    const first = end - m.length;
    let keep = first;
    if (keep > 0 && isLoneEdge(words[keep - 1])) keep--;
    if (keep === 0) break; // never strip the whole title
    const from = spans[first]?.start ?? 0;
    const to = spans[end - 1]?.end ?? skel.text.length;
    out.junk.push({
      raw: collapseSpaces(skel.text.slice(from, to)),
      kind: m.entry.value,
      pos: skel.pos[from] ?? 0,
    });
    end = keep;
  }
  if (end === spans.length) return skel;
  return trimSkel(sliceSkel(skel, 0, spans[end - 1]?.end ?? 0));
}

function isLoneEdge(word: string | undefined): boolean {
  return word === "-" || word === "|";
}

function stripLoneEdges(s: string): string {
  const words = s.split(" ");
  while (words.length > 0 && isLoneEdge(words[0])) words.shift();
  while (words.length > 0 && isLoneEdge(words[words.length - 1])) words.pop();
  return words.join(" ");
}

/** R8.5 */
export function cleanupTitle(raw: string): string {
  let title = stripLoneEdges(collapseSpaces(raw));
  const q = title[0];
  if (title.length >= 2 && (q === '"' || q === "'") && title[title.length - 1] === q) {
    title = stripLoneEdges(collapseSpaces(title.slice(1, -1)));
  }
  return title;
}

// ---------------------------------------------------------------------------
// R8.7 Bullet suffix

export interface BulletSuffix {
  /** The working skeleton before the first cut, trimmed (R8.7.3). */
  head: Skel;
  label: string | null;
  /** Junk from the tail segments, with their positions in the normalized string (R9.7). */
  junk: PositionedJunk[];
}

/**
 * R8.7.1–R8.7.2: the head and tail segments when the rule fires, else null. Cuts at every
 * spaced bullet after the first spaced dash D, which must have text before it and after it.
 */
function bulletSegments(skel: Skel): Skel[] | null {
  const t = skel.text;
  if (t[0] === "-" && t[1] === " ") return null; // R6.1: D at the start, nothing before it
  let dash = -1;
  for (let i = 1; i < t.length - 1; i++) {
    if (isSpacedDashAt(t, i)) {
      dash = i;
      break;
    }
  }
  if (dash < 0) return null;
  const parts: Skel[] = [];
  let start = 0;
  for (let i = dash + 2; i < t.length - 1; i++) {
    if (!isSpacedBulletAt(t, i)) continue;
    parts.push(trimSkel(sliceSkel(skel, start, i)));
    start = i + 1;
  }
  if (parts.length === 0) return null;
  parts.push(trimSkel(sliceSkel(skel, start)));
  if (parts.some((p) => p.text.length === 0)) return null;
  // R8.7.2: the title part between D and the first bullet counts as a segment (`A - • L`).
  const head = parts[0] as Skel;
  if (head.text.length <= dash + 1) return null;
  return parts;
}

/** R8.7: cut a bullet suffix off the working skeleton (after R2 and R4, before R6). */
export function cutBulletSuffix(skel: Skel, ctx: Ctx): BulletSuffix | null {
  const parts = bulletSegments(skel);
  if (!parts) return null;
  const junk: PositionedJunk[] = [];
  let label: string | null = null;
  for (const part of parts.slice(1)) {
    // R8.7.4: junk groups go to junk; every other group stays verbatim.
    const removed = new Set<number>();
    for (const { group } of groupsOf(part)) {
      const kind = junkKindOf(splitWords(group.inner), ctx);
      if (!kind) continue;
      junk.push({ raw: group.inner, kind, pos: group.pos });
      removed.add(group.pos);
    }
    const rest = trimSkel(removeGroups(part, removed));
    if (rest.text.length === 0) continue;
    const text = collapseSpaces(renderSkel(rest));
    const pos = rest.pos[0] ?? 0;
    // R8.7.4: only junk phrases, connectors and year words (no genres, no label suffixes).
    const kind = phraseKindOf(splitWords(text), ctx.t.junkPhrases, ctx);
    if (kind) junk.push({ raw: text, kind, pos });
    else if (label === null) label = text;
    else junk.push({ raw: text, kind: "note", pos });
  }
  return { head: parts[0] as Skel, label, junk };
}
