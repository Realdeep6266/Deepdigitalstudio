import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { DEFAULT_FEES, STUDIO_INFO } from './core/defaults.mjs';
import {
  buildBookingsCsv,
  checkRateLimit,
  createBookingAtomic,
  getFees,
  listBlockedDates,
  manualBlockDateAtomic,
  updateBookingStatusAtomic,
} from './core/bookingService.mjs';
import { buildWhatsAppBookingUrl, validateFeesUpdate } from './core/validation.mjs';
import { decodeBase64Image, searchGuestFaces } from './core/faceSearch.mjs';
import { SAMPLE_ALBUM_PHOTOS } from './core/sampleAlbum.mjs';
import {
  listCatalogMedia,
  syncYoutubeChannelToDb,
  updateMediaControl,
} from './core/youtubeSync.mjs';

initializeApp();
const db = getFirestore();

function getAdminAllowlist() {
  const envEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([
    ...STUDIO_INFO.defaultAdminEmails.map((e) => e.toLowerCase()),
    ...envEmails,
  ]);
}

async function verifyAdmin(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await getAuth().verifyIdToken(match[1]);
    const email = String(decoded.email || '').toLowerCase();
    const allowlist = getAdminAllowlist();
    if (decoded.admin === true || (decoded.email_verified && allowlist.has(email))) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '0.0.0.0';
}

