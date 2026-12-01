# PlanGani web MVP

Mobile-first Next.js prototype for the PlanGani invite flow: create a plan, preview the no-login guest invite, submit an RSVP, and see the host dashboard update in-browser.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Recommended MVP stack

- **Frontend / BFF:** Next.js (App Router) on Vercel. It gives fast public invite pages, SEO/OG images, and small server endpoints without a separate API service.
- **Data / realtime:** Firebase **Firestore** on Spark (free) for `events` and `rsvps`; use `onSnapshot` for the host count. Firebase Auth should be host-only (Google/phone), while guests write through a protected callable function or Next route.
- **Abuse protection:** Firebase App Check + Firestore Security Rules, a honeypot/rate limit in the RSVP endpoint, and phone-number normalization with `libphonenumber-js`.
- **Assets:** Pexels API (server-side only; keep its key in env vars) with the CSS gradient posters shown here as a resilient fallback.
- **Sharing:** Clipboard/Web Share API for WhatsApp copy; generate an `og:image` per event so shared links display as cards.

### Firestore shape

```
events/{eventId}       // hostId, title, startAt, venue, mapUrl, vibe, capacity, guestListPublic
events/{eventId}/rsvps/{rsvpId} // name, phoneE164, status, note, createdAt
```

Do not expose an open Firestore client write rule for guest RSVP data. Validate and rate-limit guest writes in a Next.js route (or Firebase callable function) and allow the host to read their event only.
