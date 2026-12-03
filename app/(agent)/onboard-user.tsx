import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  Share,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { copyText } from '../../src/lib/clipboard';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { contactUrl, normalizePhone } from '../../src/lib/customer-progress';
import { rememberContact } from '../../src/lib/follow-up-contacts';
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
type Result = {
  exists: boolean;
  lead: { id: string };
  onboardingLink: string | null;
};
export default function OnboardUserScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [followUpConsent, setFollowUpConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  function review() {
    if (!normalizePhone(phone)) {
      setError('Enter a valid Nigerian mobile number, such as 08012345678.');
      return;
    }
    if (name.trim() && name.trim().length < 2) {
      setError(
        'Use at least two letters for the customer name, or leave it blank.',
      );
      return;
    }
    if (!consent) {
      setError('Confirm the customer asked to receive this invitation.');
      return;
    }
    setError('');
    setStep(2);
  }
  async function create() {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const data = (
        await api.post<{ data: Result }>('/api/agent/onboard-user', {
          phone: normalizePhone(phone),
          ...(name.trim() ? { displayName: name.trim() } : {}),
          consentAccepted: true,
          consentVersion: 'agent-lead-consent-v1',
        })
      ).data;
      setResult(data);
      setStep(3);
      if (followUpConsent) {
        try {
          await rememberContact(user.id, data.lead.id, phone);
        } catch {
          setNotice(
            'Invitation saved. This device couldn’t save the phone number for follow-up.',
          );
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const message =
    'Hello' +
    (name.trim() ? ' ' + name.trim().split(' ')[0] : '') +
    ', here is your Nillar invitation. I can help you get started.\n' +
    (result?.onboardingLink || '');
  async function share(channel: 'whatsapp' | 'share' | 'copy') {
    if (!result?.onboardingLink) return;
    try {
      if (channel === 'copy') {
        const copied = await copyText(result.onboardingLink);
        setManualCopy(!copied);
        setNotice(copied ? 'Invitation link copied.' : 'Touch and hold the invitation link to copy it, or use Share invitation.');
      } else if (channel === 'whatsapp')
        await Linking.openURL(contactUrl('whatsapp', phone, message));
      else await Share.share({ message });
    } catch {
      Alert.alert(
        'Couldn’t open sharing',
        'Copy the invitation link and share it with your customer.',
      );
    }
  }
  return (
    <Screen>
      <Heading
        back
        eyebrow="GROW TOGETHER"
        title={
          step === 3
            ? result?.exists
              ? 'They’re already on Nillar.'
              : 'A confident first step.'
            : 'Invite a customer'
        }
        subtitle={
          step === 3
            ? 'You can keep an eye on their next steps from Customers.'
            : 'Just a few details. They complete registration themselves.'
        }
      />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['Details', 'Review', 'Invite'].map((label, index) => (
          <View key={label} style={{ flex: 1, gap: 7 }}>
            <View
              style={{
                height: 3,
                backgroundColor: step > index ? Colors.primary : Colors.border,
              }}
            />
            <Copy style={[ui.caption, step === index + 1 && ui.strong]}>
              {index + 1}. {label}
            </Copy>
          </View>
        ))}
      </View>
      {error ? <Message title="Let’s check that" detail={error} /> : null}
      {notice ? (
        <Copy accessibilityLiveRegion="polite" style={ui.caption}>
          {notice}
        </Copy>
      ) : null}
      {step === 1 && (
        <View style={{ gap: 18 }}>
          <View style={{ gap: 8 }}>
            <Copy style={ui.strong}>
              Customer name <Copy style={ui.caption}>(optional)</Copy>
            </Copy>
            <TextInput
              accessibilityLabel="Customer name"
              style={ui.input}
              placeholder="How should we address them?"
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
              maxLength={100}
              autoCapitalize="words"
            />
          </View>
          <View style={{ gap: 8 }}>
            <Copy style={ui.strong}>Mobile number</Copy>
            <TextInput
              accessibilityLabel="Customer mobile number"
              style={ui.input}
              placeholder="080 1234 5678"
              placeholderTextColor={Colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={20}
            />
            <Copy style={ui.caption}>
              Nigerian mobile number, including +234 or starting with 0.
            </Copy>
          </View>
          <Check
            label="The customer asked for a Nillar invitation and agreed to their number being used for it."
            value={consent}
            onPress={() => setConsent(!consent)}
          />
          <Check
            label="They also agreed to call or WhatsApp follow-ups. Save this number securely on this device for 30 days."
            value={followUpConsent}
            onPress={() => setFollowUpConsent(!followUpConsent)}
          />
          <Button label="Review invitation" onPress={review} />
        </View>
      )}
      {step === 2 && (
        <>
          <Panel>
            <Copy style={ui.sectionTitle}>Ready to invite</Copy>
            <Copy>{name.trim() || 'New customer'}</Copy>
            <Copy style={ui.muted}>+{normalizePhone(phone)}</Copy>
            <Copy style={ui.caption}>
              They’ll accept the invitation, register their account, complete
              identity checks, and fund their wallet. You’ll see their progress
              here.
            </Copy>
            <Copy style={ui.caption}>
              {followUpConsent
                ? 'Follow-up number saved on this device after creation.'
                : 'Phone number is not saved on this device for follow-up.'}
            </Copy>
          </Panel>
          <Button label="Create invitation" busy={busy} onPress={create} />
          <Button
            secondary
            label="Edit details"
            disabled={busy}
            onPress={() => setStep(1)}
          />
        </>
      )}
      {step === 3 && result && (
        <>
          <Panel>
            <Ionicons
              name="checkmark-circle"
              size={36}
              color={Colors.success}
            />
            <Copy style={ui.sectionTitle}>
              {result.exists
                ? 'Existing account found'
                : 'Your invitation is ready'}
            </Copy>
            <Copy style={ui.muted}>
              {result.exists
                ? 'Account progress is available only if this customer is attributed to you.'
                : 'Send their personal link. Acceptance is recorded when they choose to continue. The link is valid for 14 days.'}
            </Copy>
            {result.onboardingLink && (
              <>
                {manualCopy && (
                  <Copy selectable accessibilityLabel="Customer invitation link" style={ui.caption}>
                    {result.onboardingLink}
                  </Copy>
                )}
                <Button
                  label="Open WhatsApp"
                  icon="logo-whatsapp"
                  onPress={() => share('whatsapp')}
                />
                <Button
                  secondary
                  label="Share invitation"
                  icon="share-outline"
                  onPress={() => share('share')}
                />
                <Button
                  secondary
                  label="Copy link"
                  icon="copy-outline"
                  onPress={() => share('copy')}
                />
              </>
            )}
          </Panel>
          <Button
            secondary
            label="View customer progress"
            onPress={() =>
              router.replace({
                pathname: '/(agent)/customer',
                params: { leadId: result.lead.id },
              })
            }
          />
          <Button
            secondary
            label="Invite someone else"
            onPress={() => {
              setStep(1);
              setName('');
              setPhone('');
              setConsent(false);
              setFollowUpConsent(false);
              setResult(null);
              setNotice('');
              setManualCopy(false);
            }}
          />
        </>
      )}
      <Copy style={ui.caption}>
        Your customer keeps control of their account. They enter their own OTP,
        password, PIN and identity details.
      </Copy>
    </Screen>
  );
}
function Check({
  label,
  value,
  onPress,
}: {
  label: string;
  value: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}
    >
      <Ionicons
        name={value ? 'checkbox' : 'square-outline'}
        size={23}
        color={Colors.text}
      />
      <Copy style={[ui.caption, { flex: 1 }]}>{label}</Copy>
    </Pressable>
  );
}
