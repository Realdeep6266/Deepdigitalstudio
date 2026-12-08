# Deep Digital Studio — Rewa, MP

Full-stack wedding photography studio platform built on React + Vite + Firebase (Firestore, Auth, Hosting, Cloud Functions) with an exact local transactional dev parity server.

## Features
- **Luxury Dark Chocolate & Gold UI**: Matches `deepdigitalstudio.lovable.app` (`#0b0807`, `#f0d28a -> #c99a45`, `Cormorant Garamond` + `Manrope`).
- **Cinematic Reel-Style Gallery**: Automatically indexes all photos/videos from `/assets` (`npm run sync-assets`) with lazy-loaded thumbnails and `< 1s` fullscreen player.
- **Packages & Custom Collection Builder**: Live INR pricing from Firestore `fees/current`, strikethrough savings, 100% upfront Drone-FREE logic, and 13 interactive custom toggles.
- **Multi-Function Live Calendar & Atomic Double-Booking Lock**: Pick separate dates per ritual (Haldi, Mehndi, Tilak, Shaadi, Engagement, Pre-Wedding). Cloud Function `createBooking` runs an atomic Firestore transaction + rate limiting + input validation + studio alert dispatch + prefilled WhatsApp link (`916266944953`).
- **Studio Admin Panel (`/admin`)**: Owner-only login, booking status management (Confirm / Cancel frees dates), manual date blocker, live fees editor, and CSV export.
- **AI Guest Face Search (`/face-search`)**: Memory-only selfie upload (zero biometric retention) using AWS Rekognition `SearchFacesByImage` in production (and deterministic local demo mode when unconfigured).

## Local Run & Tests
```bash
npm run dev          # Starts local transactional API (port 5001) + Vite web app (port 5173)
npm run test:all     # Runs security rules tests + backend concurrency/rate-limit/face-search tests
```

## Deploy to Firebase
1. `npm install -g firebase-tools` & `firebase login`
2. `firebase use --add <your-project-id>` (enable **Blaze** plan for Cloud Functions & external APIs)
3. Copy Firebase Web App config into `.env` (see `.env.example`)
4. Copy your Google Drive photos & reels into `/assets/`
5. Set Admin email in `firestore.rules`, `storage.rules`, and `ADMIN_EMAILS`
6. Set secrets (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REKOGNITION_COLLECTION_ID`, and Twilio/Meta/SMTP credentials)
7. `npm run build && firebase deploy`
