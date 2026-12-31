// Folds text the way products.search_text is folded in the database: no
// Turkish letters and no capitals, so "SEDIR", "sedir" and "Sedir" all match.

const LETTERS: Record<string, string> = {
  Ç: 'c', Ğ: 'g', İ: 'i', I: 'i', Ö: 'o', Ş: 's', Ü: 'u',
  ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u',
};

export function foldSearch(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[ÇĞİIÖŞÜçğıöşü]/g, (letter) => LETTERS[letter])
    .toLowerCase();
}

/** One LIKE pattern per word; every word has to be found. */
export function searchPatterns(text: string): string[] {
  return foldSearch(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);
}
