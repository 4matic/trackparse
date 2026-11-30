/** R6: artist/title separator, including R6.2 suffix peeling (shared with R8.2). */
import { type Classification, classify } from "./classify.js";
import { type Ctx, isKnownArtist, warn } from "./context.js";
import {
  concatSkel,
  groupAt,
  hasGroup,
  PH,
  type Segment,
  type Skel,
  sliceSkel,
  splitAtSpacedDashes,
  trimSkel,
} from "./scanner.js";
import type { Mode } from "./types.js";
import {
  collapseSpaces,
  inVocab,
  isLetterAt,
  isLetterBefore,
  isUpperAt,
  isWhitespace,
  splitWords,
  yearOf,
} from "./words.js";

export type Peelable = Extract<Classification, { kind: "junk" | "flag" | "year" | "versions" }>;

export interface Peeled {
  cls: Peelable;
  raw: string;
  pos: number;
}

/** R6.2 classification of a bare dash segment: placeholders make it Unknown. */
function classifySegment(seg: Skel, ctx: Ctx): Classification {
  if (hasGroup(seg)) return { kind: "unknown" };
  const text = collapseSpaces(seg.text);
  return classify(text, { source: "title", delimiter: "-", pos: seg.pos[0] ?? 0 }, ctx);
}

function isPeelable(c: Classification): c is Peelable {
  return c.kind === "junk" || c.kind === "flag" || c.kind === "year" || c.kind === "versions";
}

/**
 * R6.2 / R8.2: peel classifiable suffixes off the right end. `relaxed` drops conditions
 * (i)–(iv) (R8.2 with an artist side). Returns the remaining segments and the peeled
 * suffixes, left to right.
 */
export function peelSuffixes(
  segments: Segment[],
  relaxed: boolean,
  ctx: Ctx,
): { remaining: Segment[]; peeled: Peeled[] } {
  const remaining = [...segments];
  const peeled: Peeled[] = [];
  while (remaining.length >= 2) {
    const last = remaining[remaining.length - 1] as Segment;
    const cls = classifySegment(last.skel, ctx);
    if (!isPeelable(cls)) break;
    const words = splitWords(last.skel.text);
    // (ii) does not apply to prefix-form versions (`Andy C b2b Hedex - Live at Printworks`).
    const prefixForm = cls.kind === "versions" && cls.versions.every((v) => v.prefixForm);
    const ok =
      relaxed ||
      remaining.length - 1 >= 2 ||
      (words.length >= 2 && !prefixForm) ||
      words.some((w) => yearOf(w) !== null) ||
      cls.kind === "junk";
    if (!ok) break;
    peeled.unshift({ cls, raw: collapseSpaces(last.skel.text), pos: last.skel.pos[0] ?? 0 });
    remaining.pop();
  }
  return { remaining, peeled };
}

export interface SeparatorResult {
  artist: Skel | null;
  title: Skel;
  /** A separator split the string (R6.3–R6.7): R8.2 peels without conditions. */
  split: boolean;
  peeled: Peeled[];
}

export interface SeparatorInput {
  skel: Skel;
  mode: Mode;
  uploader: Skel | null;
  /**
   * R13.4.2 list context (internal, set only by the tracklist module): enables the R6.10 tight
   * `letter-Uppercase` dash in tracklist mode.
   */
  listContext?: boolean;
  /**
   * R8.7: `skel` is the head before a bullet suffix. Its first spaced dash always separates, as
   * in R6.10 (no R6.2 peeling), in every mode.
   */
  bulletHead?: boolean;
}

function nonEmpty(s: Skel): Skel | null {
  const t = trimSkel(s);
  return t.text.length > 0 ? t : null;
}

function splitAt(s: Skel, cutStart: number, cutEnd: number): { artist: Skel | null; title: Skel } {
  return { artist: nonEmpty(sliceSkel(s, 0, cutStart)), title: trimSkel(sliceSkel(s, cutEnd)) };
}

