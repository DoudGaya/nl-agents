import { useAuthStore } from '../store/useAuthStore';

export function useAgentAuth() {
  const { user, token, isLoading, isHydrated, login, logout, refreshProfile } = useAuthStore();
  const isAuthenticated = !!token && !!user;
  const agentProfile = user?.agentProfile;
  const isApproved = agentProfile?.status === 'APPROVED';

  return { user, token, isLoading, isHydrated, isAuthenticated, agentProfile, isApproved, login, logout, refreshProfile };
}
