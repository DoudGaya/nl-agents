import React, { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/lib/api';
import {
  Button,
  Copy,
  Heading,
  Message,
  Panel,
  Screen,
  ui,
} from '../../src/components/Workspace';
import { Colors } from '../../src/theme';
interface Commission {
  id: string;
  amount: number;
  type: string;
  status: string;
  createdAt: string;
}
const money = (n: number) =>
  '₦' +
  n.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export default function CommissionsScreen() {
  const [status, setStatus] = useState('ALL');
  const [rows, setRows] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [earnings, setEarnings] = useState<number | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const load = useCallback(
    async (next = 1) => {
      const version = next === 1 ? ++generation.current : generation.current;
      if (next > 1 && busy.current) return;
      busy.current = true;
      setLoading(true);
      setError('');
      try {
        const result = (
          await api.get<{
            data: { data: Commission[]; pagination: { hasMore: boolean } };
          }>(
            '/api/agent/commissions?limit=20&page=' +
              next +
              (status === 'ALL' ? '' : '&status=' + status),
          )
        ).data;
        if (version !== generation.current) return;
        setRows((old) =>
          next === 1
            ? result.data
            : [
                ...old,
                ...result.data.filter((r) => !old.some((o) => o.id === r.id)),
              ],
        );
        setPage(next);
        setMore(result.pagination.hasMore);
      } catch (e) {
        if (version === generation.current)
          setError(e instanceof Error ? e.message : 'Please try again.');
      } finally {
        if (version === generation.current) {
          setLoading(false);
          busy.current = false;
        }
      }
    },
    [status],
  );
  useFocusEffect(
    useCallback(() => {
      setRows([]);
      void load();
      void api
        .get<{ data: { stats: { totalEarnings: number } } }>(
          '/api/agent/dashboard',
        )
        .then((res) => setEarnings(res.data.stats.totalEarnings))
        .catch(() => setEarnings(null));
      return () => {
        generation.current++;
        busy.current = false;
      };
    }, [load]),
  );
  return (
    <Screen refreshing={loading} onRefresh={() => load()}>
      <Heading
        back
        eyebrow="YOUR WORK, REWARDED"
        title="Earnings"
        subtitle="Clear records of every commission."
      />
      <Panel>
        <Copy style={ui.caption}>Total earnings</Copy>
        <Copy style={ui.title}>
          {earnings === null ? '—' : money(earnings)}
        </Copy>
        <Copy style={ui.caption}>
          Pending commissions are confirmed according to the applicable
          commission rules.
        </Copy>
      </Panel>
      <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
        {[
          ['ALL', 'All'],
          ['PENDING', 'Pending'],
          ['CREDITED', 'Credited'],
          ['REVERSED', 'Reversed'],
        ].map(([value, label]) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: status === value }}
            key={value}
            style={[ui.chip, status === value && ui.selectedChip]}
            onPress={() => setStatus(value)}
          >
            <Copy style={{ color: status === value ? '#FFF' : Colors.text }}>
              {label}
            </Copy>
          </Pressable>
        ))}
      </View>
      {error && (
        <Message
          title="Couldn’t load earnings"
          detail={error}
          retry={() => load()}
        />
      )}
      {!loading && !rows.length && !error && (
        <Message
          title="No commissions here yet"
          detail="Your commission records will appear as you earn."
        />
      )}
      {rows.map((row) => (
        <Panel key={row.id}>
          <View style={ui.between}>
            <Copy style={[ui.strong, { flex: 1 }]}>
              {row.type.toLowerCase().replace(/_/g, ' ')}
            </Copy>
            <Copy style={ui.strong}>{money(row.amount)}</Copy>
          </View>
          <View style={ui.between}>
            <Copy style={ui.caption}>
              {new Date(row.createdAt).toLocaleDateString()}
            </Copy>
            <Copy
              style={[
                ui.caption,
                {
                  color:
                    row.status === 'CREDITED'
                      ? Colors.success
                      : row.status === 'REVERSED'
                        ? Colors.error
                        : Colors.warning,
                },
              ]}
            >
              {row.status.toLowerCase()}
            </Copy>
          </View>
        </Panel>
      ))}
      {more && (
        <Button
          secondary
          label="Load more commissions"
          busy={loading}
          onPress={() => load(page + 1)}
        />
      )}
    </Screen>
  );
}
