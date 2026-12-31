const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

/** Without the empty ones, and each only once however it is written. */
export function uniqueWords(words: readonly string[]): string[] {
  const found = new Map<string, string>();
  for (const word of words.map(tidy)) {
    const key = word.toLowerCase();
    if (word && !found.has(key)) found.set(key, word);
  }
  return [...found.values()];
}
