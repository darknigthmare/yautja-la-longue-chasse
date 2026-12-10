/** Shared catalogue matching: accents and word order do not affect a search. */
export function devSearchMatches(query: string, value: string) {
  const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  const text = fold(value);
  return terms.every(term => text.includes(term));
}
