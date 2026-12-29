import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from './src/api';
import { dateKey, draftFromEvent, emptyDraft, filterEvents, queryRange } from './src/calendar-utils';
import { LoginScreen } from './src/screens/LoginScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { EventEditorScreen } from './src/screens/EventEditorScreen';
import { JournalScreen } from './src/screens/JournalScreen';
import { BookingScreen } from './src/screens/BookingScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { useThemeColors } from './src/theme';
import type { AppTab, CalendarEvent, CalendarView, Category, EventDraft, GratitudeEntry, Settings } from './src/types';

function CalendarApp() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AppTab>('calendar');
  const [editingOpen, setEditingOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [view, setView] = useState<CalendarView>('month');
  const [cursor, setCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()));
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>(['personal', 'work', 'interview']);
  const [draft, setDraft] = useState<EventDraft>(emptyDraft());

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const status = await api.adminStatus();
      setConfigured(status.configured);
      if (!status.authenticated) {
        setAuthenticated(false);
        return;
      }
      const range = queryRange(view, cursor);
      const [policy, records, journal] = await Promise.all([api.settings(), api.events(range), api.gratitudeEntries()]);
      setAuthenticated(true);
      setSettings(policy);
      setEvents(records);
      setEntries(journal ?? []);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load the calendar.';
      if (/unauthorized|login|forbidden|admin access/i.test(message)) setAuthenticated(false);
      else {
        setAuthenticated(current => (current === null ? false : current));
        if (!quiet) Alert.alert('Sync error', message);
      }
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [cursor, view]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = setInterval(() => {
      void load(true);
    }, 30_000);
    return () => clearInterval(timer);
  }, [authenticated, load]);

  const visibleEvents = useMemo(() => filterEvents(events, categories, search), [events, categories, search]);

  if (authenticated === null) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top', 'right', 'bottom', 'left']}>
        <ActivityIndicator color={colors.accent} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }
  if (!authenticated) return <LoginScreen configured={configured} onLoggedIn={() => load()} />;

  const openNew = () => {
    setEditing(null);
    setDraft(emptyDraft(selectedDate));
    setEditingOpen(true);
  };
  const openEdit = (event: CalendarEvent) => {
    setEditing(event);
    setDraft(draftFromEvent(event));
    setEditingOpen(true);
  };
  const logout = async () => {
    await api.logout();
    setAuthenticated(false);
    setEditingOpen(false);
  };

  const title = editingOpen ? (editing ? (editing.source === 'visitor' ? 'Meeting details' : 'Edit activity') : 'New activity') : tab === 'calendar' ? 'My calendar' : tab === 'journal' ? 'Gratitude journal' : tab === 'booking' ? 'Booking preferences' : 'Calendar settings';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top', 'right', 'left']}>
      <StatusBar style={colors.statusBar} />
      <View style={[styles.header, { borderBottomColor: colors.line, backgroundColor: colors.header }]}>
        <View>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>PRIVATE WORKSPACE</Text>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
        </View>
        <Pressable onPress={logout}>
          <Text style={[styles.logout, { color: colors.muted }]}>Sign out</Text>
        </Pressable>
      </View>
      {editingOpen ? (
        <EventEditorScreen
          draft={draft}
          setDraft={setDraft}
          editing={editing}
          loading={loading}
          setLoading={setLoading}
          onCancel={() => setEditingOpen(false)}
          onSaved={async () => {
            setEditingOpen(false);
            await load();
          }}
        />
      ) : null}
      {!editingOpen && tab === 'calendar' ? (
        <CalendarScreen
          events={visibleEvents}
          settings={settings}
          view={view}
          cursor={cursor}
          selectedDate={selectedDate}
          search={search}
          categories={categories}
          loading={loading}
          onView={setView}
          onCursor={setCursor}
          onSelectDate={value => {
            setSelectedDate(value);
            const next = new Date(`${value}T12:00:00`);
            if (!Number.isNaN(next.getTime())) setCursor(next);
          }}
          onSearch={setSearch}
          onToggleCategory={category => setCategories(current => (current.includes(category) ? current.filter(item => item !== category) : [...current, category]))}
          onOpenEvent={openEdit}
          onAdd={openNew}
          onRefresh={() => load()}
        />
      ) : null}
      {!editingOpen && tab === 'journal' ? <JournalScreen entries={entries} loading={loading} onReload={() => load()} /> : null}
      {!editingOpen && tab === 'booking' ? <BookingScreen settings={settings} setSettings={setSettings} loading={loading} setLoading={setLoading} /> : null}
      {!editingOpen && tab === 'settings' ? <SettingsScreen onLogout={logout} /> : null}
      {!editingOpen ? (
        <View style={[styles.tabs, { bottom: insets.bottom, backgroundColor: colors.tabBar, borderTopColor: colors.line }]}>
          <Tab label="Calendar" active={tab === 'calendar'} onPress={() => setTab('calendar')} />
          <Tab label="Journal" active={tab === 'journal'} onPress={() => setTab('journal')} />
          <Tab label="Booking" active={tab === 'booking'} onPress={() => setTab('booking')} />
          <Tab label="More" active={tab === 'settings'} onPress={() => setTab('settings')} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <CalendarApp />
    </SafeAreaProvider>
  );
}

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && { backgroundColor: colors.accentSoft }]}>
      <Text style={[styles.tabText, { color: active ? colors.accent : colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 13, borderBottomWidth: 1 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  headerTitle: { fontSize: 25, fontWeight: '800', marginTop: 3 },
  logout: { fontWeight: '700', paddingBottom: 4 },
  tabs: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', borderTopWidth: 1, paddingBottom: 8, paddingTop: 8, paddingHorizontal: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  tabText: { fontWeight: '700', fontSize: 12 },
});
