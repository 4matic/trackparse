/** R9: assembly and dedup. */
import type { VersionDraft } from "./classify.js";
import type { Credit } from "./credits.js";
import type { Artist, ArtistRole, Version } from "./types.js";
import { dedupKey } from "./words.js";

const PRECEDENCE: Record<ArtistRole, number> = { primary: 2, featured: 1, producer: 0, remixer: 0 };

export function toArtist(c: Credit | Artist): Artist {
  return { name: c.name, role: c.role, joiner: c.joiner, source: c.source };
}

interface Entry {
  a: Artist;
  list: number;
  alive: boolean;
}

/** Adds `x` to the min-heap `h`. */
function heapPush(h: number[], x: number): void {
  let i = h.length;
  h.push(x);
  while (i > 0) {
    const parent = (i - 1) >> 1;
    const v = h[parent] as number;
    if (v <= x) break;
    h[i] = v;
    i = parent;
  }
  h[i] = x;
}

/** Removes the smallest value of the min-heap `h`. */
function heapPop(h: number[]): void {
  const x = h.pop() as number;
  const n = h.length;
  if (n === 0) return;
  let i = 0;
  for (;;) {
    let child = 2 * i + 1;
    if (child >= n) break;
    if (child + 1 < n && (h[child + 1] as number) < (h[child] as number)) child++;
    if ((h[child] as number) >= x) break;
    h[i] = h[child] as number;
    i = child;
  }
  h[i] = x;
}

/**
 * R9.2: keep the first occurrence. A later lower/equal-precedence duplicate is removed (R7.6
 * joiner inheritance); a later higher-precedence duplicate (role upgrade) gives the kept
 * entry its role, joiner and source, and the kept entry moves into that occurrence's list.
 */
export function dedupArtists(credits: readonly (Credit | Artist)[]): Artist[] {
  const entries: Entry[] = credits.map((c, i) => ({
    a: toArtist(c),
    list: "list" in c ? c.list : -1 - i,
    alive: true,
  }));
  // R0.8: each list keeps a min-heap of its entry indices, so "the first remaining name" costs
  // a logarithm, not a pass over every entry. A heap may hold indices of names that died or
  // moved to another list; they are dropped when they reach the top.
  const heaps = new Map<number, number[]>();
  const join = (list: number, x: number): void => {
    let h = heaps.get(list);
    if (!h) {
      h = [];
      heaps.set(list, h);
    }
    heapPush(h, x);
  };
  const member = (list: number, x: number): boolean => {
    const e = entries[x] as Entry;
    return e.alive && e.list === list;
  };
  // R7.6: entry `x` leaves its list. If it was the list's first remaining name, the next
  // remaining name of that list takes `joiner`. The caller removes or re-adds `x` afterwards.
  const passJoiner = (x: number, joiner: string | null): void => {
    const list = (entries[x] as Entry).list;
    const h = heaps.get(list) as number[];
    while (h.length > 0 && !member(list, h[0] as number)) heapPop(h);
    if (h[0] !== x) return;
    while (h.length > 0 && (h[0] === x || !member(list, h[0] as number))) heapPop(h);
    if (h.length > 0) (entries[h[0] as number] as Entry).a.joiner = joiner;
  };
  for (let i = 0; i < entries.length; i++) join((entries[i] as Entry).list, i);
  const index = new Map<string, number>();
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i] as Entry;
    // R9.2: producers are a separate credit class, deduped only among themselves.
    const key = `${e.a.role === "producer" ? "p" : "c"}:${dedupKey(e.a.name)}`;
    const keptAt = index.get(key);
    if (keptAt === undefined) {
      index.set(key, i);
      continue;
    }
    const kept = entries[keptAt] as Entry;
    if (PRECEDENCE[e.a.role] > PRECEDENCE[kept.a.role]) {
      passJoiner(keptAt, kept.a.joiner);
      kept.a.role = e.a.role;
      kept.a.joiner = e.a.joiner;
      kept.a.source = e.a.source;
      kept.list = e.list;
      join(e.list, keptAt);
    } else {
      passJoiner(i, e.a.joiner);
    }
    e.alive = false;
  }
  return entries.filter((e) => e.alive).map((e) => e.a);
}

export function toVersion(v: VersionDraft): Version {
  return {
    type: v.type,
    raw: v.raw,
    artists: v.artists.map(toArtist),
    modifiers: [...v.modifiers],
    descriptor: v.descriptor,
    year: v.year,
    unknownArtist: v.unknownArtist,
    delimiter: v.delimiter,
  };
}

/** R9.4: a version rendered with its delimiter. */
export function renderVersion(v: Pick<Version, "raw" | "delimiter">): string {
  switch (v.delimiter) {
    case "(":
      return `(${v.raw})`;
    case "[":
      return `[${v.raw}]`;
    case "{":
      return `{${v.raw}}`;
    default:
      return `- ${v.raw}`;
  }
}

export function fullTitleOf(title: string, versions: readonly Version[]): string {
  return [title, ...versions.map(renderVersion)].filter((s) => s.length > 0).join(" ");
}

export function byPos<T extends { pos: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.pos - b.pos);
}
