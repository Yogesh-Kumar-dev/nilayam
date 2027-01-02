import { DAYS_BEFORE, readAmount, readDose, type Stock, type StockInput } from './stock';

export type StockDraft = {
  /** `keep` goes on with what is counted already. Null while nothing is chosen. */
  kind: 'new' | 'open' | 'keep' | 'off' | null;
  pack: string;
  /** Null follows the dose. */
  each: string | null;
  /** About how full it is, or 0 when they counted. */
  share: number | null;
  daysBefore: number;
};

export const draftOf = (saved?: Stock): StockDraft => ({
  kind: saved ? 'keep' : null,
  pack: '',
  each: saved ? String(saved.each) : null,
  share: null,
  daysBefore: saved?.daysBefore ?? DAYS_BEFORE[0],
});

/** What to save, or what is still missing. */
export function readDraft(
  { kind, pack, each, share, daysBefore }: StockDraft,
  dose: string,
): { stock: StockInput; missing: null } | { stock: null; missing: string } {
  if (kind === null || kind === 'off') return { stock: 'off', missing: null };
  const used = readAmount(each ?? readDose(dose));
  const wrong = (missing: string) => ({ stock: null, missing });
  if (kind !== 'keep' && !readAmount(pack)) {
    return wrong(
      kind === 'open' && share === 0
        ? 'Type how many are left.'
        : 'Type how many are in a full pack.',
    );
  }
  if (!used) return wrong('Type how many you use each time.');
  if (kind === 'keep') return { stock: { keep: true, each: used, daysBefore }, missing: null };
  if (kind === 'open' && share === null) return wrong('Choose about how much is left.');
  const full = readAmount(pack) ?? 0;
  const guess = kind === 'open' && share !== 0;
  const amount = guess ? Math.round(full * (share ?? 1)) : full;
  if (amount < used) return wrong('That isn’t enough for one dose. Check the numbers.');
  return { stock: { amount, guess, pack: full, each: used, daysBefore }, missing: null };
}
