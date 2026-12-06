# Zuri Hair & Beauty — Booking Demo (SAMPLE)

A sample booking demo for a fictional salon in Nairobi, built for a Loom
walkthrough. **Sample data only — not a real business. No real firm's name,
logo or photos are used.**

## Pages

- `/` — public booking page: service menu with sample KES prices, 3-step
  booking flow (service → staff → date & time), instant confirmation,
  WhatsApp confirmation preview, sample KES 1,000 deposit, day-before
  reminder preview.
- `/admin` — owner demo. Demo login shown on the page:
  `demo@zurihair.co.ke` / `demo123`. Today's bookings, customer list with
  phone numbers, no-show flagging, calendar that blocks double bookings.
- `/customer` — browser-local demo "My bookings": upcoming appointments,
  reschedule, cancel.

Bookings are stored in the browser (localStorage), so the public page,
admin and customer views all share the same diary. No backend, no email,
no Nosyra pricing anywhere in the demo.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start       # serve the production build
```

## Design

Mobile-first, light warm cream/white, serif display headlines, clean sans
body, warm gold accent. WhatsApp green is used only for the WhatsApp
confirmation button. No pink.
