import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../src/theme';

export default function SuspendedScreen() {
  const { logout, user } = useAuthStore();
  const agent = user?.agentProfile;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: agent?.status === 'REJECTED' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)' }]}>
          <MaterialIcons
            name={agent?.status === 'REJECTED' ? 'cancel' : 'block'}
            size={40}
            color={agent?.status === 'REJECTED' ? Colors.error : Colors.warning}
          />
        </View>
        <Text style={styles.title}>{agent?.status === 'REJECTED' ? 'Application Rejected' : 'Account Suspended'}</Text>
        <Text style={styles.sub}>
          {agent?.status === 'REJECTED'
            ? 'Unfortunately, your agent application was not approved. Please contact support for more information.'
            : 'Your agent account has been temporarily suspended. Please contact support to resolve this.'}
        </Text>
        <TouchableOpacity style={styles.support} activeOpacity={0.8}>
          <Text style={styles.supportTxt}>Contact Support</Text>
        </TouchableOpacity>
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
  iconWrap: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.xl },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.md },
  sub: { fontSize: FontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xxl },
  support: { backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.md, width: '100%', alignItems: 'center', marginBottom: Spacing.md },
  supportTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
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
    marginTop: Spacing.md,
    width: '100%',
  },
  logoutTxt: { color: Colors.error, fontSize: FontSize.base, fontWeight: FontWeight.bold },
});