export const api = onRequest(
  {
    region: 'asia-south1',
    cors: true,
    maxInstances: 10,
    memory: '512MiB',
  },
  async (req, res) => {
    const path = (req.path || '/').replace(/^\/api/, '') || '/';
    const method = req.method.toUpperCase();

    try {
      if (method === 'GET' && path === '/health') {
        res.json({ ok: true, service: 'deep-digital-studio-api', timestamp: new Date().toISOString() });
        return;
      }

      if (method === 'GET' && path === '/fees') {
        const fees = await getFees(db);
        res.json({ ok: true, fees });
        return;
      }

      if (method === 'GET' && path === '/availability') {
        const blockedDates = await listBlockedDates(db);
        res.json({ ok: true, blockedDates });
        return;
      }

      if (method === 'GET' && path === '/media') {
        const catalog = await listCatalogMedia(db);
        res.json({ ok: true, ...catalog });
        return;
      }

      if (method === 'POST' && path === '/bookings') {
        const result = await createBookingAtomic(db, req.body, {
          ip: getClientIp(req),
        });
        if (!result.ok) {
          res.status(result.status).json(result);
          return;
        }
        res.status(201).json({
          ok: true,
          booking: result.booking,
          whatsappUrl: buildWhatsAppBookingUrl(result.booking),
          notificationReport: result.notificationReport,
        });
        return;
      }

      if (method === 'POST' && path === '/face-search') {
        const rate = await checkRateLimit(db, {
          ip: getClientIp(req),
          scope: 'face_search',
          maxHits: 12,
          windowMs: 10 * 60 * 1000,
        });
        if (!rate.allowed) {
          res.status(429).json({
            ok: false,
            message: `Too many face search attempts. Try again in ${rate.retryAfterSec}s.`,
          });
          return;
        }

        const selfieBuffer = decodeBase64Image(req.body?.imageBase64);
        if (!selfieBuffer) {
          res.status(400).json({ ok: false, message: 'Valid selfie image is required.' });
          return;
        }

        const albumSnap = await db.collection('albumPhotos').get();
        let indexedPhotos = albumSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (indexedPhotos.length === 0) {
          indexedPhotos = SAMPLE_ALBUM_PHOTOS;
        } else {
          // Generate short-lived signed URLs for private Storage objects
          const bucket = getStorage().bucket();
          indexedPhotos = await Promise.all(
            indexedPhotos.map(async (photo) => {
              if (photo.storagePath) {
                const [signedUrl] = await bucket.file(photo.storagePath).getSignedUrl({
                  action: 'read',
                  expires: Date.now() + 15 * 60 * 1000,
                });
                return { ...photo, hdUrl: signedUrl };
              }
              return photo;
            })
          );
        }

        const searchResult = await searchGuestFaces({
          selfieBuffer,
          albumCode: String(req.body?.albumCode || 'sample-wedding'),
          guestHint: String(req.body?.guestHint || ''),
          indexedPhotos,
        });

        res.status(searchResult.status || 200).json(searchResult);
        return;
      }

      // ---- Admin Endpoints ----
      if (path.startsWith('/admin/')) {
        const adminUser = await verifyAdmin(req);
        if (!adminUser) {
          res.status(403).json({ ok: false, message: 'Admin authentication required.' });
          return;
        }

        if (method === 'GET' && path === '/admin/bookings') {
          const snap = await db.collection('bookings').orderBy('createdAt', 'desc').get();
          const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const blockedDates = await listBlockedDates(db);
          const fees = await getFees(db);
          const logsSnap = await db.collection('notificationLogs').orderBy('createdAt', 'desc').limit(30).get();
          const notificationLogs = logsSnap.docs.map((d) => d.data());
          res.json({ ok: true, bookings, blockedDates, fees, notificationLogs });
          return;
        }

        if (method === 'PATCH' && path.startsWith('/admin/bookings/')) {
          const bookingId = decodeURIComponent(path.replace('/admin/bookings/', '').replace('/status', ''));
          const result = await updateBookingStatusAtomic(db, {
            bookingId,
            nextStatus: req.body?.status,
            adminEmail: adminUser.email,
          });
          res.status(result.status).json(result);
          return;
        }

        if (method === 'POST' && path === '/admin/blocked-dates') {
          const result = await manualBlockDateAtomic(db, {
            date: req.body?.date,
            blocked: Boolean(req.body?.blocked),
            reason: req.body?.reason,
            adminEmail: adminUser.email,
          });
          res.status(result.status).json(result);
          return;
        }

        if (method === 'PUT' && path === '/admin/fees') {
          const validation = validateFeesUpdate(req.body);
          if (!validation.valid) {
            res.status(400).json({ ok: false, message: validation.error });
            return;
          }
          await db.doc('fees/current').set(validation.fees);
          res.json({ ok: true, fees: validation.fees });
          return;
        }

        if (method === 'GET' && path === '/admin/bookings.csv') {
          const snap = await db.collection('bookings').orderBy('createdAt', 'desc').get();
          const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const csv = buildBookingsCsv(bookings);
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', 'attachment; filename="deep-digital-studio-bookings.csv"');
          res.send(csv);
          return;
        }

        if (method === 'POST' && path === '/admin/seed-fees') {
          const snap = await db.doc('fees/current').get();
          if (!snap.exists) {
            await db.doc('fees/current').set(DEFAULT_FEES);
          }
          res.json({ ok: true });
          return;
        }

        if (method === 'POST' && path === '/admin/sync-youtube') {
          const syncRes = await syncYoutubeChannelToDb(db);
          res.json(syncRes);
          return;
        }

        if (method === 'PATCH' && path.startsWith('/admin/media/')) {
          const id = decodeURIComponent(path.replace('/admin/media/', ''));
          const result = await updateMediaControl(db, {
            id,
            kind: req.body?.kind,
            hidden: req.body?.hidden,
            featured: req.body?.featured,
            order: req.body?.order,
            category: req.body?.category,
          });
          res.status(result.status).json(result);
          return;
        }
      }

      res.status(404).json({ ok: false, message: `Route not found: ${method} ${path}` });
    } catch (err) {
      console.error('[API Error]', err);
      res.status(500).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  }
);

export const syncYoutubeVideosDaily = onSchedule(
  {
    schedule: 'every 24 hours',
    region: 'asia-south1',
    timeZone: 'Asia/Kolkata',
  },
  async () => {
    const result = await syncYoutubeChannelToDb(db);
    console.log('[syncYoutubeVideosDaily]', result);
  }
);