export function findSeparator(input: SeparatorInput, ctx: Ctx): SeparatorResult {
  const { skel, mode } = input;
  const segments = splitAtSpacedDashes(skel, true);
  if (mode === "tracklist" || input.bulletHead === true) {
    const first = firstDashSplit(skel, segments);
    if (first) return first;
  }
  if (mode === "tracklist")
    return tracklistSeparator((segments[0] as Segment).skel, input.listContext === true, ctx);
  const { remaining, peeled } = peelSuffixes(segments, false, ctx);

  // R6.3
  if (remaining.length >= 2) {
    const first = remaining[0] as Segment;
    const second = remaining[1] as Segment;
    const lastSeg = remaining[remaining.length - 1] as Segment;
    const artist = first.skel.text.length > 0 ? first.skel : null;
    const title = sliceSkel(skel, second.start, lastSeg.end);
    return { artist, title, split: artist !== null, peeled };
  }

  const rest = (remaining[0] as Segment).skel;
  const other = splitWithoutSpacedDash(rest, mode, ctx);
  if (other) return { ...other, split: other.artist !== null, peeled };

  // R6.8: the uploader fallback does not warn noSeparator.
  const artist = mode === "youtube" ? input.uploader : null;
  if (rest.text.length > 0 && artist === null) warn(ctx, "noSeparator");
  return { artist, title: rest, split: false, peeled };
}

/**
 * R6.10 / R8.7: the first spaced dash always separates (no R6.2 peeling; R8.2 still peels later
 * suffixes on the title side). Null without a spaced dash.
 */
function firstDashSplit(skel: Skel, segments: Segment[]): SeparatorResult | null {
  if (segments.length < 2) return null;
  const first = segments[0] as Segment;
  const second = segments[1] as Segment;
  const lastSeg = segments[segments.length - 1] as Segment;
  const artist = first.skel.text.length > 0 ? first.skel : null;
  const title = sliceSkel(skel, second.start, lastSeg.end);
  return { artist, title, split: artist !== null, peeled: [] };
}

/**
 * R6.10: tracklist mode without a spaced dash (`firstDashSplit` handles one): R6.4, then the
 * first `_-_`, then (list context only) the last tight `letter-Uppercase` dash; both of these
 * warn `unspacedDashSplit`.
 */
function tracklistSeparator(rest: Skel, listContext: boolean, ctx: Ctx): SeparatorResult {
  const asym = asymmetricDash(rest.text);
  if (asym >= 0) {
    warn(ctx, "asymmetricDashSplit");
    const parts = splitAt(rest, asym, asym + 1);
    return { ...parts, split: parts.artist !== null, peeled: [] };
  }
  const underscore = rest.text.indexOf("_-_");
  if (underscore >= 0) {
    warn(ctx, "unspacedDashSplit");
    const parts = splitAt(rest, underscore, underscore + 3);
    return { ...parts, split: parts.artist !== null, peeled: [] };
  }
  if (listContext) {
    const tight = tightUpperDash(rest.text);
    if (tight >= 0) {
      warn(ctx, "unspacedDashSplit");
      const parts = splitAt(rest, tight, tight + 1);
      return { ...parts, split: parts.artist !== null, peeled: [] };
    }
  }
  if (rest.text.length > 0) warn(ctx, "noSeparator");
  return { artist: null, title: rest, split: false, peeled: [] };
}

/**
 * R6.10: the last `-` with a letter (R0.6) on its left and an uppercase letter (Lu) on its right,
 * as in R6.7 (`Jay-Z-Numb` → `Jay-Z` / `Numb`).
 */
function tightUpperDash(t: string): number {
  for (let i = t.length - 2; i >= 1; i--) {
    if (t[i] !== "-") continue;
    if (isLetterBefore(t, i) && isUpperAt(t, i + 1)) return i;
  }
  return -1;
}

