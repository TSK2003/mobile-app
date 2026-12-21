export interface ThemeColors {
  primary: string;
  primaryPressed: string;
  primaryMuted: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSecondary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  outgoingBubble: string;
  outgoingText: string;
  outgoingMeta: string;
  incomingBubble: string;
  incomingText: string;
  incomingMeta: string;
  success: string;
  warning: string;
  warningBackground: string;
  danger: string;
  dangerBackground: string;
  badge: string;
  badgeText: string;
  online: string;
  readTick: string;
  sentTick: string;
  overlay: string;
  skeletonBase: string;
  skeletonHighlight: string;
  inputBackground: string;
  headerBackground: string;
  tabBarBackground: string;
  statusBarStyle: 'dark-content' | 'light-content';
}

export const lightColors: ThemeColors = {
  primary: '#2563EB',
  primaryPressed: '#1D4ED8',
  primaryMuted: '#DBEAFE',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  surfaceSecondary: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  outgoingBubble: '#2563EB',
  outgoingText: '#FFFFFF',
  outgoingMeta: '#BFDBFE',
  incomingBubble: '#F1F5F9',
  incomingText: '#0F172A',
  incomingMeta: '#64748B',
  success: '#16A34A',
  warning: '#B45309',
  warningBackground: '#FEF3C7',
  danger: '#DC2626',
  dangerBackground: '#FEE2E2',
  badge: '#2563EB',
  badgeText: '#FFFFFF',
  online: '#22C55E',
  readTick: '#93C5FD',
  sentTick: '#BFDBFE',
  overlay: 'rgba(15, 23, 42, 0.45)',
  skeletonBase: '#E2E8F0',
  skeletonHighlight: '#F1F5F9',
  inputBackground: '#F8FAFC',
  headerBackground: '#FFFFFF',
  tabBarBackground: '#FFFFFF',
  statusBarStyle: 'dark-content',
};

export const darkColors: ThemeColors = {
  primary: '#3B82F6',
  primaryPressed: '#2563EB',
  primaryMuted: '#1E3A5F',
  background: '#0B1120',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  surfaceSecondary: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  border: '#1E293B',
  borderSubtle: '#172033',
  outgoingBubble: '#2563EB',
  outgoingText: '#FFFFFF',
  outgoingMeta: '#BFDBFE',
  incomingBubble: '#1E293B',
  incomingText: '#F1F5F9',
  incomingMeta: '#94A3B8',
  success: '#22C55E',
  warning: '#F59E0B',
  warningBackground: '#422006',
  danger: '#EF4444',
  dangerBackground: '#450A0A',
  badge: '#3B82F6',
  badgeText: '#FFFFFF',
  online: '#22C55E',
  readTick: '#60A5FA',
  sentTick: '#CBD5E1',
  overlay: 'rgba(0, 0, 0, 0.65)',
  skeletonBase: '#1E293B',
  skeletonHighlight: '#334155',
  inputBackground: '#1E293B',
  headerBackground: '#0F172A',
  tabBarBackground: '#0F172A',
  statusBarStyle: 'light-content',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  bubble: 18,
  full: 9999,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  captionStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const },
} as const;
