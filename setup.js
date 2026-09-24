// Run this script with: node setup.js
// It will create all directories and source files for the Nillar Agent Expo app.
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

const dirs = [
  'src/theme',
  'src/lib',
  'src/store',
  'src/hooks',
  'src/components',
  'app/(auth)',
  'app/(agent)/users',
  'app/(agent)/commissions',
  'assets',
];

console.log('Creating directories...');
dirs.forEach(d => {
  fs.mkdirSync(path.join(ROOT, d), { recursive: true });
  console.log('  dir:', d);
});

function write(relPath, content) {
  const fullPath = path.join(ROOT, relPath);
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log('  file:', relPath);
}

console.log('\nCreating source files...');

// ── src/theme/index.ts ──────────────────────────────────────────────────────
write('src/theme/index.ts',
`import { useColorScheme } from 'react-native';

export const Colors = {
  light: {
    primary: '#000000',
    background: '#FFFFFF',
    card: '#FFFFFF',
    surface: '#F8F9FA',
    text: '#1A1A1A',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    white: '#FFFFFF',
    black: '#000000',
  },
  dark: {
    primary: '#FFFFFF',
    background: '#0A0A0A',
    card: '#171717',
    surface: '#1A1A1A',
    text: '#FFFFFF',
    textSecondary: '#6B7280',
    border: '#2D2D2D',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    white: '#FFFFFF',
    black: '#000000',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
};

export const Typography = {
  h1: { fontSize: 32, fontWeight: FontWeight.bold, lineHeight: 40 },
  h2: { fontSize: 24, fontWeight: FontWeight.bold, lineHeight: 32 },
  h3: { fontSize: 20, fontWeight: FontWeight.semiBold, lineHeight: 28 },
  h4: { fontSize: 18, fontWeight: FontWeight.semiBold, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: FontWeight.regular, lineHeight: 24 },
  bodyMedium: { fontSize: 16, fontWeight: FontWeight.medium, lineHeight: 24 },
  small: { fontSize: 14, fontWeight: FontWeight.regular, lineHeight: 20 },
  smallMedium: { fontSize: 14, fontWeight: FontWeight.medium, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: FontWeight.regular, lineHeight: 16 },
};

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return {
    colors: isDark ? Colors.dark : Colors.light,
    isDark,
    spacing: Spacing,
    borderRadius: BorderRadius,
    fontWeight: FontWeight,
    typography: Typography,
  };
}
`);

// ── src/lib/storage.ts ──────────────────────────────────────────────────────
write('src/lib/storage.ts',
`import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'nillar_agent_token';
const USER_KEY = 'nillar_agent_user';

export const storage = {
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  async setToken(token: string): Promise<void> {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  },
  async removeToken(): Promise<void> {
    await AsyncStorage.removeItem(TOKEN_KEY);
  },
  async getUser(): Promise<Record<string, unknown> | null> {
    try {
      const raw = await AsyncStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async setUser(user: Record<string, unknown>): Promise<void> {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  async removeUser(): Promise<void> {
    await AsyncStorage.removeItem(USER_KEY);
  },
  async clear(): Promise<void> {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },
};
`);

// ── src/lib/api.ts ──────────────────────────────────────────────────────────
write('src/lib/api.ts',
`import { storage } from './storage';

const BASE_URL = 'https://nillarpay.com';

type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  const token = await storage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-app-source': 'nillar-agent',
  };
  if (token) {
    headers['Authorization'] = \`Bearer \${token}\`;
  }

  const res = await fetch(\`\${BASE_URL}\${path}\`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  return json as ApiResponse<T>;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
};
`);

// ── src/store/agentSlice.ts ─────────────────────────────────────────────────
write('src/store/agentSlice.ts',
`import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface AgentProfile {
  id: string;
  userId: string;
  agentCode: string;
  businessType: string;
  address: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
  tier: 'BRONZE' | 'SILVER' | 'GOLD';
  guarantorName?: string;
  guarantorPhone?: string;
  superAgentCode?: string;
  totalEarnings: number;
  totalSignups: number;
}

export interface Wallet {
  id: string;
  balance: number;
  pendingBalance: number;
  currency: string;
}

export interface Commission {
  id: string;
  type: 'SIGNUP_BONUS' | 'TRANSACTION' | 'OVERRIDE';
  amount: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  description: string;
  createdAt: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  status: 'ACTIVE' | 'PENDING';
  createdAt: string;
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

interface AgentState {
  token: string | null;
  user: AuthUser | null;
  profile: AgentProfile | null;
  wallet: Wallet | null;
  commissions: Commission[];
  users: User[];
  isAuthenticated: boolean;
  isLoading: boolean;
}

const initialState: AgentState = {
  token: null,
  user: null,
  profile: null,
  wallet: null,
  commissions: [],
  users: [],
  isAuthenticated: false,
  isLoading: true,
};

const agentSlice = createSlice({
  name: 'agent',
  initialState,
  reducers: {
    setAuth(state, action: PayloadAction<{ token: string; user: AuthUser }>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.isLoading = false;
    },
    setProfile(state, action: PayloadAction<AgentProfile>) {
      state.profile = action.payload;
    },
    setWallet(state, action: PayloadAction<Wallet>) {
      state.wallet = action.payload;
    },
    setCommissions(state, action: PayloadAction<Commission[]>) {
      state.commissions = action.payload;
    },
    setUsers(state, action: PayloadAction<User[]>) {
      state.users = action.payload;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.profile = null;
      state.wallet = null;
      state.commissions = [];
      state.users = [];
      state.isAuthenticated = false;
      state.isLoading = false;
    },
  },
});

export const {
  setAuth,
  setProfile,
  setWallet,
  setCommissions,
  setUsers,
  setLoading,
  logout,
} = agentSlice.actions;

export default agentSlice.reducer;
`);

// ── src/store/index.ts ──────────────────────────────────────────────────────
write('src/store/index.ts',
`import { configureStore } from '@reduxjs/toolkit';
import agentReducer from './agentSlice';

export const store = configureStore({
  reducer: {
    agent: agentReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
`);

// ── src/hooks/useAgentAuth.ts ───────────────────────────────────────────────
write('src/hooks/useAgentAuth.ts',
`import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { router } from 'expo-router';
import { RootState } from '../store';
import { setAuth, setLoading } from '../store/agentSlice';
import { storage } from '../lib/storage';

export function useAgentAuth() {
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading, user, profile } = useSelector(
    (state: RootState) => state.agent
  );

  useEffect(() => {
    async function checkAuth() {
      const token = await storage.getToken();
      const savedUser = await storage.getUser();
      if (token && savedUser) {
        dispatch(
          setAuth({
            token,
            user: savedUser as Parameters<typeof setAuth>[0]['user'] extends infer U ? U : never,
          })
        );
      } else {
        dispatch(setLoading(false));
      }
    }
    if (isLoading) checkAuth();
  }, [dispatch, isLoading]);

  return { isAuthenticated, isLoading, user, profile };
}
`);

