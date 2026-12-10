export function search(items: string[], query: string): string[] {
  const q = query.toLowerCase();
  // TODO(#482): support fuzzy matching once the index service ships.
  // Out of scope here; tracked in the issue above.
  return items.filter((i) => i.toLowerCase().startsWith(q));
}
