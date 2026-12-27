export const DEFAULT_PRIZE_POOL_LABEL = '15+ Lakhs';

const LEGACY_PRIZE_PATTERN = /(₹\s*15\+\s*Lakhs?)/gi;

/**
 * Normalizes organizer-entered prize pool text:
 * - Strips leading currency prefix (₹ / Rs. / INR) so UI can style ₹ consistently.
 * - Formats pure numeric values with Indian digit grouping (e.g. "1500000" -> "15,00,000").
 * - Preserves custom phrasing like "15+ Lakhs" or "13 Lakh+".
 */
export function normalizePrizePoolLabel(raw?: string | null): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^(?:₹|rs\.?|inr)\s*/i, '')
    .replace(/\s+/g, ' ')
    .slice(0, 60)
    .trim();

  if (!cleaned) return DEFAULT_PRIZE_POOL_LABEL;
  if (/^\d+$/.test(cleaned)) {
    const num = Number(cleaned);
    if (Number.isFinite(num) && num > 0) {
      return num.toLocaleString('en-IN');
    }
  }
  return cleaned;
}

/** e.g. "₹15+ Lakhs" or "₹15,00,000" */
export function formatPrizePoolInr(raw?: string | null): string {
  return `₹${normalizePrizePoolLabel(raw)}`;
}

/** e.g. "Prizes Worth Up to ₹15+ Lakhs" */
export function formatPrizePoolHeadline(raw?: string | null): string {
  return `Prizes Worth Up to ${formatPrizePoolInr(raw)}`;
}

/** Splits text on legacy "₹15+ Lakhs" placeholders for inline highlighting + replacement. */
export function splitPrizePoolText(text: string): string[] {
  return text.split(LEGACY_PRIZE_PATTERN);
}

export function isPrizePoolToken(part: string): boolean {
  return /^₹\s*15\+\s*Lakhs?$/i.test(part);
}
