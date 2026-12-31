import * as Clipboard from 'expo-clipboard';
import { requireOptionalNativeModule } from 'expo';
import * as LocalAuthentication from 'expo-local-authentication';
import { AppState, Linking, Platform } from 'react-native';

// Our own module, in `modules/secure-screen`.
const screen = requireOptionalNativeModule<{
  setSecure(on: boolean): Promise<void>;
  clearClipboardAfter(milliseconds: number): void;
  keepClipboard(): void;
}>('NilayamSecureScreen');

/** Whether the phone has a PIN, pattern, password or fingerprint. */
export const hasPhoneLock = async () =>
  (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

/** A strong fingerprint or face, or the phone's own PIN. */
export async function authenticate(message: string): Promise<boolean> {
  const { success } = await LocalAuthentication.authenticateAsync({
    promptMessage: message,
    cancelLabel: 'Cancel',
    // Android 9 and 10 can't offer the PIN beside the strong kind.
    biometricsSecurityLevel: Number(Platform.Version) >= 30 ? 'strong' : 'weak',
  });
  return success;
}

export const openLockSettings = () =>
  Linking.sendIntent('android.settings.SECURITY_SETTINGS').catch(() => Linking.openSettings());

/** Keeps the app out of screenshots, recordings and the list of recent apps. */
export const setSecure = async (on: boolean) => screen?.setSecure(on);

const CLEAR_AFTER_MS = 30_000;
/** From another app we can't see what is on the clipboard, so leave longer to paste. */
const CLEAR_AWAY_AFTER_MS = 60_000;
let copied: { text: string; timer: ReturnType<typeof setTimeout> } | null = null;

/**
 * Copies without a preview on screen, then clears it. Timers stop while Nilayam is in
 * the background, so the phone clears it itself if the person hasn't come back.
 */
export async function copySecret(text: string) {
  await Clipboard.setStringAsync(text, { android: { isSensitive: true } });
  screen?.clearClipboardAfter(CLEAR_AWAY_AFTER_MS);
  if (copied) clearTimeout(copied.timer);
  copied = { text, timer: setTimeout(clearCopied, CLEAR_AFTER_MS) };
}
export const copyText = (text: string) => Clipboard.setStringAsync(text);

async function clearCopied(triesLeft = 5) {
  if (!copied) return;
  // Android only shows us the clipboard once Nilayam is in front.
  const found = AppState.currentState === 'active' ? await Clipboard.getStringAsync() : '';
  if (found === '' && triesLeft > 0) {
    copied.timer = setTimeout(() => clearCopied(triesLeft - 1), 1000);
    return;
  }
  // Anything copied since then is not ours to clear.
  screen?.keepClipboard();
  if (found === copied.text) await Clipboard.setStringAsync('');
  copied = null;
}
