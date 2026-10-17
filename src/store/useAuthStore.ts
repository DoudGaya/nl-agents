





























































































































































































































import { create } from 'zustand';
import { api, revokeCurrentDeviceSession } from '../lib/api';
import { storage } from '../lib/storage';

export interface AgentProfile {
  id: string;
  agentCode: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
  tier: 'BRONZE' | 'SILVER' | 'GOLD';
  agentType: 'AGENT' | 'SUPER_AGENT';
  bizType: string;
  totalEarnings: number;
  monthlyVolume: number;
  totalUsers: number;
  kycStatus: 'NOT_STARTED' | 'CONSENT_REQUIRED' | 'IN_PROGRESS' | 'VERIFIED' | 'REVIEW_REQUIRED' | 'REJECTED' | 'EXPIRED' | 'ERROR';
  kycVerifiedAt?: string | null;
  kycExpiresAt?: string | null;
  ninLastFour?: string | null;
  bvnLastFour?: string | null;
  rejectionReason?: string | null;
  suspendedReason?: string | null;
  capabilities: {
    salesOnboarding: boolean;
    referralSharing: boolean;
    commissions: boolean;
    networkManagement: boolean;
    commissionPayouts: boolean;
    financialServices: boolean;
    assistedTransactions: boolean;
    cashIn: boolean;
    cashOut: boolean;
  };
  wallet?: { balance: number; pendingBalance: number };
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  agentProfile?: AgentProfile;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isHydrated: boolean;
  isAuthenticated: boolean;
 
  hydrate: () => Promise<void>;
  login: (email: string, password: string, totpCode?: string) => Promise<{ requiresTwoFactor?: boolean; success?: boolean }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (user: AuthUser) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isHydrated: false,
  isAuthenticated: false,
 
  hydrate: async () => {
    try {
      const [token, user] = await Promise.all([storage.getToken(), storage.getUser<AuthUser>()]);
      set({ token, user, isHydrated: true, isAuthenticated: !!(token && user) });
    } catch {
      set({ isHydrated: true, isAuthenticated: false });
    }
  },
 
  login: async (email: string, password: string, totpCode?: string) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{
        success?: boolean;
        requiresTwoFactor?: boolean;
        token?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: AuthUser;
        message?: string;
        error?: string;
      }>('/api/auth/login', {
        identifier: email,
        password,
        ...(totpCode ? { totpCode } : {}),
      });

      if (res.requiresTwoFactor) {
        set({ isLoading: false });
        return { requiresTwoFactor: true };
      }

      const token = res.accessToken || res.token;
      const user = res.user;

      if (!token || !user) {
        throw new Error(res.message || res.error || 'Login failed. Please check your credentials.');
      }

      await Promise.all([
        storage.setTokens(token, res.refreshToken),
        storage.setUser(user),
      ]);
      set({ token, user, isLoading: false, isAuthenticated: true });
      // Load agent profile in background — doesn't block the login redirect
      get().refreshProfile().catch(() => {});
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },
 
  logout: async () => {
    await revokeCurrentDeviceSession();
    await storage.clear();
    set({ user: null, token: null, isAuthenticated: false });
  },
 
  refreshProfile: async () => {
    try {
      const userRes = await api.get<{ success: boolean; data: { id: string; firstName: string; lastName: string; email: string; phone: string | null; role: string } }>('/api/user');
      const profile = userRes.data;
      let agentProfile: AgentProfile | undefined;
      try {
        const agentRes = await api.get<{ success: boolean; data: Omit<AgentProfile, 'wallet'> & { wallet?: { balance: number; pendingBalance: number } } }>('/api/agent/profile');
        const ap = agentRes.data;
        agentProfile = {
          id: ap.id,
          agentCode: ap.agentCode,
          status: ap.status,
          tier: ap.tier,
          agentType: ap.agentType,
          bizType: ap.bizType,
          totalEarnings: ap.totalEarnings,
          monthlyVolume: ap.monthlyVolume,
          totalUsers: ap.totalUsers,
          kycStatus: ap.kycStatus,
          kycVerifiedAt: ap.kycVerifiedAt,
          kycExpiresAt: ap.kycExpiresAt,
          ninLastFour: ap.ninLastFour,
          bvnLastFour: ap.bvnLastFour,
          rejectionReason: ap.rejectionReason,
          suspendedReason: ap.suspendedReason,
          capabilities: ap.capabilities,
          wallet: ap.wallet,
        };
      } catch {
        // not yet an agent
      }
      const user: AuthUser = {
        id: profile.id,
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        email: profile.email,
        phone: profile.phone,
        agentProfile,
      };
      await storage.setUser(user);
      set({ user });
    } catch {}
  },

  setUser: (user: AuthUser) => set({ user }),
}));
