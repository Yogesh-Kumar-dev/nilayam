/**
 * Telugu names are spelt many ways in English, so the ones that sound alike are made
 * the same: idly and idli, dosha and dosa, poori and puri, vada and wada.
 */
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/([bdgjklmnprstvwz])h/g, '$1')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/y/g, 'i')
    // Kaya and kai, as in anapakaya and anapakai.
    .replace(/aia\b/g, 'ai')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/([a-z])\1+/g, '$1');
