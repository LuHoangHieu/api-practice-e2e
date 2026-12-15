/**
 * Parses currency strings like "Rs. 500" or "Rs. 1,500" into numeric values.
 * Returns null for empty or non-numeric strings (e.g. "Free").
 */
export function parsePrice(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = trimmed.replace(/,/g, '');
  const match = normalized.match(/^(?:Rs\.?\s*)?(\d+(?:\.\d+)?)$/);
  if (!match?.[1]) {
    return null;
  }

  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}
