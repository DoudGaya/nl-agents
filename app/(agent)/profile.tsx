import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { AgentQRCode } from '../../src/components/AgentQRCode';
import { CommissionTierBadge } from '../../src/components/CommissionTierBadge';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const agent = user?.agentProfile;

  function confirmLogout() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await logout(); } },
    ]);
  }

  if (!agent) return null;

  const TIER_NEXT: Record<string, { next: string; target: string } | null> = {
    BRONZE: { next: 'Silver', target: '₦500k monthly volume' },
    SILVER: { next: 'Gold', target: '₦2M monthly volume' },
    GOLD: null,
  };
  const nextTier = TIER_NEXT[agent.tier];
  const kycSubmitted = ['IN_PROGRESS', 'REVIEW_REQUIRED', 'VERIFIED'].includes(agent.kycStatus);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <View style={[styles.avatar, Shadow.sm]}>
            <Text style={styles.avatarTxt}>
              {user ? (user.firstName[0] + user.lastName[0]).toUpperCase() : 'AG'}
            </Text>
          </View>
          <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.statusRow}>
            <CommissionTierBadge tier={agent.tier as 'BRONZE' | 'SILVER' | 'GOLD'} />
            <View style={[
              styles.statusBadge, 
              agent.status === 'APPROVED' ? styles.statusApproved : styles.statusPending
            ]}>
              <Text style={[
                styles.statusBadgeTxt,
                agent.status === 'APPROVED' ? { color: Colors.success } : { color: Colors.warning }
              ]}>
                {agent.status}
              </Text>
            </View>
          </View>
        </View>

        {/* KYC Status Warning Banner */}
        {agent.status !== 'APPROVED' && (
          <TouchableOpacity 
            style={[
              styles.kycBanner, 
              kycSubmitted ? styles.kycBannerPendingReview : styles.kycBannerActionRequired,
              Shadow.sm
            ]} 
            onPress={() => router.push('/(auth)/kyc')}
          >
            <Ionicons 
              name={kycSubmitted ? "time-outline" : "warning-outline"} 
              size={20} 
              color={kycSubmitted ? Colors.info : Colors.warning} 
            />
            <Text style={styles.kycBannerTxt}>
              {kycSubmitted
                ? `Identity verification status: ${agent.kycStatus.replace(/_/g, ' ').toLowerCase()}. We will notify you when Agent Operations completes review.`
                : 'Identity verification is incomplete. Submit NIN or BVN verification to continue your application.'}
            </Text>
            <Ionicons 
              name="chevron-forward" 
              size={16} 
              color={kycSubmitted ? Colors.info : Colors.warning} 
            />
          </TouchableOpacity>
        )}

        {/* QR code */}
        <View style={[styles.card, Shadow.sm]}>
          <Text style={styles.cardTitle}>Your Agent QR Code</Text>
          <AgentQRCode agentCode={agent.agentCode} agentName={`${user?.firstName} ${user?.lastName}`} />
        </View>

        {/* Stats */}
        <View style={[styles.card, Shadow.sm]}>
          <Text style={styles.cardTitle}>Performance</Text>
          <View style={styles.statsGrid}>
            {[
              { label: 'Total Earned', value: '₦' + ((agent.totalEarnings ?? 0)).toLocaleString() },
              { label: 'Monthly Volume', value: '₦' + ((agent.monthlyVolume ?? 0) / 1000).toFixed(0) + 'k' },
              { label: 'Customers', value: String(agent.totalUsers ?? 0) },
              { label: 'Agent Code', value: agent.agentCode },
            ].map(({ label, value }) => (
              <View key={label} style={styles.stat}>
                <Text style={styles.statVal}>{value}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>
          {nextTier && (
            <View style={styles.tierProgress}>
              <MaterialIcons name="trending-up" size={14} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.tierHint}>
                Reach {nextTier.target} to unlock <Text style={{ fontWeight: FontWeight.bold, color: Colors.primary }}>{nextTier.next}</Text> tier
              </Text>
            </View>
          )}
        </View>

        {/* Settings Links List */}
        <View style={[styles.card, Shadow.sm]}>
          <Text style={styles.cardTitle}>Agent Options</Text>
          
          <TouchableOpacity style={styles.action} onPress={() => router.push('/(agent)/referrals')}>
            <View style={styles.actionLeft}>
              <Ionicons name="people-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.actionTxt}>Referral Center</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.action} onPress={() => router.push('/(agent)/notifications')}>
            <View style={styles.actionLeft}>
              <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.actionTxt}>Notification Center</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.action} onPress={() => router.push('/(agent)/support')}>
            <View style={styles.actionLeft}>
              <Ionicons name="help-circle-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.actionTxt}>Support & FAQs</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.action} onPress={() => router.push('/(auth)/kyc')}>
            <View style={styles.actionLeft}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.actionTxt}>KYC Documents</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.action, styles.logoutAction]} onPress={confirmLogout}>
            <View style={styles.actionLeft}>
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
              <Text style={[styles.actionTxt, { color: Colors.error }]}>Sign Out</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.lg },
  profileHeader: { alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.xs },
  avatar: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: Colors.accent, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: Spacing.xs 
  },
  avatarTxt: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: '#FFFFFF' },
  name: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text },
  email: { fontSize: FontSize.sm, color: Colors.textSecondary },
  statusRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', marginTop: Spacing.xs },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statusApproved: { backgroundColor: Colors.successLight, borderColor: `${Colors.success}33` },
  statusPending: { backgroundColor: Colors.warningLight, borderColor: `${Colors.warning}33` },
  statusBadgeTxt: { fontSize: 10, fontWeight: FontWeight.bold, textTransform: 'uppercase' },

  // KYC warning banner
  kycBanner: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.md,
  },
  kycBannerPendingReview: {
    backgroundColor: Colors.infoLight,
    borderColor: Colors.info,
  },
  kycBannerActionRequired: {
    backgroundColor: Colors.warningLight,
    borderColor: Colors.warning,
  },
  kycBannerTxt: { flex: 1, fontSize: FontSize.xs, color: Colors.textSecondary, lineHeight: 16 },

  card: { backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: Spacing.lg, borderWidth: 1.5, borderColor: Colors.border },
  cardTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.lg },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  stat: { flex: 1, minWidth: '45%', backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  statVal: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  tierProgress: { marginTop: Spacing.md, backgroundColor: Colors.accentLight, borderRadius: Radius.md, padding: Spacing.md, flexDirection: 'row', alignItems: 'center' },
  tierHint: { fontSize: FontSize.xs, color: Colors.textSecondary, flex: 1 },
  
  // Actions List layout
  action: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  actionLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  logoutAction: { borderBottomWidth: 0 },
  actionTxt: { fontSize: FontSize.sm + 1, fontWeight: FontWeight.semiBold, color: Colors.text },
});
