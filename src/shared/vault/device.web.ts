// The browser is only for development. Unlocking always works there, and
// `nilayamNoLock = true` in the console acts like a phone without a lock.
type Fake = { nilayamNoLock?: boolean; nilayamCopied?: string; nilayamSecure?: boolean };
const fake = globalThis as Fake;

export const hasPhoneLock = async () => !fake.nilayamNoLock;
export const authenticate = async (_message: string) => true;
export const openLockSettings = async () => {};
export const setSecure = async (on: boolean) => {
  fake.nilayamSecure = on;
};
export const copySecret = async (text: string) => {
  fake.nilayamCopied = text;
};
export const copyText = copySecret;
