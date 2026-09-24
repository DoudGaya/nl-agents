import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/lib/api';
import { CommissionItem } from '../../src/components/CommissionItem';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface Commission {
  id: string;
  amount: number;
  type: string;
  status: string;
  createdAt: string;
  transaction?: { serviceType: string; amount: number } | null;
}

const FILTERS = ['ALL', 'PENDING', 'SETTLED', 'PAID'];

export default function CommissionsScreen() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, paid: 0 });

  const fetchData = useCallback(async (reset = false) => {
    if (reset) setPage(1);
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(reset ? 1 : page), limit: '20' });
      if (filter !== 'ALL') params.set('status', filter);
      const [comRes, dashRes] = await Promise.all([
        api.get<{ data: { data: Commission[]; pagination: { total: number } } }>(`/api/agent/commissions?${params}`),
        api.get<{ data: { stats: typeof stats } }>('/api/agent/dashboard'),
      ]);
      const newData = comRes.data.data;
      setCommissions(reset ? newData : prev => [...prev, ...newData]);
      setHasMore(newData.length === 20);
      setStats(dashRes.data.stats as typeof stats);
    } catch {}
    finally { setLoading(false); }
  }, [filter, page]);

  useEffect(() => { fetchData(true); }, [filter]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>My Earnings</Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, Shadow.sm]}>
          <Text style={styles.statLabel}>Total Earned</Text>
          <Text style={[styles.statVal, { color: Colors.accent }]}>₦{(stats.total / 1000).toFixed(1)}k</Text>
        </View>
        <View style={[styles.statCard, Shadow.sm]}>
          <Text style={styles.statLabel}>Pending</Text>
          <Text style={[styles.statVal, { color: Colors.warning }]}>₦{(stats.pending / 1000).toFixed(1)}k</Text>
        </View>
        <View style={[styles.statCard, Shadow.sm]}>
          <Text style={styles.statLabel}>Paid Out</Text>
          <Text style={[styles.statVal, { color: Colors.info }]}>₦{(stats.paid / 1000).toFixed(1)}k</Text>
        </View>
      </View>

      {/* Filter tabs */}
      <View style={styles.filters}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f} style={[styles.filterBtn, filter === f && styles.filterActive]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterTxt, filter === f && styles.filterTxtActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={commissions}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <CommissionItem amount={item.amount} type={item.type} status={item.status} label={item.transaction?.serviceType} createdAt={item.createdAt} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => fetchData(true)} tintColor={Colors.accent} />}
        onEndReached={() => { if (hasMore && !loading) { setPage(p => p + 1); fetchData(); } }}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={!loading ? <View style={styles.empty}><Text style={styles.emptyTxt}>No commissions found</Text></View> : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { padding: Spacing.lg, paddingBottom: 0 },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text },
  statsRow: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.lg, paddingTop: Spacing.md },
  statCard: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, alignItems: 'center' },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: 4 },
  statVal: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  filters: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.md },
  filterBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.full, backgroundColor: Colors.surface },
  filterActive: { backgroundColor: Colors.primary },
  filterTxt: { fontSize: FontSize.xs, fontWeight: FontWeight.medium, color: Colors.textSecondary },
  filterTxtActive: { color: Colors.primaryFg },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxxl },
  empty: { paddingVertical: Spacing.xxxl, alignItems: 'center' },
  emptyTxt: { color: Colors.textMuted, fontSize: FontSize.base },
});
