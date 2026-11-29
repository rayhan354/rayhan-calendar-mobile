import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

type Category = 'personal' | 'work' | 'interview';
type CalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: number;
  endsAt: number;
  allDay: boolean;
  blocksTime: boolean;
  category: Category;
};
type Settings = {
  enabled: boolean;
  timeZone: string;
  weekdays: number[];
  startMinute: number;
  endMinute: number;
  leadMinutes: number;
  horizonDays: number;
  bufferMinutes: number;
};
type Draft = {
  title: string;
  description: string;
  location: string;
  date: string;
  start: string;
  end: string;
  allDay: boolean;
  blocksTime: boolean;
  category: Category;
};

const API_BASE = 'https://www.rayhan354.dev';
const COOKIE_KEY = 'rayhan-calendar-admin-cookie';
const colors = { bg: '#07111f', panel: '#0d1b2e', panel2: '#11243a', text: '#eef6ff', muted: '#92a7bd', line: '#223a54', accent: '#62d5ff', amber: '#f59e0b', red: '#ef4444', blue: '#5b8def', green: '#45d483' };
const categoryColor: Record<Category, string> = { personal: colors.amber, work: colors.red, interview: colors.blue };

async function getCookie() {
  return SecureStore.getItemAsync(COOKIE_KEY);
}

async function setCookieFromResponse(response: Response) {
  const raw = response.headers.get('set-cookie');
  if (!raw) return;
  const cookie = raw.split(';')[0];
  if (cookie) await SecureStore.setItemAsync(COOKIE_KEY, cookie);
}

async function trpc(path: string, input?: unknown, method: 'GET' | 'POST' = 'GET') {
  const encoded = encodeURIComponent(JSON.stringify({ 0: { json: input ?? null } }));
  const url = `${API_BASE}/api/trpc/${path}?batch=1&input=${encoded}`;
  const cookie = await getCookie();
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(method === 'POST' ? { body: JSON.stringify({ 0: { json: input ?? null } }) } : {}),
  });
  await setCookieFromResponse(response);
  const payload = await response.json();
  const item = payload?.[0];
  if (!response.ok || item?.error) {
    throw new Error(item?.error?.json?.message || item?.error?.message || `Request failed (${response.status})`);
  }
  return item?.result?.data?.json;
}

const pad = (value: number) => String(value).padStart(2, '0');
const isoDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const minutesToTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
const formatDate = (timestamp: number) => new Date(timestamp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const formatTime = (timestamp: number) => new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const dateTimeToMs = (date: string, time: string) => new Date(`${date}T${time || '00:00'}:00`).getTime();

function Button({ label, onPress, secondary = false, danger = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; danger?: boolean; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, secondary && styles.secondaryButton, danger && styles.dangerButton, disabled && styles.disabled, pressed && styles.pressed]}><Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{label}</Text></Pressable>;
}

function Field({ label, value, onChangeText, placeholder, keyboardType = 'default', secureTextEntry = false }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; keyboardType?: 'default' | 'numeric'; secureTextEntry?: boolean }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={keyboardType} secureTextEntry={secureTextEntry} autoCapitalize={secureTextEntry ? 'none' : 'sentences'} autoCorrect={!secureTextEntry} style={styles.input} /></View>;
}

function Login({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!password) return;
    setLoading(true);
    try {
      await trpc('schedule.adminLogin', { password }, 'POST');
      setPassword('');
      onLoggedIn();
    } catch (error) {
      Alert.alert('Login failed', error instanceof Error ? error.message : 'Please try again.');
    } finally { setLoading(false); }
  };
  return <SafeAreaView style={styles.safe} edges={["top", "right", "bottom", "left"]}><StatusBar style="light" /><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0} style={styles.keyboardScreen}><ScrollView contentContainerStyle={styles.loginWrap} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets><Image source={require('./assets/icon.png')} style={styles.logoImage} resizeMode="contain" /><Text style={styles.title}>Rayhan Calendar</Text><Text style={styles.subtitle}>Your personal schedule, synced with rayhan354.dev.</Text><View style={styles.card}><Text style={styles.cardTitle}>Owner access</Text><Text style={styles.cardCopy}>Sign in to manage your activities and the availability that visitors can book.</Text><Field label="Calendar password" value={password} onChangeText={setPassword} placeholder="Enter password" secureTextEntry /><Button label={loading ? 'Signing in…' : 'Open calendar'} onPress={submit} disabled={loading} /><Text style={styles.securityNote}>Your password is sent only to the existing calendar backend and is not saved by the app.</Text></View></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

