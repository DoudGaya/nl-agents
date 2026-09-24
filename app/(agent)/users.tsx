import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { format } from 'date-fns';

interface AgentUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  createdAt: string;
  totalTransactions: number;
  totalSpend: number;
}

function UserCard({ user }: { user: AgentUser }) {
  const initials = (user.firstName[0] + user.lastName[0]).toUpperCase();
  return (
    <View style={[styles.card, Shadow.sm]}>
      <View style={styles.avatar}><Text style={styles.initials}>{initials}</Text></View>
      <View style={styles.info}>
        <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
        <Text style={styles.contact}>{user.phone ?? user.email}</Text>
        <Text style={styles.date}>Joined {format(new Date(user.createdAt), 'dd MMM yyyy')}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.spend}>₦{(user.totalSpend / 100).toLocaleString()}</Text>
        <Text style={styles.txCount}>{user.totalTransactions} txns</Text>
      </View>
    </View>
  );
}

export default function UsersScreen() {
  const [users, setUsers] = useState<AgentUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchUsers = useCallback(async (reset = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(reset ? 1 : page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<{ data: { data: AgentUser[]; pagination: { total: number } } }>(`/api/agent/users?${params}`);
      const newData = res.data.data;
      setUsers(reset ? newData : prev => [...prev, ...newData]);
      setTotal(res.data.pagination.total);
    } catch {}
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetchUsers(true); }, [search]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>My Users ({total})</Text>
        <TextInput
          style={styles.search}
          placeholder="Search users..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <FlatList
        data={users}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <UserCard user={item} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => fetchUsers(true)} tintColor={Colors.accent} />}
        onEndReached={() => { if (!loading) { setPage(p => p + 1); fetchUsers(); } }}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={!loading ? <View style={styles.empty}><Text style={styles.emptyTxt}>No users found</Text></View> : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { padding: Spacing.lg, gap: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text },
  search: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.md, fontSize: FontSize.base, color: Colors.text, backgroundColor: Colors.surface },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Spacing.md, alignItems: 'center', gap: Spacing.md },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  initials: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.md },
  info: { flex: 1 },
  name: { fontSize: FontSize.base, fontWeight: FontWeight.semiBold, color: Colors.text },
  contact: { fontSize: FontSize.sm, color: Colors.textSecondary },
  date: { fontSize: FontSize.xs, color: Colors.textMuted },
  right: { alignItems: 'flex-end' },
  spend: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.accent },
  txCount: { fontSize: FontSize.xs, color: Colors.textSecondary },
  empty: { paddingVertical: Spacing.xxxl, alignItems: 'center' },
  emptyTxt: { color: Colors.textMuted, fontSize: FontSize.base },
});
