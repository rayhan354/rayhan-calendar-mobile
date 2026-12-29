# Rayhan Calendar

Rayhan Calendar is a native mobile client for managing the scheduling system behind [rayhan354.dev/calendar](https://www.rayhan354.dev/calendar) and the public booking page at [rayhan354.dev/schedule](https://www.rayhan354.dev/schedule).

The app uses the same password-protected tRPC API as the website, so activities, booking preferences, and gratitude notes stay shared across devices.

The owner can:

- Sign in with the existing scheduler admin password.
- Browse Month, Week, Day, and Agenda views, jump to Today, and search the loaded period.
- Show or hide Personal, Work & learning, and Meetings & interviews without changing public availability.
- Add, edit, reschedule, and delete calendar activities, including multi-day and all-day entries.
- See visitor meeting details and cancel booked or legacy reservations.
- Preview the public title and whether an activity blocks visitor booking.
- Configure booking hours, weekdays, timezone, notice, buffer, and horizon.
- Preview the same free times visitors can book.
- Keep a private gratitude journal with one entry per date.

The public schedule is intended for visitors, recruiters, interviewers, and other people who want to see available time or request a meeting. The mobile app is the owner-management interface for maintaining that schedule.

Private calendar authorization remains enforced by the Rayhan Calendar backend. The app does not include the calendar password, database credentials, API keys, or session data in this repository.

## Scripts

```bash
npm install
npm run typecheck
npm test
npm start
```
