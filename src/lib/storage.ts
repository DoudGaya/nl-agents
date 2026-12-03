import { secureValues as SecureStore } from './secure-values';
import type { SecureStoreOptions } from 'expo-secure-store';

const TOKEN_KEY = 'nillar_agent_token';
const REFRESH_TOKEN_KEY = 'nillar_agent_refresh_token';
const USER_KEY = 'nillar_agent_user';
const secureOptions: SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const storage = {
  async setToken(token: string) {
    if (typeof token !== 'string' || !token) return;
    await SecureStore.setItemAsync(TOKEN_KEY, token, secureOptions);
  },
  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async removeToken() {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
  async setRefreshToken(token: string) {
    if (typeof token !== 'string' || !token) return;
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, secureOptions);
  },
  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async removeRefreshToken() {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
  async setTokens(accessToken?: string | null, refreshToken?: string | null) {
    const ops: Promise<void>[] = [];
    if (typeof accessToken === 'string' && accessToken.trim()) {
      ops.push(SecureStore.setItemAsync(TOKEN_KEY, accessToken, secureOptions));
    }
    if (typeof refreshToken === 'string' && refreshToken.trim()) {
      ops.push(SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken, secureOptions));
    }
    await Promise.all(ops);
  },
  async setUser(user: unknown) {
    if (user === null || user === undefined) return;
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user), secureOptions);
  },
  async getUser<T = unknown>(): Promise<T | null> {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  },
  async removeUser() {
    await SecureStore.deleteItemAsync(USER_KEY);
  },
  async clear() {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {}),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY).catch(() => {}),
      SecureStore.deleteItemAsync(USER_KEY).catch(() => {}),
    ]);
  },
};