function CalendarApp() {
  const insets = useSafeAreaInsets();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'agenda' | 'add' | 'settings'>('agenda');
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState(isoDate(new Date()));
  const [rangeStart, setRangeStart] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 7); return d; });
  const rangeEnd = useMemo(() => { const d = new Date(rangeStart); d.setDate(d.getDate() + 90); return d; }, [rangeStart]);
  const [draft, setDraft] = useState<Draft>({ title: '', description: '', location: '', date: isoDate(new Date()), start: '09:00', end: '10:00', allDay: false, blocksTime: true, category: 'work' });

  const load = async () => {
    setLoading(true);
    try {
      const [status, policy] = await Promise.all([trpc('schedule.adminStatus'), trpc('calendar.settings')]);
      if (!status.authenticated) { setAuthenticated(false); return; }
      const range = { startsAt: rangeStart.getTime(), endsAt: rangeEnd.getTime() };
      const records = await trpc('calendar.events', range);
      setAuthenticated(true); setSettings(policy); setEvents(records || []);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load the calendar.';
      if (/unauthorized|login|forbidden/i.test(message)) setAuthenticated(false); else Alert.alert('Sync error', message);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [rangeStart]);
  if (authenticated === null) return <SafeAreaView style={styles.safe} edges={["top", "right", "bottom", "left"]}><ActivityIndicator color={colors.accent} style={{ flex: 1 }} /></SafeAreaView>;
  if (!authenticated) return <Login onLoggedIn={load} />;

  const visibleEvents = events.filter(event => isoDate(new Date(event.startsAt)) === selectedDate).sort((a, b) => a.startsAt - b.startsAt);
  const updateDraft = (key: keyof Draft, value: string | boolean) => setDraft(current => ({ ...current, [key]: value } as Draft));
  const openNew = () => { setEditing(null); setDraft({ title: '', description: '', location: '', date: selectedDate, start: '09:00', end: '10:00', allDay: false, blocksTime: true, category: 'work' }); setView('add'); };
  const openEdit = (event: CalendarEvent) => { setEditing(event); setDraft({ title: event.title, description: event.description || '', location: event.location || '', date: isoDate(new Date(event.startsAt)), start: formatTime(event.startsAt), end: formatTime(event.endsAt), allDay: event.allDay, blocksTime: event.blocksTime, category: event.category }); setView('add'); };
  const save = async () => {
    if (!draft.title.trim()) return Alert.alert('Title required', 'Give this activity a short title.');
    const startsAt = dateTimeToMs(draft.date, draft.start); const endsAt = dateTimeToMs(draft.date, draft.end);
    if (!draft.allDay && endsAt <= startsAt) return Alert.alert('Time range invalid', 'The end must be after the start.');
    const input = { title: draft.title.trim(), description: draft.description || null, location: draft.location || null, startsAt: draft.allDay ? dateTimeToMs(draft.date, '00:00') : startsAt, endsAt: draft.allDay ? dateTimeToMs(draft.date, '23:59') : endsAt, allDay: draft.allDay, blocksTime: draft.blocksTime, category: draft.category };
    setLoading(true);
    try { if (editing) await trpc('calendar.update', { id: editing.id, ...input }, 'POST'); else await trpc('calendar.create', input, 'POST'); setView('agenda'); await load(); } catch (error) { Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.'); } finally { setLoading(false); }
  };
  const remove = (event: CalendarEvent) => Alert.alert('Delete activity?', event.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { setLoading(true); try { await trpc('calendar.remove', { id: event.id }, 'POST'); await load(); } catch (error) { Alert.alert('Could not delete', error instanceof Error ? error.message : 'Please try again.'); } finally { setLoading(false); } } }]);
  const logout = async () => { await SecureStore.deleteItemAsync(COOKIE_KEY); setAuthenticated(false); };

  return <SafeAreaView style={styles.safe} edges={["top", "right", "left"]}><StatusBar style="light" /><View style={styles.header}><View><Text style={styles.eyebrow}>RAYHAN 354</Text><Text style={styles.headerTitle}>{view === 'agenda' ? 'My calendar' : view === 'add' ? (editing ? 'Edit activity' : 'New activity') : 'Booking settings'}</Text></View><Pressable onPress={logout}><Text style={styles.logout}>Log out</Text></Pressable></View>
    {view === 'agenda' && <><View style={styles.toolbar}><Button label="＋ Add" onPress={openNew} /><Button label="Refresh" secondary onPress={load} /></View><Text style={styles.sectionLabel}>Selected day</Text><View style={styles.dateStrip}><Pressable onPress={() => setSelectedDate(isoDate(new Date(new Date(selectedDate).getTime() - 86400000)))} style={styles.dateArrow}><Text style={styles.dateArrowText}>‹</Text></Pressable><View style={styles.selectedDate}><Text style={styles.selectedDateText}>{formatDate(new Date(`${selectedDate}T12:00:00`).getTime())}</Text><Text style={styles.selectedDateSub}>{visibleEvents.length} {visibleEvents.length === 1 ? 'activity' : 'activities'}</Text></View><Pressable onPress={() => setSelectedDate(isoDate(new Date(new Date(selectedDate).getTime() + 86400000)))} style={styles.dateArrow}><Text style={styles.dateArrowText}>›</Text></Pressable></View><View style={styles.legend}><Legend color={colors.amber} label="Personal" /><Legend color={colors.red} label="Work & learning" /><Legend color={colors.blue} label="Meetings & interviews" /></View><FlatList data={visibleEvents} keyExtractor={item => String(item.id)} refreshing={loading} onRefresh={load} contentContainerStyle={[styles.list, { paddingBottom: 112 + insets.bottom }]} ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyTitle}>Nothing scheduled</Text><Text style={styles.emptyCopy}>Use this quiet window for recovery, learning, or a new meeting.</Text><Button label="Add activity" onPress={openNew} /></View>} renderItem={({ item }) => <Pressable onPress={() => openEdit(item)} style={({ pressed }) => [styles.eventCard, pressed && styles.pressed]}><View style={[styles.eventBar, { backgroundColor: categoryColor[item.category] }]} /><View style={styles.eventBody}><View style={styles.eventTop}><Text style={styles.eventTitle}>{item.title}</Text><Text style={styles.eventTime}>{item.allDay ? 'All day' : `${formatTime(item.startsAt)} – ${formatTime(item.endsAt)}`}</Text></View><Text style={styles.eventCategory}>{item.category === 'work' ? 'Work & learning' : item.category === 'interview' ? 'Meetings & interviews' : 'Personal'}{item.location ? ` · ${item.location}` : ''}</Text><Text style={styles.eventHint}>{item.category === 'personal' ? 'Shown publicly as a personal activity.' : item.category === 'work' ? 'Shown publicly as work or learning.' : 'Shown publicly as a private appointment.'}</Text></View></Pressable>} /></>}
    {view === 'add' && <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView contentContainerStyle={[styles.form, { paddingBottom: 130 + insets.bottom }]}><Text style={styles.formIntro}>{editing ? 'Update the activity across your website and phone.' : 'Add an activity to the shared calendar.'}</Text><Field label="Title" value={draft.title} onChangeText={v => updateDraft('title', v)} placeholder="AWS certification study" /><Field label="Date (YYYY-MM-DD)" value={draft.date} onChangeText={v => updateDraft('date', v)} placeholder="2026-12-01" /><View style={styles.row}><View style={{ flex: 1 }}><Field label="Start" value={draft.start} onChangeText={v => updateDraft('start', v)} placeholder="09:00" /></View><View style={{ flex: 1 }}><Field label="End" value={draft.end} onChangeText={v => updateDraft('end', v)} placeholder="10:00" /></View></View><Field label="Location or link" value={draft.location} onChangeText={v => updateDraft('location', v)} placeholder="Optional" /><Field label="Notes" value={draft.description} onChangeText={v => updateDraft('description', v)} placeholder="Optional details" /><Toggle label="All day" value={draft.allDay} onValueChange={v => updateDraft('allDay', v)} /><Toggle label="Blocks booking availability" value={draft.blocksTime} onValueChange={v => updateDraft('blocksTime', v)} /><Text style={styles.fieldLabel}>Public category</Text><View style={styles.categoryRow}>{(['personal', 'work', 'interview'] as Category[]).map(category => <Pressable key={category} onPress={() => updateDraft('category', category)} style={[styles.categoryButton, draft.category === category && { borderColor: categoryColor[category], backgroundColor: `${categoryColor[category]}22` }]}><View style={[styles.dot, { backgroundColor: categoryColor[category] }]} /><Text style={styles.categoryText}>{category === 'work' ? 'Work & learning' : category === 'interview' ? 'Meetings & interviews' : 'Personal'}</Text></Pressable>)}</View><Text style={styles.privacyCopy}>Visitors can see the category and time. Company-linked or interview events are intentionally shown as “Private appointment”; notes, contacts, and meeting links stay private.</Text><View style={styles.row}><View style={{ flex: 1 }}><Button label="Cancel" secondary onPress={() => setView('agenda')} /></View><View style={{ flex: 1 }}><Button label={loading ? 'Saving…' : editing ? 'Save changes' : 'Create activity'} onPress={save} disabled={loading} /></View></View>{editing && <Button label="Delete activity" danger onPress={() => { setView('agenda'); remove(editing); }} />}</ScrollView></KeyboardAvoidingView>}
    {view === 'settings' && <ScrollView contentContainerStyle={[styles.form, { paddingBottom: 130 + insets.bottom }]}><Text style={styles.formIntro}>These rules control the availability shown to visitors on rayhan354.dev and in the booking form.</Text>{settings && <><Toggle label="Accept meeting requests" value={settings.enabled} onValueChange={v => setSettings({ ...settings, enabled: v })} /><Field label="Timezone" value={settings.timeZone} onChangeText={v => setSettings({ ...settings, timeZone: v })} /><View style={styles.row}><View style={{ flex: 1 }}><Field label="Opening time" value={minutesToTime(settings.startMinute)} onChangeText={v => setSettings({ ...settings, startMinute: dateTimeToMs('1970-01-01', v) ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1] || 0) : settings.startMinute })} /></View><View style={{ flex: 1 }}><Field label="Closing time" value={minutesToTime(settings.endMinute)} onChangeText={v => setSettings({ ...settings, endMinute: Number(v.split(':')[0]) * 60 + Number(v.split(':')[1] || 0) })} /></View></View><Field label="Minimum notice (minutes)" value={String(settings.leadMinutes)} onChangeText={v => setSettings({ ...settings, leadMinutes: Number(v) || 0 })} keyboardType="numeric" /><Field label="Booking horizon (days)" value={String(settings.horizonDays)} onChangeText={v => setSettings({ ...settings, horizonDays: Number(v) || 1 })} keyboardType="numeric" /><Button label={loading ? 'Saving…' : 'Save booking settings'} disabled={loading} onPress={async () => { setLoading(true); try { await trpc('calendar.saveSettings', settings, 'POST'); Alert.alert('Saved', 'Booking settings updated.'); } catch (error) { Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.'); } finally { setLoading(false); } }} /></>}<View style={styles.infoCard}><Text style={styles.cardTitle}>Public visibility</Text><Text style={styles.cardCopy}>This app uses the same privacy rules as the website. Personal and Work & learning titles can be public. Interview and company-linked events are reduced to Private appointment. Guest names, emails, notes, locations, and links never enter the public calendar.</Text></View></ScrollView>}
    <View style={[styles.tabs, { bottom: insets.bottom }]}><Tab label="Agenda" active={view === 'agenda'} onPress={() => setView('agenda')} /><Tab label="Add" active={view === 'add'} onPress={openNew} /><Tab label="Settings" active={view === 'settings'} onPress={() => setView('settings')} /></View></SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><CalendarApp /></SafeAreaProvider>;
}

function Legend({ color, label }: { color: string; label: string }) { return <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: color }]} /><Text style={styles.legendText}>{label}</Text></View>; }
function Toggle({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (value: boolean) => void }) { return <View style={styles.toggle}><Text style={styles.toggleLabel}>{label}</Text><Switch value={value} onValueChange={onValueChange} trackColor={{ false: colors.line, true: colors.accent }} thumbColor={value ? '#fff' : colors.muted} /></View>; }
function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) { return <Pressable onPress={onPress} style={[styles.tab, active && styles.activeTab]}><Text style={[styles.tabText, active && styles.activeTabText]}>{label}</Text></Pressable>; }

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  keyboardScreen: { flex: 1 },
  loginWrap: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  logoImage: { width: 112, height: 112, borderRadius: 24, backgroundColor: '#071326', borderWidth: 2, borderColor: colors.accent, marginBottom: 22 },
  title: { color: colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 8, marginBottom: 28 },
  card: { backgroundColor: colors.panel, borderRadius: 22, borderWidth: 1, borderColor: colors.line, padding: 18 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 7 },
  cardCopy: { color: colors.muted, lineHeight: 21, marginBottom: 18 },
  securityNote: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  headerTitle: { color: colors.text, fontSize: 25, fontWeight: '800', marginTop: 3 },
  logout: { color: colors.muted, fontWeight: '700', paddingBottom: 4 },
  toolbar: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 7 },
  button: { flex: 1, minHeight: 46, paddingHorizontal: 15, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  secondaryButton: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.line },
  dangerButton: { backgroundColor: '#51202a', borderWidth: 1, borderColor: '#8d3344', marginTop: 4 },
  disabled: { opacity: 0.55 }, pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  buttonText: { color: '#06121f', fontWeight: '800', fontSize: 14 },
  secondaryButtonText: { color: colors.text },
  sectionLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', paddingHorizontal: 18, marginTop: 9 },
  dateStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, marginTop: 7 },
  dateArrow: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.panel2, alignItems: 'center', justifyContent: 'center' },
  dateArrowText: { color: colors.accent, fontSize: 30, lineHeight: 32 },
  selectedDate: { alignItems: 'center' },
  selectedDateText: { color: colors.text, fontSize: 18, fontWeight: '800' },
  selectedDateSub: { color: colors.muted, marginTop: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18, paddingVertical: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { color: colors.muted, fontSize: 11 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { padding: 16, paddingTop: 0, paddingBottom: 100, gap: 10 },
  eventCard: { flexDirection: 'row', backgroundColor: colors.panel, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  eventBar: { width: 5 },
  eventBody: { flex: 1, padding: 14 },
  eventTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  eventTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 },
  eventTime: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  eventCategory: { color: colors.muted, fontSize: 12, marginTop: 7 },
  eventHint: { color: colors.muted, opacity: 0.8, fontSize: 11, marginTop: 8 },
  empty: { alignItems: 'center', padding: 28, backgroundColor: colors.panel, borderRadius: 18, borderWidth: 1, borderColor: colors.line },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  emptyCopy: { color: colors.muted, textAlign: 'center', lineHeight: 20, marginTop: 7, marginBottom: 18 },
  form: { padding: 18, paddingBottom: 110, gap: 13 },
  formIntro: { color: colors.muted, lineHeight: 21, marginBottom: 3 },
  field: { gap: 6 },
  fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, borderRadius: 12, color: colors.text, paddingHorizontal: 13, fontSize: 15 },
  row: { flexDirection: 'row', gap: 10 },
  toggle: { minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.panel, borderRadius: 12, paddingHorizontal: 13 },
  toggleLabel: { color: colors.text, fontWeight: '700' },
  categoryRow: { gap: 8 },
  categoryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel },
  categoryText: { color: colors.text, fontWeight: '700' },
  privacyCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, backgroundColor: colors.panel2, borderRadius: 12, padding: 12 },
  infoCard: { backgroundColor: colors.panel2, borderRadius: 16, padding: 15, marginTop: 8 },
  tabs: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', backgroundColor: '#091625', borderTopWidth: 1, borderTopColor: colors.line, paddingBottom: 8, paddingTop: 8, paddingHorizontal: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  activeTab: { backgroundColor: colors.panel2 },
  tabText: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  activeTabText: { color: colors.accent },
});
