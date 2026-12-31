/** An app that can be opened. `app` is its package name, which never changes. */
export type PhoneApp = { app: string; name: string };

/** Milliseconds on screen for each app, by package name. */
export type Spent = Record<string, number>;

/** What the phone needs to watch a limit while Nilayam is closed. */
export type WatchedLimit = PhoneApp & { minutes: number; days: number; cover: boolean };
