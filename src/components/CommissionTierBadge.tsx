import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BrandText as Text } from './BrandText';
import { Colors, Radius, Spacing, FontSize, FontWeight } from '../theme';

type Tier = 'BRONZE' | 'SILVER' | 'GOLD';

const TIER_CONFIG: Record<Tier, { color: string; bg: string; label: string }> = {
  BRONZE: { color: '#78350F', bg: 'rgba(120, 53, 15, 0.08)', label: 'Bronze' },
  SILVER: { color: '#334155', bg: 'rgba(51, 65, 85, 0.08)', label: 'Silver' },
  GOLD: { color: '#B45309', bg: 'rgba(180, 83, 9, 0.08)', label: 'Gold' },
};

export function CommissionTierBadge({ tier }: { tier: Tier }) {
  const cfg = TIER_CONFIG[tier] ?? TIER_CONFIG.BRONZE;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { 
    paddingHorizontal: Spacing.sm + 2, 
    paddingVertical: 4, 
    borderRadius: Radius.full,
    borderWidth: 0.5,
    borderColor: 'rgba(0, 0, 0, 0.03)',
  },
  text: { 
    fontSize: 10, 
    fontWeight: FontWeight.bold, 
    textTransform: 'uppercase', 
    letterSpacing: 0.5 
  },
});
