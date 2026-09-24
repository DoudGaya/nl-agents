import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Share, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

export default function OnboardUserScreen() {
  const { user } = useAuthStore();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ link: string; agentCode: string; referralCode?: string } | null>(null);
  const [error, setError] = useState('');

  async function generateLink() {
    if (!phone.trim()) {
      setError('Please enter a phone number');
      return;
    }
    if (!consentAccepted) {
      setError('Confirm that the customer consented to this invitation');
      return;
    }
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post<any>('/api/agent/onboard-user', {
        phone: phone.trim(),
        displayName: displayName.trim() || undefined,
        consentAccepted: true,
        consentVersion: 'agent-lead-consent-v1',
      });
      const data = res.data;
      if (data) {
        if (data.exists) {
          Alert.alert(
            'User Registered',
            `Customer with phone ${phone} is already registered on Nillar.`
          );
        } else {
          setResult({
            link: data.onboardingLink || '',
            agentCode: data.agentCode || user?.agentProfile?.agentCode || 'AGENT',
            referralCode: data.referralCode,
          });
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate onboarding link');
    } finally {
      setLoading(false);
    }
  }

  async function shareLink() {
    if (!result) return;
    await Share.share({
      message: `Join me on Nillar! Register using my personalized link and enjoy secure, fast payments.\n\n${result.link}`,
      url: result.link,
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Onboard New Customer</Text>
        <Text style={styles.sub}>Onboard a customer to your network by generating a customized referral link.</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTxt}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Customer Phone Number</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="call-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="e.g. 08012345678"
            placeholderTextColor={Colors.textMuted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        <Text style={styles.label}>Customer Name (Optional)</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="Customer name"
            placeholderTextColor={Colors.textMuted}
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
          />
        </View>

        <TouchableOpacity
          style={styles.consentRow}
          onPress={() => setConsentAccepted(value => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consentAccepted }}
          activeOpacity={0.8}
        >
          <Ionicons name={consentAccepted ? 'checkbox' : 'square-outline'} size={22} color={consentAccepted ? Colors.primary : Colors.textMuted} />
          <Text style={styles.consentText}>I confirm that this customer asked to receive a Nillar invitation and consented to their phone number being used for this purpose.</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.btn, Shadow.sm]} 
          onPress={generateLink} 
          disabled={loading} 
          activeOpacity={0.85}
        >
          {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Generate Link</Text>}
        </TouchableOpacity>

        {result && (
          <View style={[styles.resultCard, Shadow.sm]}>
            <View style={styles.resultTitleRow}>
              <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
              <Text style={styles.resultTitle}>Link Ready to Share</Text>
            </View>
            <View style={styles.linkBox}>
              <Text style={styles.linkTxt} numberOfLines={3}>{result.link}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={shareLink} activeOpacity={0.85}>
              <Text style={styles.shareTxt}>Share with Customer</Text>
            </TouchableOpacity>
            <Text style={styles.hint}>
              The referral commission will credit to your wallet automatically once the customer signs up and funds their wallet.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.xl, gap: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, marginTop: Spacing.md },
  sub: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.md, lineHeight: 18 },
  errorBox: { backgroundColor: Colors.errorLight, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)' },
  errorTxt: { color: Colors.error, fontSize: FontSize.sm },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.sm },
  consentText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  btn: { backgroundColor: Colors.primary, borderRadius: Radius.xl, paddingVertical: Spacing.lg, alignItems: 'center' },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  
  resultCard: { backgroundColor: Colors.surface, borderRadius: Radius.xxl, padding: Spacing.xl, borderWidth: 1.5, borderColor: Colors.border, marginTop: Spacing.md },
  resultTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.md },
  resultTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  linkBox: { backgroundColor: Colors.background, borderRadius: Radius.xl, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  linkTxt: { fontSize: FontSize.xs, color: Colors.textSecondary, fontFamily: 'monospace' },
  shareBtn: { backgroundColor: Colors.accent, borderRadius: Radius.xl, paddingVertical: Spacing.md, alignItems: 'center', marginBottom: Spacing.md },
  shareTxt: { color: '#FFFFFF', fontWeight: FontWeight.bold, fontSize: FontSize.sm },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', lineHeight: 16 },
});