// ── src/components/StatCard.tsx ─────────────────────────────────────────────
write('src/components/StatCard.tsx',
`import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  accent?: boolean;
}

export function StatCard({ label, value, subValue, accent }: StatCardProps) {
  const { colors, spacing, borderRadius } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: accent ? colors.primary : colors.surface,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          flex: 1,
          marginHorizontal: spacing.xs / 2,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: accent ? (colors.primary === '#000000' ? '#FFFFFF' : '#1A1A1A') : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.value,
          { color: accent ? (colors.primary === '#000000' ? '#FFFFFF' : '#1A1A1A') : colors.text },
        ]}
      >
        {value}
      </Text>
      {subValue ? (
        <Text style={[styles.sub, { color: colors.success }]}>{subValue}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minWidth: 90 },
  label: { fontSize: 11, fontWeight: '500', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 20, fontWeight: '700' },
  sub: { fontSize: 12, fontWeight: '500', marginTop: 2 },
});
`);

// ── src/components/CommissionTierBadge.tsx ──────────────────────────────────
write('src/components/CommissionTierBadge.tsx',
`import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Tier = 'BRONZE' | 'SILVER' | 'GOLD';

const TIER_CONFIG: Record<Tier, { bg: string; text: string; label: string; icon: string }> = {
  BRONZE: { bg: '#FDF2E9', text: '#A04000', label: 'Bronze', icon: '🥉' },
  SILVER: { bg: '#F2F3F4', text: '#707B7C', label: 'Silver', icon: '🥈' },
  GOLD: { bg: '#FEFDE7', text: '#B7950B', label: 'Gold', icon: '🥇' },
};

export function CommissionTierBadge({ tier }: { tier: Tier }) {
  const config = TIER_CONFIG[tier];
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={styles.icon}>{config.icon}</Text>
      <Text style={[styles.label, { color: config.text }]}>{config.label} Agent</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 4,
  },
  icon: { fontSize: 14 },
  label: { fontSize: 13, fontWeight: '600' },
});
`);

// ── src/components/AgentQRCode.tsx ──────────────────────────────────────────
write('src/components/AgentQRCode.tsx',
`import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../theme';

interface AgentQRCodeProps {
  agentCode: string;
}

export function AgentQRCode({ agentCode }: AgentQRCodeProps) {
  const { colors, spacing, borderRadius } = useTheme();
  const link = \`nillar-agent://register?ref=\${agentCode}\`;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(link);
    Alert.alert('Copied!', 'Referral link copied to clipboard.');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg }]}>
      <Text style={[styles.title, { color: colors.text }]}>Agent Referral QR</Text>
      <View style={[styles.qrWrapper, { backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.md }]}>
        <QRCode value={link} size={180} color={colors.black} backgroundColor={colors.white} />
      </View>
      <Text style={[styles.code, { color: colors.text }]}>{agentCode}</Text>
      <Text style={[styles.link, { color: colors.textSecondary }]} numberOfLines={1}>{link}</Text>
      <TouchableOpacity
        style={[styles.copyBtn, { backgroundColor: colors.primary, borderRadius: borderRadius.md }]}
        onPress={handleCopy}
      >
        <Text style={[styles.copyText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>Copy Referral Link</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 12 },
  title: { fontSize: 16, fontWeight: '600' },
  qrWrapper: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  code: { fontSize: 22, fontWeight: '700', letterSpacing: 2 },
  link: { fontSize: 12, maxWidth: 260, textAlign: 'center' },
  copyBtn: { paddingHorizontal: 24, paddingVertical: 12, marginTop: 4 },
  copyText: { fontWeight: '600', fontSize: 15 },
});
`);

// ── src/components/UserCard.tsx ─────────────────────────────────────────────
write('src/components/UserCard.tsx',
`import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { User } from '../store/agentSlice';

function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return phone.slice(0, 4) + '****' + phone.slice(-3);
}

export function UserCard({ user }: { user: User }) {
  const { colors, spacing, borderRadius } = useTheme();
  const isActive = user.status === 'ACTIVE';
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: spacing.sm,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: colors.surface }]}>
          <Text style={[styles.avatarText, { color: colors.text }]}>
            {user.firstName.charAt(0)}{user.lastName.charAt(0)}
          </Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>
            {user.firstName} {user.lastName}
          </Text>
          <Text style={[styles.phone, { color: colors.textSecondary }]}>{maskPhone(user.phone)}</Text>
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            Joined {new Date(user.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: isActive ? '#D1FAE5' : '#FEF3C7' }]}>
          <Text style={[styles.badgeText, { color: isActive ? '#065F46' : '#92400E' }]}>
            {user.status}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' },
  phone: { fontSize: 13, marginTop: 2 },
  date: { fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
`);

// ── src/components/CommissionItem.tsx ───────────────────────────────────────
write('src/components/CommissionItem.tsx',
`import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { Commission } from '../store/agentSlice';

const TYPE_LABEL: Record<Commission['type'], string> = {
  SIGNUP_BONUS: 'Signup',
  TRANSACTION: 'Transaction',
  OVERRIDE: 'Override',
};

const TYPE_COLOR: Record<Commission['type'], string> = {
  SIGNUP_BONUS: '#3B82F6',
  TRANSACTION: '#8B5CF6',
  OVERRIDE: '#F59E0B',
};

export function CommissionItem({ commission }: { commission: Commission }) {
  const { colors, spacing, borderRadius } = useTheme();
  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: spacing.sm,
        },
      ]}
    >
      <View style={[styles.typeBadge, { backgroundColor: TYPE_COLOR[commission.type] + '20' }]}>
        <Text style={[styles.typeText, { color: TYPE_COLOR[commission.type] }]}>
          {TYPE_LABEL[commission.type]}
        </Text>
      </View>
      <View style={styles.mid}>
        <Text style={[styles.desc, { color: colors.text }]}>{commission.description}</Text>
        <Text style={[styles.date, { color: colors.textSecondary }]}>
          {new Date(commission.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.success }]}>
          +\u20a6{commission.amount.toLocaleString()}
        </Text>
        <Text style={[styles.status, { color: commission.status === 'PAID' ? colors.success : colors.warning }]}>
          {commission.status}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  typeText: { fontSize: 11, fontWeight: '700' },
  mid: { flex: 1 },
  desc: { fontSize: 13, fontWeight: '500' },
  date: { fontSize: 12, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: 15, fontWeight: '700' },
  status: { fontSize: 11, fontWeight: '500', marginTop: 2 },
});
`);

// ── app/_layout.tsx ─────────────────────────────────────────────────────────
write('app/_layout.tsx',
`import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { store } from '../src/store';
import { useColorScheme } from 'react-native';
import { Colors } from '../src/theme';

function RootLayoutContent() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(agent)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <RootLayoutContent />
    </Provider>
  );
}
`);

// ── app/index.tsx ────────────────────────────────────────────────────────────
write('app/index.tsx',
`import { useEffect } from 'react';
import { router } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAgentAuth } from '../src/hooks/useAgentAuth';

export default function Index() {
  const { isAuthenticated, isLoading } = useAgentAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace('/(agent)/dashboard');
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [isAuthenticated, isLoading]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }}>
      <ActivityIndicator color="#fff" size="large" />
    </View>
  );
}
`);

// ── app/(auth)/_layout.tsx ───────────────────────────────────────────────────
write('app/(auth)/_layout.tsx',
`import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { Colors } from '../../src/theme';

export default function AuthLayout() {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? Colors.dark : Colors.light;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="kyc" />
    </Stack>
  );
}
`);

