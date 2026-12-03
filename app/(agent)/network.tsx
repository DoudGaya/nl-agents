import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity, Share, ActivityIndicator } from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { CommissionTierBadge } from '../../src/components/CommissionTierBadge';
import { format } from 'date-fns';

interface SubAgent {
  id: string;
  agentCode: string;
  status: string;
  tier: string;
  monthlyVolume: number;
  totalEarnings: number;
  totalUsers: number;
  createdAt: string;
  user: { firstName: string; lastName: string; email: string; phone: string | null };
  wallet: { balance: number; totalCredited: number } | null;
}

interface NetworkStats {
  subAgentCount: number;
  totalSubAgentUsers: number;
  overrideEarningsTotal: number;
  overrideTransactionCount: number;
}

interface NetworkData {
  subAgents: SubAgent[];
  networkStats: NetworkStats;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

function SubAgentCard({ agent }: { agent: SubAgent }) {
  const initials = (agent.user.firstName[0] + agent.user.lastName[0]).toUpperCase();
  const isActive = agent.status === 'APPROVED';
  return (
    <View style={[styles.card, Shadow.sm]}>
      <View style={[styles.avatar, !isActive && { opacity: 0.5 }]}>
        <Text style={styles.initials}>{initials}</Text>
      </View>
      <View style={styles.cardInfo}>
        <View style={styles.cardNameRow}>
          <Text style={styles.cardName}>{agent.user.firstName} {agent.user.lastName}</Text>
          <CommissionTierBadge tier={agent.tier as 'BRONZE' | 'SILVER' | 'GOLD'} />
        </View>
        <Text style={styles.cardCode}>#{agent.agentCode}</Text>
        <Text style={styles.cardDate}>Joined {format(new Date(agent.createdAt), 'dd MMM yyyy')}</Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.cardVolume}>₦{(agent.monthlyVolume / 1000).toFixed(0)}k</Text>
        <Text style={styles.cardSub}>{agent.totalUsers} users</Text>
        <View style={[styles.statusDot, { backgroundColor: isActive ? Colors.accent : Colors.warning }]} />
      </View>
    </View>
  );
}

export default function NetworkScreen() {
  const [data, setData] = useState<NetworkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkLoading, setLinkLoading] = useState(false);
  const [page, setPage] = useState(1);

  const fetchNetwork = useCallback(async (reset = false) => {
    setLoading(true);
    try {
      const p = reset ? 1 : page;
      const res = await api.get<{ data: NetworkData }>(`/api/agent/network?page=${p}&limit=20`);
      setData(prev => {
        if (reset || !prev) return res.data;
        return {
          ...res.data,
          subAgents: [...prev.subAgents, ...res.data.subAgents],
        };
      });
    } catch {}
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchNetwork(true); }, []);

  async function generateLink() {
    setLinkLoading(true);
    try {
      const res = await api.post<{ data: { link: string; agentCode: string } }>('/api/agent/sub-agent-link', {});
      const { link } = res.data;
      await Share.share({
        message: `Join my Nillar agent network! Register as a sub-agent using this link and start earning commissions:\n\n${link}`,
        url: link,
      });
    } catch {}
    finally { setLinkLoading(false); }
  }

  const stats = data?.networkStats;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={data?.subAgents ?? []}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <SubAgentCard agent={item} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => fetchNetwork(true)} tintColor={Colors.accent} />}
        onEndReached={() => {
          if (!loading && data && page < data.pagination.totalPages) {
            setPage(p => p + 1);
            fetchNetwork();
          }
        }}
        onEndReachedThreshold={0.3}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>My Agent Network</Text>

            {/* Overview cards */}
            <View style={styles.statsRow}>
              <View style={[styles.statCard, Shadow.sm]}>
                <Text style={styles.statVal}>{stats?.subAgentCount ?? 0}</Text>
                <Text style={styles.statLabel}>Sub-Agents</Text>
              </View>
              <View style={[styles.statCard, Shadow.sm]}>
                <Text style={styles.statVal}>{stats?.totalSubAgentUsers ?? 0}</Text>
                <Text style={styles.statLabel}>Network Users</Text>
              </View>
            </View>
            <View style={[styles.overrideCard, Shadow.md]}>
              <Text style={styles.overrideLabel}>Override Earnings</Text>
              <Text style={styles.overrideVal}>₦{((stats?.overrideEarningsTotal ?? 0)).toLocaleString()}</Text>
              <Text style={styles.overrideSub}>{stats?.overrideTransactionCount ?? 0} override transactions</Text>
            </View>

            {/* Recruit button */}
            <TouchableOpacity style={[styles.recruitBtn, Shadow.sm]} onPress={generateLink} disabled={linkLoading} activeOpacity={0.8}>
              {linkLoading
                ? <ActivityIndicator color={Colors.primaryFg} />
                : <><Ionicons name="link-outline" size={18} color={Colors.primaryFg} /><Text style={styles.recruitTxt}>Generate Sub-Agent Recruitment Link</Text></>
              }
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Sub-Agents ({data?.pagination.total ?? 0})</Text>
          </View>
        }
        ListEmptyComponent={!loading ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconWrap}>
              <MaterialIcons name="group-off" size={40} color={Colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No sub-agents yet</Text>
            <Text style={styles.emptySub}>Share your recruitment link to grow your network and earn override commissions.</Text>
          </View>
        ) : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.lg },
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  statCard: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center' },
  statVal: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  overrideCard: { backgroundColor: Colors.primary, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', marginBottom: Spacing.lg },
  overrideLabel: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  overrideVal: { fontSize: FontSize.display, fontWeight: FontWeight.extraBold, color: Colors.primaryFg },
  overrideSub: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  recruitBtn: { flexDirection: 'row', backgroundColor: Colors.primary, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.xl },
  recruitTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.sm },
  card: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Spacing.md, alignItems: 'center', gap: Spacing.md },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  initials: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.md },
  cardInfo: { flex: 1 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 2 },
  cardName: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text },
  cardCode: { fontSize: FontSize.xs, color: Colors.textMuted, fontFamily: 'monospace' },
  cardDate: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 2 },
  cardVolume: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.accent },
  cardSub: { fontSize: FontSize.xs, color: Colors.textSecondary },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: Spacing.xxxl },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.sm },
  emptySub: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', maxWidth: 280 },
});
