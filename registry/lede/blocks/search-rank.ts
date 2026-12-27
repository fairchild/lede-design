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

export type TextRange = [start: number, end: number];

/** An item that matched. */
export interface Ranked<T> {
  item: T;
  /** From just above 0 to 1 for a title that is the query. */
  score: number;
  /** The parts of `title` that matched, as `[start, end)` pairs in order. */
  ranges: TextRange[];
}

interface Word { text: string; start: number }
interface FoldedText { words: Word[]; originalPlaces: number[] }
interface WeightedField extends FoldedText { weight: number }
interface FoldedItem { title: FoldedText; fields: WeightedField[] }
interface WordMatch { score: number; range?: TextRange }
interface Pass { allowSlips: boolean; needsEveryWord: boolean; minimumCloseness: number }

const WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu;
const LATIN_ACCENTS = /[\u0300-\u036f]/g;
const FILLER_WORDS = new Set(
  'a an and are as at be by can could do does for from have how i in is it its me my of on or please should that the there this to use was what when where which who why will with would you your'.split(' '),
);

const CONTRACTIONS = /\p{L}+n[’']t(?!\p{L})|(?<=\p{L})[’'](?:s|d|m|ll|re|ve)(?!\p{L})/giu;

const FIELD_WEIGHTS = { title: 1, keywords: 0.8, group: 0.6, description: 0.5 };
const CLOSENESS = { whole: 1, start: 0.85, inside: 0.55, slip: 0.45, slipAtStart: 0.35 };
const WORDS_SHARE = 0.8;
const TITLE_SHARE = 0.2;

const PASSES: Pass[] = [
  { allowSlips: false, needsEveryWord: true, minimumCloseness: CLOSENESS.inside },
  { allowSlips: true, needsEveryWord: true, minimumCloseness: CLOSENESS.slipAtStart },
  { allowSlips: false, needsEveryWord: false, minimumCloseness: CLOSENESS.start },
];

function foldLetter(letter: string): string {
  const plain = letter.normalize('NFD').replace(LATIN_ACCENTS, '').toLowerCase();
  return plain.length > 1 ? letter : plain;
}

function foldText(original: string): FoldedText {
  const originalPlaces: number[] = [];
  let folded = '';
  original.split('').forEach((letter, place) => {
    const plain = foldLetter(letter);
    if (!plain) return;
    folded += plain;
    originalPlaces.push(place);
  });
  originalPlaces.push(original.length);
  const words = Array.from(folded.matchAll(WORD), (found) => ({ text: found[0], start: found.index }));
  return { words, originalPlaces };
}

const foldedItems = new WeakMap<Searchable, FoldedItem>();

function foldItem(item: Searchable): FoldedItem {
  const known = foldedItems.get(item);
  if (known) return known;
  const title = foldText(item.title);
  const fields = [
    { ...title, weight: FIELD_WEIGHTS.title },
    { ...foldText((item.keywords ?? []).join(' · ')), weight: FIELD_WEIGHTS.keywords },
    { ...foldText(item.group ?? ''), weight: FIELD_WEIGHTS.group },
    { ...foldText(item.description ?? ''), weight: FIELD_WEIGHTS.description },
  ];
  const folded = { title, fields };
  foldedItems.set(item, folded);
  return folded;
}

function isOneSlipAway(typed: string, word: string): boolean {
  if (Math.abs(typed.length - word.length) > 1) return false;
  const [shorter, longer] = typed.length <= word.length ? [typed, word] : [word, typed];
  let split = 0;
  while (split < shorter.length && shorter[split] === longer[split]) split += 1;
  if (shorter.length < longer.length) return shorter.slice(split) === longer.slice(split + 1);
  const neighborsSwapped = shorter[split] === longer[split + 1] && shorter[split + 1] === longer[split];
  return shorter.slice(split + 1) === longer.slice(split + 1) || (neighborsSwapped && shorter.slice(split + 2) === longer.slice(split + 2));
}

function slipCloseness(typed: string, word: string): number {
  if (typed.length < 4 || typed[0] !== word[0]) return 0;
  if (isOneSlipAway(typed, word)) return CLOSENESS.slip;
  return typed.length > 4 && isOneSlipAway(typed, word.slice(0, typed.length)) ? CLOSENESS.slipAtStart : 0;
}

