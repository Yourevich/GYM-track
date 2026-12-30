/* «82,5» → 82.5. Всё, что не число, → null */
export function parseNumber(value: unknown): number | null {
  const n = parseFloat(
    String(value)
      .replace(/[\s\u00a0]/g, '')
      .replace(',', '.')
      .replace('−', '-'),
  );
  return isFinite(n) ? n : null;
}

/* «90» — секунды, «130» — 1:30, «1:30» — 1:30 */
export function parseDuration(value: unknown): number | null {
  const v = String(value).trim();
  if (!v) return null;
  if (/[:.,]/.test(v)) return v.split(/[:.,]/).reduce((total, part) => total * 60 + (Number(part) || 0), 0);
  const digits = v.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length <= 2) return Number(digits);
  return Number(digits.slice(-2)) + 60 * Number(digits.slice(-4, -2)) + 3600 * Number(digits.slice(0, -4) || 0);
}
