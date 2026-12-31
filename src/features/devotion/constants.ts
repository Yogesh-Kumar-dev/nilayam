/** Typed in, photographed from a book, or known by heart. */
export const WAYS = ['words', 'pages', 'heart'] as const;
export type Way = (typeof WAYS)[number];

export const PARTS = ['morning', 'evening', 'any'] as const;
export type Part = (typeof PARTS)[number];
export const partLabels: Record<Part, string> = {
  morning: 'Morning',
  evening: 'Evening',
  any: 'Any time',
};
/** When a reminder comes until someone picks a time. */
export const usualMinutes: Record<Part, number> = { morning: 390, evening: 1110, any: 480 };

export const REMINDS = ['no', 'notify', 'knock'] as const;
export type Remind = (typeof REMINDS)[number];

export const USUAL_TIMES = [1, 3, 11, 21, 108] as const;
export const MOST_TIMES = 1008;
/** A small book. More than a paper has, since a reading can be long. */
export const MOST_READING_PAGES = 60;
/** Words this short are read off the counting page. Longer ones need a page to themselves. */
export const SHORT = 160;
