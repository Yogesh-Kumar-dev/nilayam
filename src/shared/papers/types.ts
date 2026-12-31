/** One page as JPEGs in base64, ready for the database. */
export type Page = { data: string; thumb: string };
export type PickProblem = 'camera' | 'password' | 'failed';
/** Empty when the person changed their mind. */
export type Picked = { pages: Page[]; problem?: PickProblem };

export const MOST_PAGES = 12;
export const toImage = (base64: string) => ({
  uri: `data:image/jpeg;base64,${base64}`,
});