function closenessOf(typed: string, word: string, allowSlips: boolean): number {
  if (word === typed) return CLOSENESS.whole;
  if (word.startsWith(typed)) return CLOSENESS.start;
  if (typed.length > 1 && word.includes(typed)) return CLOSENESS.inside;
  return allowSlips ? slipCloseness(typed, word) : 0;
}

function originalRange({ originalPlaces }: FoldedText, word: Word, typed: string): TextRange {
  const inside = word.text.indexOf(typed);
  const start = word.start + Math.max(inside, 0);
  const length = inside < 0 ? word.text.length : typed.length;
  return [originalPlaces[start], originalPlaces[start + length]];
}

function matchText(text: FoldedText, typed: string, pass: Pass): WordMatch {
  let best: WordMatch = { score: 0 };
  for (const word of text.words) {
    const score = closenessOf(typed, word.text, pass.allowSlips);
    if (score >= pass.minimumCloseness && score > best.score) best = { score, range: originalRange(text, word, typed) };
  }
  return best;
}

function matchItem({ title, fields }: FoldedItem, typed: string, pass: Pass): WordMatch {
  const score = Math.max(...fields.map((field) => matchText(field, typed, pass).score * field.weight));
  return { score, range: matchText(title, typed, pass).range };
}

function mergeRanges(ranges: TextRange[]): TextRange[] {
  const merged: TextRange[] = [];
  for (const [start, end] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

const phraseOf = (text: FoldedText) => text.words.map((word) => word.text).join(' ');

function titleCloseness(title: FoldedText, query: FoldedText): number {
  const titlePhrase = phraseOf(title);
  const queryPhrase = phraseOf(query);
  if (titlePhrase === queryPhrase) return 1;
  return titlePhrase.startsWith(queryPhrase) ? 0.5 : 0;
}

const wordsOf = (text: string) => foldText(text).words.map((word) => word.text);

function wordsThatMatter(query: string): string[] {
  const all = wordsOf(query);
  const telling = wordsOf(query.replace(CONTRACTIONS, ' ')).filter((word) => !FILLER_WORDS.has(word));
  return telling.length ? telling : all;
}

function rankInPass<T extends Searchable>(items: readonly T[], query: string, pass: Pass): Array<Ranked<T>> {
  const foldedQuery = foldText(query);
  const typedWords = wordsThatMatter(query).filter((word) => pass.needsEveryWord || word.length > 1);
  const ranked: Array<Ranked<T>> = [];
  for (const item of items) {
    const folded = foldItem(item);
    const matches = typedWords.map((typed) => matchItem(folded, typed, pass));
    const matched = matches.filter((match) => match.score > 0);
    if (matched.length < (pass.needsEveryWord ? typedWords.length : 1)) continue;
    const average = matched.reduce((sum, match) => sum + match.score, 0) / typedWords.length;
    ranked.push({
      item,
      score: average * WORDS_SHARE + titleCloseness(folded.title, foldedQuery) * TITLE_SHARE,
      ranges: mergeRanges(matched.flatMap((match) => (match.range ? [match.range] : []))),
    });
  }
  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * The items that match `query`, best first. Filler words, such as “how do I”, are left out. Every other word has to
 * match a whole word, the start of one or part of one. When nothing does, a word of four letters or more also matches
 * with one slip after its first letter, and when that finds nothing either, items that match some of the words do,
 * unless `everyWord` is set. The title counts most, then keywords, group and description, and items that match equally
 * keep the order they came in.
 */
export function rankItems<T extends Searchable>(items: readonly T[], query: string, { everyWord = false } = {}): Array<Ranked<T>> {
  if (!wordsOf(query).length) return [];
  for (const pass of PASSES.filter(({ needsEveryWord }) => needsEveryWord || !everyWord)) {
    const ranked = rankInPass(items, query, pass);
    if (ranked.length) return ranked;
  }
  return [];
}

/**
 * Blends several orders of ids into one by reciprocal rank fusion: each list gives an id `1 / (k + its place)`, and the
 * ids are ordered by their sums. It needs only places, so lists whose scores mean different things blend evenly, and an
 * id that two lists hold rises above one that a single list puts first.
 */
export function fuseRanks(lists: ReadonlyArray<readonly string[]>, k = 60): string[] {
  const sums = new Map<string, number>();
  for (const list of lists) {
    [...new Set(list)].forEach((id, place) => sums.set(id, (sums.get(id) ?? 0) + 1 / (k + place + 1)));
  }
  return [...sums].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
