/** Typed in, photographed from a book, or known by heart. */
export const WAYS = ['words', 'pages', 'heart'] as const;
export type Way = (typeof WAYS)[number];

/** Only for the column. Nobody is asked any more. */
export const PARTS = ['morning', 'evening', 'any'] as const;
/** When a reminder comes until someone picks a time. */
export const USUAL_MINUTE = 390;
/** For a festival without a time. */
export const OCCASION_MINUTE = 480;

export const REMINDS = ['no', 'notify', 'knock'] as const;
export type Remind = (typeof REMINDS)[number];

/** Beads on a string. It buzzes each time round. */
export const ROUND = 108;
/** Lamps around the temple. It buzzes longer when all are lit, and they start again. */
export const LAMPS = 11;
/** A small book. More than a paper has, since a reading can be long. */
export const MOST_READING_PAGES = 60;
/** Words this short are read off the counting page. Longer ones need a page to themselves. */
export const SHORT = 160;
