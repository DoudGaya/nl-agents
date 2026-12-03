import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import {
  CustomerProgress,
  isFollowUpDue,
} from '../../src/lib/customer-progress';
import { CustomerCard } from '../../src/components/CustomerJourney';
import {
  Button,
  Copy,
  Heading,
  IconButton,
  Message,
  ui,
} from '../../src/components/Workspace';
import { Colors } from '../../src/theme';
type Result = {
  data: CustomerProgress[];
  pagination: { total: number; hasMore: boolean };
  checkedAt: string;
};
export default function UsersScreen() {
  const router = useRouter();
  const [view, setView] = useState<'invitations' | 'registered'>('invitations');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<CustomerProgress[]>([]);
  const [dueOnly, setDueOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [syncError, setSyncError] = useState('');
  const generation = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const load = useCallback(
    async (nextPage = 1) => {
      const version =
        nextPage === 1 ? ++generation.current : generation.current;
      if (nextPage > 1 && inFlight.current) return;
      inFlight.current = true;
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          view,
          page: String(nextPage),
          limit: '20',
          search: query,
        });
        const result = (
          await api.get<{ data: Result }>(
            '/api/agent/customer-progress?' + params,
          )
        ).data;
        if (version !== generation.current) return;
        setRows((old) =>
          nextPage === 1
            ? result.data
            : [
                ...old,
                ...result.data.filter((r) => !old.some((o) => o.id === r.id)),
              ],
        );
        setPage(nextPage);
        setMore(result.pagination.hasMore);
        setTotal(result.pagination.total);
      } catch (e) {
        if (version === generation.current)
          setError(e instanceof Error ? e.message : 'Please try again.');
      } finally {
        if (version === generation.current) {
          setLoading(false);
          inFlight.current = false;
        }
      }
    },
    [view, query],
  );
  const latestLoad = useRef(load);
  latestLoad.current = load;
  useFocusEffect(
    useCallback(() => {
      setRows([]);
      void load();
      return () => {
        generation.current++;
        inFlight.current = false;
      };
    }, [load]),
  );
  const reconcile = useCallback(async () => {
    setSyncError('');
    try {
      let cursor: string | undefined;
      do {
        const response = await api.post<{
          data: { nextCursor: string | null };
        }>('/api/agent/customer-progress', { ...(cursor ? { cursor } : {}) });
        cursor = response.data.nextCursor || undefined;
      } while (cursor);
      void latestLoad.current();
    } catch {
      setSyncError(
        'Older invitations couldn’t be linked to registered customers. You can retry this refresh.',
      );
    }
  }, []);
  useEffect(() => {
    void reconcile();
  }, [reconcile]);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.safe}>
      <FlatList
        data={dueOnly ? rows.filter((r) => isFollowUpDue(r.followUpAt)) : rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={[ui.content, { gap: 14 }]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => load()}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item }) => (
          <CustomerCard
            customer={item}
            onPress={() =>
              router.push({
                pathname: '/(agent)/customer',
                params: item.leadId
                  ? { leadId: item.leadId }
                  : { customerId: item.customerId! },
              })
            }
          />
        )}
        ListHeaderComponent={
          <View style={{ gap: 20, marginBottom: 8 }}>
            <Heading
              eyebrow="YOUR PEOPLE"
              title="Every step, together."
              subtitle="Invite, guide, and help customers get started."
              action={
                <IconButton
                  label="Invite a customer"
                  icon="add"
                  onPress={() => router.push('/(agent)/onboard-user')}
                />
              }
            />
            <TextInput
              accessibilityLabel="Search customers"
              placeholder="Search name or phone"
              placeholderTextColor={Colors.textMuted}
              style={ui.input}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['invitations', 'registered'] as const).map((tab) => (
                <Pressable
                  key={tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: view === tab }}
                  onPress={() => {
                    setView(tab);
                    setDueOnly(false);
                  }}
                  style={[ui.chip, view === tab && ui.selectedChip]}
                >
                  <Copy
                    style={[
                      ui.strong,
                      { color: view === tab ? '#FFF' : Colors.text },
                    ]}
                  >
                    {tab === 'invitations' ? 'Invitations' : 'Registered'}
                  </Copy>
                </Pressable>
              ))}
            </View>
            <View style={ui.between}>
              <Copy style={ui.caption}>
                {total} {view === 'registered' ? 'customers' : 'invitations'}
              </Copy>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: dueOnly }}
                onPress={() => setDueOnly(!dueOnly)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Copy style={ui.caption}>
                  {dueOnly ? '☑' : '☐'} Follow-up due
                </Copy>
              </Pressable>
            </View>
            {syncError && (
              <Message
                title="Customer history needs a refresh"
                detail={syncError}
                retry={reconcile}
              />
            )}
            {error && (
              <Message
                title="Couldn’t refresh customers"
                detail={error}
                retry={() => load(page || 1)}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <Message
              title={
                query
                  ? 'No matches found'
                  : dueOnly
                    ? 'No follow-ups due in this list'
                    : view === 'invitations'
                      ? 'A good place to start.'
                      : 'Your customers will appear here'
              }
              detail={
                view === 'invitations'
                  ? 'Invite a customer, then follow their progress here.'
                  : 'Customers who register with your referral appear automatically.'
              }
            />
          ) : null
        }
        ListFooterComponent={
          more ? (
            <View style={{ gap: 10, paddingTop: 8 }}>
              <Button
                secondary
                label={dueOnly ? 'Check more customers' : 'Load more'}
                busy={loading}
                onPress={() => load(page + 1)}
              />
              {dueOnly && (
                <Copy style={ui.caption}>
                  The due filter applies to loaded customers. Check more to
                  continue.
                </Copy>
              )}
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
