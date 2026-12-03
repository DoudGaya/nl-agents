import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
  StatusBar
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<1 | 2>(1); // 1 = Enter Email, 2 = Enter OTP + New Password
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleRequestOtp() {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>('/api/auth/forgot-password', { email: email.trim().toLowerCase() });
      setSuccessMsg(res.message || 'Verification code sent to your email.');
      setStep(2);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to request code');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit code sent to your email');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword: newPassword,
      });
      setSuccessMsg('Password reset successfully!');
      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Back Button */}
          <TouchableOpacity 
            style={styles.back} 
            onPress={() => step === 2 ? setStep(1) : router.back()} 
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.textSecondary} />
            <Text style={styles.backTxt}>Back</Text>
          </TouchableOpacity>

          <View style={styles.centerWrap}>
            {/* Title Block */}
            <View style={styles.hero}>
              <Text style={styles.title}>Forgot Password</Text>
              <Text style={styles.subtitle}>
                {step === 1 
                  ? 'Enter your email address and we will send you a verification code' 
                  : 'Enter the verification code and set your new password'}
              </Text>
            </View>

            {/* Error Banner */}
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
                <Text style={styles.errorTxt}>{error}</Text>
              </View>
            ) : null}

            {/* Success Banner */}
            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
                <Text style={styles.successTxt}>{successMsg}</Text>
              </View>
            ) : null}

            {/* Forms */}
            {step === 1 ? (
              <View style={styles.form}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email Address</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="mail-outline" size={18} color={Colors.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="agent@nillar.com"
                      placeholderTextColor={Colors.textMuted}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <TouchableOpacity style={styles.btn} onPress={handleRequestOtp} disabled={loading} activeOpacity={0.85}>
                  {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Send Reset Code</Text>}
                </TouchableOpacity>
              </View>
            ) : (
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

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>New Password</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="Min 8 characters"
                      placeholderTextColor={Colors.textMuted}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={styles.btn} onPress={handleResetPassword} disabled={loading} activeOpacity={0.85}>
                  {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Reset Password</Text>}
                </TouchableOpacity>

                <TouchableOpacity style={styles.resendBtn} onPress={handleRequestOtp} disabled={loading}>
                  <Text style={styles.resendTxt}>Didn't get the code? <Text style={styles.resendLink}>Resend</Text></Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: Spacing.xl,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
    alignSelf: 'flex-start',
  },
  backTxt: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  hero: { alignItems: 'center', marginBottom: Spacing.xxl },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  subtitle: { fontSize: FontSize.base - 1, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs, lineHeight: 22 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  errorTxt: { color: Colors.error, fontSize: FontSize.sm, flex: 1 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.successLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.2)',
  },
  successTxt: { color: Colors.success, fontSize: FontSize.sm, flex: 1 },
  form: { gap: Spacing.lg },
  fieldGroup: { gap: Spacing.xs },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    gap: Spacing.sm,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  otpWrap: { justifyContent: 'center' },
  otpInput: { textAlign: 'center', fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 8 },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  resendBtn: { alignItems: 'center', marginTop: Spacing.md },
  resendTxt: { fontSize: FontSize.sm, color: Colors.textSecondary },
  resendLink: { color: Colors.primary, fontWeight: FontWeight.bold },
});
