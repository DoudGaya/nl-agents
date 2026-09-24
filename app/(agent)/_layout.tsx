import { useEffect } from 'react';
import { Tabs, Redirect, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, FontWeight } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Platform } from 'react-native';

export default function AgentLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated, refreshProfile } = useAuthStore();
  const isSuperAgent = user?.agentProfile?.agentType === 'SUPER_AGENT';
  const agent = user?.agentProfile;

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace('/(auth)/welcome');
    }
  }, [isHydrated, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) refreshProfile().catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !agent) return;
    if (agent.status === 'PENDING' && !pathname.endsWith('/pending')) {
      router.replace('/(agent)/pending');
      return;
    }
    if ((agent.status === 'SUSPENDED' || agent.status === 'REJECTED') && !pathname.endsWith('/suspended')) {
      router.replace('/(agent)/suspended');
      return;
    }
    if (agent.status !== 'APPROVED') return;
    const financialPaths = ['/airtime', '/data', '/bills', '/transfer', '/cash-out'];
    if (financialPaths.some(path => pathname.endsWith(path)) && agent.capabilities && !agent.capabilities.financialServices) {
      router.replace('/(agent)/dashboard');
    }
  }, [agent?.status, agent?.capabilities?.financialServices, isAuthenticated, isHydrated, pathname]);

  if (!isHydrated) {
    return null;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/welcome" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: FontSize.xs,
          fontWeight: FontWeight.medium,
        },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="onboard-user" options={{ title: 'Onboard', tabBarIcon: ({ color, size }) => <Ionicons name="person-add-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="commissions" options={{ title: 'Earnings', tabBarIcon: ({ color, size }) => <Ionicons name="wallet-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="users" options={{ title: 'Users', tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="network" options={{ title: 'Network', href: isSuperAgent ? undefined : null, tabBarIcon: ({ color, size }) => <Ionicons name="git-network-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="pending" options={{ href: null }} />
      <Tabs.Screen name="suspended" options={{ href: null }} />
      <Tabs.Screen name="wallet" options={{ href: null }} />
      <Tabs.Screen name="leads" options={{ href: null }} />
      <Tabs.Screen name="tasks" options={{ href: null }} />
      <Tabs.Screen name="airtime" options={{ href: null }} />
      <Tabs.Screen name="data" options={{ href: null }} />
      <Tabs.Screen name="bills" options={{ href: null }} />
      <Tabs.Screen name="transfer" options={{ href: null }} />
      <Tabs.Screen name="cash-out" options={{ href: null }} />
      <Tabs.Screen name="referrals" options={{ href: null }} />
      <Tabs.Screen name="support" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />

    </Tabs>
  );
}
