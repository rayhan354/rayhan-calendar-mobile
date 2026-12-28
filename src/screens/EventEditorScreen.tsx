import React from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { categoryLabel, draftToPayload, localZone, publicPreviewTitle } from '../calendar-utils';
import { categoryColors, useThemeColors } from '../theme';
import type { CalendarEvent, Category, EventDraft } from '../types';
import { CATEGORIES } from '../types';
import { Button, Chip, Field, Toggle } from '../ui';

export function EventEditorScreen({
  draft,
  setDraft,
  editing,
  loading,
  setLoading,
  onCancel,
  onSaved,
}: {
  draft: EventDraft;
  setDraft: (draft: EventDraft) => void;
  editing: CalendarEvent | null;
  loading: boolean;
  setLoading: (value: boolean) => void;
  onCancel: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const colors = useThemeColors();
  const visitor = editing?.source === 'visitor';
  const legacy = Boolean(editing?.legacy);
  const update = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => setDraft({ ...draft, [key]: value });

  const save = async () => {
    try {
      const payload = draftToPayload(draft);
      if (visitor && !payload.blocksTime) {
        Alert.alert('Meetings stay busy', 'Booked meetings must remain busy until cancelled.');
        return;
      }
      setLoading(true);
      if (editing) await api.updateEvent({ id: editing.id, ...payload });
      else await api.createEvent(payload);
      await onSaved();
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert(visitor ? 'Cancel this meeting?' : 'Delete activity?', visitor ? 'The attendee will not receive an automatic email.' : editing.title, [
      { text: 'Keep', style: 'cancel' },
      {
        text: visitor ? 'Cancel meeting' : 'Delete',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          try {
            await api.removeEvent(editing.id, editing.legacy);
            await onSaved();
          } catch (error) {
            Alert.alert('Could not delete', error instanceof Error ? error.message : 'Please try again.');
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={[styles.intro, { color: colors.muted }]}>
          {legacy
            ? 'Imported from the original scheduler. This reservation can be cancelled here.'
            : editing
              ? `Update the activity across your website and phone. Times in ${localZone}.`
              : `Add an activity to the shared calendar. Times in ${localZone}.`}
        </Text>
        {visitor && editing ? (
          <View style={[styles.guest, { backgroundColor: colors.accentSoft, borderColor: colors.line }]}>
            <Text style={[styles.guestTitle, { color: colors.text }]}>{editing.guestName || 'Visitor meeting'}</Text>
            {editing.guestEmail ? <Text style={[styles.guestCopy, { color: colors.muted }]}>{editing.guestEmail}</Text> : null}
            {editing.guestCompany ? <Text style={[styles.guestCopy, { color: colors.muted }]}>{editing.guestCompany}</Text> : null}
            <Text style={[styles.guestCopy, { color: colors.muted }]}>Changes do not send emails. Coordinate rescheduling or cancellation directly with the attendee.</Text>
          </View>
        ) : null}
        {legacy ? (
          <>
            <Text style={[styles.legacyTitle, { color: colors.text }]}>{editing?.title}</Text>
            <Text style={[styles.intro, { color: colors.muted }]}>{editing?.description || 'No additional details.'}</Text>
            <Button label="Cancel reservation" danger onPress={remove} disabled={loading} />
            <Button label="Close" secondary onPress={onCancel} />
          </>
        ) : (
          <>
            <Field label="Title" value={draft.title} onChangeText={value => update('title', value)} placeholder="Interview, focus time, gym, an appointment…" maxLength={160} />
            <Toggle
              label="All day"
              value={draft.allDay}
              onValueChange={value =>
                setDraft({
                  ...draft,
                  allDay: value,
                  startTime: value ? draft.startTime : '09:00',
                  endTime: value ? draft.endTime : '10:00',
                })
              }
            />
            <Toggle label="Block meeting bookings" value={draft.blocksTime} disabled={visitor} onValueChange={value => update('blocksTime', value)} />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Field label={draft.allDay ? 'First day' : 'Start date'} value={draft.startDate} onChangeText={value => update('startDate', value)} placeholder="2026-12-13" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label={draft.allDay ? 'Last day (inclusive)' : 'End date'} value={draft.endDate} onChangeText={value => update('endDate', value)} placeholder="2026-12-13" />
              </View>
            </View>
            {!draft.allDay ? (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Field label="Start time" value={draft.startTime} onChangeText={value => update('startTime', value)} placeholder="09:00" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="End time" value={draft.endTime} onChangeText={value => update('endTime', value)} placeholder="10:00" />
                </View>
              </View>
            ) : null}
            <Text style={[styles.label, { color: colors.muted }]}>Calendar category</Text>
            <View style={styles.wrap}>
              {CATEGORIES.map(category => (
                <Chip
                  key={category.key}
                  label={category.key === 'interview' ? 'Meetings & interviews (title classified)' : category.label}
                  active={draft.category === category.key}
                  color={categoryColors[category.key]}
                  onPress={() => update('category', category.key as Category)}
                />
              ))}
            </View>
            <Text style={[styles.preview, { color: colors.text, backgroundColor: colors.accentSoft, borderColor: colors.line }]}>
              Public preview: “{publicPreviewTitle(draft, editing)}”.{' '}
              {draft.category === 'interview' || visitor || Boolean(editing?.guestCompany?.trim())
                ? 'The original title, company, and attendee details stay classified.'
                : 'Personal and work/learning titles are shown on /schedule.'}{' '}
              Notes, locations, and meeting links are never public.
            </Text>
            <Text style={[styles.guide, { color: colors.muted, backgroundColor: colors.panel, borderColor: colors.line }]}>
              Personal is for non-work life such as gaming, exercise, errands, appointments, or private time. Work & learning is for professional work, study, certification preparation, technical learning, projects, and career development. Use Meetings & interviews for company appointments whose title should stay private.
            </Text>
            <Field label="Location or meeting link" value={draft.location} onChangeText={value => update('location', value)} placeholder="Location or URL" maxLength={500} />
            <Field label="Private notes" value={draft.description} onChangeText={value => update('description', value)} placeholder="Only visible after you log in." multiline maxLength={5000} />
            <Text style={[styles.guide, { color: colors.muted, backgroundColor: colors.panel2, borderColor: colors.line }]}>
              {draft.blocksTime
                ? 'This activity removes overlapping times from public availability.'
                : 'This activity appears in the public schedule but does not block meeting bookings.'}
            </Text>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Button label="Cancel" secondary onPress={onCancel} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label={loading ? 'Saving…' : editing ? 'Save activity' : 'Create activity'} onPress={save} disabled={loading} />
              </View>
            </View>
            {editing ? <Button label={visitor ? 'Cancel meeting' : 'Delete activity'} danger onPress={remove} disabled={loading} /> : null}
            <Text style={[styles.meta, { color: colors.muted }]}>{categoryLabel(draft.category)}</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 18, paddingBottom: 130, gap: 13 },
  intro: { lineHeight: 21 },
  row: { flexDirection: 'row', gap: 10 },
  wrap: { gap: 8 },
  label: { fontSize: 12, fontWeight: '700' },
  preview: { fontSize: 12, lineHeight: 18, borderWidth: 1, borderRadius: 12, padding: 12 },
  guide: { fontSize: 12, lineHeight: 18, borderWidth: 1, borderRadius: 12, padding: 12 },
  guest: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 4 },
  guestTitle: { fontSize: 16, fontWeight: '800' },
  guestCopy: { fontSize: 13, lineHeight: 19 },
  legacyTitle: { fontSize: 20, fontWeight: '800' },
  meta: { fontSize: 11, textAlign: 'center' },
});
