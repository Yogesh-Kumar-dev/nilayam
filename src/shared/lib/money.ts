/** "₹1,24,500" from paise, grouped the Indian way. */
export function formatRupees(paise: number): string {
  const whole = String(Math.floor(paise / 100));
  const rest = paise % 100;
  const last = whole.slice(-3);
  const before = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `₹${before ? `${before},` : ''}${last}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}
