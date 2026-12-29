import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  dateKey,
  draftFromEvent,
  draftToPayload,
  eventOccursOnDay,
  filterEvents,
  isRealDate,
  publicPreviewTitle,
  queryRange,
  startOfWeekMonday,
  validateGratitude,
  validateSettings,
} from './calendar-utils';
import type { CalendarEvent, Settings } from './types';

const event = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 1,
  key: 'event-1',
  title: 'AWS study',
  description: 'Solutions architect notes',
  location: null,
  startsAt: new Date(2026, 11, 13, 9, 0).getTime(),
  endsAt: new Date(2026, 11, 13, 10, 0).getTime(),
  allDay: false,
  blocksTime: true,
  category: 'work',
  source: 'owner',
  guestName: null,
  guestEmail: null,
  guestCompany: null,
  legacy: false,
  ...overrides,
});

describe('calendar dates', () => {
  it('rejects impossible dates and keeps real ISO days', () => {
    assert.equal(isRealDate('2026-02-31'), false);
    assert.equal(isRealDate('2026-12-13'), true);
  });

  it('starts weeks on Monday like the website calendar', () => {
    const monday = startOfWeekMonday(new Date(2026, 11, 13));
    assert.equal(dateKey(monday), '2026-12-07');
  });

  it('keeps query windows within the API 100-day limit', () => {
    const range = queryRange('month', new Date(2026, 11, 13));
    assert.ok(range.endsAt - range.startsAt <= 100 * 86_400_000);
  });
});

describe('event drafts', () => {
  it('stores all-day events with an exclusive end after the inclusive last day', () => {
    const payload = draftToPayload({
      title: 'Vacation',
      description: '',
      location: '',
      startDate: '2026-12-30',
      endDate: '2027-01-01',
      startTime: '09:00',
      endTime: '10:00',
      allDay: true,
      blocksTime: true,
      category: 'personal',
    });
    assert.equal(payload.startsAt, new Date(2026, 11, 30).getTime());
    assert.equal(payload.endsAt, new Date(2027, 0, 2).getTime());
    const restored = draftFromEvent(event({ ...payload, id: 9, key: 'event-9', description: null, location: null, source: 'owner', guestName: null, guestEmail: null, guestCompany: null, legacy: false }));
    assert.equal(restored.endDate, '2027-01-01');
  });

  it('places multi-day events on every overlapped local day', () => {
    const trip = event({
      allDay: true,
      startsAt: new Date(2026, 11, 30).getTime(),
      endsAt: new Date(2027, 0, 2).getTime(),
    });
    assert.equal(eventOccursOnDay(trip, new Date(2026, 11, 30)), true);
    assert.equal(eventOccursOnDay(trip, new Date(2026, 11, 31)), true);
    assert.equal(eventOccursOnDay(trip, new Date(2027, 0, 1)), true);
    assert.equal(eventOccursOnDay(trip, new Date(2027, 0, 2)), false);
  });
});

describe('filters and privacy preview', () => {
  it('searches title, notes, and guest names without changing stored categories', () => {
    const records = [event(), event({ id: 2, key: 'event-2', title: 'Interview', category: 'interview', guestName: 'Amina' })];
    assert.equal(filterEvents(records, ['work'], '').length, 1);
    assert.equal(filterEvents(records, ['personal', 'work', 'interview'], 'amina')[0]?.id, 2);
  });

  it('classifies interview and visitor titles in the public preview', () => {
    assert.equal(publicPreviewTitle({ title: 'AWS study', category: 'work' }), 'AWS study');
    assert.equal(publicPreviewTitle({ title: 'Acme onsite', category: 'interview' }), 'Private appointment');
    assert.equal(publicPreviewTitle({ title: 'Meeting · Amina', category: 'personal' }, event({ source: 'visitor', guestName: 'Amina' })), 'Private appointment');
  });
});

describe('journal and booking validation', () => {
  it('requires a real date and gratitude text', () => {
    assert.equal(validateGratitude('2026-02-31', 'Thanks', ''), 'Use a real date such as 2026-12-13.');
    assert.equal(validateGratitude('2026-12-13', '   ', ''), 'Write at least one thing you appreciate.');
    assert.equal(validateGratitude('2026-12-13', 'A quiet evening', 'Keep going'), null);
  });

  it('matches website booking preference constraints', () => {
    const settings: Settings = {
      enabled: true,
      timeZone: 'Asia/Jakarta',
      weekdays: [1, 2, 3, 4, 5],
      startMinute: 480,
      endMinute: 1080,
      leadMinutes: 120,
      horizonDays: 60,
      bufferMinutes: 0,
    };
    assert.equal(validateSettings(settings), null);
    assert.equal(validateSettings({ ...settings, weekdays: [] }), 'Choose at least one bookable weekday.');
    assert.equal(validateSettings({ ...settings, timeZone: 'Not/AZone' }), 'Enter a valid IANA timezone, such as Asia/Jakarta.');
  });
});
