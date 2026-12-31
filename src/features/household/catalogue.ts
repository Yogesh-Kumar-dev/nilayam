import type { ThingKind } from './constants';
import { box, pictures, type PictureKey } from './pictures';

type Known = {
  key: PictureKey;
  name: string;
  kind: ThingKind;
  /** Other words people use for it, in lower case. */
  words?: string[];
};

/** Everything with a picture of its own, in the order it is offered. */
export const catalogue: Known[] = [
  { key: 'car', name: 'Car', kind: 'vehicle', words: ['jeep', 'suv', 'hatchback', 'sedan'] },
  { key: 'motorbike', name: 'Motorbike', kind: 'vehicle', words: ['bike', 'motorcycle', 'bullet'] },
  { key: 'scooter', name: 'Scooter', kind: 'vehicle', words: ['scooty', 'activa', 'moped'] },
  { key: 'cycle', name: 'Cycle', kind: 'vehicle', words: ['bicycle'] },
  { key: 'flat', name: 'Flat', kind: 'home', words: ['apartment', 'building', 'penthouse'] },
  { key: 'house', name: 'House', kind: 'home', words: ['villa', 'bungalow', 'farmhouse'] },
  { key: 'shop', name: 'Shop', kind: 'home', words: ['showroom'] },
  { key: 'land', name: 'Land', kind: 'home', words: ['plot', 'farm'] },
  { key: 'fridge', name: 'Fridge', kind: 'appliance', words: ['refrigerator', 'freezer'] },
  { key: 'washing-machine', name: 'Washing machine', kind: 'appliance', words: ['washer'] },
  { key: 'ac', name: 'AC', kind: 'appliance', words: ['air conditioner', 'aircon'] },
  { key: 'purifier', name: 'Water purifier', kind: 'appliance', words: ['purifier', 'ro', 'water filter'] },
  { key: 'geyser', name: 'Geyser', kind: 'appliance', words: ['water heater'] },
  { key: 'tv', name: 'TV', kind: 'appliance', words: ['television'] },
  { key: 'microwave', name: 'Microwave', kind: 'appliance', words: ['oven', 'otg'] },
  { key: 'stove', name: 'Gas stove', kind: 'appliance', words: ['stove', 'hob', 'cooktop'] },
  { key: 'fan', name: 'Fan', kind: 'appliance' },
  { key: 'inverter', name: 'Inverter', kind: 'appliance', words: ['ups', 'inverter battery'] },
  { key: 'mixer', name: 'Mixer', kind: 'appliance', words: ['mixie', 'grinder', 'blender', 'juicer'] },
  { key: 'vacuum', name: 'Vacuum cleaner', kind: 'appliance', words: ['vacuum', 'hoover'] },
  { key: 'phone', name: 'Phone', kind: 'gadget', words: ['mobile', 'smartphone', 'iphone'] },
  { key: 'laptop', name: 'Laptop', kind: 'gadget', words: ['computer', 'macbook'] },
  { key: 'tablet', name: 'Tablet', kind: 'gadget', words: ['ipad', 'kindle'] },
  { key: 'watch', name: 'Watch', kind: 'gadget', words: ['smartwatch'] },
  { key: 'camera', name: 'Camera', kind: 'gadget', words: ['dslr'] },
  { key: 'headphones', name: 'Headphones', kind: 'gadget', words: ['earphones', 'headset', 'earbuds'] },
  { key: 'speaker', name: 'Speaker', kind: 'gadget', words: ['soundbar', 'home theatre'] },
  { key: 'router', name: 'Wifi router', kind: 'gadget', words: ['router', 'wifi', 'modem'] },
  { key: 'printer', name: 'Printer', kind: 'gadget', words: ['scanner'] },
  { key: 'sofa', name: 'Sofa', kind: 'other', words: ['couch', 'settee'] },
  { key: 'bed', name: 'Bed', kind: 'other', words: ['cot', 'mattress'] },
  { key: 'jewellery', name: 'Jewellery', kind: 'other', words: ['jewelry', 'necklace', 'gold'] },
];

