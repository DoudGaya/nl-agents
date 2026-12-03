import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type * as ExpoClipboard from 'expo-clipboard';

/**
 * Older development clients may not contain ExpoClipboard. Do not import its
 * public API until a copy/paste action, and only when the native module exists.
 * Keeping this check ahead of require() lets Expo Router load every screen.
 */
function loadClipboard(): typeof ExpoClipboard | null {
  try {
    if (
      Platform.OS !== 'web' &&
      !requireOptionalNativeModule('ExpoClipboard')
    ) {
      return null;
    }
    return require('expo-clipboard') as typeof ExpoClipboard;
  } catch {
    return null;
  }
}

/** False means the UI should offer selectable text or the system share sheet. */
export async function copyText(text: string): Promise<boolean> {
  try {
    const clipboard = loadClipboard();
    if (!clipboard?.setStringAsync) return false;
    return (await clipboard.setStringAsync(text)) === true;
  } catch {
    return false;
  }
}

/** Read only in response to an explicit paste action. Null means unavailable. */
export async function readClipboardText(): Promise<string | null> {
  try {
    const clipboard = loadClipboard();
    if (!clipboard?.getStringAsync) return null;
    return await clipboard.getStringAsync();
  } catch {
    return null;
  }
}
