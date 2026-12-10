export function search(items: string[], query: string): string[] {
  return items.filter((i) => i === query);
}
