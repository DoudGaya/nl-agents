import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../src/theme';

export default function UnavailableFinancialServiceScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name="shield-checkmark-outline" size={42} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Assisted Transfers Are Not Enabled</Text>
        <Text style={styles.copy}>Agents can currently onboard customers and earn approved sales commissions. Interbank deposits and assisted transfers are not part of the active agent operating mode.</Text>
        <Text style={styles.note}>Nillar will expose this service only after the banking partner, compliance controls, settlement process, and production authorization are active.</Text>
        <TouchableOpacity style={styles.button} onPress={() => router.replace('/(agent)/dashboard')}>
          <Text style={styles.buttonText}>Return to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  iconWrap: { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.accentLight, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.sm },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  copy: { fontSize: FontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 23 },
  note: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', lineHeight: 20, marginTop: Spacing.xs },
  button: { backgroundColor: Colors.primary, borderRadius: Radius.xl, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, marginTop: Spacing.lg },
  buttonText: { color: Colors.primaryFg, fontSize: FontSize.base, fontWeight: FontWeight.bold },
});
