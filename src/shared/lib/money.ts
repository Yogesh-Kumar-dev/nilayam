/** "₹1,24,500" from paise, grouped the Indian way. */
export function formatRupees(paise: number): string {
  const whole = String(Math.floor(paise / 100));
  const rest = paise % 100;
  const last = whole.slice(-3);
  const before = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `₹${before ? `${before},` : ''}${last}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

/** Paise from what was typed, or null if it isn't an amount above zero. */
export function parseRupees(text: string): number | null {
  const tidy = text.replace(/[,\s₹]/g, '');
  if (!/^\d{1,8}(\.\d{0,2})?$/.test(tidy)) return null;
  return Math.round(Number(tidy) * 100) || null;
}
/** For editing: "240" or "45.50". */
export const toRupeeText = (paise: number) =>
  paise % 100 ? (paise / 100).toFixed(2) : String(paise / 100);
