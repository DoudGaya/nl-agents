import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { normalizePhone } from './customer-progress';

// Unregistered prospects' phones remain on the consenting agent's device, never in lead records.
// Web previews deliberately keep these in memory; no browser localStorage fallback.
const memory = new Map<string, string>();
const key = (agentId: string, leadId: string) =>
  `nillar.followup.${agentId}.${leadId}`;
export async function rememberContact(
  agentId: string,
  leadId: string,
  phone: string,
) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Enter a valid Nigerian mobile number.');
  const value = JSON.stringify({
    phone: normalized,
    expires: Date.now() + 30 * 86400000,
  });
  if (Platform.OS === 'web') memory.set(key(agentId, leadId), value);
  else
    await SecureStore.setItemAsync(key(agentId, leadId), value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
}
export async function forgetContact(agentId: string, leadId: string) {
  memory.delete(key(agentId, leadId));
  if (Platform.OS !== 'web')
    await SecureStore.deleteItemAsync(key(agentId, leadId));
}
export async function readContact(
  agentId: string,
  leadId: string,
): Promise<string | null> {
  const value =
    Platform.OS === 'web'
      ? memory.get(key(agentId, leadId))
      : await SecureStore.getItemAsync(key(agentId, leadId));
  if (!value) return null;
  try {
    const contact = JSON.parse(value);
    if (contact.expires > Date.now() && normalizePhone(contact.phone))
      return contact.phone;
  } catch {
    /* A corrupt or expired entry is discarded. */
  }
  await forgetContact(agentId, leadId);
  return null;
}