// ── app/(auth)/login.tsx ─────────────────────────────────────────────────────
write('app/(auth)/login.tsx',
`import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { router, Link } from 'expo-router';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { storage } from '../../src/lib/storage';
import { setAuth } from '../../src/store/agentSlice';

export default function LoginScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Error', 'Please enter email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: { id: string; firstName: string; lastName: string; email: string; phone: string } }>('/api/auth/login', { email: email.trim().toLowerCase(), password });
      if (res.success && res.data) {
        await storage.setToken(res.data.token);
        await storage.setUser(res.data.user as Record<string, unknown>);
        dispatch(setAuth({ token: res.data.token, user: res.data.user }));
        router.replace('/(agent)/dashboard');
      } else {
        Alert.alert('Login Failed', res.error || res.message || 'Invalid credentials.');
      }
    } catch (e) {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.xl, justifyContent: 'center' }}>
        <View style={[styles.logo, { backgroundColor: colors.primary, marginBottom: spacing.xl }]}>
          <Text style={[styles.logoText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>N</Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Agent Login</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, marginBottom: spacing.xl }]}>
          Sign in to your Nillar Agent account
        </Text>

        <Text style={[styles.label, { color: colors.text }]}>Email</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          placeholder="agent@example.com"
          placeholderTextColor={colors.textSecondary}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: spacing.md }]}>Password</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          placeholder="Enter password"
          placeholderTextColor={colors.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, marginTop: spacing.xl, opacity: loading ? 0.7 : 1 }]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} />
          ) : (
            <Text style={[styles.btnText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>Sign In</Text>
          )}
        </TouchableOpacity>

        <View style={[styles.footer, { marginTop: spacing.xl }]}>
          <Text style={{ color: colors.textSecondary }}>Don't have an account? </Text>
          <Link href="/(auth)/register">
            <Text style={{ color: colors.text, fontWeight: '600' }}>Register</Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  logoText: { fontSize: 28, fontWeight: '800' },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 8 },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  btn: { padding: 16, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
`);

// ── app/(auth)/register.tsx ──────────────────────────────────────────────────
write('app/(auth)/register.tsx',
`import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { router, Link } from 'expo-router';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { storage } from '../../src/lib/storage';
import { setAuth } from '../../src/store/agentSlice';

const BIZ_TYPES = ['Individual', 'Cybercafe', 'POS Operator', 'Campus Rep', 'Market Trader', 'Online Reseller'];

export default function RegisterScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '',
    bizType: 'Individual', address: '', superAgentCode: '',
  });
  const [loading, setLoading] = useState(false);
  const [showBizPicker, setShowBizPicker] = useState(false);

  function update(key: keyof typeof form) {
    return (val: string) => setForm(prev => ({ ...prev, [key]: val }));
  }

  async function handleRegister() {
    if (!form.firstName || !form.lastName || !form.email || !form.phone || !form.password || !form.address) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      const authRes = await api.post<{ token: string; user: { id: string; firstName: string; lastName: string; email: string; phone: string } }>(
        '/api/auth/register',
        { firstName: form.firstName, lastName: form.lastName, email: form.email.toLowerCase(), phone: form.phone, password: form.password }
      );
      if (!authRes.success || !authRes.data) {
        Alert.alert('Registration Failed', authRes.error || authRes.message || 'Could not create account.');
        return;
      }
      await storage.setToken(authRes.data.token);
      await storage.setUser(authRes.data.user as Record<string, unknown>);
      dispatch(setAuth({ token: authRes.data.token, user: authRes.data.user }));

      const agentRes = await api.post('/api/agent/register', {
        bizType: form.bizType,
        address: form.address,
        ...(form.superAgentCode ? { superAgentCode: form.superAgentCode } : {}),
      });
      if (!agentRes.success) {
        Alert.alert('Agent Setup Failed', agentRes.error || 'Could not set up agent profile.');
        return;
      }
      router.replace('/(auth)/kyc');
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = [styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }];
  const labelStyle = [styles.label, { color: colors.text }];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.xl }}>
        <View style={{ marginBottom: spacing.xl, marginTop: spacing.lg }}>
          <View style={[styles.logo, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>N</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Create Agent Account</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Join Nillar as a field agent</Text>
        </View>

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={labelStyle}>First Name *</Text>
            <TextInput style={inputStyle} placeholder="John" placeholderTextColor={colors.textSecondary} value={form.firstName} onChangeText={update('firstName')} />
          </View>
          <View style={styles.half}>
            <Text style={labelStyle}>Last Name *</Text>
            <TextInput style={inputStyle} placeholder="Doe" placeholderTextColor={colors.textSecondary} value={form.lastName} onChangeText={update('lastName')} />
          </View>
        </View>

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Email *</Text>
        <TextInput style={inputStyle} placeholder="you@email.com" placeholderTextColor={colors.textSecondary} value={form.email} onChangeText={update('email')} keyboardType="email-address" autoCapitalize="none" />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Phone *</Text>
        <TextInput style={inputStyle} placeholder="08012345678" placeholderTextColor={colors.textSecondary} value={form.phone} onChangeText={update('phone')} keyboardType="phone-pad" />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Password *</Text>
        <TextInput style={inputStyle} placeholder="Min 8 characters" placeholderTextColor={colors.textSecondary} value={form.password} onChangeText={update('password')} secureTextEntry />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Business Type *</Text>
        <TouchableOpacity
          style={[inputStyle, styles.pickerBtn]}
          onPress={() => setShowBizPicker(v => !v)}
        >
          <Text style={{ color: colors.text, fontSize: 16 }}>{form.bizType}</Text>
          <Text style={{ color: colors.textSecondary }}>\u25bc</Text>
        </TouchableOpacity>
        {showBizPicker && (
          <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {BIZ_TYPES.map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                onPress={() => { update('bizType')(t); setShowBizPicker(false); }}
              >
                <Text style={[styles.dropdownText, { color: colors.text, fontWeight: form.bizType === t ? '700' : '400' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Address *</Text>
        <TextInput style={inputStyle} placeholder="Your business address" placeholderTextColor={colors.textSecondary} value={form.address} onChangeText={update('address')} multiline />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Super Agent Code (optional)</Text>
        <TextInput style={inputStyle} placeholder="If referred by a super agent" placeholderTextColor={colors.textSecondary} value={form.superAgentCode} onChangeText={update('superAgentCode')} autoCapitalize="characters" />

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, marginTop: spacing.xl, opacity: loading ? 0.7 : 1 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} /> : (
            <Text style={[styles.btnText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>Create Agent Account</Text>
          )}
        </TouchableOpacity>

        <View style={[styles.footer, { marginTop: spacing.lg, marginBottom: spacing.xl }]}>
          <Text style={{ color: colors.textSecondary }}>Already have an account? </Text>
          <Link href="/(auth)/login"><Text style={{ color: colors.text, fontWeight: '600' }}>Sign In</Text></Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  logoText: { fontSize: 24, fontWeight: '800' },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', marginTop: 6 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  pickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdown: { borderWidth: 1, borderRadius: 8, marginTop: 4, overflow: 'hidden' },
  dropdownItem: { padding: 14, borderBottomWidth: 1 },
  dropdownText: { fontSize: 15 },
  btn: { padding: 16, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
`);

