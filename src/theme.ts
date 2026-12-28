import { useColorScheme } from 'react-native';
import type { Category } from './types';

/** Tokens pulled from rayhan-portfolio calendar.css, index.css, and PersonalCalendar. */
export const site = {
  red50: '#fef2f2',
  red100: '#fee2e2',
  red200: '#fecaca',
  red300: '#fca5a5',
  red400: '#f87171',
  red500: '#ef4444',
  red600: '#dc2626',
  red700: '#b91c1c',
  red900: '#7f1d1d',
  red950: '#450a0a',
  rose50: '#fff1f2',
  rose100: '#ffe4e6',
  rose200: '#fecdd3',
  rose500: '#f43f5e',
  rose600: '#e11d48',
  rose700: '#be123c',
  rose950: '#4c0519',
  amber: '#d97706',
  workspaceBg: '#f7f7f8',
  sidebar: '#140e14',
  publicBg: '#1a0f12',
  publicPanel: '#2a1518',
  scheduleBg: '#09090f',
  scheduleCard: '#121217',
  slate800: '#1e293b',
  slate500: '#64748b',
  slate400: '#94a3b8',
  slate200: '#e2e8f0',
  white: '#ffffff',
};

export const categoryColors: Record<Category, string> = {
  personal: '#d97706',
  work: '#dc2626',
  interview: '#e11d48',
};

export type ThemeColors = {
  bg: string;
  panel: string;
  panel2: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  danger: string;
  dangerSoft: string;
  success: string;
  header: string;
  tabBar: string;
  input: string;
  overlay: string;
  journalBg: string;
  journalBorder: string;
  journalText: string;
  statusBar: 'light' | 'dark';
};

export const lightColors: ThemeColors = {
  bg: site.workspaceBg,
  panel: site.white,
  panel2: '#fff7f7',
  text: site.slate800,
  muted: site.slate500,
  line: site.slate200,
  accent: site.red600,
  accentSoft: site.red50,
  accentText: site.white,
  danger: site.red600,
  dangerSoft: '#fef2f2',
  success: '#047857',
  header: site.white,
  tabBar: site.white,
  input: site.white,
  overlay: 'rgba(20, 14, 20, 0.45)',
  journalBg: '#fff1f2',
  journalBorder: site.rose100,
  journalText: site.rose950,
  statusBar: 'dark',
};

export const darkColors: ThemeColors = {
  bg: site.publicBg,
  panel: site.publicPanel,
  panel2: '#3a1c20',
  text: site.red100,
  muted: site.slate400,
  line: 'rgba(148, 163, 184, 0.16)',
  accent: site.red500,
  accentSoft: 'rgba(239, 68, 68, 0.16)',
  accentText: site.white,
  danger: site.red400,
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  success: '#6ee7b7',
  header: site.sidebar,
  tabBar: site.sidebar,
  input: '#140e14',
  overlay: 'rgba(9, 9, 15, 0.62)',
  journalBg: '#2a1518',
  journalBorder: 'rgba(251, 113, 133, 0.28)',
  journalText: site.red100,
  statusBar: 'light',
};

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'light' ? lightColors : darkColors;
}
