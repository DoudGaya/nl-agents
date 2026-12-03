import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BrandText as Text } from './BrandText';
import { MaterialIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../theme';

interface Props {
  amount: number;
  type: string;
  status: string;
  label?: string;
  createdAt: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; text: string }> = {
  PENDING: { color: '#B45309', bg: '#FEF3C7', text: 'Pending' },
  SETTLED: { color: '#15803D', bg: '#DCFCE7', text: 'Settled' },
  PAID: { color: '#166534', bg: '#DCFCE7', text: 'Paid' },
  REVERSED: { color: '#991B1B', bg: '#FEE2E2', text: 'Reversed' },
  FAILED: { color: '#991B1B', bg: '#FEE2E2', text: 'Failed' },
};

export function CommissionItem({ amount, type, status, label, createdAt }: Props) {
  const isWithdrawal = type === 'WITHDRAWAL';
  const iconName: React.ComponentProps<typeof MaterialIcons>['name'] = isWithdrawal ? 'north-east' : 'south-west';
  
  // Icon colors: sleek neutral grays
  const iconBg = isWithdrawal ? '#F8FAFC' : '#F1F5F9';
  const iconColor = '#0F172A';

  // Amount color: withdrawals are black or red, earnings are sleek green
  const amountColor = isWithdrawal ? '#0F172A' : '#10B981';
  const amountSign = isWithdrawal ? '-' : '+';

  // Status configuration
  const statusCfg = STATUS_CONFIG[status.toUpperCase()] ?? { color: Colors.textSecondary, bg: Colors.borderLight, text: status };

  return (
    <View style={styles.row}>
      <View style={[styles.iconDot, { backgroundColor: iconBg }]}>
        <MaterialIcons name={iconName} size={16} color={iconColor} />
      </View>
      <View style={styles.left}>
        <Text style={styles.type}>{type.replace(/_/g, ' ')}</Text>
        {label && <Text style={styles.label}>{label}</Text>}
        <Text style={styles.date}>{format(new Date(createdAt), 'dd MMM yyyy • HH:mm')}</Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {amountSign}₦{amount.toLocaleString()}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.statusText, { color: statusCfg.color }]}>{statusCfg.text}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: Spacing.md, 
    borderBottomWidth: 1, 
    borderBottomColor: Colors.borderLight, 
    gap: Spacing.md 
  },
  iconDot: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  left: { flex: 1 },
  right: { alignItems: 'flex-end', gap: 4 },
  type: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text, textTransform: 'capitalize' },
  label: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  date: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  amount: { fontSize: FontSize.md, fontWeight: FontWeight.bold, letterSpacing: -0.3 },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  statusText: { 
    fontSize: 10, 
    fontWeight: FontWeight.bold, 
    textTransform: 'uppercase', 
    letterSpacing: 0.3 
  },
});
