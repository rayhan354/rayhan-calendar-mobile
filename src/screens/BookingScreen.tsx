import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { dateKey, formatTime, localZone, minutesToTime, settingsPayload, timeToMinutes, validateSettings } from '../calendar-utils';
import { useThemeColors } from '../theme';
import type { Settings } from '../types';
import { TIMEZONES, WEEKDAYS } from '../types';
import { Button, Chip, Field, Toggle } from '../ui';

export function BookingScreen({
  settings,
  setSettings,
  loading,
  setLoading,
}: {
  settings: Settings | null;
  setSettings: (settings: Settings) => void;
  loading: boolean;
  setLoading: (value: boolean) => void;
}) {
  const colors = useThemeColors();
  const [day, setDay] = useState(dateKey(new Date()));
  const [duration, setDuration] = useState<30 | 45 | 60>(30);
  const [slots, setSlots] = useState<Array<{ startsAt: number; endsAt: number }>>([]);
  const [slotError, setSlotError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!settings?.enabled) {
        setSlots([]);
        return;
      }
      try {
        const result = await api.available(day, duration);
        if (!cancelled) {
          setSlots(result ?? []);
          setSlotError(null);
        }
      } catch (error) {
        if (!cancelled) setSlotError(error instanceof Error ? error.message : 'Availability could not be loaded.');
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [day, duration, settings?.enabled, settings?.timeZone, settings?.startMinute, settings?.endMinute]);

  if (!settings) {
    return (
      <View style={styles.wrap}>
        <Text style={{ color: colors.muted }}>Loading booking preferences…</Text>
      </View>
    );
  }

  const save = async () => {
    const error = validateSettings(settings);
    if (error) {
      Alert.alert('Could not save', error);
      return;
    }
    setLoading(true);
    try {
      await api.saveSettings(settingsPayload(settings));
      Alert.alert('Saved', 'Booking preferences updated.');
    } catch (err) {
      Alert.alert('Could not save', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={[styles.intro, { color: colors.muted }]}>
        These rules control the availability shown to visitors on rayhan354.dev. Busy activities and meetings are automatically excluded.
      </Text>
      <Toggle label="Accept meeting bookings" value={settings.enabled} onValueChange={value => setSettings({ ...settings, enabled: value })} />
      <Field label="Booking-hours timezone" value={settings.timeZone} onChangeText={value => setSettings({ ...settings, timeZone: value })} placeholder="Asia/Jakarta" />
      <View style={styles.chips}>
        {TIMEZONES.map(zone => (
          <Chip key={zone} label={zone} active={settings.timeZone === zone} onPress={() => setSettings({ ...settings, timeZone: zone })} />
        ))}
      </View>
      <Text style={[styles.label, { color: colors.muted }]}>Bookable weekdays</Text>
      <View style={styles.chips}>
        {WEEKDAYS.map((label, dayIndex) => (
          <Chip
            key={label}
            label={label}
            active={settings.weekdays.includes(dayIndex)}
            onPress={() =>
              setSettings({
                ...settings,
                weekdays: settings.weekdays.includes(dayIndex)
                  ? settings.weekdays.filter(value => value !== dayIndex)
                  : [...settings.weekdays, dayIndex].sort((a, b) => a - b),
              })
            }
          />
        ))}
      </View>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field
            label="Start of booking hours"
            value={minutesToTime(settings.startMinute)}
            onChangeText={value => {
              const minutes = timeToMinutes(value);
              if (minutes !== null) setSettings({ ...settings, startMinute: minutes });
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="End of booking hours"
            value={minutesToTime(settings.endMinute)}
            onChangeText={value => {
              const minutes = timeToMinutes(value);
              if (minutes !== null) setSettings({ ...settings, endMinute: minutes });
            }}
          />
        </View>
      </View>
      <Field label="Notice (minutes)" value={String(settings.leadMinutes)} keyboardType="numeric" onChangeText={value => setSettings({ ...settings, leadMinutes: Number(value) || 0 })} />
      <Field label="Buffer (minutes)" value={String(settings.bufferMinutes)} keyboardType="numeric" onChangeText={value => setSettings({ ...settings, bufferMinutes: Number(value) || 0 })} />
      <Field label="Booking horizon (days)" value={String(settings.horizonDays)} keyboardType="numeric" onChangeText={value => setSettings({ ...settings, horizonDays: Number(value) || 1 })} />
      <Text style={[styles.note, { color: colors.muted, backgroundColor: colors.panel, borderColor: colors.line }]}>
        Existing events are not moved when these preferences change. Public meetings are confirmed immediately when a free time is successfully booked. Notifications and recurring-event rules are not enabled in this version.
      </Text>
      <Button label={loading ? 'Saving…' : 'Save booking preferences'} onPress={save} disabled={loading} />

      <View style={[styles.preview, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.previewTitle, { color: colors.text }]}>Availability preview</Text>
        <Text style={[styles.intro, { color: colors.muted }]}>
          Same free times visitors see on /schedule. Dates follow {settings.timeZone}; times below are in {localZone}.
        </Text>
        <Field label="Date (YYYY-MM-DD)" value={day} onChangeText={setDay} />
        <View style={styles.chips}>
          {([30, 45, 60] as const).map(value => (
            <Chip key={value} label={`${value} min`} active={duration === value} onPress={() => setDuration(value)} />
          ))}
        </View>
        {!settings.enabled ? <Text style={{ color: colors.muted }}>Public booking is paused.</Text> : null}
        {slotError ? <Text style={{ color: colors.danger }}>{slotError}</Text> : null}
        {settings.enabled && !slotError && !slots.length ? <Text style={{ color: colors.muted }}>No free times on this date.</Text> : null}
        <View style={styles.slotGrid}>
          {slots.map(slot => (
            <View key={slot.startsAt} style={[styles.slot, { borderColor: colors.line, backgroundColor: colors.panel2 }]}>
              <Text style={[styles.slotText, { color: colors.text }]}>{formatTime(slot.startsAt)}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={() => Linking.openURL('https://www.rayhan354.dev/schedule')}>
          <Text style={[styles.link, { color: colors.accent }]}>Open public booking page</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 130, gap: 12 },
  intro: { lineHeight: 21, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10 },
  note: { fontSize: 12, lineHeight: 18, borderWidth: 1, borderRadius: 12, padding: 12 },
  preview: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 8 },
  previewTitle: { fontSize: 16, fontWeight: '800' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  slotText: { fontWeight: '700', fontSize: 13 },
  link: { fontWeight: '800', marginTop: 4 },
});
