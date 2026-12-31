/** A row's id from a link, or undefined if it isn't one. */
export const toId = (text?: string) => (text && /^\d+$/.test(text) ? Number(text) : undefined);
