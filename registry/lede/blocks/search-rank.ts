// How CommandPalette and CommandSearch order what they find: `rankItems` matches words in the browser at once, and
// `fuseRanks` blends that order with the order another search gives, such as one on a server that goes by meaning.

/** The text `rankItems` reads from an item. */
export interface Searchable {
  /** The item's name. A match here counts most. */
  title: string;
  /** Other words people call it, such as “dark mode” for Appearance. They're searched and never shown. */
  keywords?: readonly string[];
  /** The kind of thing it is, such as “Message”. */
  group?: string;
  /** A line about it. A match here counts least. */
  description?: string;
}

/** An item that matched. */
export interface Ranked<T> {
  item: T;
  /** From just above 0 to 1 for a title that is the query. */
  score: number;
  /** The parts of `title` that matched, as `[start, end)` pairs in order. */
  ranges: Array<[number, number]>;
}

/** A word: letters and digits, with the marks that follow them, as Hindi and Thai write their vowels. */
const WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu;

/** Text as it's compared, and where each of its characters sits in the original. No `at` means the places are the same. */
interface Fold { text: string; at?: number[] }

/** Lowercase, and without accents whether they're part of a letter or follow it, as in a file's name on a Mac. */
function fold(text: string): Fold {
  // Most text is plain letters, which need none of the work below.
  if (/^[\x00-\x7f]*$/.test(text)) return { text: text.toLowerCase() };
  let out = '';
  const at: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const plain = text[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (plain === '') continue;
    // A letter that isn't one character without its marks, such as a Korean syllable, stays as it is.
    out += plain.length === 1 ? plain : text[i];
    at.push(i);
  }
  return { text: out, at };
}

/** The words of a folded text. */
const wordsOf = (text: string): string[] => text.match(WORD) ?? [];

/** Whether `a` becomes `b` with one letter added, dropped, changed or swapped with its neighbor. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** The best place `word` matches in `text`, both folded: a whole word, a word's start, inside a word or, with `slips`, one slip away. */
function matchWord(word: string, text: string, slips: boolean): { score: number; range: [number, number] } | null {
  if (!slips && !text.includes(word)) return null;
  let best: { score: number; range: [number, number] } | null = null;
  const offer = (score: number, start: number, end: number) => { if (!best || score > best.score) best = { score, range: [start, end] }; };
  for (const found of text.matchAll(WORD)) {
    const [w] = found;
    const at = found.index;
    if (w === word) offer(1, at, at + w.length);
    else if (w.startsWith(word)) offer(0.85, at, at + word.length);
    // One letter is inside almost every word, so it matches only where a word starts.
    else if (word.length > 1 && w.includes(word)) offer(0.55, at + w.indexOf(word), at + w.indexOf(word) + word.length);
    else if (slips && word.length > 3 && w[0] === word[0]) {
      if (oneSlip(word, w)) offer(0.45, at, at + w.length);
      // A slip in a word that's still being typed.
      else if (word.length > 4 && w.length > word.length && oneSlip(word, w.slice(0, word.length))) offer(0.35, at, at + word.length);
    }
  }
  return best;
}

function merge(ranges: Array<[number, number]>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [start, end] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}

/** Where a place in the folded text is in the original. */
const placeOf = ({ at }: Fold, original: string, place: number) => (at ? at[place] ?? original.length : place);

/** An item's searched text, folded once and kept while the item lives, since every letter typed reads it again. */
interface Folded { title: Fold; fields: Array<[text: string, weight: number]> }
const kept = new WeakMap<Searchable, Folded>();
function folded(item: Searchable): Folded {
  let own = kept.get(item);
  if (!own) {
    own = {
      title: fold(item.title),
      fields: [[fold((item.keywords ?? []).join(' · ')).text, 0.8], [fold(item.group ?? '').text, 0.6], [fold(item.description ?? '').text, 0.5]],
    };
    kept.set(item, own);
  }
  return own;
}

/**
 * The items that match every word of `query`, best first. A word matches a whole word, the start of one or part of one.
 * When nothing does, a word of four letters or more also matches with one slip after its first letter. The title counts most, then
 * keywords, group and description, and items that match equally keep the order they came in. An empty query matches
 * nothing.
 */
export function rankItems<T extends Searchable>(items: readonly T[], query: string): Array<Ranked<T>> {
  const words = wordsOf(fold(query).text);
  if (!words.length) return [];
  const exact = rank(items, words, false);
  return exact.length ? exact : rank(items, words, true);
}

function rank<T extends Searchable>(items: readonly T[], words: string[], slips: boolean): Array<Ranked<T>> {
  const phrase = words.join(' ');
  const out: Array<Ranked<T>> = [];
  for (const item of items) {
    const { title, fields } = folded(item);
    const ranges: Array<[number, number]> = [];
    let sum = 0;
    const all = words.every((word) => {
      const inTitle = matchWord(word, title.text, slips);
      if (inTitle) ranges.push(inTitle.range);
      const best = Math.max(inTitle?.score ?? 0, ...fields.map(([text, weight]) => (matchWord(word, text, slips)?.score ?? 0) * weight));
      sum += best;
      return best > 0;
    });
    if (!all) continue;
    const plain = wordsOf(title.text).join(' ');
    // A title that is the query, or starts with it, comes before one that only holds its words.
    const whole = plain === phrase ? 1 : plain.startsWith(phrase) ? 0.5 : 0;
    out.push({ item, score: (sum / words.length) * 0.8 + whole * 0.2, ranges: merge(ranges).map(([start, end]) => [placeOf(title, item.title, start), placeOf(title, item.title, end)]) });
  }
  // `sort` is stable, so equal scores keep their order.
  return out.sort((a, b) => b.score - a.score);
}

/**
 * Blends several orders of ids into one by reciprocal rank fusion: each list gives an id `1 / (k + its place)`, and the
 * ids are ordered by their sums. It needs only places, so lists whose scores mean different things blend evenly, and an
 * id that two lists hold rises above one that a single list puts first.
 */
export function fuseRanks(lists: ReadonlyArray<readonly string[]>, k = 60): string[] {
  const sums = new Map<string, number>();
  for (const list of lists) [...new Set(list)].forEach((id, place) => sums.set(id, (sums.get(id) ?? 0) + 1 / (k + place + 1)));
  return [...sums].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