// ── app/(auth)/kyc.tsx ───────────────────────────────────────────────────────
write('app/(auth)/kyc.tsx',
`import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';

export default function KYCScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const [form, setForm] = useState({ nin: '', bvn: '', selfieUrl: '', idDocUrl: '' });
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form) {
    return (val: string) => setForm(prev => ({ ...prev, [key]: val }));
  }

  async function handleSubmit() {
    if (!form.nin && !form.bvn) {
      Alert.alert('Error', 'Please provide at least NIN or BVN.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/api/agent/kyc', form);
      if (res.success) {
        Alert.alert(
          'KYC Submitted',
          "Your documents are under review. We'll notify you within 24 hours.",
          [{ text: 'Continue', onPress: () => router.replace('/(agent)/dashboard') }]
        );
      } else {
        Alert.alert('Submission Failed', res.error || res.message || 'Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = [styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }];
  const labelStyle = [styles.label, { color: colors.text }];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.xl }}>
        <View style={{ marginTop: spacing.xl, marginBottom: spacing.xl }}>
          <Text style={[styles.title, { color: colors.text }]}>Identity Verification</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Submit your identity documents to complete agent onboarding.
          </Text>
        </View>

        <View style={[styles.notice, { backgroundColor: colors.warning + '20', borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.lg }]}>
          <Text style={[styles.noticeText, { color: colors.warning }]}>
            \u{1F4CB} Your account is under review. We'll notify you within 24 hours of approval.
          </Text>
        </View>

        <Text style={labelStyle}>NIN (National Identification Number)</Text>
        <TextInput style={inputStyle} placeholder="11-digit NIN" placeholderTextColor={colors.textSecondary} value={form.nin} onChangeText={update('nin')} keyboardType="numeric" maxLength={11} />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>BVN (Bank Verification Number)</Text>
        <TextInput style={inputStyle} placeholder="11-digit BVN" placeholderTextColor={colors.textSecondary} value={form.bvn} onChangeText={update('bvn')} keyboardType="numeric" maxLength={11} />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Selfie Photo URL</Text>
        <TextInput style={inputStyle} placeholder="https://..." placeholderTextColor={colors.textSecondary} value={form.selfieUrl} onChangeText={update('selfieUrl')} autoCapitalize="none" />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>\u{1F4F8} Upload coming soon \u2014 enter URL for now</Text>

        <Text style={[labelStyle, { marginTop: spacing.md }]}>ID Document URL</Text>
        <TextInput style={inputStyle} placeholder="https://..." placeholderTextColor={colors.textSecondary} value={form.idDocUrl} onChangeText={update('idDocUrl')} autoCapitalize="none" />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>\u{1FAAAAA} Upload coming soon \u2014 enter URL for now</Text>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, marginTop: spacing.xl, opacity: loading ? 0.7 : 1 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} /> : (
            <Text style={[styles.btnText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>Submit KYC</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={{ marginTop: spacing.lg, alignItems: 'center' }} onPress={() => router.replace('/(agent)/dashboard')}>
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Skip for now</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 15, marginTop: 8, lineHeight: 22 },
  notice: {},
  noticeText: { fontSize: 13, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  hint: { fontSize: 12, marginTop: 4 },
  btn: { padding: 16, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
});
`);

// ── app/(agent)/_layout.tsx ──────────────────────────────────────────────────
write('app/(agent)/_layout.tsx',
`import { Tabs } from 'expo-router';
import { useColorScheme } from 'react-native';
import { Colors } from '../../src/theme';
import { Text } from 'react-native';

export default function AgentLayout() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          height: 64,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>\u{1F3E0}</Text>,
        }}
      />
      <Tabs.Screen
        name="users/index"
        options={{
          title: 'Users',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>\u{1F465}</Text>,
        }}
      />
      <Tabs.Screen
        name="commissions/index"
        options={{
          title: 'Commissions',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>\u{1F4B0}</Text>,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>\u{1F45B}</Text>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>\u{1F464}</Text>,
        }}
      />
      <Tabs.Screen name="onboard-user" options={{ href: null }} />
      <Tabs.Screen name="commissions/withdraw" options={{ href: null }} />
    </Tabs>
  );
}
`);

// ── app/(agent)/dashboard.tsx ────────────────────────────────────────────────
write('app/(agent)/dashboard.tsx',
`import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { useSelector, useDispatch } from 'react-redux';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { RootState } from '../../src/store';
import { setProfile, setWallet, setCommissions } from '../../src/store/agentSlice';
import { StatCard } from '../../src/components/StatCard';
import { CommissionTierBadge } from '../../src/components/CommissionTierBadge';
import { CommissionItem } from '../../src/components/CommissionItem';
import type { AgentProfile, Wallet, Commission } from '../../src/store/agentSlice';

interface DashboardData {
  agentProfile: AgentProfile;
  wallet: Wallet;
  recentCommissions: Commission[];
  todayStats: { signups: number; commissions: number; totalEarnings: number };
}

export default function DashboardScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const { user, profile, wallet, commissions } = useSelector((s: RootState) => s.agent);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todayStats, setTodayStats] = useState({ signups: 0, commissions: 0, totalEarnings: 0 });
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get<DashboardData>('/api/agent/dashboard');
      if (res.success && res.data) {
        dispatch(setProfile(res.data.agentProfile));
        dispatch(setWallet(res.data.wallet));
        dispatch(setCommissions(res.data.recentCommissions));
        setTodayStats(res.data.todayStats);
        setError(null);
      } else {
        setError(res.error || 'Failed to load dashboard.');
      }
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

  useFocusEffect(useCallback(() => { setLoading(true); fetchData(); }, [fetchData]));

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const statusColor = profile?.status === 'APPROVED' ? colors.success : profile?.status === 'SUSPENDED' ? colors.error : colors.warning;
  const statusLabel = profile?.status ?? 'PENDING';

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={[styles.header, { marginBottom: spacing.lg }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>{greeting()},</Text>
          <Text style={[styles.name, { color: colors.text }]}>{user?.firstName} {user?.lastName}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + '20', borderRadius: borderRadius.md }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      {profile && <CommissionTierBadge tier={profile.tier} />}

      {error && (
        <View style={[styles.errorBox, { backgroundColor: colors.error + '15', borderRadius: borderRadius.md, marginTop: spacing.md, padding: spacing.md }]}>
          <Text style={{ color: colors.error }}>{error}</Text>
        </View>
      )}

      <View style={[styles.statsRow, { marginTop: spacing.lg }]}>
        <StatCard label="Today Signups" value={String(todayStats.signups)} />
        <StatCard label="Today Earned" value={'\u20a6' + todayStats.commissions.toLocaleString()} />
        <StatCard label="Total Earned" value={'\u20a6' + todayStats.totalEarnings.toLocaleString()} />
      </View>

      <View style={[styles.walletCard, { backgroundColor: colors.primary, borderRadius: borderRadius.xl, padding: spacing.xl, marginTop: spacing.lg }]}>
        <Text style={[styles.walletLabel, { color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280' }]}>Wallet Balance</Text>
        <Text style={[styles.walletBalance, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>
          \u20a6{(wallet?.balance ?? 0).toLocaleString()}
        </Text>
        <Text style={[styles.walletPending, { color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280' }]}>
          Pending: \u20a6{(wallet?.pendingBalance ?? 0).toLocaleString()}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.ctaBtn, { backgroundColor: colors.success, borderRadius: borderRadius.lg, marginTop: spacing.lg, padding: spacing.md }]}
        onPress={() => router.push('/(agent)/onboard-user')}
      >
        <Text style={styles.ctaText}>+ Onboard New Customer</Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm }]}>Recent Commissions</Text>
      {commissions.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl }]}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No commissions yet. Start onboarding customers!</Text>
        </View>
      ) : (
        commissions.slice(0, 5).map(c => <CommissionItem key={c.id} commission={c} />)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 14 },
  name: { fontSize: 22, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6 },
  statusText: { fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 8 },
  walletCard: {},
  walletLabel: { fontSize: 13, fontWeight: '500', marginBottom: 4 },
  walletBalance: { fontSize: 36, fontWeight: '800' },
  walletPending: { fontSize: 13, marginTop: 4 },
  ctaBtn: { alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  errorBox: {},
  emptyBox: { alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
});
`);

