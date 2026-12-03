import React, { useRef, useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
  StatusBar, useColorScheme, Image
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { LocationPicker } from '../../src/components/LocationPicker';
import { NIGERIA_STATES, getLGAs } from '../../src/data/nigeriaLocations';

const AGENT_POLICY_VERSION = 'agent-distribution-v1.0';

const BIZ_TYPES = [
  { label: 'Individual', value: 'INDIVIDUAL', icon: 'person-outline' },
  { label: 'POS Operator', value: 'POS_OPERATOR', icon: 'card-outline' },
  { label: 'Cyber Café', value: 'CYBERCAFE', icon: 'desktop-outline' },
  { label: 'Campus Rep', value: 'CAMPUS_REP', icon: 'school-outline' },
  { label: 'Estate Rep', value: 'ESTATE_REP', icon: 'home-outline' },
  { label: 'Utility Shop', value: 'UTILITY_SHOP', icon: 'storefront-outline' },
  { label: 'Other', value: 'OTHER', icon: 'ellipsis-horizontal-outline' },
] as const;

type BizValue = typeof BIZ_TYPES[number]['value'];

interface StepProps { current: number; total: number }

function StepDots({ current, total }: StepProps) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            width: i === current ? 20 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: i === current ? Colors.primary : Colors.border,
          }}
        />
      ))}
    </View>
  );
}

function SectionHeader({ icon, title, subtitle }: { icon: string; title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon as any} size={18} color={Colors.primaryFg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}
      </View>
    </View>
  );
}

function Field({
  label, required, hint, children,
}: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={{ color: Colors.error }}> *</Text>}
      </Text>
      {children}
      {hint && <Text style={styles.fieldHint}>{hint}</Text>}
    </View>
  );
}

