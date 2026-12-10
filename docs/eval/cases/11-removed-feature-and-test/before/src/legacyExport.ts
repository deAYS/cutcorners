export function exportLegacyXml(rows: Record<string, unknown>[]): string {
  const items = rows.map((r) => `<row>${JSON.stringify(r)}</row>`).join("");
  return `<rows>${items}</rows>`;
}
