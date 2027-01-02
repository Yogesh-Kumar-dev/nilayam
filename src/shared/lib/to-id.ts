/** A row's id from a link, or undefined if it isn't one. */
export const toId = (text?: string) => (text && /^\d+$/.test(text) ? Number(text) : undefined);

/** A day from a link, or undefined if it isn't one. */
export const toDay = (text?: string) =>
  text && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(text) ? text : undefined;