// ── app/(agent)/onboard-user.tsx ─────────────────────────────────────────────
write('app/(agent)/onboard-user.tsx',
`import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { router } from 'expo-router';
import { useSelector } from 'react-redux';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { RootState } from '../../src/store';

interface OnboardResult {
  exists: boolean;
  user?: { firstName: string; lastName: string; phone: string; status: string };
  link?: string;
}

export default function OnboardUserScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const { profile } = useSelector((s: RootState) => s.agent);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OnboardResult | null>(null);

  const agentCode = profile?.agentCode ?? 'AGENT';
  const referralLink = \`nillar-agent://register?ref=\${agentCode}\`;

  async function handleSearch() {
    if (!phone.trim()) { Alert.alert('Error', 'Enter a phone number.'); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post<OnboardResult>('/api/agent/onboard-user', { phone: phone.trim() });
      if (res.success && res.data) {
        setResult(res.data);
      } else {
        Alert.alert('Error', res.error || res.message || 'Could not process.');
      }
    } catch {
      Alert.alert('Error', 'Network error.');
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    await Clipboard.setStringAsync(result?.link ?? referralLink);
    Alert.alert('Copied!', 'Referral link copied to clipboard.');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: spacing.lg }}>
          <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>\u2190 Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Onboard Customer</Text>
        <Text style={[styles.sub, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
          Enter customer's phone to check or generate a referral link.
        </Text>

        <View style={styles.searchRow}>
          <TextInput
            style={[styles.input, { flex: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
            placeholder="080XXXXXXXX"
            placeholderTextColor={colors.textSecondary}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <TouchableOpacity
            style={[styles.searchBtn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, opacity: loading ? 0.7 : 1 }]}
            onPress={handleSearch}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} /> : (
              <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontWeight: '700' }}>Search</Text>
            )}
          </TouchableOpacity>
        </View>

        {result && (
          <View style={{ marginTop: spacing.xl }}>
            {result.exists ? (
              <View style={[styles.resultCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg }]}>
                <View style={[styles.badge, { backgroundColor: colors.success + '20' }]}>
                  <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12 }}>Already Registered</Text>
                </View>
                {result.user && (
                  <>
                    <Text style={[styles.userName, { color: colors.text, marginTop: spacing.sm }]}>
                      {result.user.firstName} {result.user.lastName}
                    </Text>
                    <Text style={[styles.userPhone, { color: colors.textSecondary }]}>{result.user.phone}</Text>
                  </>
                )}
              </View>
            ) : (
              <View style={[styles.resultCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg, alignItems: 'center' }]}>
                <Text style={[styles.newLabel, { color: colors.text }]}>Customer not registered yet</Text>
                <Text style={[styles.newSub, { color: colors.textSecondary, marginBottom: spacing.lg }]}>Share this link to onboard them</Text>
                <View style={[styles.qrWrapper, { backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.md }]}>
                  <QRCode value={result.link ?? referralLink} size={160} color="#000000" backgroundColor="#FFFFFF" />
                </View>
                <Text style={[styles.linkText, { color: colors.textSecondary, marginTop: spacing.md }]} numberOfLines={1}>
                  {result.link ?? referralLink}
                </Text>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, marginTop: spacing.md }]}
                  onPress={copyLink}
                >
                  <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontWeight: '700' }}>Copy Referral Link</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {!result && (
          <View style={[styles.defaultQR, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.xl, alignItems: 'center', marginTop: spacing.xl }]}>
            <Text style={[styles.defaultQRLabel, { color: colors.textSecondary, marginBottom: spacing.md }]}>Your Agent Referral QR</Text>
            <View style={[styles.qrWrapper, { backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.md }]}>
              <QRCode value={referralLink} size={160} color="#000000" backgroundColor="#FFFFFF" />
            </View>
            <Text style={[styles.agentCode, { color: colors.text, marginTop: spacing.md }]}>{agentCode}</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700' },
  sub: { fontSize: 14, marginTop: 6 },
  searchRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  searchBtn: { padding: 14, alignItems: 'center', justifyContent: 'center', minWidth: 80 },
  resultCard: {},
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  userName: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  userPhone: { fontSize: 14, marginTop: 4 },
  newLabel: { fontSize: 17, fontWeight: '700' },
  newSub: { fontSize: 14, marginTop: 6 },
  qrWrapper: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  linkText: { fontSize: 12, maxWidth: 260, textAlign: 'center' },
  copyBtn: { paddingHorizontal: 24, paddingVertical: 12 },
  defaultQR: {},
  defaultQRLabel: { fontSize: 14 },
  agentCode: { fontSize: 20, fontWeight: '700', letterSpacing: 2 },
});
`);

// ── app/(agent)/users/index.tsx ──────────────────────────────────────────────
write('app/(agent)/users/index.tsx',
`import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList, StyleSheet,
  RefreshControl, ActivityIndicator
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../../src/theme';
import { api } from '../../../src/lib/api';
import { UserCard } from '../../../src/components/UserCard';
import type { User } from '../../../src/store/agentSlice';

export default function UsersScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async (pg = 1, refresh = false) => {
    try {
      const res = await api.get<{ users: User[]; total: number; page: number; totalPages: number }>(
        \`/api/agent/users?page=\${pg}&limit=20\`
      );
      if (res.success && res.data) {
        const fetched = res.data.users;
        setUsers(prev => refresh || pg === 1 ? fetched : [...prev, ...fetched]);
        setHasMore(pg < res.data.totalPages);
        setPage(pg);
        setError(null);
      } else {
        setError(res.error || 'Failed to load users.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { setLoading(true); fetchUsers(1, true); }, [fetchUsers]));

  const onRefresh = () => { setRefreshing(true); fetchUsers(1, true); };
  const loadMore = () => { if (hasMore && !loading) fetchUsers(page + 1); };

  const filtered = users.filter(u =>
    search === '' ||
    \`\${u.firstName} \${u.lastName}\`.toLowerCase().includes(search.toLowerCase()) ||
    u.phone.includes(search)
  );

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.background, padding: spacing.lg, paddingBottom: spacing.sm }]}>
        <Text style={[styles.title, { color: colors.text }]}>My Users</Text>
        <Text style={[styles.count, { color: colors.textSecondary }]}>{users.length} total</Text>
      </View>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <TextInput
          style={[styles.search, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          placeholder="Search by name or phone..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>
      {error && (
        <View style={{ padding: spacing.lg }}>
          <Text style={{ color: colors.error }}>{error}</Text>
        </View>
      )}
      <FlatList
        data={filtered}
        keyExtractor={u => u.id}
        renderItem={({ item }) => <UserCard user={item} />}
        contentContainerStyle={{ padding: spacing.lg, paddingTop: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {search ? 'No users match your search.' : 'No users yet. Start onboarding customers!'}
            </Text>
          </View>
        }
        ListFooterComponent={hasMore ? <ActivityIndicator color={colors.primary} style={{ margin: 16 }} /> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: 24, fontWeight: '700' },
  count: { fontSize: 14 },
  search: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
  empty: { alignItems: 'center' },
  emptyText: { textAlign: 'center', fontSize: 14 },
});
`);

