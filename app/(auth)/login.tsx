import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
  Image, StatusBar
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import * as SecureStore from 'expo-secure-store';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isLoading } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Check if device email was saved
    async function checkSavedEmail() {
      const savedEmail = await SecureStore.getItemAsync('saved_agent_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    }
    checkSavedEmail();
  }, []);

  async function handleLogin() {
    if (!email.trim() || !password) { setError('Email and password are required'); return; }
    setError('');
    try {
      await login(email.trim().toLowerCase(), password);
      if (rememberDevice) {
        await SecureStore.setItemAsync('saved_agent_email', email.trim().toLowerCase());
      } else {
        await SecureStore.deleteItemAsync('saved_agent_email');
      }
      router.replace('/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Back Button */}
          <TouchableOpacity style={styles.back} onPress={() => router.push('/(auth)/welcome')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="arrow-back" size={20} color={Colors.textSecondary} />
            <Text style={styles.backTxt}>Back</Text>
          </TouchableOpacity>

          <View style={styles.centerWrap}>
            {/* Hero Section */}
            <View style={styles.hero}>
              <Image source={require('../../assets/nillarpay-black.png')} style={styles.logo} resizeMode="contain" />
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Sign in to your Nillar agent account</Text>
            </View>

            {/* Error Banner */}
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
                <Text style={styles.errorTxt}>{error}</Text>
              </View>
            ) : null}

            {/* Form Section */}
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address</Text>
                <View style={[styles.inputWrap, styles.focusRing]}>
                  <Ionicons name="mail-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="agent@nillar.com"
                    placeholderTextColor={Colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.rowJustified}>
                  <Text style={styles.label}>Password</Text>
                  <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password' as any)}>
                    <Text style={styles.forgotTxt}>Forgot?</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Remember Device Checkbox */}
              <TouchableOpacity 
                style={styles.rememberRow} 
                onPress={() => setRememberDevice(v => !v)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, rememberDevice && styles.checkboxChecked]}>
                  {rememberDevice && <Ionicons name="checkmark" size={12} color={Colors.primaryFg} />}
                </View>
                <Text style={styles.rememberTxt}>Remember my email on this device</Text>
              </TouchableOpacity>

              {/* Sign In */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.btn, styles.signInBtn]} onPress={handleLogin} disabled={isLoading} activeOpacity={0.85}>
                  {isLoading
                    ? <ActivityIndicator color={Colors.primaryFg} />
                    : <Text style={styles.btnTxt}>Sign In</Text>}
                </TouchableOpacity>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerTxt}>
                New agent?{' '}
                <Text style={styles.footerLink} onPress={() => router.push('/(auth)/register')}>Apply here</Text>
              </Text>
            </View>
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
  logo: { width: 190, height: 56, marginBottom: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  subtitle: { fontSize: FontSize.base - 1, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs },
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
  form: { gap: Spacing.lg },
  fieldGroup: { gap: Spacing.xs },
  rowJustified: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  forgotTxt: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.bold },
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
  focusRing: {
    borderColor: Colors.border,
  },
  inputIcon: {},
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  rememberTxt: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    flex: 1,
  },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  footer: { alignItems: 'center', marginTop: Spacing.xl },
  footerTxt: { fontSize: FontSize.sm, color: Colors.textSecondary },
  footerLink: { color: Colors.primary, fontWeight: FontWeight.bold },
});