export const getKnown = (key: string | null) => catalogue.find((k) => k.key === key);

const wordsOf = ({ name, words = [] }: Known) => [name.toLowerCase(), ...words];
const tidy = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The known thing a name is about. "Dad's old car" is a car, but a "carpet" isn't. */
export function recognise(name: string): Known | undefined {
  const text = ` ${tidy(name)} `;
  const found = catalogue.flatMap((known) =>
    wordsOf(known)
      .filter((word) => text.includes(` ${word} `) || text.includes(` ${word}s `))
      .map((word) => ({ known, word })),
  );
  // "Water filter for the car" is both. The longest says most.
  return found.sort((a, b) => b.word.length - a.word.length)[0]?.known;
}

/** Known things for what has been typed so far. */
export function findKnown(typed: string): Known[] {
  const text = tidy(typed);
  if (!text) return catalogue;
  return catalogue.filter((k) =>
    wordsOf(k).some((word) => word.startsWith(text) || word.includes(` ${text}`)),
  );
}

/**
 * The picture for a thing. One saved without a picture is looked up by name each
 * time, so it gets its own as soon as we have drawn it.
 */
export function pictureOf({ picture, name }: { picture: string | null; name: string }): string {
  const known = getKnown(picture) ?? recognise(name);
  return known ? pictures[known.key] : box(firstLetter(name));
}

const firstLetter = (name: string) => {
  const [letter = ''] = name.trim();
  // It goes into the drawing, so nothing that means something there.
  return /[\p{L}\p{N}]/u.test(letter) ? letter.toUpperCase() : '';
};

export const kindLabels: Record<ThingKind, { one: string; many: string }> = {
  vehicle: { one: 'Vehicle', many: 'Vehicles' },
  home: { one: 'Property', many: 'Property' },
  appliance: { one: 'Appliance', many: 'Appliances' },
  gadget: { one: 'Gadget', many: 'Gadgets' },
  other: { one: 'Something else', many: 'Something else' },
};

/** Details worth keeping, offered but never needed. */
export const detailLabels: Record<ThingKind, string[]> = {
  vehicle: ['Number plate'],
  home: ['Address', 'Electricity account', 'Water account'],
  appliance: ['Model', 'Serial number'],
  gadget: ['Model', 'Serial number'],
  other: [],
};

type UsualDue = { name: string; everyMonths: number | null };
const insurance: UsualDue = { name: 'Insurance', everyMonths: 12 };
const warranty: UsualDue = { name: 'Warranty', everyMonths: null };
const service = (everyMonths: number): UsualDue => ({ name: 'Service', everyMonths });

const usualDues: Record<ThingKind, UsualDue[]> = {
  vehicle: [insurance, { name: 'PUC', everyMonths: 12 }, service(6), warranty],
  home: [
    { name: 'Property tax', everyMonths: 12 },
    { name: 'Rent agreement', everyMonths: 11 },
    insurance,
  ],
  appliance: [warranty, service(12)],
  gadget: [warranty, insurance],
  other: [warranty, insurance],
};
const ownDues: Partial<Record<PictureKey, UsualDue[]>> = {
  cycle: [service(12), warranty],
  ac: [warranty, service(6)],
  purifier: [warranty, service(6), { name: 'Filter change', everyMonths: 12 }],
  inverter: [warranty, { name: 'Battery water', everyMonths: 3 }],
};

/** What usually comes due for it. */
export const duesFor = (kind: ThingKind, picture: string | null): UsualDue[] =>
  ownDues[picture as PictureKey] ?? usualDues[kind];

/** The word on the button when it is dealt with. Null for something that only ends. */
export function doneWord(due: string): string | null {
  const text = due.toLowerCase();
  if (/warranty|guarantee/.test(text)) return null;
  if (/insurance|puc|agreement|licen[cs]e|permit|subscription|registration/.test(text)) return 'Renewed';
  if (/tax|bill|rent|emi|fee|maintenance/.test(text)) return 'Paid';
  return 'Done';
}
export const willRenew = (due: string) => doneWord(due) !== null;
