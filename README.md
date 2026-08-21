# StayFlow Homestay Manager

A dependency-free MVP for operating three homestays across Airbnb, Agoda and Booking.com without direct OTA APIs.

## Included

- Unified seven-day booking calendar and reservation register
- Overlap detection with explicit conflict acknowledgement
- Manual OTA availability verification checklists
- Master nightly rates with platform-specific markups
- Manual rate-publishing checklists
- Operational tasks, property/feed status, audit log and reports
- CSV booking export and responsive mobile layout
- Browser persistence through `localStorage`

## Run locally

Use Node.js 18 or newer:

```powershell
npm start
```

Then open `http://localhost:4173`.

Run domain tests with:

```powershell
npm test
```

## MVP boundary

The current build is deliberately local-first. It does not store OTA passwords, publish rates, modify OTA inventory, or fetch remote iCalendar feeds. Those actions remain manual and are tracked through the Action Centre. A production deployment should replace browser storage with authenticated server-side persistence, encrypted secrets, scheduled feed ingestion, backups, and role enforcement.
