import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { CommissionTierBadge } from '../../src/components/CommissionTierBadge';
import { CommissionItem } from '../../src/components/CommissionItem';
import { environment } from '../../src/config/environment';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface DashboardData {
  wallet: { balance: number; pendingBalance: number };
  stats: {
    totalEarnings: number;
    todayEarnings: number;
    monthlyEarnings: number;
    todayVolume: number;
    monthlyVolume: number;
    totalUsers: number;
    todayUsers: number;
    monthlyUsers: number;
    fundedUsers: number;
    conversionRate: number;
    monthlyGrowthPercent: number;
    openTasks: number;
    activeLeads: number;
    activeTerritories: number;
  };
  tier: string;
  operatingMode: 'SALES_DISTRIBUTION' | 'FULL_AGENT';
  capabilities: {
    salesOnboarding: boolean;
    referralSharing: boolean;
    commissions: boolean;
    networkManagement: boolean;
    financialServices: boolean;
    assistedTransactions: boolean;
    cashIn: boolean;
    cashOut: boolean;
  };
  recentCommissions: Array<{ id: string; amount: number; type: string; status: string; createdAt: string }>;
}

interface AgentUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  createdAt: string;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [recentUsers, setRecentUsers] = useState<AgentUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get<{ data: DashboardData }>('/api/agent/dashboard');
      setData(res.data);
      
      const usersRes = await api.get<{ data: { data: AgentUser[] } }>('/api/agent/users?limit=6').catch(() => null);
      if (usersRes?.data?.data) {
        setRecentUsers(usersRes.data.data);
      }
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally { 
      setLoading(false); 
    }
  }

  useEffect(() => {
    load();
  }, []);

  const agentProfile = user?.agentProfile;
  const isSuperAgent = agentProfile?.agentType === 'SUPER_AGENT';
  const userInitials = user ? (user.firstName[0] + user.lastName[0]).toUpperCase() : 'AG';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {!environment.isProduction && (
          <View style={styles.environmentBanner} accessibilityRole="alert">
            <Ionicons name="flask-outline" size={16} color="#7C2D12" />
            <Text style={styles.environmentBannerText}>
              {environment.appEnvironment.toUpperCase()} TEST BUILD — NO LIVE TRANSACTIONS
            </Text>
          </View>
        )}

        {/* Profile Header */}
        <View style={styles.header}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userInitials}</Text>
              <View style={styles.verifiedBadge}>
                <MaterialIcons name="verified" size={12} color={Colors.success} />
              </View>
            </View>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
                <Text style={styles.levelTxt}>Level {agentProfile?.tier === 'GOLD' ? '3' : agentProfile?.tier === 'SILVER' ? '2' : '1'}</Text>
              </View>
            </View>
          </View>
          <View style={styles.headerRight}>
            {agentProfile && <CommissionTierBadge tier={agentProfile.tier as 'BRONZE' | 'SILVER' | 'GOLD'} />}
            <TouchableOpacity 
              style={styles.bellBtn} 
              onPress={() => router.push('/(agent)/notifications')}
              activeOpacity={0.7}
            >
              <Ionicons name="notifications-outline" size={22} color={Colors.text} />
              <View style={styles.bellBadge} />
            </TouchableOpacity>
          </View>
        </View>

        {data && !data.capabilities.financialServices && (
          <View style={[styles.modeBanner, Shadow.sm]}>
            <Ionicons name="megaphone-outline" size={22} color={Colors.primary} />
            <View style={styles.modeBannerCopy}>
              <Text style={styles.modeBannerTitle}>Sales distribution mode</Text>
              <Text style={styles.modeBannerText}>
                Onboard and support customers, share referrals, and earn approved commissions.
                Customer cash handling and assisted transfers are not enabled.
              </Text>
            </View>
          </View>
        )}

        {/* Premium Wallet Card */}
        <View style={[styles.ledgerCard, Shadow.md]}>
          <View style={styles.ledgerHeader}>
            <View style={styles.balanceLabelRow}>
              <Text style={styles.ledgerTitle}>Commission Balance</Text>
              <TouchableOpacity onPress={() => setHideBalance(v => !v)} style={styles.eyeBtn}>
                <Ionicons name={hideBalance ? 'eye-off-outline' : 'eye-outline'} size={16} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity 
              style={styles.withdrawBtn} 
              onPress={() => router.push('/(agent)/wallet')} 
              activeOpacity={0.8}
            >
              <Text style={styles.withdrawBtnTxt}>Withdraw</Text>
              <MaterialIcons name="arrow-forward" size={12} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.balanceText}>
            {hideBalance ? '₦ ••••••••' : `₦${(data?.wallet.balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          </Text>
          
          <View style={styles.divider} />
          
          <View style={styles.ledgerFooter}>
            <View>
              <Text style={styles.subLabel}>Pending Clearance</Text>
              <Text style={styles.pendingVal}>
                {hideBalance ? '₦ ••••' : `₦${(data?.wallet.pendingBalance ?? 0).toLocaleString()}`}
              </Text>
            </View>
            <View style={styles.statsSplit}>
              <Text style={styles.subLabel}>Monthly Volume</Text>
              <Text style={styles.volVal}>
                {hideBalance ? '₦ ••••' : `₦${((data?.stats.monthlyVolume ?? 0)).toLocaleString()}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Today's Performance Summary */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Performance</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
          {[
            { label: 'Customer Volume', val: `₦${(data?.stats.todayVolume ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, sub: 'Verified today', icon: 'trending-up' as const },
            { label: 'Commission', val: `₦${(data?.stats.todayEarnings ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, sub: 'Credited today', icon: 'payments' as const },
            { label: 'Customers', val: String(data?.stats.totalUsers ?? 0), sub: `${data?.stats.fundedUsers ?? 0} funded`, icon: 'people' as const },
            { label: 'Active Leads', val: String(data?.stats.activeLeads ?? 0), sub: 'Awaiting follow-up', icon: 'contact-page' as const },
            { label: 'Field Tasks', val: String(data?.stats.openTasks ?? 0), sub: 'Open or in progress', icon: 'checklist' as const },
            { label: 'Monthly Growth', val: `${(data?.stats.monthlyGrowthPercent ?? 0) >= 0 ? '+' : ''}${(data?.stats.monthlyGrowthPercent ?? 0).toFixed(1)}%`, sub: 'New customers vs last month', icon: 'show-chart' as const },
          ].map((item, idx) => (
            <View key={idx} style={[styles.performanceCard, Shadow.sm]}>
              <View style={styles.perfHeader}>
                <Text style={styles.perfLabel}>{item.label}</Text>
                <MaterialIcons name={item.icon} size={16} color={Colors.primary} />
              </View>
              <Text style={styles.perfValue}>{item.val}</Text>
              <Text style={styles.perfSub}>{item.sub}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Quick Services Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Services</Text>
        </View>
        
        <View style={styles.gridContainer}>
          {[
            { label: 'Airtime', icon: 'phone-portrait-outline' as const, route: '/(agent)/airtime', financial: true },
            { label: 'Data Bundle', icon: 'wifi-outline' as const, route: '/(agent)/data', financial: true },
            { label: 'Pay Bills', icon: 'receipt-outline' as const, route: '/(agent)/bills', financial: true },
            { label: 'Transfer', icon: 'swap-horizontal-outline' as const, route: '/(agent)/transfer', financial: true },
            { label: 'Cash Out', icon: 'cash-outline' as const, route: '/(agent)/cash-out', financial: true },
            { label: 'Onboard', icon: 'person-add-outline' as const, route: '/(agent)/onboard-user' },
            { label: 'Lead Pipeline', icon: 'funnel-outline' as const, route: '/(agent)/leads' },
            { label: 'Field Tasks', icon: 'checkmark-done-outline' as const, route: '/(agent)/tasks' },
            { label: 'Customers', icon: 'people-outline' as const, route: '/(agent)/users' },
            { label: 'Network', icon: 'git-network-outline' as const, route: '/(agent)/network', hide: !isSuperAgent || !data?.capabilities.networkManagement },
            { label: 'Wallet Logs', icon: 'wallet-outline' as const, route: '/(agent)/wallet' },
            { label: 'Earning Logs', icon: 'bar-chart-outline' as const, route: '/(agent)/commissions' },
            { label: 'Support', icon: 'help-circle-outline' as const, route: '/(agent)/support' },
            { label: 'Settings', icon: 'settings-outline' as const, route: '/(agent)/profile' },
          ].filter(item => !item.hide && (!item.financial || data?.capabilities.financialServices)).map(({ label, icon, route }) => (
            <TouchableOpacity 
              key={route} 
              style={[styles.gridItem, Shadow.sm]} 
              onPress={() => router.push(route as any)} 
              activeOpacity={0.7}
            >
              <Ionicons name={icon} size={20} color={Colors.primary} style={{ marginBottom: 2 }} />
              <View style={styles.gridLabelWrap}>
                <Text style={styles.gridLabel} numberOfLines={2}>{label}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Onboarded Customers */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Customers</Text>
          <TouchableOpacity onPress={() => router.push('/(agent)/users')}>
            <Text style={styles.seeAllTxt}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.horizontalScroll}
        >
          {/* Active Add Button at the start */}
          <TouchableOpacity 
            style={styles.addCustomerBtn} 
            onPress={() => router.push('/(agent)/onboard-user')}
            activeOpacity={0.7}
          >
            <View style={styles.circleAdd}>
              <MaterialIcons name="add" size={24} color={Colors.textSecondary} />
            </View>
            <Text style={styles.customerName}>Onboard</Text>
          </TouchableOpacity>

          {/* List of recent customers */}
          {recentUsers.map((userItem) => {
            const initials = (userItem.firstName[0] + userItem.lastName[0]).toUpperCase();
            return (
              <View key={userItem.id} style={styles.customerItem}>
                <View style={styles.circleAvatar}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
                <Text style={styles.customerName} numberOfLines={1}>{userItem.firstName}</Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Recent Activity Ledger */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity onPress={() => router.push('/(agent)/commissions')}>
            <Text style={styles.seeAllTxt}>See all</Text>
          </TouchableOpacity>
        </View>

        {data?.recentCommissions && data.recentCommissions.length > 0 ? (
          <View style={[styles.ledgerHistory, Shadow.sm]}>
            {data.recentCommissions.slice(0, 5).map(c => (
              <CommissionItem 
                key={c.id} 
                amount={c.amount} 
                type={c.type} 
                status={c.status} 
                createdAt={c.createdAt} 
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyLedger}>
            <MaterialIcons name="history" size={28} color={Colors.textMuted} />
            <Text style={styles.emptyTxt}>No recent earnings transactions found</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  modeBannerCopy: {
    flex: 1,
  },
  modeBannerTitle: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    marginBottom: 3,
  },
  modeBannerText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    lineHeight: 17,
  },
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxxl },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginTop: Spacing.md, 
    marginBottom: Spacing.xl 
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.error,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: Colors.accent, 
    justifyContent: 'center', 
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: { color: '#FFFFFF', fontSize: FontSize.md, fontWeight: FontWeight.bold },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 1,
  },
  greeting: { fontSize: FontSize.xs, color: Colors.textSecondary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: 1 },
  name: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  levelTxt: { fontSize: FontSize.xs - 2, color: Colors.primary, fontWeight: FontWeight.bold, backgroundColor: Colors.accentLight, paddingHorizontal: 4, paddingVertical: 1, borderRadius: Radius.sm },
  
  // Available Commission Card (Premium Glassmorphic Gradient Mockup)
  ledgerCard: {
    backgroundColor: Colors.accent, // Dark background
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  ledgerHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: Spacing.sm 
  },
  balanceLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  ledgerTitle: { 
    fontSize: FontSize.xs, 
    fontWeight: FontWeight.bold, 
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  eyeBtn: {
    padding: 2,
  },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    gap: 4,
  },
  withdrawBtnTxt: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  balanceText: { 
    fontSize: FontSize.xxxl + 2, 
    fontWeight: FontWeight.extraBold, 
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginVertical: Spacing.xs,
  },
  divider: { 
    height: 1, 
    backgroundColor: 'rgba(255,255,255,0.08)', 
    marginVertical: Spacing.md 
  },
  ledgerFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  statsSplit: { alignItems: 'flex-end' },
  subLabel: { fontSize: 10, color: 'rgba(255,255,255,0.5)', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.3 },
  pendingVal: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.warning },
  volVal: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: '#FFFFFF' },

  // Today's Performance Horizontal List
  statsScroll: {
    gap: Spacing.md,
    paddingRight: Spacing.lg,
    paddingVertical: 4,
  },
  performanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    minWidth: 130,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  perfHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  perfLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: FontWeight.bold,
  },
  perfValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  perfSub: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Grid Shortcuts Container
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  gridItem: {
    width: '23%', // 4 columns layout
    aspectRatio: 1, // Perfect square!
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: Spacing.xs,
    paddingHorizontal: 2,
    marginBottom: 10,
  },
  gridLabelWrap: {
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  gridLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: '95%',
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  seeAllTxt: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },

  // Recent Onboarded Customers Scroll
  horizontalScroll: { 
    paddingRight: Spacing.lg, 
    gap: Spacing.md,
    paddingVertical: 4,
    marginBottom: Spacing.sm,
  },
  addCustomerBtn: { alignItems: 'center', gap: Spacing.sm },
  circleAdd: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerItem: { alignItems: 'center', gap: Spacing.sm },
  circleAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  customerName: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    maxWidth: 60,
    textAlign: 'center',
  },

  // Recent Activity Ledger List
  ledgerHistory: { 
    backgroundColor: Colors.surface, 
    borderRadius: Radius.xl, 
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  emptyLedger: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  emptyTxt: { fontSize: FontSize.sm, color: Colors.textMuted },
  environmentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: '#FFEDD5',
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  environmentBannerText: {
    color: '#7C2D12',
    fontSize: 10,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.35,
  },
});
