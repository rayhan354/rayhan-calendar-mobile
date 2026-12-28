export type Category = 'personal' | 'work' | 'interview';
export type EventSource = 'owner' | 'visitor';
export type CalendarView = 'month' | 'week' | 'day' | 'agenda';
export type AppTab = 'calendar' | 'journal' | 'booking' | 'settings';

export type CalendarEvent = {
  id: number;
  key: string;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: number;
  endsAt: number;
  allDay: boolean;
  blocksTime: boolean;
  category: Category;
  source: EventSource;
  guestName: string | null;
  guestEmail: string | null;
  guestCompany: string | null;
  legacy: boolean;
};

export type Settings = {
  id?: number;
  enabled: boolean;
  timeZone: string;
  weekdays: number[];
  startMinute: number;
  endMinute: number;
  leadMinutes: number;
  horizonDays: number;
  bufferMinutes: number;
};

export type EventDraft = {
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  blocksTime: boolean;
  category: Category;
};

export type GratitudeEntry = {
  id: number;
  entryDate: string;
  gratitude: string;
  reflection: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
};

export type AdminStatus = {
  configured: boolean;
  authenticated: boolean;
};

export const CATEGORIES: { key: Category; label: string; short: string }[] = [
  { key: 'personal', label: 'Personal', short: 'Personal' },
  { key: 'work', label: 'Work & learning', short: 'Work' },
  { key: 'interview', label: 'Meetings & interviews', short: 'Meetings' },
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const TIMEZONES = ['Asia/Jakarta', 'Asia/Tokyo', 'Asia/Singapore', 'UTC', 'Europe/London', 'America/New_York'];
