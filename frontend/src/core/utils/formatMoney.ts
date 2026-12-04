/**
 * Formats integer minor units (piasters) into EGP display format.
 * Example: 85000 -> "EGP 850", 145000 -> "EGP 1,450", 89050 -> "EGP 890.50"
 */
export function formatEGP(priceMinor: number): string {
  const major = priceMinor / 100;
  const hasFraction = priceMinor % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-EG', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(major);
  return `EGP ${formatted}`;
}
