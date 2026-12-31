import { requireOptionalNativeModule } from 'expo';

export type PickedNumber = { name: string; number: string; kind: string };

// Our own module, in `modules/contact-picker`. It gives us the one number that was
// tapped, so we never need permission to see the phone's contacts.
const native = requireOptionalNativeModule<{ pickNumber(): Promise<PickedNumber | null> }>(
  'NilayamContactPicker',
);

export const canPick = native !== null;
export const pickNumber = async () => (await native?.pickNumber()) ?? null;
