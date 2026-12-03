import React, { useEffect, useState } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Image, Alert, Share
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { copyText } from '../../src/lib/clipboard';
import { api } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface ReferredUser {
  id: string;
  referredId: string;
  status: string;
  createdAt: string;
  referred: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  };
}

interface ReferralStats {
  totalReferrals: number;
  activeReferrals: number;
  totalEarned: number;
  availableBalance: number;
  pendingAmount: number;
  totalWithdrawn: number;
}

interface LeaderboardItem {
  rank: number;
  name: string;
  code: string;
  totalReferrals: number;
  totalEarned: number;
  isMe: boolean;
}

export default function ReferralsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'network' | 'leaderboard'>('network');
  const [referralCode, setReferralCode] = useState('NIL-AGENT');
  const [referralLink, setReferralLink] = useState('https://pay.nillar.com/signup?ref=NIL-AGENT');
  const [stats, setStats] = useState<ReferralStats>({
    totalReferrals: 0,
    activeReferrals: 0,
    totalEarned: 0,
    availableBalance: 0,
    pendingAmount: 0,
    totalWithdrawn: 0,
  });
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    setLoading(true);
    try {
      const res = await api.get<any>('/api/referrals');
      const data = res?.data ?? res;
      if (data) {
        if (data.referralCode) setReferralCode(data.referralCode);
        if (data.referralLink) setReferralLink(data.referralLink);
        if (data.stats) setStats(data.stats);
        if (data.referrals?.data) setReferredUsers(data.referrals.data);
        if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      }
    } catch (err) {
      console.warn('Failed to load referrals data', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function copyToClipboard(text: string, label: string) {
    if (await copyText(text)) {
      Alert.alert('Copied!', `${label} copied to clipboard.`);
    } else {
      Alert.alert('Copy another way', 'Touch and hold your referral code to copy it, or tap Share to send your referral link.');
    }
  }

  async function shareReferral() {
    await Share.share({
      message: `Join me on Nillar. Register with my referral link to buy airtime, data, pay bills, and fund your wallet securely:\n\n${referralLink}`,
      url: referralLink,
    });
  }

  function formatMoney(amount: number) {
    return `NGN ${amount.toLocaleString()}`;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Referral Center</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, Shadow.md]}>
          <View style={styles.qrSection}>
            <View style={styles.qrFrame}>
              <Image
                source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(referralLink)}` }}
                style={styles.qrImage}
              />
            </View>
            <Text style={styles.qrInstruction}>Customers can scan this QR code to sign up under your account.</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.shareRow}>
            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>REFERRAL CODE</Text>
              <Text selectable style={styles.codeText}>{referralCode}</Text>
            </View>
            <TouchableOpacity style={styles.iconBtn} onPress={() => copyToClipboard(referralCode, 'Referral code')}>
              <Ionicons name="copy-outline" size={20} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareBtn} onPress={shareReferral}>
              <Ionicons name="share-social-outline" size={20} color={Colors.primaryFg} />
              <Text style={styles.shareBtnTxt}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statBox, Shadow.sm]}>
            <Text style={styles.statNum}>{stats.totalReferrals}</Text>
            <Text style={styles.statLabel}>Total Invites</Text>
          </View>
          <View style={[styles.statBox, Shadow.sm]}>
            <Text style={styles.statNum}>{stats.activeReferrals}</Text>
            <Text style={styles.statLabel}>Active Users</Text>
          </View>
          <View style={[styles.statBox, Shadow.sm]}>
            <Text style={[styles.statNum, { color: Colors.success }]}>{formatMoney(stats.totalEarned)}</Text>
            <Text style={styles.statLabel}>Total Earned</Text>
          </View>
        </View>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'network' && styles.tabActive]}
            onPress={() => setActiveTab('network')}
          >
            <Text style={[styles.tabTxt, activeTab === 'network' && styles.tabTxtActive]}>My Network</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'leaderboard' && styles.tabActive]}
            onPress={() => setActiveTab('leaderboard')}
          >
            <Text style={[styles.tabTxt, activeTab === 'leaderboard' && styles.tabTxtActive]}>Leaderboard</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : activeTab === 'network' ? (
          referredUsers.length > 0 ? (
            <View style={styles.listContainer}>
              {referredUsers.map((userItem) => (
                <View key={userItem.id} style={styles.userRow}>
                  <View style={styles.userAvatar}>
                    <Text style={styles.avatarTxt}>
                      {`${userItem.referred.firstName?.[0] ?? 'N'}${userItem.referred.lastName?.[0] ?? 'U'}`.toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>
                      {userItem.referred.firstName} {userItem.referred.lastName}
                    </Text>
                    <Text style={styles.userDate}>
                      Joined {new Date(userItem.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusTag,
                    userItem.status === 'Active' || userItem.status === 'Funded' ? styles.statusActive : styles.statusPending,
                  ]}>
                    <Text style={[
                      styles.statusTagTxt,
                      userItem.status === 'Active' || userItem.status === 'Funded' ? { color: Colors.success } : { color: Colors.warning },
                    ]}>
                      {userItem.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyTxt}>No referred users yet.</Text>
              <Text style={styles.emptySub}>Share your invite link to start building your customer network.</Text>
            </View>
          )
        ) : (
          <View style={styles.listContainer}>
            <View style={styles.leaderboardPromo}>
              <Ionicons name="trophy-outline" size={24} color={Colors.gold} />
              <Text style={styles.promoTxt}>Leaderboard ranks are based on live referral activity and earned commissions.</Text>
            </View>
            {leaderboard.length > 0 ? leaderboard.map((item) => (
              <View key={`${item.rank}-${item.code}`} style={[styles.leaderRow, item.isMe && styles.leaderMe]}>
                <Text style={[
                  styles.leaderRank,
                  item.rank === 1 ? styles.rank1 : item.rank === 2 ? styles.rank2 : item.rank === 3 ? styles.rank3 : null,
                ]}>
                  {item.rank}
                </Text>
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <Text style={[styles.leaderName, item.isMe && { fontWeight: 'bold', color: Colors.primary }]}>
                    {item.isMe ? `${item.name} (You)` : item.name}
                  </Text>
                  <Text style={styles.leaderSubCode}>Code: {item.code}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.leaderCount}>{item.totalReferrals} invites</Text>
                  <Text style={styles.leaderReward}>{formatMoney(item.totalEarned)}</Text>
                </View>
              </View>
            )) : (
              <View style={styles.emptyWrap}>
                <Ionicons name="trophy-outline" size={48} color={Colors.textMuted} />
                <Text style={styles.emptyTxt}>No leaderboard activity yet.</Text>
                <Text style={styles.emptySub}>Share your referral link to start building your rank.</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  back: { padding: 4 },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  qrSection: { alignItems: 'center', gap: Spacing.md },
  qrFrame: {
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  qrImage: { width: 160, height: 160 },
  qrInstruction: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: Spacing.md },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.lg },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  codeBox: { flex: 1 },
  codeLabel: { fontSize: FontSize.xs - 2, fontWeight: FontWeight.bold, color: Colors.textMuted },
  codeText: { fontSize: FontSize.lg, fontWeight: FontWeight.extraBold, color: Colors.text },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  shareBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 48,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  shareBtnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
  statsGrid: { flexDirection: 'row', gap: Spacing.md },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    alignItems: 'center',
  },
  statNum: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  statLabel: { fontSize: FontSize.xs - 1, color: Colors.textSecondary, marginTop: 2, textAlign: 'center' },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
    marginTop: Spacing.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: Spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: Colors.primary },
  tabTxt: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.textSecondary },
  tabTxtActive: { color: Colors.primary },
  loadingWrap: { padding: Spacing.xxxl, alignItems: 'center' },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyTxt: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  emptySub: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: Spacing.xl },
  listContainer: { gap: Spacing.md, paddingBottom: Spacing.xl },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTxt: { fontSize: 13, fontWeight: FontWeight.bold, color: Colors.text },
  userName: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text },
  userDate: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  statusTag: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusActive: { backgroundColor: Colors.successLight },
  statusPending: { backgroundColor: Colors.warningLight },
  statusTagTxt: { fontSize: FontSize.xs - 1, fontWeight: FontWeight.bold },
  leaderboardPromo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${Colors.primary}0D`,
    padding: Spacing.md,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: `${Colors.primary}33`,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  promoTxt: { flex: 1, fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.semiBold },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  leaderMe: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}08` },
  leaderRank: { width: 24, fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.textSecondary, textAlign: 'center' },
  rank1: { color: Colors.gold, fontSize: FontSize.lg },
  rank2: { color: '#94A3B8', fontSize: FontSize.lg },
  rank3: { color: '#B45309', fontSize: FontSize.lg },
  leaderName: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text },
  leaderSubCode: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  leaderCount: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  leaderReward: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.success, marginTop: 2 },
});