// ── app/(agent)/commissions/index.tsx ────────────────────────────────────────
write('app/(agent)/commissions/index.tsx',
`import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, ScrollView
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../../src/theme';
import { api } from '../../../src/lib/api';
import { CommissionItem } from '../../../src/components/CommissionItem';
import type { Commission } from '../../../src/store/agentSlice';

type Tab = 'ALL' | 'SIGNUP_BONUS' | 'TRANSACTION' | 'OVERRIDE';
const TABS: { key: Tab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'SIGNUP_BONUS', label: 'Signup' },
  { key: 'TRANSACTION', label: 'Transaction' },
  { key: 'OVERRIDE', label: 'Override' },
];

export default function CommissionsScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCommissions = useCallback(async (pg = 1, refresh = false) => {
    try {
      const res = await api.get<{ commissions: Commission[]; total: number; totalPages: number }>(
        \`/api/agent/commissions?page=\${pg}&limit=20\`
      );
      if (res.success && res.data) {
        const fetched = res.data.commissions;
        setCommissions(prev => refresh || pg === 1 ? fetched : [...prev, ...fetched]);
        setHasMore(pg < res.data.totalPages);
        setPage(pg);
        setError(null);
      } else {
        setError(res.error || 'Failed to load commissions.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { setLoading(true); fetchCommissions(1, true); }, [fetchCommissions]));
  const onRefresh = () => { setRefreshing(true); fetchCommissions(1, true); };
  const loadMore = () => { if (hasMore && !loading) fetchCommissions(page + 1); };

  const filtered = activeTab === 'ALL' ? commissions : commissions.filter(c => c.type === activeTab);
  const totalEarned = commissions.filter(c => c.status === 'PAID').reduce((sum, c) => sum + c.amount, 0);

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ padding: spacing.lg, paddingBottom: 0 }}>
        <Text style={[styles.title, { color: colors.text }]}>Commissions</Text>
        <View style={[styles.summaryBar, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginTop: spacing.md }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Earned</Text>
          <Text style={[styles.summaryValue, { color: colors.success }]}>\u20a6{totalEarned.toLocaleString()}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                {
                  backgroundColor: activeTab === tab.key ? colors.primary : colors.surface,
                  borderRadius: borderRadius.xl,
                  marginRight: spacing.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, { color: activeTab === tab.key ? (colors.primary === '#000000' ? '#FFFFFF' : '#000000') : colors.textSecondary }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {error && <View style={{ padding: spacing.lg }}><Text style={{ color: colors.error }}>{error}</Text></View>}

      <FlatList
        data={filtered}
        keyExtractor={c => c.id}
        renderItem={({ item }) => <CommissionItem commission={item} />}
        contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No commissions found.</Text>
          </View>
        }
        ListFooterComponent={hasMore ? <ActivityIndicator color={colors.primary} style={{ margin: 16 }} /> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700' },
  summaryBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 14 },
  summaryValue: { fontSize: 20, fontWeight: '700' },
  tab: {},
  tabText: { fontWeight: '600', fontSize: 13 },
  empty: { alignItems: 'center' },
  emptyText: { textAlign: 'center', fontSize: 14 },
});
`);

// ── app/(agent)/commissions/withdraw.tsx ─────────────────────────────────────
write('app/(agent)/commissions/withdraw.tsx',
`import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator, Modal
} from 'react-native';
import { router } from 'expo-router';
import { useSelector } from 'react-redux';
import { useTheme } from '../../../src/theme';
import { api } from '../../../src/lib/api';
import { RootState } from '../../../src/store';

const BANKS = [
  { code: '058', name: 'GTBank' },
  { code: '044', name: 'Access Bank' },
  { code: '011', name: 'First Bank' },
  { code: '033', name: 'UBA' },
  { code: '057', name: 'Zenith Bank' },
  { code: '070', name: 'Fidelity Bank' },
  { code: '232', name: 'Sterling Bank' },
  { code: '076', name: 'Polaris Bank' },
  { code: '082', name: 'Keystone Bank' },
  { code: '221', name: 'Stanbic IBTC' },
  { code: '214', name: 'FCMB' },
  { code: '032', name: 'Union Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '301', name: 'Jaiz Bank' },
  { code: '100', name: 'Opay' },
  { code: '999991', name: 'Palmpay' },
  { code: '50211', name: 'Kuda Bank' },
  { code: '566', name: 'VFD Bank' },
  { code: '50515', name: 'Moniepoint' },
];

export default function WithdrawScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const { wallet } = useSelector((s: RootState) => s.agent);
  const [form, setForm] = useState({ amount: '', bankCode: '', bankName: '', accountNumber: '', accountName: '' });
  const [loading, setLoading] = useState(false);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  function update(key: keyof typeof form) {
    return (val: string) => setForm(prev => ({ ...prev, [key]: val }));
  }

  function handleSubmitPress() {
    const amt = parseFloat(form.amount);
    if (!form.amount || isNaN(amt) || amt < 1000) {
      Alert.alert('Error', 'Minimum withdrawal is \u20a61,000.'); return;
    }
    if (amt > (wallet?.balance ?? 0)) {
      Alert.alert('Error', 'Amount exceeds wallet balance.'); return;
    }
    if (!form.bankCode || !form.accountNumber || !form.accountName) {
      Alert.alert('Error', 'Please fill in all bank details.'); return;
    }
    setShowConfirm(true);
  }

  async function handleConfirm() {
    setShowConfirm(false);
    setLoading(true);
    try {
      const res = await api.post('/api/agent/withdraw', {
        amount: parseFloat(form.amount),
        bankCode: form.bankCode,
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        accountName: form.accountName,
      });
      if (res.success) {
        Alert.alert('Success', "Withdrawal initiated! You'll receive your funds shortly.", [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        Alert.alert('Failed', res.error || res.message || 'Withdrawal failed.');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = [styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }];
  const labelStyle = [styles.label, { color: colors.text }];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: spacing.lg }}>
          <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>\u2190 Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Withdraw Funds</Text>

        <View style={[styles.balanceCard, { backgroundColor: colors.primary, borderRadius: borderRadius.xl, padding: spacing.xl, marginVertical: spacing.lg }]}>
          <Text style={{ color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280', fontSize: 13 }}>Available Balance</Text>
          <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontSize: 32, fontWeight: '800' }}>
            \u20a6{(wallet?.balance ?? 0).toLocaleString()}
          </Text>
          <Text style={{ color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280', fontSize: 12 }}>Min withdrawal: \u20a61,000</Text>
        </View>

        <Text style={labelStyle}>Amount (\u20a6)</Text>
        <TextInput style={inputStyle} placeholder="Enter amount" placeholderTextColor={colors.textSecondary} value={form.amount} onChangeText={update('amount')} keyboardType="numeric" />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Bank</Text>
        <TouchableOpacity style={[inputStyle, styles.pickerBtn]} onPress={() => setShowBankPicker(v => !v)}>
          <Text style={{ color: form.bankName ? colors.text : colors.textSecondary, fontSize: 16 }}>{form.bankName || 'Select bank'}</Text>
          <Text style={{ color: colors.textSecondary }}>\u25bc</Text>
        </TouchableOpacity>
        {showBankPicker && (
          <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ScrollView style={{ maxHeight: 200 }}>
              {BANKS.map(b => (
                <TouchableOpacity
                  key={b.code}
                  style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                  onPress={() => {
                    setForm(prev => ({ ...prev, bankCode: b.code, bankName: b.name }));
                    setShowBankPicker(false);
                  }}
                >
                  <Text style={[{ color: colors.text, fontSize: 15, fontWeight: form.bankCode === b.code ? '700' : '400' }]}>{b.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Account Number</Text>
        <TextInput style={inputStyle} placeholder="10-digit account number" placeholderTextColor={colors.textSecondary} value={form.accountNumber} onChangeText={update('accountNumber')} keyboardType="numeric" maxLength={10} />

        <Text style={[labelStyle, { marginTop: spacing.md }]}>Account Name</Text>
        <TextInput style={inputStyle} placeholder="Account holder name" placeholderTextColor={colors.textSecondary} value={form.accountName} onChangeText={update('accountName')} autoCapitalize="words" />

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, marginTop: spacing.xl, opacity: loading ? 0.7 : 1 }]}
          onPress={handleSubmitPress}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} /> : (
            <Text style={[styles.btnText, { color: colors.primary === '#000000' ? '#FFFFFF' : '#000000' }]}>Withdraw Funds</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showConfirm} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={[styles.modal, { backgroundColor: colors.card, borderRadius: borderRadius.xl }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Confirm Withdrawal</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              You are about to withdraw{'\\n'}
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 20 }}>\u20a6{parseFloat(form.amount || '0').toLocaleString()}</Text>
              {'\\n'}to {form.accountName} at {form.bankName}
            </Text>
            <Text style={[styles.modalAcc, { color: colors.text }]}>{form.accountNumber}</Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surface, borderRadius: borderRadius.md }]}
                onPress={() => setShowConfirm(false)}
              >
                <Text style={{ color: colors.text, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary, borderRadius: borderRadius.md }]}
                onPress={handleConfirm}
              >
                <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontWeight: '700' }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8 },
  balanceCard: {},
  label: { fontSize: 14, fontWeight: '500', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 16 },
  pickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdown: { borderWidth: 1, borderRadius: 8, marginTop: 4, overflow: 'hidden' },
  dropdownItem: { padding: 14, borderBottomWidth: 1 },
  btn: { padding: 16, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  modal: { width: '88%', padding: 28, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  modalBody: { textAlign: 'center', lineHeight: 26, fontSize: 14 },
  modalAcc: { fontSize: 18, fontWeight: '700', marginTop: 8 },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' },
  modalBtn: { flex: 1, padding: 14, alignItems: 'center' },
});
`);