function splitWithoutSpacedDash(
  s: Skel,
  mode: Mode,
  ctx: Ctx,
): { artist: Skel | null; title: Skel } | null {
  const asym = asymmetricDash(s.text);
  if (asym >= 0) {
    warn(ctx, "asymmetricDashSplit");
    return splitAt(s, asym, asym + 1);
  }
  if (mode === "youtube") {
    const quoted = quotedTitle(s);
    if (quoted) {
      warn(ctx, "quotedTitleSplit");
      return quoted;
    }
    const by = bySplit(s, ctx);
    if (by >= 0) {
      warn(ctx, "bySplit");
      const parts = splitAt(s, by, by + 4);
      return { artist: parts.title.text.length > 0 ? parts.title : null, title: parts.artist ?? s };
    }
  }
  if (mode === "youtube" || mode === "filename") {
    const dash = unspacedDash(s, ctx);
    if (dash >= 0) {
      warn(ctx, "unspacedDashSplit");
      return splitAt(s, dash, dash + 1);
    }
  }
  return null;
}

/** R6.4: the first `-` with a space on exactly one side. */
function asymmetricDash(t: string): number {
  for (let i = 1; i < t.length - 1; i++) {
    if (t[i] !== "-") continue;
    const left = isWhitespace(t[i - 1]);
    const right = isWhitespace(t[i + 1]);
    if (left !== right) return i;
  }
  return -1;
}

/** R6.5: `Artist "Title" (extra)`. */
function quotedTitle(s: Skel): { artist: Skel | null; title: Skel } | null {
  const t = s.text;
  const open = t.indexOf('"');
  if (open <= 0) return null;
  const close = t.indexOf('"', open + 1);
  if (close < 0) return null;
  let artist = trimSkel(sliceSkel(s, 0, open));
  const last = artist.text[artist.text.length - 1];
  if (last === ":" || last === "-") artist = trimSkel(sliceSkel(artist, 0, artist.text.length - 1));
  const title = trimSkel(concatSkel(sliceSkel(s, open + 1, close), sliceSkel(s, close + 1)));
  return { artist: artist.text.length > 0 ? artist : null, title };
}

/**
 * R6.6: index of the space before the last usable ` by `. The right side must be non-empty and
 * not a single stopword (`Stand by Me`).
 */
function bySplit(s: Skel, ctx: Ctx): number {
  const t = s.text;
  for (let i = t.lastIndexOf(" by "); i > 0; i = t.lastIndexOf(" by ", i - 1)) {
    // Placeholder-only words (groups such as `(Official Video)`) don't count here.
    const right = splitWords(t.slice(i + 4)).filter((w) => w !== PH);
    if (right.length === 0) continue;
    if (right.length === 1 && inVocab(right[0] as string, ctx.t.stopwords)) continue;
    return i;
  }
  return -1;
}

/** R6.7: `Jay-Z-Numb` → the chosen unspaced dash index. */
function unspacedDash(s: Skel, ctx: Ctx): number {
  const t = s.text;
  const known = ctx.knownKeys.size > 0;
  // R0.8: the text before a candidate is rendered as the scan goes, not from the start for
  // every dash. `solid` counts its UTF-16 units other than whitespace and U+0300–U+036F. Each
  // of them leaves at least one unit in the R0.4 key (the text is NFC after R1, which this
  // relies on), so a prefix with more of them than the longest known key is not a known artist
  // and its key is not built.
  let prefix = "";
  let solid = 0;
  let rendered = 0;
  let lastCandidate = -1;
  for (let i = 1; i < t.length - 1; i++) {
    if (t[i] !== "-" || isWhitespace(t[i - 1]) || isWhitespace(t[i + 1])) continue;
    if (!(t[i + 1] === '"' || isLetterAt(t, i + 1))) continue;
    if (known) {
      for (; rendered < i; rendered++) {
        const raw = groupAt(s, rendered)?.raw ?? (t[rendered] as string);
        prefix += raw;
        for (let k = 0; k < raw.length; k++) {
          const c = raw.charCodeAt(k);
          if (!isWhitespace(raw[k]) && (c < 0x300 || c > 0x36f)) solid++;
        }
      }
      if (solid <= ctx.knownKeyMaxLen && isKnownArtist(prefix, ctx)) return i;
    }
    lastCandidate = i;
  }
  return lastCandidate;
}
