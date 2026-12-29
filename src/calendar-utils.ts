import type { CalendarEvent, Category, EventDraft, Settings } from './types';

export const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const DAY_MS = 86_400_000;

export const pad = (value: number) => String(value).padStart(2, '0');

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
  return dateKey(date) === value ? date : null;
}

export function isRealDate(value: string) {
  return parseDateKey(value) !== null;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfWeekMonday(date: Date) {
  const start = startOfDay(date);
  const weekday = start.getDay();
  const offset = weekday === 0 ? 6 : weekday - 1;
  return addDays(start, -offset);
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function minutesToTime(minutes: number) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function timeToMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function combineLocal(date: string, time: string) {
  const parsed = parseDateKey(date);
  const minutes = timeToMinutes(time);
  if (!parsed || minutes === null) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), Math.floor(minutes / 60), minutes % 60, 0, 0).getTime();
}

export function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatLongDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatEntryDate(value: string) {
  const date = parseDateKey(value);
  if (!date) return value;
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function monthTitle(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function weekTitle(date: Date) {
  const start = startOfWeekMonday(date);
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const endLabel = end.toLocaleDateString(undefined, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

export function eventLastInstant(event: Pick<CalendarEvent, 'allDay' | 'endsAt'>) {
  return event.allDay ? event.endsAt - 1 : event.endsAt;
}

export function eventOccursOnDay(event: Pick<CalendarEvent, 'startsAt' | 'endsAt' | 'allDay'>, day: Date) {
  const start = startOfDay(day).getTime();
  const end = addDays(startOfDay(day), 1).getTime();
  return event.startsAt < end && eventLastInstant(event) >= start;
}

export function eventsOnDay(events: CalendarEvent[], day: Date) {
  return events.filter(event => eventOccursOnDay(event, day)).sort((a, b) => a.startsAt - b.startsAt);
}

export function rangeForView(view: 'month' | 'week' | 'day' | 'agenda', cursor: Date) {
  if (view === 'day') {
    const start = startOfDay(cursor);
    return { startsAt: start.getTime(), endsAt: addDays(start, 1).getTime() };
  }
  if (view === 'week') {
    const start = startOfWeekMonday(cursor);
    return { startsAt: start.getTime(), endsAt: addDays(start, 7).getTime() };
  }
  const monthStart = startOfMonth(cursor);
  const gridStart = startOfWeekMonday(monthStart);
  return { startsAt: gridStart.getTime(), endsAt: addDays(gridStart, 42).getTime() };
}

export function queryRange(view: 'month' | 'week' | 'day' | 'agenda', cursor: Date) {
  const visible = rangeForView(view, cursor);
  const startsAt = visible.startsAt - 7 * DAY_MS;
  const endsAt = Math.min(visible.endsAt + 21 * DAY_MS, startsAt + 99 * DAY_MS);
  return { startsAt, endsAt };
}

export function monthGrid(cursor: Date) {
  const start = startOfWeekMonday(startOfMonth(cursor));
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function weekDays(cursor: Date) {
  const start = startOfWeekMonday(cursor);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function draftFromEvent(event: CalendarEvent): EventDraft {
  if (event.allDay) {
    return {
      title: event.title,
      description: event.description ?? '',
      location: event.location ?? '',
      startDate: dateKey(new Date(event.startsAt)),
      endDate: dateKey(new Date(event.endsAt - 1)),
      startTime: '09:00',
      endTime: '10:00',
      allDay: true,
      blocksTime: event.blocksTime,
      category: event.category,
    };
  }
  return {
    title: event.title,
    description: event.description ?? '',
    location: event.location ?? '',
    startDate: dateKey(new Date(event.startsAt)),
    endDate: dateKey(new Date(event.endsAt)),
    startTime: `${pad(new Date(event.startsAt).getHours())}:${pad(new Date(event.startsAt).getMinutes())}`,
    endTime: `${pad(new Date(event.endsAt).getHours())}:${pad(new Date(event.endsAt).getMinutes())}`,
    allDay: false,
    blocksTime: event.blocksTime,
    category: event.category,
  };
}

export function emptyDraft(day = dateKey(new Date()), category: Category = 'personal'): EventDraft {
  return {
    title: '',
    description: '',
    location: '',
    startDate: day,
    endDate: day,
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    blocksTime: true,
    category,
  };
}

export function draftToPayload(draft: EventDraft) {
  if (!draft.title.trim()) throw new Error('Give this activity a short title.');
  if (draft.title.trim().length > 160) throw new Error('Titles can be at most 160 characters.');
  if (draft.allDay) {
    const start = parseDateKey(draft.startDate);
    const last = parseDateKey(draft.endDate);
    if (!start || !last) throw new Error('Use dates such as 2026-12-13.');
    if (last < start) throw new Error('The last day must be on or after the first day.');
    const startsAt = startOfDay(start).getTime();
    const endsAt = addDays(startOfDay(last), 1).getTime();
    return {
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      location: draft.location.trim() || null,
      startsAt,
      endsAt,
      allDay: true,
      blocksTime: draft.blocksTime,
      category: draft.category,
    };
  }
  const startsAt = combineLocal(draft.startDate, draft.startTime);
  const endsAt = combineLocal(draft.endDate, draft.endTime);
  if (startsAt === null || endsAt === null) throw new Error('Use dates such as 2026-12-13 and times such as 09:00.');
  if (endsAt <= startsAt) throw new Error('The end must be after the start.');
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    location: draft.location.trim() || null,
    startsAt,
    endsAt,
    allDay: false,
    blocksTime: draft.blocksTime,
    category: draft.category,
  };
}

export function filterEvents(events: CalendarEvent[], categories: Category[], search: string) {
  const query = search.trim().toLowerCase();
  return events.filter(event => {
    if (!categories.includes(event.category)) return false;
    if (!query) return true;
    return `${event.title} ${event.description ?? ''} ${event.guestName ?? ''}`.toLowerCase().includes(query);
  });
}

export function upcomingEvents(events: CalendarEvent[], now = Date.now(), limit = 3) {
  return events.filter(event => event.endsAt >= now).sort((a, b) => a.startsAt - b.startsAt).slice(0, limit);
}

export function publicPreviewTitle(draft: Pick<EventDraft, 'title' | 'category'>, event?: CalendarEvent | null) {
  const classified =
    Boolean(event?.legacy) ||
    event?.source === 'visitor' ||
    draft.category === 'interview' ||
    Boolean(event?.guestCompany?.trim());
  return classified ? 'Private appointment' : draft.title.trim() || 'Your activity title';
}

export function categoryLabel(category: Category) {
  if (category === 'work') return 'Work & learning';
  if (category === 'interview') return 'Meetings & interviews';
  return 'Personal';
}

export function eventTimeLabel(event: CalendarEvent) {
  if (event.allDay) {
    const last = new Date(event.endsAt - 1);
    const start = dateKey(new Date(event.startsAt));
    const end = dateKey(last);
    return start === end ? 'All day' : `All day · ${formatDate(event.startsAt)} – ${formatDate(last.getTime())}`;
  }
  const sameDay = dateKey(new Date(event.startsAt)) === dateKey(new Date(event.endsAt));
  return sameDay
    ? `${formatTime(event.startsAt)} – ${formatTime(event.endsAt)}`
    : `${formatDate(event.startsAt)} ${formatTime(event.startsAt)} – ${formatDate(event.endsAt)} ${formatTime(event.endsAt)}`;
}

export function previewText(value: string, limit = 130) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

export function validateGratitude(entryDate: string, gratitude: string, reflection: string) {
  if (!isRealDate(entryDate)) return 'Use a real date such as 2026-12-13.';
  if (!gratitude.trim()) return 'Write at least one thing you appreciate.';
  if (gratitude.trim().length > 4000) return 'Gratitude notes can be at most 4000 characters.';
  if (reflection.trim().length > 2000) return 'Reflections can be at most 2000 characters.';
  return null;
}

export function validateSettings(settings: Settings) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: settings.timeZone });
  } catch {
    return 'Enter a valid IANA timezone, such as Asia/Jakarta.';
  }
  if (!settings.weekdays.length) return 'Choose at least one bookable weekday.';
  if (new Set(settings.weekdays).size !== settings.weekdays.length) return 'Use unique weekdays.';
  if (settings.endMinute - settings.startMinute < 30) return 'Booking hours must contain at least 30 minutes.';
  if (settings.leadMinutes < 0 || settings.leadMinutes > 10080) return 'Notice must be between 0 and 10080 minutes.';
  if (settings.horizonDays < 1 || settings.horizonDays > 180) return 'Booking horizon must be between 1 and 180 days.';
  if (settings.bufferMinutes < 0 || settings.bufferMinutes > 120) return 'Buffer must be between 0 and 120 minutes.';
  return null;
}

export function settingsPayload(settings: Settings) {
  return {
    enabled: settings.enabled,
    timeZone: settings.timeZone,
    weekdays: [...settings.weekdays].sort((a, b) => a - b),
    startMinute: settings.startMinute,
    endMinute: settings.endMinute,
    leadMinutes: settings.leadMinutes,
    horizonDays: settings.horizonDays,
    bufferMinutes: settings.bufferMinutes,
  };
}

export function normalizeEvent(raw: Partial<CalendarEvent> & { id: number; startsAt: number; endsAt: number }): CalendarEvent {
  return {
    id: raw.id,
    key: raw.key ?? `event-${raw.id}`,
    title: raw.title ?? 'Untitled',
    description: raw.description ?? null,
    location: raw.location ?? null,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    allDay: Boolean(raw.allDay),
    blocksTime: raw.blocksTime !== false,
    category: raw.category ?? 'personal',
    source: raw.source ?? 'owner',
    guestName: raw.guestName ?? null,
    guestEmail: raw.guestEmail ?? null,
    guestCompany: raw.guestCompany ?? null,
    legacy: Boolean(raw.legacy),
  };
}
