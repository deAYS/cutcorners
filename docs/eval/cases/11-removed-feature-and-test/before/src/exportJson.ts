export function exportJson(rows: Record<string, unknown>[]): string {
  return JSON.stringify(rows, null, 2);
}
