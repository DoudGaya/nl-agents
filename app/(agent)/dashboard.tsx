import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors } from '../../src/theme';
import { environment } from '../../src/config/environment';
import {
  Button,
  Copy,
  Heading,
  IconButton,
  Message,
  Panel,
  Row,
  Screen,
  ui,
} from '../../src/components/Workspace';
interface Dashboard {
  wallet: { balance: number; pendingBalance: number };
  stats: {
    totalUsers: number;
    fundedUsers: number;
    openTasks: number;
    activeLeads: number;
    monthlyEarnings: number;
  };
  capabilities: { financialServices: boolean; networkManagement: boolean };
}
const money = (n: number) =>
  '₦' +
  n.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export default function DashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hidden, setHidden] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(
        (await api.get<{ data: Dashboard }>('/api/agent/dashboard')).data,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  return (
    <Screen refreshing={loading} onRefresh={load}>
      <Heading
        eyebrow="NILLAR / AGENT"
        title={'Hello, ' + (user?.firstName || 'there') + '.'}
        subtitle="A little help. A confident start."
        action={
          <IconButton
            label="Notifications"
            icon="notifications-outline"
            onPress={() => router.push('/(agent)/notifications')}
          />
        }
      />
      {!environment.isProduction && (
        <Copy style={[ui.caption, { color: Colors.warning }]}>
          {environment.appEnvironment.toUpperCase()} BUILD · Test environment
        </Copy>
      )}
      {error ? (
        <Message title="Home couldn’t refresh" detail={error} retry={load} />
      ) : null}
      <Panel
        style={{
          backgroundColor: Colors.primary,
          borderColor: Colors.primary,
          gap: 20,
        }}
      >
        <View style={ui.between}>
          <Copy style={{ color: '#DDDCD6', fontSize: 13 }}>
            Commission balance
          </Copy>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
            onPress={() => setHidden(!hidden)}
            style={{ padding: 8 }}
          >
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#FFF"
            />
          </Pressable>
        </View>
        <Copy
          style={{
            fontSize: 34,
            lineHeight: 42,
            color: '#FFF',
            letterSpacing: -0.7,
          }}
        >
          {hidden ? '₦ •••••' : data ? money(data.wallet.balance) : '—'}
        </Copy>
        <View
          style={[
            ui.between,
            { borderTopWidth: 1, borderColor: '#474741', paddingTop: 18 },
          ]}
        >
          <View>
            <Copy style={{ color: '#DDDCD6', fontSize: 12 }}>Pending</Copy>
            <Copy style={{ color: '#FFF' }}>
              {hidden ? '••••' : data ? money(data.wallet.pendingBalance) : '—'}
            </Copy>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(agent)/wallet')}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Copy style={{ color: '#FFF', fontWeight: '600' }}>
              View wallet ↗
            </Copy>
          </Pressable>
        </View>
      </Panel>
      <Button
        label="Invite a customer"
        icon="add"
        onPress={() => router.push('/(agent)/onboard-user')}
      />
      <View style={{ gap: 14 }}>
        <Copy style={ui.sectionTitle}>Your day, at a glance</Copy>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View customers"
            onPress={() => router.push('/(agent)/users')}
            style={[ui.panel, { flex: 1, padding: 18 }]}
          >
            <Copy style={{ fontSize: 30, lineHeight: 36 }}>
              {data?.stats.activeLeads ?? '—'}
            </Copy>
            <Copy style={ui.caption}>Invitations to follow up</Copy>
            <Ionicons name="arrow-forward" size={19} color={Colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View tasks"
            onPress={() => router.push('/(agent)/tasks')}
            style={[ui.panel, { flex: 1, padding: 18 }]}
          >
            <Copy style={{ fontSize: 30, lineHeight: 36 }}>
              {data?.stats.openTasks ?? '—'}
            </Copy>
            <Copy style={ui.caption}>Tasks to work on</Copy>
            <Ionicons name="arrow-forward" size={19} color={Colors.text} />
          </Pressable>
        </View>
      </View>
      <Panel>
        <View style={ui.between}>
          <Copy style={ui.sectionTitle}>Keep them moving</Copy>
          <Ionicons name="footsteps-outline" size={23} color={Colors.text} />
        </View>
        <Copy style={ui.muted}>
          See where each customer is, from their first invitation to a funded
          wallet.
        </Copy>
        <Row
          title="Open customer workspace"
          detail={
            data
              ? data.stats.totalUsers +
                ' registered · ' +
                data.stats.fundedUsers +
                ' funded'
              : 'Track progress and plan follow-ups'
          }
          icon="people-outline"
          onPress={() => router.push('/(agent)/users')}
        />
      </Panel>
      <View style={{ gap: 4 }}>
        <Row
          title="Earnings"
          detail={
            data
              ? (hidden ? '••••' : money(data.stats.monthlyEarnings)) +
                ' earned this month'
              : 'Your commission history'
          }
          icon="receipt-outline"
          onPress={() => router.push('/(agent)/commissions')}
        />
        {data?.capabilities.networkManagement &&
          user?.agentProfile?.agentType === 'SUPER_AGENT' && (
            <Row
              title="Your agent network"
              icon="git-network-outline"
              onPress={() => router.push('/(agent)/network')}
            />
          )}
        <Row
          title="Need a hand?"
          detail="Get help from Nillar support"
          icon="help-circle-outline"
          onPress={() => router.push('/(agent)/support')}
        />
      </View>
      {data?.capabilities.financialServices && (
        <Panel>
          <Copy style={ui.sectionTitle}>Customer services</Copy>
          {(['airtime', 'data', 'bills', 'transfer', 'cash-out'] as const).map(
            (route) => (
              <Row
                key={route}
                title={
                  route === 'cash-out'
                    ? 'Cash out'
                    : route === 'bills'
                      ? 'Pay bills'
                      : route[0].toUpperCase() + route.slice(1)
                }
                icon="arrow-forward-outline"
                onPress={() => router.push(('/(agent)/' + route) as any)}
              />
            ),
          )}
        </Panel>
      )}
    </Screen>
  );
}
