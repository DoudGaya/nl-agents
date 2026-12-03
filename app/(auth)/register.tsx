import React, { useState, useEffect, useRef } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
  Image, StatusBar, Alert
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { storage } from '../../src/lib/storage';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { LocationPicker } from '../../src/components/LocationPicker';
import { NIGERIA_STATES, getLGAs } from '../../src/data/nigeriaLocations';
import { secureValues as SecureStore } from '../../src/lib/secure-values';

type Step = 'info' | 'otp' | 'kyc' | 'done';

const BIZ_TYPES = [
  { label: 'Individual', value: 'INDIVIDUAL' },
  { label: 'POS Operator', value: 'POS_OPERATOR' },
  { label: 'Cyber Café', value: 'CYBERCAFE' },
  { label: 'Campus Rep', value: 'CAMPUS_REP' },
  { label: 'Estate Rep', value: 'ESTATE_REP' },
  { label: 'Utility Shop', value: 'UTILITY_SHOP' },
  { label: 'Other', value: 'OTHER' },
];

const STORAGE_DRAFT_KEY = 'nillar_agent_reg_draft';
const AGENT_POLICY_VERSION = 'agent-distribution-v1.0';

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const linkedSuperCode = Array.isArray(params.super) ? params.super[0] : params.super;
  const [step, setStep] = useState<Step>('info');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [superAgentCode, setSuperAgentCode] = useState('');

  // Step 1 — Personal info
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 — OTP
  const [otp, setOtp] = useState('');

  // Step 3 — KYC / Business details
  const [kyc, setKyc] = useState({
    bizType: 'INDIVIDUAL',
    state: '',
    lga: '',
    nin: '',
    bvn: '',
    address: '',
    guarantorName: '',
    guarantorPhone: '',
  });
  const [showBizPicker, setShowBizPicker] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);

  // Temp state from OTP step
  const [tempUserId, setTempUserId] = useState('');
  const [showLoginLink, setShowLoginLink] = useState(false);
  const kycRequestKey = useRef('');

  // Load draft on mount
  useEffect(() => {
    async function loadDraft() {
      try {
        const saved = await SecureStore.getItemAsync(STORAGE_DRAFT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.form) setForm(current => ({ ...current, ...parsed.form, password: '' }));
          if (parsed.kyc) setKyc(current => ({ ...current, ...parsed.kyc, nin: '', bvn: '' }));
          if (parsed.superAgentCode) setSuperAgentCode(parsed.superAgentCode);
          setStep(parsed.step === 'kyc' ? 'kyc' : 'info');
        }
      } catch (e) {
        console.warn('Failed to load draft:', e);
      }
    }
    loadDraft();
  }, []);

  useEffect(() => {
    if (typeof linkedSuperCode === 'string' && linkedSuperCode.trim()) {
      setSuperAgentCode(linkedSuperCode.trim().toUpperCase());
    }
  }, [linkedSuperCode]);

  // Save draft whenever form details change
  useEffect(() => {
    if (step === 'done') return;
    async function saveDraft() {
      try {
        const { password: _password, ...safeForm } = form;
        const { nin: _nin, bvn: _bvn, ...safeKyc } = kyc;
        const draft = JSON.stringify({ form: safeForm, kyc: safeKyc, step, superAgentCode });
        await SecureStore.setItemAsync(STORAGE_DRAFT_KEY, draft);
      } catch (e) {
        console.warn('Failed to save draft:', e);
      }
    }
    const timer = setTimeout(saveDraft, 1000);
    return () => clearTimeout(timer);
  }, [form, kyc, step, superAgentCode]);

  async function clearDraft() {
    await SecureStore.deleteItemAsync(STORAGE_DRAFT_KEY).catch(() => {});
  }

  function setField(key: keyof typeof form) {
    return (val: string) => setForm(f => ({ ...f, [key]: val }));
  }
  function setKycField(key: keyof typeof kyc) {
    return (val: string) => {
      if (key === 'nin' || key === 'bvn') kycRequestKey.current = '';
      setKyc(k => ({ ...k, [key]: val }));
    };
  }

  // ── Step 1: Send OTP ─────────────────────────────────────────────────────
  async function handleSendOtp() {
    const { firstName, lastName, email, phone, password } = form;
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid phone number');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/api/auth/register', { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase(), phone: phone.trim() });
      setStep('otp');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to send OTP. Please try again.';
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('already registered')) {
        setError('An account with this email or phone already exists. Please sign in to apply as an agent.');
        setShowLoginLink(true);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Step 2: Verify OTP + Set Password ────────────────────────────────────
  async function handleVerifyOtp() {
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit code sent to your phone and email');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{
        token: string; accessToken: string; refreshToken: string; user: { id: string };
        requiresPasswordSetup: boolean;
      }>('/api/auth/verify-otp', {
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        code: otp.trim(),
        type: 'REGISTER',
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
      });

      const token = res.accessToken || res.token;
      const userId = res.user?.id;

      await storage.setTokens(token, res.refreshToken);
      setTempUserId(userId);

      if (res.requiresPasswordSetup) {
        await api.post('/api/auth/set-password', { userId, password: form.password });
      }

      setStep('kyc');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed. Check your code and try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Step 3: Submit Agent Application ─────────────────────────────────────
  async function handleSubmitKyc() {
    if (!kyc.address.trim()) {
      setError('Business address is required');
      return;
    }
    if (!kyc.nin.trim() && !kyc.bvn.trim()) {
      setError('Please provide your NIN or BVN for identity verification');
      return;
    }
    if (kyc.nin.trim() && !/^\d{11}$/.test(kyc.nin.trim())) {
      setError('NIN must contain exactly 11 digits');
      return;
    }
    if (kyc.bvn.trim() && !/^\d{11}$/.test(kyc.bvn.trim())) {
      setError('BVN must contain exactly 11 digits');
      return;
    }
    if (!policyAccepted) {
      setError('Accept the Agent Policy and identity-verification consent to continue');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const territory = [kyc.state.trim(), kyc.lga.trim()].filter(Boolean).join(', ');
      await api.post('/api/agent/register', {
        bizType: kyc.bizType,
        address: kyc.address.trim(),
        territory: territory || undefined,
        guarantorName: kyc.guarantorName.trim() || undefined,
        guarantorPhone: kyc.guarantorPhone.trim() || undefined,
        superAgentCode: superAgentCode || undefined,
        policyAccepted: true,
        policyVersion: AGENT_POLICY_VERSION,
      } as Record<string, unknown>);

      const attributeType = kyc.nin.trim() ? 'NIN' : 'BVN';
      const value = kyc.nin.trim() || kyc.bvn.trim();
      if (!kycRequestKey.current) {
        kycRequestKey.current = `agent-kyc:${tempUserId || 'registration'}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
      }
      await api.postIdempotent('/api/agent/kyc', {
        attributeType,
        value,
        consentAccepted: true,
      }, kycRequestKey.current);

      await clearDraft();
      kycRequestKey.current = '';
      setKyc(current => ({ ...current, nin: '', bvn: '' }));
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Done Screen ───────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
        <View style={styles.centeredFill}>
          <View style={styles.doneIconWrap}>
            <Ionicons name="checkmark-circle" size={80} color={Colors.success} />
          </View>
          <Text style={styles.doneTitle}>Application Submitted!</Text>
          <Text style={styles.doneSub}>
            Your agent application and identity status are ready for Agent Operations review. We will notify you when a decision is recorded.
          </Text>
          <TouchableOpacity style={[styles.btn, styles.fullWidthBtn]} onPress={() => router.replace('/(auth)/login')} activeOpacity={0.85}>
            <Text style={styles.btnTxt}>Sign In to Portal</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Back */}
          <TouchableOpacity
            style={styles.back}
            onPress={() => step === 'info' ? router.back() : setStep(step === 'otp' ? 'info' : 'otp')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.textSecondary} />
            <Text style={styles.backTxt}>Back</Text>
          </TouchableOpacity>

          {/* Logo + Heading */}
          <View style={styles.hero}>
            <Image source={require('../../assets/nillarpay-black.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.title}>
              {step === 'info' && 'Become an Agent'}
              {step === 'otp' && 'Verify Your Number'}
              {step === 'kyc' && 'Business Details'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 'info' && 'Create your account to start earning commissions'}
              {step === 'otp' && `We sent a 6-digit code to ${form.phone} and ${form.email}`}
              {step === 'kyc' && 'Complete your agent application for review'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 28 }}>
            {(['info', 'otp', 'kyc'] as Step[]).map((value, index) => (
              <View key={value} style={{ flex: 1, gap: 8 }}>
                <View style={{ height: 3, backgroundColor: ['info', 'otp', 'kyc'].indexOf(step) >= index ? Colors.primary : Colors.border }} />
                <Text style={{ fontFamily: 'InstrumentSans', fontSize: 12, color: Colors.textSecondary }}>{index + 1}. {['Account', 'Verify phone', 'Application'][index]}</Text>
              </View>
            ))}
          </View>
          {/* Error */}
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorTxt}>{error}</Text>
            </View>
          ) : null}

          {/* Already-has-account shortcut */}
          {showLoginLink && (
            <TouchableOpacity style={styles.loginLink} onPress={() => router.replace('/(auth)/login')} activeOpacity={0.7}>
              <Text style={styles.loginLinkTxt}>Sign In to Apply as Agent →</Text>
            </TouchableOpacity>
          )}

          {/* ── STEP 1: Personal Info ── */}
          {step === 'info' && (
            <View style={styles.form}>
              <View style={styles.row}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>First Name</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} placeholder="John" placeholderTextColor={Colors.textMuted}
                      value={form.firstName} onChangeText={setField('firstName')} autoCapitalize="words" />
                  </View>
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Last Name</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} placeholder="Doe" placeholderTextColor={Colors.textMuted}
                      value={form.lastName} onChangeText={setField('lastName')} autoCapitalize="words" />
                  </View>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="mail-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="you@example.com" placeholderTextColor={Colors.textMuted}
                    value={form.email} onChangeText={setField('email')} keyboardType="email-address" autoCapitalize="none" />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="call-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="08012345678" placeholderTextColor={Colors.textMuted}
                    value={form.phone} onChangeText={setField('phone')} keyboardType="phone-pad" />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="Min. 8 chars, uppercase & number" placeholderTextColor={Colors.textMuted}
                    value={form.password} onChangeText={setField('password')} secureTextEntry={!showPassword} />
                  <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity style={styles.btn} onPress={handleSendOtp} disabled={loading} activeOpacity={0.85}>
                {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Continue</Text>}
              </TouchableOpacity>

              <View style={styles.footerRow}>
                <Text style={styles.footerTxt}>Already have an account? </Text>
                <Text style={styles.footerLink} onPress={() => router.push('/(auth)/login')}>Sign in</Text>
              </View>
            </View>
          )}

          {/* ── STEP 2: OTP Verification ── */}
          {step === 'otp' && (
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Verification Code</Text>
                <View style={[styles.inputWrap, styles.otpWrap]}>
                  <TextInput
                    style={[styles.input, styles.otpInput]}
                    placeholder="000000"
                    placeholderTextColor={Colors.textMuted}
                    value={otp}
                    onChangeText={v => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.btn} onPress={handleVerifyOtp} disabled={loading} activeOpacity={0.85}>
                {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Verify Code</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={styles.resendRow} onPress={handleSendOtp} disabled={loading}>
                <Text style={styles.resendTxt}>Didn't receive it? <Text style={styles.resendLink}>Resend code</Text></Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP 3: KYC / Business Details ── */}
          {step === 'kyc' && (
            <View style={styles.form}>
              {/* Business Type */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Business Type</Text>
                <TouchableOpacity style={styles.inputWrap} onPress={() => setShowBizPicker(v => !v)} activeOpacity={0.8}>
                  <Ionicons name="briefcase-outline" size={18} color={Colors.textMuted} />
                  <Text style={[styles.input, { paddingTop: 0 }]}>
                    {BIZ_TYPES.find(b => b.value === kyc.bizType)?.label ?? 'Select type'}
                  </Text>
                  <Ionicons name={showBizPicker ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
                {showBizPicker && (
                  <View style={styles.picker}>
                    {BIZ_TYPES.map(b => (
                      <TouchableOpacity key={b.value} style={[styles.pickerItem, kyc.bizType === b.value && styles.pickerItemActive]}
                        onPress={() => { setKycField('bizType')(b.value); setShowBizPicker(false); }}>
                        <Text style={[styles.pickerItemTxt, kyc.bizType === b.value && styles.pickerItemTxtActive]}>{b.label}</Text>
                        {kyc.bizType === b.value && <Ionicons name="checkmark" size={16} color={Colors.primary} />}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* State & LGA */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>State</Text>
                <LocationPicker
                  label="State"
                  placeholder="Select your state"
                  value={kyc.state}
                  items={NIGERIA_STATES}
                  onChange={(val) => setKyc(k => ({ ...k, state: val, lga: '' }))}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Local Government Area</Text>
                <LocationPicker
                  label="LGA"
                  placeholder={kyc.state ? 'Select LGA' : 'Select state first'}
                  value={kyc.lga}
                  items={getLGAs(kyc.state)}
                  onChange={(val) => setKyc(k => ({ ...k, lga: val }))}
                  disabled={!kyc.state}
                />
              </View>

              {/* Address */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Business Address *</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="location-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="12 Allen Ave, Ikeja" placeholderTextColor={Colors.textMuted}
                    value={kyc.address} onChangeText={setKycField('address')} autoCapitalize="sentences" />
                </View>
              </View>

              {/* NIN / BVN */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>NIN (National Identity Number)</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="card-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="11-digit NIN" placeholderTextColor={Colors.textMuted}
                    value={kyc.nin} onChangeText={setKycField('nin')} keyboardType="number-pad" maxLength={11} />
                </View>
              </View>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerTxt}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>BVN (Bank Verification Number)</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="finger-print-outline" size={18} color={Colors.textMuted} />
                  <TextInput style={styles.input} placeholder="11-digit BVN" placeholderTextColor={Colors.textMuted}
                    value={kyc.bvn} onChangeText={setKycField('bvn')} keyboardType="number-pad" maxLength={11} />
                </View>
              </View>

              <TouchableOpacity
                style={styles.consentRow}
                onPress={() => setPolicyAccepted(value => !value)}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: policyAccepted }}
              >
                <Ionicons
                  name={policyAccepted ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={policyAccepted ? Colors.primary : Colors.textMuted}
                />
                <Text style={styles.consentText}>
                  I accept the Nillar Agent Policy and consent to identity verification. Nillar will not store my full NIN or BVN in the agent database.
                </Text>
              </TouchableOpacity>

              {/* Optional Guarantor */}
              <Text style={styles.sectionLabel}>Guarantor (Optional)</Text>
              <View style={styles.row}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Name</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={Colors.textMuted}
                      value={kyc.guarantorName} onChangeText={setKycField('guarantorName')} autoCapitalize="words" />
                  </View>
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Phone</Text>
                  <View style={styles.inputWrap}>
                    <TextInput style={styles.input} placeholder="08012345678" placeholderTextColor={Colors.textMuted}
                      value={kyc.guarantorPhone} onChangeText={setKycField('guarantorPhone')} keyboardType="phone-pad" />
                  </View>
                </View>
              </View>

              <TouchableOpacity style={styles.btn} onPress={handleSubmitKyc} disabled={loading} activeOpacity={0.85}>
                {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Submit Application</Text>}
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxxl },

  back: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    marginTop: Spacing.lg, marginBottom: Spacing.xl, alignSelf: 'flex-start',
  },
  backTxt: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },

  hero: { alignItems: 'center', marginBottom: Spacing.lg },
  logo: { width: 160, height: 48, marginBottom: Spacing.lg },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  subtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs, lineHeight: 20 },

  stepRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.xl },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  stepDotActive: { width: 24, backgroundColor: Colors.primary },
  stepDotDone: { backgroundColor: Colors.primary, opacity: 0.4 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    backgroundColor: Colors.errorLight, borderRadius: Radius.md, padding: Spacing.md,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
  },
  errorTxt: { color: Colors.error, fontSize: FontSize.sm, flex: 1 },

  loginLink: {
    alignItems: 'center', marginBottom: Spacing.md, padding: Spacing.sm,
    borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.primary,
  },
  loginLinkTxt: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: FontWeight.semiBold },

  form: { gap: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.md },
  fieldGroup: { gap: Spacing.xs },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  sectionLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.textSecondary, marginTop: Spacing.xs, textTransform: 'uppercase', letterSpacing: 0.5 },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center', height: 52,
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md, backgroundColor: Colors.background, gap: Spacing.sm,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },

  otpWrap: { justifyContent: 'center' },
  otpInput: { textAlign: 'center', fontSize: 28, fontWeight: FontWeight.bold, letterSpacing: 8 },

  btn: {
    backgroundColor: Colors.primary, borderRadius: Radius.xl, height: 54,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xs,
  },
  fullWidthBtn: { width: '100%' },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.semiBold, fontSize: FontSize.base },

  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
  footerTxt: { fontSize: FontSize.sm, color: Colors.textSecondary },
  footerLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.bold },

  resendRow: { alignItems: 'center', marginTop: Spacing.md },
  resendTxt: { fontSize: FontSize.sm, color: Colors.textSecondary },
  resendLink: { color: Colors.primary, fontWeight: FontWeight.bold },

  picker: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg,
    marginTop: Spacing.xs, overflow: 'hidden', backgroundColor: Colors.background,
  },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingVertical: 14 },
  pickerItemActive: { backgroundColor: `${Colors.primary}10` },
  pickerItemTxt: { fontSize: FontSize.base, color: Colors.text },
  pickerItemTxtActive: { color: Colors.primary, fontWeight: FontWeight.semiBold },

  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerTxt: { fontSize: FontSize.sm, color: Colors.textMuted },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, paddingVertical: Spacing.xs },
  consentText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  centeredFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl, gap: Spacing.lg },
  doneIconWrap: { marginBottom: Spacing.xs },
  doneTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  doneSub: { fontSize: FontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24 },
});