export default function AgentKycScreen() {
  const router = useRouter();
  const { refreshProfile, logout } = useAuthStore();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const logo = isDark 
    ? require('../../assets/nillarpay-white.png') 
    : require('../../assets/nillarpay-black.png');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0); // 0=business, 1=identity, 2=guarantor
  const [done, setDone] = useState(false);
  const [showBizPicker, setShowBizPicker] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const kycRequestKey = useRef('');

  const [form, setForm] = useState({
    bizType: 'INDIVIDUAL' as BizValue,
    state: '',
    lga: '',
    address: '',
    nin: '',
    bvn: '',
    guarantorName: '',
    guarantorPhone: '',
  });

  function setField(key: keyof typeof form) {
    return (val: string) => {
      if (key === 'nin' || key === 'bvn') kycRequestKey.current = '';
      setForm(f => ({ ...f, [key]: val }));
    };
  }

  function validateStep(s: number): string | null {
    if (s === 0) {
      if (!form.address.trim()) return 'Business address is required';
    }
    if (s === 1) {
      if (!form.nin.trim() && !form.bvn.trim()) return 'Please provide your NIN or BVN';
      if (form.nin.trim() && !/^\d{11}$/.test(form.nin.trim())) return 'NIN must be exactly 11 digits';
      if (form.bvn.trim() && !/^\d{11}$/.test(form.bvn.trim())) return 'BVN must be exactly 11 digits';
      if (!policyAccepted) return 'Accept the Agent Policy and identity-verification consent to continue';
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step);
    if (err) { setError(err); return; }
    setError('');
    setStep(s => s + 1);
  }

  async function handleSubmit() {
    const err = validateStep(step);
    if (err) { setError(err); return; }
    setError('');
    setLoading(true);
    try {
      const territory = [form.state.trim(), form.lga.trim()].filter(Boolean).join(', ');
      await api.post('/api/agent/register', {
        bizType: form.bizType,
        address: form.address.trim(),
        territory: territory || undefined,
        guarantorName: form.guarantorName.trim() || undefined,
        guarantorPhone: form.guarantorPhone.trim() || undefined,
        policyAccepted: true,
        policyVersion: AGENT_POLICY_VERSION,
      } as Record<string, unknown>);

      const attributeType = form.nin.trim() ? 'NIN' : 'BVN';
      const value = form.nin.trim() || form.bvn.trim();
      if (!kycRequestKey.current) {
        kycRequestKey.current = `agent-kyc:${Date.now()}:${Math.random().toString(36).slice(2)}`;
      }
      await api.postIdempotent('/api/agent/kyc', {
        attributeType,
        value,
        consentAccepted: true,
      }, kycRequestKey.current);

      await refreshProfile();
      kycRequestKey.current = '';
      setForm(current => ({ ...current, nin: '', bvn: '' }));
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Done screen ──────────────────────────────────────────────────────────────
  if (done) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
        <View style={styles.centeredFill}>
          <View style={styles.doneRing}>
            <View style={styles.doneIcon}>
              <Ionicons name="checkmark" size={32} color={Colors.primaryFg} />
            </View>
          </View>
          <Text style={styles.doneTitle}>All Done!</Text>
          <Text style={styles.doneSub}>
            Your application has been submitted. Agent Operations will notify you when identity and application review are complete.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.replace('/')} activeOpacity={0.8}>
            <Text style={styles.btnTxt}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const STEPS = ['Business', 'Identity', 'Guarantor'];
  const selectedBiz = BIZ_TYPES.find(b => b.value === form.bizType) ?? BIZ_TYPES[0];

  // ── Main form ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Image source={logo} style={styles.logoImage} resizeMode="contain" />
            <Text style={styles.title}>Agent Application</Text>
            <Text style={styles.sub}>
              {step === 0 && 'Tell us about your business'}
              {step === 1 && 'Verify your identity'}
              {step === 2 && 'Add a guarantor (optional)'}
            </Text>
          </View>

          <StepDots current={step} total={STEPS.length} />

          {/* Step label chips */}
          <View style={styles.stepChips}>
            {STEPS.map((s, i) => (
              <View key={s} style={[styles.chip, i === step && styles.chipActive]}>
                <Text style={[styles.chipTxt, i === step && styles.chipTxtActive]}>
                  {i < step ? '✓ ' : ''}{s}
                </Text>
              </View>
            ))}
          </View>

          {/* Error banner */}
          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorTxt}>{error}</Text>
            </View>
          )}

          {/* ── Step 0: Business ─────────────────────────────────────────────── */}
          {step === 0 && (
            <View style={styles.card}>
              <SectionHeader
                icon="storefront-outline"
                title="Business Information"
                subtitle="Where will you be operating as an agent?"
              />

              {/* Business type */}
              <Field label="Business Type">
                <TouchableOpacity
                  style={styles.inputWrap}
                  onPress={() => setShowBizPicker(p => !p)}
                  activeOpacity={0.8}
                >
                  <Ionicons name={selectedBiz.icon as any} size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <Text style={[styles.input, { color: Colors.text }]}>{selectedBiz.label}</Text>
                  <Ionicons name={showBizPicker ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
                {showBizPicker && (
                  <View style={styles.pickerList}>
                    {BIZ_TYPES.map(b => (
                      <TouchableOpacity
                        key={b.value}
                        style={[styles.pickerItem, form.bizType === b.value && styles.pickerItemActive]}
                        onPress={() => { setField('bizType')(b.value); setShowBizPicker(false); }}
                        activeOpacity={0.7}
                      >
                        <Ionicons name={b.icon as any} size={16} color={form.bizType === b.value ? Colors.primary : Colors.textMuted} />
                        <Text style={[styles.pickerItemTxt, form.bizType === b.value && styles.pickerItemTxtActive]}>
                          {b.label}
                        </Text>
                        {form.bizType === b.value && <Ionicons name="checkmark" size={16} color={Colors.primary} />}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </Field>

              {/* State */}
              <Field label="State">
                <LocationPicker
                  label="State"
                  placeholder="Select your state"
                  value={form.state}
                  items={NIGERIA_STATES}
                  onChange={(val) => setForm(f => ({ ...f, state: val, lga: '' }))}
                />
              </Field>

              {/* LGA */}
              <Field label="Local Government Area">
                <LocationPicker
                  label="LGA"
                  placeholder={form.state ? 'Select LGA' : 'Select state first'}
                  value={form.lga}
                  items={getLGAs(form.state)}
                  onChange={setField('lga')}
                  disabled={!form.state}
                />
              </Field>

              {/* Address */}
              <Field label="Business Address" required hint="Enter your full business or home address">
                <View style={styles.inputWrap}>
                  <Ionicons name="location-outline" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 12 Market Street, Ibadan"
                    placeholderTextColor={Colors.textMuted}
                    value={form.address}
                    onChangeText={setField('address')}
                    autoCapitalize="sentences"
                    multiline={false}
                  />
                </View>
              </Field>
            </View>
          )}

          {/* ── Step 1: Identity ─────────────────────────────────────────────── */}
          {step === 1 && (
            <View style={styles.card}>
              <SectionHeader
                icon="shield-checkmark-outline"
                title="Identity Verification"
                subtitle="Required to activate your agent account"
              />

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={16} color="#2563EB" />
                <Text style={styles.infoTxt}>
                  Your NIN or BVN is used solely for verification. At least one is required.
                </Text>
              </View>

              <Field label="NIN" hint="National Identification Number (11 digits)">
                <View style={styles.inputWrap}>
                  <Ionicons name="finger-print-outline" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 11-digit NIN"
                    placeholderTextColor={Colors.textMuted}
                    value={form.nin}
                    onChangeText={setField('nin')}
                    keyboardType="numeric"
                    maxLength={11}
                  />
                  {form.nin.length === 11 && (
                    <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                  )}
                </View>
              </Field>

              <View style={styles.orDivider}>
                <View style={styles.orLine} />
                <Text style={styles.orTxt}>OR</Text>
                <View style={styles.orLine} />
              </View>

              <Field label="BVN" hint="Bank Verification Number (11 digits)">
                <View style={styles.inputWrap}>
                  <Ionicons name="card-outline" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 11-digit BVN"
                    placeholderTextColor={Colors.textMuted}
                    value={form.bvn}
                    onChangeText={setField('bvn')}
                    keyboardType="numeric"
                    maxLength={11}
                  />
                  {form.bvn.length === 11 && (
                    <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                  )}
                </View>
              </Field>

              <TouchableOpacity
                style={styles.consentRow}
                onPress={() => setPolicyAccepted(value => !value)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: policyAccepted }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={policyAccepted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={policyAccepted ? Colors.primary : Colors.textMuted}
                />
                <Text style={styles.consentTxt}>
                  I accept the Nillar Agent Policy and consent to identity verification. My full NIN or BVN will not be stored in the agent database.
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Step 2: Guarantor ────────────────────────────────────────────── */}
          {step === 2 && (
            <View style={styles.card}>
              <SectionHeader
                icon="people-outline"
                title="Guarantor Details"
                subtitle="Optional — helps speed up verification"
              />

              <Field label="Guarantor Full Name">
                <View style={styles.inputWrap}>
                  <Ionicons name="person-outline" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Bello Muhammed"
                    placeholderTextColor={Colors.textMuted}
                    value={form.guarantorName}
                    onChangeText={setField('guarantorName')}
                    autoCapitalize="words"
                  />
                </View>
              </Field>

              <Field label="Guarantor Phone Number">
                <View style={styles.inputWrap}>
                  <Ionicons name="call-outline" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.input}
                    placeholder="08012345678"
                    placeholderTextColor={Colors.textMuted}
                    value={form.guarantorPhone}
                    onChangeText={setField('guarantorPhone')}
                    keyboardType="phone-pad"
                    maxLength={14}
                  />
                </View>
              </Field>

              {/* Summary card */}
              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Application Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>Business type</Text>
                  <Text style={styles.summaryVal}>{selectedBiz.label}</Text>
                </View>
                {form.state ? (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryKey}>Location</Text>
                    <Text style={styles.summaryVal}>{[form.lga, form.state].filter(Boolean).join(', ')}</Text>
                  </View>
                ) : null}
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>Identity</Text>
                  <Text style={styles.summaryVal}>
                    {form.nin ? 'NIN provided' : ''}{form.nin && form.bvn ? ' + ' : ''}{form.bvn ? 'BVN provided' : ''}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Navigation */}
          <View style={styles.navRow}>
            {step > 0 ? (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => { setError(''); setStep(s => s - 1); }}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={18} color={Colors.text} />
                <Text style={styles.backTxt}>Back</Text>
              </TouchableOpacity>
            ) : <View style={{ flex: 1 }} />}

            {step < STEPS.length - 1 ? (
              <TouchableOpacity style={[styles.btn, { flex: 1.6 }]} onPress={goNext} activeOpacity={0.8}>
                <Text style={styles.btnTxt}>Continue</Text>
                <Ionicons name="arrow-forward" size={18} color={Colors.primaryFg} style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.btn, { flex: 1.6 }, loading && styles.btnDisabled]}
                onPress={handleSubmit}
                activeOpacity={0.8}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color={Colors.primaryFg} size="small" />
                  : <>
                      <Text style={styles.btnTxt}>Submit Application</Text>
                      <Ionicons name="checkmark" size={18} color={Colors.primaryFg} style={{ marginLeft: 6 }} />
                    </>
                }
              </TouchableOpacity>
            )}
          </View>

          {/* Sign out */}
          <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
            <Ionicons name="log-out-outline" size={14} color={Colors.error} />
            <Text style={styles.logoutTxt}>Sign Out</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginTop: Spacing.sm },
  consentTxt: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  scroll: { 
    flexGrow: 1, 
    paddingHorizontal: Spacing.xl, 
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
  },

  centeredFill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl },
  doneRing: {
    width: 96, height: 96, borderRadius: 48,
    borderWidth: 3, borderColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl,
  },
  doneIcon: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  doneTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.sm },
  doneSub: { fontSize: FontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: Spacing.xxl },

  header: { alignItems: 'center', paddingVertical: Spacing.md, marginBottom: Spacing.md },
  logoImage: {
    width: 180,
    height: 54,
    marginBottom: Spacing.sm,
  },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.xs },
  sub: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center' },

  stepChips: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg, justifyContent: 'center' },
  chip: {
    paddingHorizontal: 16, paddingVertical: 6, borderRadius: Radius.full,
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: FontWeight.bold },
  chipTxtActive: { color: Colors.primaryFg },

  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.lg, marginBottom: Spacing.lg,
    borderWidth: 1.5, borderColor: Colors.border,
    gap: Spacing.md,
    ...Shadow.sm,
  },

  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.xs },
  sectionIcon: {
    width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  sectionTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  sectionSub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.errorLight, borderRadius: Radius.md,
    padding: Spacing.md, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
  },
  errorTxt: { color: Colors.error, fontSize: FontSize.sm, flex: 1 },

  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm,
    backgroundColor: Colors.infoLight, borderRadius: Radius.md,
    padding: Spacing.md, borderWidth: 1, borderColor: 'rgba(37,99,235,0.15)',
  },
  infoTxt: { color: Colors.info, fontSize: FontSize.xs, flex: 1, lineHeight: 18 },

  fieldGroup: { gap: 6 },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.text },
  fieldHint: { fontSize: FontSize.xs, color: Colors.textMuted },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.xl, backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md, height: 52,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text },

  pickerList: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg,
    backgroundColor: Colors.surface, overflow: 'hidden', marginTop: 4,
  },
  pickerItem: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: Spacing.md, paddingVertical: 13,
  },
  pickerItemActive: { backgroundColor: `${Colors.primary}0D` },
  pickerItemTxt: { flex: 1, fontSize: FontSize.base, color: Colors.textSecondary },
  pickerItemTxtActive: { color: Colors.primary, fontWeight: FontWeight.bold },

  orDivider: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginVertical: 4 },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  orTxt: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.textMuted },

  summaryBox: {
    backgroundColor: Colors.background, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border,
    gap: 10, marginTop: Spacing.sm,
  },
  summaryTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryKey: { fontSize: FontSize.sm, color: Colors.textSecondary },
  summaryVal: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text, maxWidth: '60%', textAlign: 'right' },

  navRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', marginBottom: Spacing.md },
  backBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 52, borderRadius: Radius.xl, borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  backTxt: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.primary, borderRadius: Radius.xl,
    height: 52,
  },
  btnDisabled: { opacity: 0.6 },
  btnTxt: { color: Colors.primaryFg, fontSize: FontSize.base, fontWeight: FontWeight.bold },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 52,
    borderRadius: Radius.xl,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    marginTop: Spacing.lg,
    width: '100%',
  },
  logoutTxt: { color: Colors.error, fontSize: FontSize.base, fontWeight: FontWeight.bold },
});
