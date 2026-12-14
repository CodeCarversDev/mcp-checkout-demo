/** Lowercase words of `text`, split on anything that is not a letter or a digit (Unicode-aware). */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** True when `word` or its singular/plural form (trailing "s") is in `vocabulary`. */
export function hasWordOrPlural(vocabulary: ReadonlySet<string>, word: string): boolean {
  if (vocabulary.has(word)) return true;
  if (word.endsWith('s') && vocabulary.has(word.slice(0, -1))) return true;
  return vocabulary.has(`${word}s`);
}

/** True when every word of `query` appears in `text`, case-insensitive, singular or plural. */
export function containsAllWords(text: string, query: string): boolean {
  const vocabulary = new Set(words(text));
  return words(query).every((word) => hasWordOrPlural(vocabulary, word));
}

/** Escapes text for safe use inside HTML element content and quoted attributes. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
