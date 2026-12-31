/** Lower-cases text as products.search_text is in the database, so capitals never matter. */
export function foldSearch(text: string): string {
  return text.normalize('NFC').toLowerCase();
}

/** One LIKE pattern per word; every word has to be found. */
export function searchPatterns(text: string): string[] {
  return foldSearch(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);
}
