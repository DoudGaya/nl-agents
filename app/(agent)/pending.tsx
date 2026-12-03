import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../src/theme';

export default function PendingScreen() {
  const router = useRouter();
  const { user, logout, refreshProfile } = useAuthStore();
  const agent = user?.agentProfile;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name="time-outline" size={40} color={Colors.textSecondary} />
        </View>
        <Text style={styles.title}>{agent ? 'Application Under Review' : 'Complete Your Application'}</Text>
        <Text style={styles.sub}>
          {agent
            ? 'Our team is reviewing your agent application. You will be notified once approved, usually within 24–48 hours.'
            : 'You need to complete your KYC verification to become a Nillar agent.'}
        </Text>

        {!agent && (
          <TouchableOpacity style={styles.btn} onPress={() => router.push('/(auth)/kyc')} activeOpacity={0.8}>
            <Text style={styles.btnTxt}>Complete KYC →</Text>
          </TouchableOpacity>
        )}

        {agent && (
          <TouchableOpacity style={styles.refresh} onPress={refreshProfile} activeOpacity={0.8}>
            <Text style={styles.refreshTxt}>Check Status</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.logout} onPress={logout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={Colors.error} />
          <Text style={styles.logoutTxt}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl },
  iconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.xl },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.md },
  sub: { fontSize: FontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xxl },
  btn: { backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.md },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  refresh: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, marginTop: Spacing.lg },
  refreshTxt: { color: Colors.text, fontWeight: FontWeight.medium, fontSize: FontSize.base },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    marginTop: Spacing.xl,
    width: '100%',
  },
  logoutTxt: { color: Colors.error, fontSize: FontSize.base, fontWeight: FontWeight.bold },
});