// ── app/(agent)/wallet.tsx ───────────────────────────────────────────────────
write('app/(agent)/wallet.tsx',
`import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { setWallet } from '../../src/store/agentSlice';
import { RootState } from '../../src/store';

interface WithdrawalRecord {
  id: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
}

interface WalletData {
  wallet: import('../../src/store/agentSlice').Wallet;
  withdrawalHistory: WithdrawalRecord[];
}

export default function WalletScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const { wallet } = useSelector((s: RootState) => s.agent);
  const [history, setHistory] = useState<WithdrawalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWallet = useCallback(async () => {
    try {
      const res = await api.get<WalletData>('/api/agent/wallet');
      if (res.success && res.data) {
        dispatch(setWallet(res.data.wallet));
        setHistory(res.data.withdrawalHistory);
        setError(null);
      } else {
        setError(res.error || 'Failed to load wallet.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

  useFocusEffect(useCallback(() => { setLoading(true); fetchWallet(); }, [fetchWallet]));
  const onRefresh = () => { setRefreshing(true); fetchWallet(); };

  const statusColor = (s: string) => s === 'COMPLETED' ? colors.success : s === 'FAILED' ? colors.error : colors.warning;

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <Text style={[styles.title, { color: colors.text, marginBottom: spacing.lg }]}>Wallet</Text>

      <View style={[styles.balanceCard, { backgroundColor: colors.primary, borderRadius: borderRadius.xl, padding: spacing.xl, marginBottom: spacing.lg }]}>
        <Text style={{ color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280', fontSize: 13 }}>Available Balance</Text>
        <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontSize: 40, fontWeight: '800', marginVertical: 8 }}>
          \u20a6{(wallet?.balance ?? 0).toLocaleString()}
        </Text>
        <View style={styles.pendingRow}>
          <Text style={{ color: colors.primary === '#000000' ? '#9CA3AF' : '#6B7280', fontSize: 13 }}>
            Pending: \u20a6{(wallet?.pendingBalance ?? 0).toLocaleString()}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.withdrawBtn, { backgroundColor: colors.primary === '#000000' ? '#FFFFFF' : '#000000', borderRadius: borderRadius.md, marginTop: spacing.md }]}
          onPress={() => router.push('/(agent)/commissions/withdraw')}
        >
          <Text style={{ color: colors.primary === '#000000' ? '#000000' : '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Withdraw</Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={{ backgroundColor: colors.error + '15', borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.md }}>
          <Text style={{ color: colors.error }}>{error}</Text>
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.sm }]}>Withdrawal History</Text>
      {history.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.xl }]}>
          <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>No withdrawals yet.</Text>
        </View>
      ) : (
        history.map(w => (
          <View
            key={w.id}
            style={[styles.historyItem, { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm }]}
          >
            <View style={styles.histRow}>
              <View>
                <Text style={[styles.histBank, { color: colors.text }]}>{w.bankName}</Text>
                <Text style={[styles.histAcc, { color: colors.textSecondary }]}>{w.accountNumber}</Text>
                <Text style={[styles.histDate, { color: colors.textSecondary }]}>{new Date(w.createdAt).toLocaleDateString()}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.histAmt, { color: colors.text }]}>\u20a6{w.amount.toLocaleString()}</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(w.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: statusColor(w.status) }]}>{w.status}</Text>
                </View>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700' },
  balanceCard: {},
  pendingRow: {},
  withdrawBtn: { padding: 14, alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  empty: { alignItems: 'center' },
  historyItem: {},
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  histBank: { fontSize: 15, fontWeight: '600' },
  histAcc: { fontSize: 13, marginTop: 2 },
  histDate: { fontSize: 12, marginTop: 2 },
  histAmt: { fontSize: 17, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginTop: 4 },
  statusText: { fontSize: 11, fontWeight: '600' },
});
`);

