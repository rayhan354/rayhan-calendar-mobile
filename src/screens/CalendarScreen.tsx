import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  dateKey,
  eventTimeLabel,
  eventsOnDay,
  formatDate,
  formatTime,
  localZone,
  monthGrid,
  monthTitle,
  upcomingEvents,
  weekDays,
  weekTitle,
} from '../calendar-utils';
import { categoryColors, useThemeColors } from '../theme';
import type { CalendarEvent, CalendarView, Category, Settings } from '../types';
import { CATEGORIES } from '../types';
import { Button, Chip } from '../ui';

export function CalendarScreen({
  events,
  settings,
  view,
  cursor,
  selectedDate,
  search,
  categories,
  loading,
  onView,
  onCursor,
  onSelectDate,
  onSearch,
  onToggleCategory,
  onOpenEvent,
  onAdd,
  onRefresh,
}: {
  events: CalendarEvent[];
  settings: Settings | null;
  view: CalendarView;
  cursor: Date;
  selectedDate: string;
  search: string;
  categories: Category[];
  loading: boolean;
  onView: (view: CalendarView) => void;
  onCursor: (date: Date) => void;
  onSelectDate: (value: string) => void;
  onSearch: (value: string) => void;
  onToggleCategory: (category: Category) => void;
  onOpenEvent: (event: CalendarEvent) => void;
  onAdd: () => void;
  onRefresh: () => void;
}) {
  const colors = useThemeColors();
  const selected = new Date(`${selectedDate}T12:00:00`);
  const dayEvents = eventsOnDay(events, selected);
  const upcoming = upcomingEvents(events);
  const title = view === 'month' || view === 'agenda' ? monthTitle(cursor) : view === 'week' ? weekTitle(cursor) : formatDate(cursor.getTime());

  const shift = (direction: number) => {
    const next = new Date(cursor);
    if (view === 'day') next.setDate(next.getDate() + direction);
    else if (view === 'week') next.setDate(next.getDate() + direction * 7);
    else next.setMonth(next.getMonth() + direction);
    onCursor(next);
    onSelectDate(dateKey(next));
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <View style={styles.toolbar}>
        <View style={{ flex: 1 }}>
          <Button label="＋ New activity" onPress={onAdd} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={loading ? 'Refreshing…' : 'Refresh'} secondary onPress={onRefresh} disabled={loading} />
        </View>
      </View>
      <TextInput
        value={search}
        onChangeText={onSearch}
        placeholder="Search this view"
        placeholderTextColor={colors.muted}
        style={[styles.search, { color: colors.text, borderColor: colors.line, backgroundColor: colors.panel }]}
      />
      <View style={styles.nav}>
        <Pressable onPress={() => { const today = new Date(); onCursor(today); onSelectDate(dateKey(today)); }} style={[styles.today, { borderColor: colors.line, backgroundColor: colors.panel }]}>
          <Text style={[styles.todayText, { color: colors.text }]}>Today</Text>
        </Pressable>
        <Pressable onPress={() => shift(-1)} style={[styles.arrow, { backgroundColor: colors.panel2 }]}>
          <Text style={[styles.arrowText, { color: colors.accent }]}>‹</Text>
        </Pressable>
        <Text style={[styles.period, { color: colors.text }]}>{title}</Text>
        <Pressable onPress={() => shift(1)} style={[styles.arrow, { backgroundColor: colors.panel2 }]}>
          <Text style={[styles.arrowText, { color: colors.accent }]}>›</Text>
        </Pressable>
      </View>
      <View style={styles.views}>
        {(['month', 'week', 'day', 'agenda'] as CalendarView[]).map(item => (
          <Pressable key={item} onPress={() => onView(item)} style={[styles.viewChip, { backgroundColor: view === item ? colors.accent : colors.panel, borderColor: colors.line }]}>
            <Text style={[styles.viewText, { color: view === item ? colors.accentText : colors.muted }]}>{item[0].toUpperCase() + item.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.filters}>
        {CATEGORIES.map(category => (
          <Chip
            key={category.key}
            label={category.short}
            color={categoryColors[category.key]}
            active={categories.includes(category.key)}
            onPress={() => onToggleCategory(category.key)}
          />
        ))}
      </View>
      <Text style={[styles.hint, { color: colors.muted }]}>Hiding a category only changes this view. Busy events still block bookings. Display: {localZone}{settings ? ` · booking hours: ${settings.timeZone}` : ''}.</Text>

      {view === 'month' ? <MonthGrid cursor={cursor} selectedDate={selectedDate} events={events} onSelectDate={onSelectDate} /> : null}
      {view === 'week' ? <WeekStrip cursor={cursor} selectedDate={selectedDate} events={events} onSelectDate={onSelectDate} /> : null}

      {view === 'agenda' ? (
        <AgendaList events={events} onOpenEvent={onOpenEvent} />
      ) : (
        <>
          <Text style={[styles.section, { color: colors.muted }]}>{formatDate(selected.getTime())}</Text>
          {dayEvents.length ? dayEvents.map(event => <EventCard key={event.key} event={event} onPress={() => onOpenEvent(event)} />) : (
            <View style={[styles.empty, { backgroundColor: colors.panel, borderColor: colors.line }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing scheduled</Text>
              <Text style={[styles.emptyCopy, { color: colors.muted }]}>Select a time or add an activity to get started.</Text>
              <Button label="Add activity" onPress={onAdd} />
            </View>
          )}
        </>
      )}

      <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Upcoming in this view</Text>
        {upcoming.length ? upcoming.map(event => (
          <Pressable key={event.key} onPress={() => onOpenEvent(event)} style={styles.upcomingRow}>
            <View style={[styles.dot, { backgroundColor: categoryColors[event.category] }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.upcomingTitle, { color: colors.text }]}>{event.title}</Text>
              <Text style={[styles.upcomingMeta, { color: colors.muted }]}>{formatDate(event.startsAt)} · {event.allDay ? 'All day' : formatTime(event.startsAt)}</Text>
            </View>
          </Pressable>
        )) : <Text style={[styles.emptyCopy, { color: colors.muted }]}>A little breathing room. No upcoming activities in this calendar period.</Text>}
      </View>

      <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.line }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Your free time, automatically bookable</Text>
        <Text style={[styles.emptyCopy, { color: colors.muted }]}>
          {settings
            ? settings.enabled
              ? `Open ${String(Math.floor(settings.startMinute / 60)).padStart(2, '0')}:${String(settings.startMinute % 60).padStart(2, '0')}–${String(Math.floor(settings.endMinute / 60)).padStart(2, '0')}:${String(settings.endMinute % 60).padStart(2, '0')} (${settings.timeZone}) on your selected weekdays. Busy activities remove those times from availability.`
              : 'Public booking is paused. You can still manage all your private activities.'
            : 'Loading booking preferences…'}
        </Text>
      </View>
    </ScrollView>
  );
}

function MonthGrid({ cursor, selectedDate, events, onSelectDate }: { cursor: Date; selectedDate: string; events: CalendarEvent[]; onSelectDate: (value: string) => void }) {
  const colors = useThemeColors();
  const today = dateKey(new Date());
  return (
    <View style={[styles.month, { backgroundColor: colors.panel, borderColor: colors.line }]}>
      <View style={styles.weekHead}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(label => (
          <Text key={label} style={[styles.weekHeadText, { color: colors.muted }]}>{label}</Text>
        ))}
      </View>
      <View style={styles.monthGrid}>
        {monthGrid(cursor).map(day => {
          const key = dateKey(day);
          const inMonth = day.getMonth() === cursor.getMonth();
          const dayEvents = eventsOnDay(events, day);
          const selected = key === selectedDate;
          return (
            <Pressable key={key} onPress={() => onSelectDate(key)} style={[styles.monthCell, selected && { backgroundColor: colors.accentSoft }]}>
              <View style={[styles.dayNumberWrap, key === today && { backgroundColor: colors.accent }]}>
                <Text style={[styles.dayNumber, { color: key === today ? colors.accentText : inMonth ? colors.text : colors.muted }]}>{day.getDate()}</Text>
              </View>
              <View style={styles.dots}>
                {dayEvents.slice(0, 3).map(event => (
                  <View key={event.key} style={[styles.dot, { backgroundColor: categoryColors[event.category], opacity: event.blocksTime ? 1 : 0.45 }]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function WeekStrip({ cursor, selectedDate, events, onSelectDate }: { cursor: Date; selectedDate: string; events: CalendarEvent[]; onSelectDate: (value: string) => void }) {
  const colors = useThemeColors();
  return (
    <View style={styles.weekStrip}>
      {weekDays(cursor).map(day => {
        const key = dateKey(day);
        const selected = key === selectedDate;
        return (
          <Pressable key={key} onPress={() => onSelectDate(key)} style={[styles.weekDay, { backgroundColor: selected ? colors.accent : colors.panel, borderColor: colors.line }]}>
            <Text style={[styles.weekDayLabel, { color: selected ? colors.accentText : colors.muted }]}>{day.toLocaleDateString(undefined, { weekday: 'short' })}</Text>
            <Text style={[styles.weekDayNum, { color: selected ? colors.accentText : colors.text }]}>{day.getDate()}</Text>
            <Text style={[styles.weekDayCount, { color: selected ? colors.accentText : colors.muted }]}>{eventsOnDay(events, day).length}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AgendaList({ events, onOpenEvent }: { events: CalendarEvent[]; onOpenEvent: (event: CalendarEvent) => void }) {
  const colors = useThemeColors();
  const groups = new Map<string, CalendarEvent[]>();
  for (const event of [...events].sort((a, b) => a.startsAt - b.startsAt)) {
    const key = dateKey(new Date(event.startsAt));
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  if (!groups.size) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing scheduled in this period</Text>
        <Text style={[styles.emptyCopy, { color: colors.muted }]}>Add an activity to get started.</Text>
      </View>
    );
  }
  return (
    <View style={{ gap: 14 }}>
      {[...groups.entries()].map(([day, items]) => (
        <View key={day} style={{ gap: 8 }}>
          <Text style={[styles.section, { color: colors.muted }]}>{formatDate(new Date(`${day}T12:00:00`).getTime())}</Text>
          {items.map(event => <EventCard key={event.key} event={event} onPress={() => onOpenEvent(event)} />)}
        </View>
      ))}
    </View>
  );
}

export function EventCard({ event, onPress }: { event: CalendarEvent; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.eventCard, { backgroundColor: colors.panel, borderColor: colors.line, opacity: event.blocksTime ? 1 : 0.62, borderStyle: event.blocksTime ? 'solid' : 'dashed' }, pressed && { opacity: 0.75 }]}>
      <View style={[styles.eventBar, { backgroundColor: categoryColors[event.category] }]} />
      <View style={styles.eventBody}>
        <View style={styles.eventTop}>
          <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>
          <Text style={[styles.eventTime, { color: colors.accent }]}>{eventTimeLabel(event)}</Text>
        </View>
        <Text style={[styles.eventMeta, { color: colors.muted }]}>
          {event.category === 'work' ? 'Work & learning' : event.category === 'interview' ? 'Meetings & interviews' : 'Personal'}
          {event.location ? ` · ${event.location}` : ''}
          {event.source === 'visitor' ? ' · Visitor booking' : ''}
          {event.legacy ? ' · Legacy reservation' : ''}
        </Text>
        <Text style={[styles.eventHint, { color: colors.muted }]}>
          {event.blocksTime ? 'Busy · blocks meeting bookings' : 'Free · does not block bookings'}
          {event.category === 'interview' || event.source === 'visitor' || event.guestCompany ? ' · public title is Private appointment' : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 130, gap: 12 },
  toolbar: { flexDirection: 'row', gap: 10 },
  search: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  today: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  todayText: { fontSize: 12, fontWeight: '700' },
  arrow: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 26, lineHeight: 28 },
  period: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '800' },
  views: { flexDirection: 'row', gap: 6 },
  viewChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  viewText: { fontSize: 12, fontWeight: '700' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontSize: 11, lineHeight: 16 },
  section: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  month: { borderWidth: 1, borderRadius: 16, padding: 8 },
  weekHead: { flexDirection: 'row' },
  weekHeadText: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', paddingVertical: 6 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: { width: '14.28%', minHeight: 52, alignItems: 'center', paddingVertical: 4, borderRadius: 10 },
  dayNumberWrap: { minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dayNumber: { fontSize: 12, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 2, marginTop: 4, minHeight: 8 },
  weekStrip: { flexDirection: 'row', gap: 6 },
  weekDay: { flex: 1, borderWidth: 1, borderRadius: 12, alignItems: 'center', paddingVertical: 8 },
  weekDayLabel: { fontSize: 10, fontWeight: '700' },
  weekDayNum: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  weekDayCount: { fontSize: 10, marginTop: 2 },
  empty: { alignItems: 'center', padding: 22, borderRadius: 16, borderWidth: 1, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptyCopy: { textAlign: 'center', lineHeight: 20 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  upcomingRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  upcomingTitle: { fontSize: 13, fontWeight: '700' },
  upcomingMeta: { fontSize: 11, marginTop: 2 },
  eventCard: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  eventBar: { width: 5 },
  eventBody: { flex: 1, padding: 14 },
  eventTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  eventTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  eventTime: { fontSize: 12, fontWeight: '700' },
  eventMeta: { fontSize: 12, marginTop: 7 },
  eventHint: { fontSize: 11, marginTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
