import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  Share,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import {
  CustomerProgress,
  contactUrl,
  followUpMessage,
  nextSteps,
  normalizePhone,
} from '../../src/lib/customer-progress';
import {
  forgetContact,
  readContact,
  rememberContact,
} from '../../src/lib/follow-up-contacts';
import { CustomerJourney } from '../../src/components/CustomerJourney';
import {
  Button,
  Copy,
  Heading,
  Message,
  Panel,
  Screen,
  ui,
} from '../../src/components/Workspace';
import { Colors } from '../../src/theme';
export default function CustomerScreen() {
  const params = useLocalSearchParams<{
    leadId?: string;
    customerId?: string;
  }>();
  const leadId = typeof params.leadId === 'string' ? params.leadId : undefined;
  const customerId =
    typeof params.customerId === 'string' ? params.customerId : undefined;
  const agentId = useAuthStore((s) => s.user?.id);
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerProgress | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [link, setLink] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [localPhone, setLocalPhone] = useState('');
  const [contactConsent, setContactConsent] = useState(false);
  const dirty = useRef(false);
  const generation = useRef(0);
  const load = useCallback(
    async (quiet = false) => {
      const requestId = ++generation.current;
      if (!leadId && !customerId) {
        setLoading(false);
        setError('Customer reference is missing.');
        return;
      }
      if (!quiet) setLoading(true);
      setError('');
      try {
        const query = new URLSearchParams(
          leadId ? { leadId } : { customerId: customerId!, view: 'registered' },
        );
        const data = (
          await api.get<{
            data: {
              data: CustomerProgress[];
              invitations: Record<string, string>;
            };
          }>('/api/agent/customer-progress?' + query)
        ).data;
        const row = data.data[0];
        if (!row)
          throw new Error(
            'This customer is unavailable or is not attributed to your account.',
          );
        const local =
          agentId && row.leadId ? await readContact(agentId, row.leadId) : null;
        if (requestId !== generation.current) return;
        setCustomer(row);
        setLink(data.invitations[row.id]);
        if (!dirty.current) {
          setNote(row.note);
          setFollowUp(row.followUpAt);
        }
        setPhone(local || row.phone);
      } catch (e) {
        if (requestId === generation.current)
          setError(e instanceof Error ? e.message : 'Please try again.');
      } finally {
        if (requestId === generation.current) setLoading(false);
      }
    },
    [leadId, customerId, agentId],
  );
  useFocusEffect(
    useCallback(() => {
      dirty.current = false;
      setCustomer(null);
      setPhone(null);
      setNote('');
      setNotice('');
      setContactConsent(false);
      setLocalPhone('');
      void load();
      const timer = setInterval(() => {
        void load(true);
      }, 30000);
      return () => {
        clearInterval(timer);
        generation.current++;
      };
    }, [load]),
  );
  async function contact(channel: 'call' | 'whatsapp') {
    if (!phone || !customer) return;
    try {
      await Linking.openURL(
        contactUrl(channel, phone, followUpMessage(customer, link)),
      );
    } catch {
      Alert.alert(
        'Couldn’t open ' + (channel === 'call' ? 'your phone' : 'WhatsApp'),
        'Check that the app is available on this device.',
      );
    }
  }
  async function save() {
    if (!customer?.leadId) return;
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await api.patch('/api/agent/leads/' + customer.leadId, {
        outcomeNote: note.trim() || null,
        followUpAt: followUp,
      });
      dirty.current = false;
      setNotice('Follow-up saved.');
      await load(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Couldn’t save. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }
  async function saveContact() {
    if (!agentId || !customer?.leadId) return;
    const value = normalizePhone(localPhone);
    if (!value || !value.endsWith(customer.phoneLastFour || '')) {
      setError(
        'Enter the customer’s full mobile number matching the last four digits.',
      );
      return;
    }
    if (!contactConsent) {
      setError('Confirm this customer agreed to follow-up contact.');
      return;
    }
    try {
      await rememberContact(agentId, customer.leadId, value);
      setPhone(value);
      setLocalPhone('');
      setError('');
      setNotice('Contact saved securely on this device for 30 days.');
    } catch {
      setError('This device couldn’t save the contact. Please try again.');
    }
  }
  function closeLead() {
    if (!customer?.leadId) return;
    Alert.alert(
      'Close this follow-up?',
      'Only close it if the customer has declined. This cannot be undone here.',
      [
        { text: 'Keep open', style: 'cancel' },
        {
          text: 'Mark declined',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await api.patch('/api/agent/leads/' + customer.leadId, {
                status: 'DECLINED',
              });
              await load(true);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Couldn’t close.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }
  async function enableFollowUp() {
    if (!customer?.phone) return;
    setSaving(true);
    try {
      const result = (
        await api.post<{ data: { lead: { id: string } } }>(
          '/api/agent/onboard-user',
          {
            phone: customer.phone,
            displayName: customer.name,
            consentAccepted: true,
            consentVersion: 'agent-lead-consent-v1',
          },
        )
      ).data;
      router.setParams({ leadId: result.lead.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Screen refreshing={loading} onRefresh={() => load()}>
      <Heading
        back
        backTo="/(agent)/users"
        eyebrow="CUSTOMER JOURNEY"
        title={customer?.name || 'Customer progress'}
        subtitle={
          customer
            ? phone
              ? '+' + phone
              : 'Phone ending ' + customer.phoneLastFour
            : undefined
        }
      />
      {error && (
        <Message
          title="Something needs attention"
          detail={error}
          retry={() => load()}
        />
      )}
      {notice ? (
        <Copy
          accessibilityLiveRegion="polite"
          style={{ color: Colors.success }}
        >
          {notice}
        </Copy>
      ) : null}
      {customer && (
        <>
          <Panel style={{ backgroundColor: Colors.surfaceAlt }}>
            <Copy style={ui.eyebrow}>NEXT STEP</Copy>
            <Copy style={ui.sectionTitle}>
              {nextSteps[customer.nextStep].title}
            </Copy>
            <Copy style={ui.muted}>{nextSteps[customer.nextStep].detail}</Copy>
            {link && (
              <Button
                secondary
                label="Share invitation"
                icon="share-outline"
                onPress={() => {
                  void Share.share({
                    message: followUpMessage(customer, link),
                  }).catch(() =>
                    setError('Sharing is unavailable. Please try WhatsApp.'),
                  );
                }}
              />
            )}
          </Panel>
          {phone && customer.nextStep !== 'CLOSED' && (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Button
                  secondary
                  label="Call"
                  icon="call-outline"
                  onPress={() => contact('call')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  secondary
                  label="WhatsApp"
                  icon="logo-whatsapp"
                  onPress={() => contact('whatsapp')}
                />
              </View>
            </View>
          )}
          <Panel>
            <View style={ui.between}>
              <Copy style={ui.sectionTitle}>Onboarding progress</Copy>
              <Copy style={ui.caption}>
                {customer.progress.completed}/5 recorded
              </Copy>
            </View>
            <CustomerJourney customer={customer} />
            <Copy style={ui.caption}>
              Refreshes every 30 seconds while this screen is open. Older
              referral links may have no invitation acceptance record.
            </Copy>
          </Panel>
          {!phone && customer.leadId && customer.nextStep !== 'CLOSED' && (
            <Panel>
              <Copy style={ui.sectionTitle}>Help is one call away</Copy>
              <Copy style={ui.caption}>
                Only the last four digits are kept in the lead record. With
                permission, add the full number on this device for call and
                WhatsApp follow-ups.
              </Copy>
              <TextInput
                accessibilityLabel="Follow-up mobile number"
                style={ui.input}
                value={localPhone}
                onChangeText={setLocalPhone}
                placeholder={'Number ending ' + customer.phoneLastFour}
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                maxLength={20}
              />
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: contactConsent }}
                accessibilityLabel="Customer agreed to follow-up contact"
                onPress={() => setContactConsent(!contactConsent)}
                style={{ minHeight: 44 }}
              >
                <Copy style={ui.caption}>
                  {contactConsent ? '☑' : '☐'} The customer agreed to call or
                  WhatsApp follow-ups.
                </Copy>
              </Pressable>
              <Button
                secondary
                label="Save contact on this device"
                onPress={saveContact}
              />
            </Panel>
          )}
          {customer.leadId ? (
            <Panel>
              <Copy style={ui.sectionTitle}>Your follow-up</Copy>
              <Copy style={ui.caption}>
                Next reminder:{' '}
                {followUp
                  ? new Date(followUp).toLocaleString()
                  : 'Not scheduled'}
              </Copy>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {[1, 3, 7].map((days) => (
                  <Pressable
                    key={days}
                    accessibilityRole="button"
                    onPress={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + days);
                      date.setHours(9, 0, 0, 0);
                      setFollowUp(date.toISOString());
                      dirty.current = true;
                    }}
                    style={ui.chip}
                  >
                    <Copy style={ui.caption}>
                      {days === 1 ? 'Tomorrow' : 'In ' + days + ' days'}
                    </Copy>
                  </Pressable>
                ))}
                {followUp && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setFollowUp(null);
                      dirty.current = true;
                    }}
                    style={ui.chip}
                  >
                    <Copy style={ui.caption}>Clear</Copy>
                  </Pressable>
                )}
              </View>
              <TextInput
                accessibilityLabel="Follow-up note"
                style={[ui.input, { minHeight: 120, textAlignVertical: 'top' }]}
                placeholder="What do they need help with? No PINs, OTPs or identity numbers."
                placeholderTextColor={Colors.textMuted}
                multiline
                maxLength={500}
                value={note}
                onChangeText={(value) => {
                  dirty.current = true;
                  setNote(value);
                }}
              />
              <Copy style={ui.caption}>
                {note.length}/500 · Notes are visible to Agent Operations.
              </Copy>
              <Button label="Save follow-up" busy={saving} onPress={save} />
              <Copy style={ui.caption}>
                Reminders appear in the customer list. Calls and messages are
                sent only from your phone apps when you choose.
              </Copy>
              {['NEW', 'CONTACTED', 'INVITED'].includes(
                customer.leadStatus || '',
              ) && (
                <Button
                  secondary
                  label="Customer declined"
                  disabled={saving}
                  onPress={closeLead}
                />
              )}
            </Panel>
          ) : (
            !customer.trackingUnavailable && (
              <Panel>
                <Copy style={ui.sectionTitle}>Keep a follow-up note</Copy>
                <Copy style={ui.caption}>
                  Confirm the customer agreed to onboarding support before
                  creating their follow-up record.
                </Copy>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: contactConsent }}
                  accessibilityLabel="Customer agreed to onboarding support"
                  onPress={() => setContactConsent(!contactConsent)}
                  style={{ minHeight: 44 }}
                >
                  <Copy>
                    {contactConsent ? '☑' : '☐'} Customer agreed to onboarding
                    support
                  </Copy>
                </Pressable>
                <Button
                  secondary
                  label="Create follow-up record"
                  disabled={!contactConsent || !customer.phone}
                  busy={saving}
                  onPress={enableFollowUp}
                />
              </Panel>
            )
          )}
          {agentId && customer.leadId && phone && (
            <Button
              secondary
              label="Forget saved contact on this device"
              onPress={async () => {
                await forgetContact(agentId, customer.leadId!);
                setPhone(customer.phone);
                setNotice(
                  'Saved device contact removed. Registered customer contact details may still be available from your referral record.',
                );
              }}
            />
          )}
        </>
      )}
    </Screen>
  );
}