// ── app/(agent)/profile.tsx ──────────────────────────────────────────────────
write('app/(agent)/profile.tsx',
`import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSelector, useDispatch } from 'react-redux';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../src/theme';
import { api } from '../../src/lib/api';
import { storage } from '../../src/lib/storage';
import { logout, setProfile } from '../../src/store/agentSlice';
import { RootState } from '../../src/store';
import { AgentQRCode } from '../../src/components/AgentQRCode';
import { CommissionTierBadge } from '../../src/components/CommissionTierBadge';

const BIZ_TYPES = ['Individual', 'Cybercafe', 'POS Operator', 'Campus Rep', 'Market Trader', 'Online Reseller'];
const TIER_THRESHOLDS = { BRONZE: 0, SILVER: 50, GOLD: 200 };

export default function ProfileScreen() {
  const { colors, spacing, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const { user, profile } = useSelector((s: RootState) => s.agent);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ address: '', bizType: 'Individual' });
  const [showBizPicker, setShowBizPicker] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get<{ profile: import('../../src/store/agentSlice').AgentProfile }>('/api/agent/profile');
      if (res.success && res.data) {
        dispatch(setProfile(res.data.profile));
        setForm({ address: res.data.profile.address, bizType: res.data.profile.businessType });
      }
    } catch {}
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

  useFocusEffect(useCallback(() => { setLoading(true); fetchProfile(); }, [fetchProfile]));
  const onRefresh = () => { setRefreshing(true); fetchProfile(); };

  async function handleSave() {
    setSaving(true);
    try {
      const res = await api.put('/api/agent/profile', { address: form.address, businessType: form.bizType });
      if (res.success) {
        Alert.alert('Saved', 'Profile updated successfully.');
        setEditing(false);
        fetchProfile();
      } else {
        Alert.alert('Error', res.error || 'Could not update profile.');
      }
    } catch {
      Alert.alert('Error', 'Network error.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await storage.clear();
          dispatch(logout());
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  async function copyAgentCode() {
    if (profile?.agentCode) {
      await Clipboard.setStringAsync(profile.agentCode);
      Alert.alert('Copied!', 'Agent code copied to clipboard.');
    }
  }

  const tierProgress = () => {
    if (!profile) return 0;
    const signups = profile.totalSignups ?? 0;
    if (profile.tier === 'GOLD') return 1;
    const nextThreshold = profile.tier === 'BRONZE' ? TIER_THRESHOLDS.SILVER : TIER_THRESHOLDS.GOLD;
    const currThreshold = profile.tier === 'BRONZE' ? TIER_THRESHOLDS.BRONZE : TIER_THRESHOLDS.SILVER;
    return Math.min((signups - currThreshold) / (nextThreshold - currThreshold), 1);
  };

  const nextTierLabel = profile?.tier === 'GOLD' ? 'Max Tier' : profile?.tier === 'SILVER' ? 'Gold' : 'Silver';

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <Text style={[styles.title, { color: colors.text, marginBottom: spacing.lg }]}>Profile</Text>

      <View style={[styles.userCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg, marginBottom: spacing.lg }]}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontSize: 28, fontWeight: '800' }}>
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </Text>
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>{user?.firstName} {user?.lastName}</Text>
        <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
        <Text style={[styles.userPhone, { color: colors.textSecondary }]}>{user?.phone}</Text>
      </View>

      {profile && (
        <TouchableOpacity
          style={[styles.codeRow, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.lg }]}
          onPress={copyAgentCode}
        >
          <View>
            <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>Agent Code</Text>
            <Text style={[styles.codeValue, { color: colors.text }]}>{profile.agentCode}</Text>
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 20 }}>\u{1F4CB}</Text>
        </TouchableOpacity>
      )}

      {profile && (
        <View style={[styles.tierCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg, marginBottom: spacing.lg }]}>
          <CommissionTierBadge tier={profile.tier} />
          <View style={[styles.progressBg, { backgroundColor: colors.border, borderRadius: 4, marginTop: spacing.md }]}>
            <View style={[styles.progressFill, { backgroundColor: colors.success, width: (tierProgress() * 100) + '%', borderRadius: 4 }]} />
          </View>
          <Text style={[styles.tierHint, { color: colors.textSecondary }]}>
            {profile.tier !== 'GOLD'
              ? (profile.totalSignups ?? 0) + ' signups towards ' + nextTierLabel
              : 'You have reached Gold tier! \u{1F3C6}'}
          </Text>
        </View>
      )}

      {profile && (
        <View style={{ marginBottom: spacing.lg }}>
          <AgentQRCode agentCode={profile.agentCode} />
        </View>
      )}

      <View style={[styles.editCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.lg, marginBottom: spacing.lg }]}>
        <View style={styles.editHeader}>
          <Text style={[styles.editTitle, { color: colors.text }]}>Profile Details</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)}>
              <Text style={{ color: colors.primary, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: spacing.md }]}>Business Type</Text>
        {editing ? (
          <>
            <TouchableOpacity
              style={[styles.picker, { borderColor: colors.border, backgroundColor: colors.background }]}
              onPress={() => setShowBizPicker(v => !v)}
            >
              <Text style={{ color: colors.text, fontSize: 16 }}>{form.bizType}</Text>
              <Text style={{ color: colors.textSecondary }}>\u25bc</Text>
            </TouchableOpacity>
            {showBizPicker && (
              <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {BIZ_TYPES.map(t => (
                  <TouchableOpacity key={t} style={[styles.dropItem, { borderBottomColor: colors.border }]}
                    onPress={() => { setForm(p => ({ ...p, bizType: t })); setShowBizPicker(false); }}>
                    <Text style={{ color: colors.text, fontWeight: form.bizType === t ? '700' : '400', fontSize: 15 }}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        ) : (
          <Text style={[styles.fieldValue, { color: colors.text }]}>{profile?.businessType ?? '\u2014'}</Text>
        )}

        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: spacing.sm }]}>Address</Text>
        {editing ? (
          <TextInput
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
            value={form.address}
            onChangeText={a => setForm(p => ({ ...p, address: a }))}
            placeholder="Business address"
            placeholderTextColor={colors.textSecondary}
            multiline
          />
        ) : (
          <Text style={[styles.fieldValue, { color: colors.text }]}>{profile?.address ?? '\u2014'}</Text>
        )}

        {editing && (
          <View style={styles.editBtns}>
            <TouchableOpacity
              style={[styles.editBtn, { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border }]}
              onPress={() => setEditing(false)}
            >
              <Text style={{ color: colors.text, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.editBtn, { backgroundColor: colors.primary, borderRadius: borderRadius.md, opacity: saving ? 0.7 : 1 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? <ActivityIndicator color={colors.primary === '#000000' ? '#FFFFFF' : '#000000'} /> : (
                <Text style={{ color: colors.primary === '#000000' ? '#FFFFFF' : '#000000', fontWeight: '700' }}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: colors.error, borderRadius: borderRadius.lg }]}
        onPress={handleLogout}
      >
        <Text style={{ color: colors.error, fontWeight: '700', fontSize: 16 }}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700' },
  userCard: { alignItems: 'center' },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  userName: { fontSize: 20, fontWeight: '700' },
  userEmail: { fontSize: 14, marginTop: 4 },
  userPhone: { fontSize: 14, marginTop: 2 },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codeLabel: { fontSize: 12 },
  codeValue: { fontSize: 22, fontWeight: '800', letterSpacing: 2 },
  tierCard: {},
  progressBg: { height: 8 },
  progressFill: { height: 8 },
  tierHint: { fontSize: 12, marginTop: 8 },
  editCard: {},
  editHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editTitle: { fontSize: 16, fontWeight: '600' },
  fieldLabel: { fontSize: 12, marginBottom: 4 },
  fieldValue: { fontSize: 15, fontWeight: '500' },
  picker: { borderWidth: 1, borderRadius: 8, padding: 12, flexDirection: 'row', justifyContent: 'space-between' },
  dropdown: { borderWidth: 1, borderRadius: 8, marginTop: 4, overflow: 'hidden' },
  dropItem: { padding: 12, borderBottomWidth: 1 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
  editBtns: { flexDirection: 'row', gap: 12, marginTop: 16 },
  editBtn: { flex: 1, padding: 12, alignItems: 'center' },
  logoutBtn: { borderWidth: 2, padding: 16, alignItems: 'center', marginBottom: 40 },
});
`);

// ── assets/README.txt ────────────────────────────────────────────────────────
write('assets/README.txt',
'Assets placeholder - replace with actual image files before building.');

console.log('\n\u2705 All files created successfully!');
console.log('\nNext step: run "npm install" in this directory.');
