import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { normalizeEvent } from './calendar-utils';
import type { AdminStatus, CalendarEvent, GratitudeEntry, Settings } from './types';

export const API_BASE = 'https://www.rayhan354.dev';
const COOKIE_KEY = 'rayhan-calendar-admin-cookie';

async function storageGet() {
  if (Platform.OS === 'web') {
    try {
      return globalThis.localStorage?.getItem(COOKIE_KEY) ?? null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(COOKIE_KEY);
}

async function storageSet(value: string) {
  if (Platform.OS === 'web') {
    try {
      globalThis.localStorage?.setItem(COOKIE_KEY, value);
    } catch {
      /* ignore quota / private mode */
    }
    return;
  }
  await SecureStore.setItemAsync(COOKIE_KEY, value);
}

async function storageDelete() {
  if (Platform.OS === 'web') {
    try {
      globalThis.localStorage?.removeItem(COOKIE_KEY);
    } catch {
      /* ignore */
    }
    return;
  }
  await SecureStore.deleteItemAsync(COOKIE_KEY);
}

function readSetCookie(response: Response) {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headers.getSetCookie === 'function') {
    const cookies = headers.getSetCookie();
    if (cookies.length) return cookies;
  }
  const raw = response.headers.get('set-cookie') ?? response.headers.get('Set-Cookie');
  return raw ? [raw] : [];
}

async function persistCookies(response: Response) {
  for (const raw of readSetCookie(response)) {
    const cookie = raw.split(';')[0]?.trim();
    if (!cookie) continue;
    if (/max-age=0/i.test(raw) || cookie.endsWith('=')) {
      await storageDelete();
      continue;
    }
    await storageSet(cookie);
  }
}

export async function trpc<T>(path: string, input?: unknown, method: 'GET' | 'POST' = 'GET'): Promise<T> {
  const encoded = encodeURIComponent(JSON.stringify({ 0: { json: input ?? null } }));
  const url = `${API_BASE}/api/trpc/${path}?batch=1&input=${encoded}`;
  const cookie = await storageGet();
  const response = await fetch(url, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(method === 'POST' ? { body: JSON.stringify({ 0: { json: input ?? null } }) } : {}),
  });
  await persistCookies(response);
  const payload = await response.json();
  const item = payload?.[0];
  if (!response.ok || item?.error) {
    throw new Error(item?.error?.json?.message || item?.error?.message || `Request failed (${response.status})`);
  }
  return item?.result?.data?.json as T;
}

export const api = {
  adminStatus: () => trpc<AdminStatus>('schedule.adminStatus'),
  login: (password: string) => trpc<{ success: true }>('schedule.adminLogin', { password }, 'POST'),
  logout: async () => {
    try {
      await trpc<{ success: true }>('schedule.adminLogout', undefined, 'POST');
    } finally {
      await storageDelete();
    }
  },
  settings: () => trpc<Settings>('calendar.settings'),
  events: async (range: { startsAt: number; endsAt: number }) => {
    const records = await trpc<Array<Partial<CalendarEvent> & { id: number; startsAt: number; endsAt: number }>>('calendar.events', range);
    return (records ?? []).map(normalizeEvent);
  },
  createEvent: (input: unknown) => trpc<{ id: number }>('calendar.create', input, 'POST'),
  updateEvent: (input: unknown) => trpc<{ id: number }>('calendar.update', input, 'POST'),
  removeEvent: (id: number, legacy = false) => trpc<{ success: true }>('calendar.remove', { id, legacy }, 'POST'),
  saveSettings: (settings: Omit<Settings, 'id'>) => trpc<{ success: true }>('calendar.saveSettings', settings, 'POST'),
  gratitudeEntries: () => trpc<GratitudeEntry[]>('gratitude.entries'),
  saveGratitude: (input: { id?: number; entryDate: string; gratitude: string; reflection: string | null }) =>
    trpc<{ id: number }>('gratitude.save', input, 'POST'),
  removeGratitude: (id: number) => trpc<{ success: true }>('gratitude.remove', { id }, 'POST'),
  available: (date: string, duration: 30 | 45 | 60) =>
    trpc<Array<{ startsAt: number; endsAt: number }>>('calendar.available', { date, duration }),
};
