import React from 'react';
import {
  View, TouchableOpacity, StyleSheet, Image,
  StatusBar, Linking} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { environment } from '../../src/config/environment';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <View style={styles.container}>
        {/* Top Spacer or Accent */}
        <View style={styles.topAccent} />

        {/* Hero Section */}
        <View style={styles.hero}>
          <Image
            source={require('../../assets/nillarpay-black.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>AGENT PORTAL</Text>
            </View>
          </View>
          <Text style={styles.subtitle}>
            Join Nillar's field network. Onboard and support customers, complete assigned tasks, share verified referrals, and earn approved commissions.
          </Text>
        </View>

        {/* Actions Section */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryBtn, Shadow.sm]}
            onPress={() => router.push('/(auth)/register')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Apply as Agent</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.85}
          >
            <Text style={styles.outlineBtnText}>Sign In to Account</Text>
          </TouchableOpacity>

          <Text style={styles.terms}>
            By continuing, you agree to Nillar's{' '}
            <Text
              style={styles.termsLink}
              accessibilityRole="link"
              onPress={() => Linking.openURL(`${environment.webAppBaseUrl}/terms`)}
            >Terms of Service</Text>
            {' '}and{' '}
            <Text
              style={styles.termsLink}
              accessibilityRole="link"
              onPress={() => Linking.openURL(`${environment.webAppBaseUrl}/privacy`)}
            >Privacy Policy</Text>
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
    justifyContent: 'space-between',
  },
  topAccent: {
    height: 4,
    width: 60,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    alignSelf: 'center',
    marginTop: Spacing.sm,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 210,
    height: 64,
    marginBottom: Spacing.md,
  },
  badgeRow: {
    marginBottom: Spacing.xxl,
  },
  badge: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surface,
  },
  badgeText: {
    fontSize: FontSize.xs - 1,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 1.8,
  },
  subtitle: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: Spacing.sm,
  },
  actions: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: Colors.primaryFg,
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  outlineBtnText: {
    color: Colors.text,
    fontSize: FontSize.base,
    fontWeight: FontWeight.semiBold,
  },
  terms: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: Spacing.xs,
  },
  termsLink: {
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
