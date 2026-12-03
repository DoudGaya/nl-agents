import * as NativeSecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
const session = new Map<string, string>();
// Expo SecureStore has no web implementation. Web uses session memory only;
// installed apps continue to use the device keychain/keystore.
export const secureValues = {
  async getItemAsync(key: string) {
    return Platform.OS === 'web'
      ? session.get(key) || null
      : NativeSecureStore.getItemAsync(key);
  },
  async setItemAsync(
    key: string,
    value: string,
    options?: NativeSecureStore.SecureStoreOptions,
  ) {
    if (Platform.OS === 'web') session.set(key, value);
    else await NativeSecureStore.setItemAsync(key, value, options);
  },
  async deleteItemAsync(key: string) {
    session.delete(key);
    if (Platform.OS !== 'web') await NativeSecureStore.deleteItemAsync(key);
  },
  WHEN_UNLOCKED_THIS_DEVICE_ONLY:
    NativeSecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
