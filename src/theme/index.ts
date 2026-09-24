export const Colors = {
  // Nillar Brand & Accent (Aligned with NillarPay black branding)
  primary: '#000000', // Pure black premium primary
  primaryFg: '#FFFFFF',
  accent: '#1F2937', // Sleek slate accent
  accentLight: 'rgba(0, 0, 0, 0.05)',
  
  // Status Colors (WCAG AA Compliant)
  success: '#10B981', // Emerald success
  successLight: 'rgba(16, 185, 129, 0.08)',
  warning: '#F59E0B', // Amber warning
  warningLight: 'rgba(245, 158, 11, 0.08)',
  error: '#EF4444', // Red error
  errorLight: 'rgba(239, 68, 68, 0.08)',
  info: '#4B5563', // Muted info gray matching the-app
  infoLight: 'rgba(75, 85, 99, 0.08)',

  // Light Mode Colors
  background: '#FFFFFF', // High-contrast pure white
  surface: '#F8F9FA',
  surfaceAlt: '#F3F4F6',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  text: '#1A1A1A', // Zinc-900
  textSecondary: '#6B7280', // Zinc-500
  textMuted: '#9CA3AF', // Zinc-400
  card: '#FFFFFF',

  // Dark Mode Colors
  dark: {
    background: '#0A0A0A',
    surface: '#1A1A1A',
    surfaceAlt: '#27272A',
    card: '#171717',
    border: '#374151',
    text: '#FFFFFF',
    textSecondary: '#D1D5DB',
    textMuted: '#9CA3AF',
  },

  // Agent Tier Colors
  bronze: '#B45309',
  silver: '#475569',
  gold: '#D97706',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 16,
  xxl: 24,
  full: 9999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  display: 32,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  extraBold: '800' as const,
};

export const Shadow = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
};


