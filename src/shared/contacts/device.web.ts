export type PickedNumber = { name: string; number: string; kind: string };

// The browser is only for development, so it always picks the same person.
export const canPick = true;
export const pickNumber = async (): Promise<PickedNumber | null> => ({
  name: 'Ramesh Plumber',
  number: '+91 98765 01234',
  kind: 'Mobile',
});
