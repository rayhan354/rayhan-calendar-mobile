import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { dateKey, formatEntryDate, previewText, validateGratitude } from '../calendar-utils';
import { useThemeColors } from '../theme';
import type { GratitudeEntry } from '../types';
import { Button, Field } from '../ui';

export function JournalScreen({
  entries,
  loading,
  onReload,
}: {
  entries: GratitudeEntry[];
  loading: boolean;
  onReload: () => Promise<void> | void;
}) {
  const colors = useThemeColors();
  const [entryDate, setEntryDate] = useState(() => dateKey(new Date()));
  const [gratitude, setGratitude] = useState('');
  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const selected = useMemo(() => entries.find(entry => entry.entryDate === entryDate), [entries, entryDate]);
  const recent = entries.slice(0, 6);

  useEffect(() => {
    setGratitude(selected?.gratitude ?? '');
    setReflection(selected?.reflection ?? '');
  }, [selected]);

  const save = async () => {
    const error = validateGratitude(entryDate, gratitude, reflection);
    if (error) {
      Alert.alert('Could not save', error);
      return;
    }
    setSaving(true);
    try {
      await api.saveGratitude({
        id: selected?.id,
        entryDate,
        gratitude: gratitude.trim(),
        reflection: reflection.trim() || null,
      });
      await onReload();
    } catch (err) {
      Alert.alert('Could not save', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (entry: GratitudeEntry) => {
    Alert.alert('Delete this gratitude entry?', formatEntryDate(entry.entryDate), [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          try {
            await api.removeGratitude(entry.id);
            await onReload();
          } catch (err) {
            Alert.alert('Could not delete', err instanceof Error ? err.message : 'Please try again.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <View style={[styles.hero, { backgroundColor: colors.journalBg, borderColor: colors.journalBorder }]}>
        <Text style={[styles.kicker, { color: colors.accent }]}>EVENING PRACTICE</Text>
        <Text style={[styles.title, { color: colors.journalText }]}>Gratitude journal</Text>
        <Text style={[styles.copy, { color: colors.muted }]}>
          Before you close the day, name what was good, helpful, or quietly meaningful. This journal is private and never appears on /schedule.
        </Text>
        <Text style={[styles.owner, { color: colors.accent }]}>Owner only · saved to your private calendar database</Text>
      </View>

      <Field label="Date (YYYY-MM-DD)" value={entryDate} onChangeText={setEntryDate} placeholder="2026-12-13" />
      <Field
        label="Today, I'm grateful for…"
        value={gratitude}
        onChangeText={setGratitude}
        placeholder="People, progress, small comforts, a lesson, or something that made the day lighter…"
        multiline
        maxLength={4000}
      />
      <Field
        label="One thing I want to carry forward (optional)"
        value={reflection}
        onChangeText={setReflection}
        placeholder="A lesson, intention, or gentle reminder for tomorrow…"
        multiline
        maxLength={2000}
      />
      <Button label={saving ? 'Saving…' : selected ? 'Update entry' : 'Save entry'} onPress={save} disabled={saving || loading} />

      <View style={[styles.recent, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.recentTitle, { color: colors.text }]}>Your recent notes</Text>
        <Text style={[styles.copy, { color: colors.muted }]}>A small record of what mattered.</Text>
        {loading ? <Text style={[styles.copy, { color: colors.muted }]}>Loading your journal…</Text> : null}
        {!loading && !recent.length ? (
          <Text style={[styles.empty, { color: colors.muted, borderColor: colors.journalBorder, backgroundColor: colors.journalBg }]}>
            Your first entry can be small: one person, moment, or piece of progress you are glad existed today.
          </Text>
        ) : null}
        {recent.map(entry => (
          <View key={entry.id} style={[styles.entry, { borderColor: entry.entryDate === entryDate ? colors.accent : colors.line, backgroundColor: entry.entryDate === entryDate ? colors.accentSoft : colors.panel2 }]}>
            <Pressable
              onPress={() => {
                setEntryDate(entry.entryDate);
                setGratitude(entry.gratitude);
                setReflection(entry.reflection ?? '');
              }}
            >
              <Text style={[styles.entryDate, { color: colors.accent }]}>{formatEntryDate(entry.entryDate)}</Text>
              <Text style={[styles.entryCopy, { color: colors.text }]}>{previewText(entry.gratitude)}</Text>
              <Text style={[styles.entryMeta, { color: colors.muted }]}>{entry.reflection ? 'Gratitude + reflection' : 'Gratitude note'}</Text>
            </Pressable>
            <Pressable onPress={() => remove(entry)} disabled={saving}>
              <Text style={[styles.delete, { color: colors.danger }]}>Delete</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 130, gap: 12 },
  hero: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  title: { fontSize: 24, fontWeight: '800' },
  copy: { fontSize: 13, lineHeight: 20 },
  owner: { fontSize: 12, fontWeight: '700' },
  recent: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 6 },
  recentTitle: { fontSize: 16, fontWeight: '800' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, padding: 12, lineHeight: 20, fontSize: 13 },
  entry: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  entryDate: { fontSize: 12, fontWeight: '800' },
  entryCopy: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  entryMeta: { fontSize: 11, marginTop: 6 },
  delete: { fontSize: 12, fontWeight: '700' },
});
