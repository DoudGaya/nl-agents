import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BrandText as Text } from './BrandText';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../theme';

interface Props {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  dark?: boolean;
}

export function StatCard({ label, value, sub, color = Colors.accent, dark = false }: Props) {
  const bg = dark ? Colors.dark.card : Colors.card;
  const textColor = dark ? Colors.dark.text : Colors.text;
  const subColor = dark ? Colors.dark.textSecondary : Colors.textSecondary;

  return (
    <View style={[styles.card, Shadow.sm, { backgroundColor: bg }]}>
      <Text style={[styles.label, { color: subColor }]}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
      {sub && <Text style={[styles.sub, { color: subColor }]}>{sub}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: Spacing.lg, flex: 1, minWidth: 140 },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.medium, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  value: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, marginBottom: 2 },
  sub: { fontSize: FontSize.xs },
});
