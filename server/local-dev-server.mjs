import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_FEES, STUDIO_INFO } from '../functions/src/core/defaults.mjs';
import {
  buildBookingsCsv,
  checkRateLimit,
  createBookingAtomic,
  getFees,
  listBlockedDates,
  manualBlockDateAtomic,
  updateBookingStatusAtomic,
} from '../functions/src/core/bookingService.mjs';
import { buildWhatsAppBookingUrl, validateFeesUpdate } from '../functions/src/core/validation.mjs';
import { decodeBase64Image, searchGuestFaces } from '../functions/src/core/faceSearch.mjs';
import { SAMPLE_ALBUM_PHOTOS } from '../functions/src/core/sampleAlbum.mjs';
import {
  listCatalogMedia,
  SEED_VIDEOS,
  syncYoutubeChannelToDb,
  updateMediaControl,
} from '../functions/src/core/youtubeSync.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const defaultDataFile = path.join(rootDir, '.local-data', 'store.json');

/**
 * In-memory + JSON-persisted transactional Firestore-compatible adapter
 * for running the entire stack locally without requiring Java/Firestore Emulator.
 */
function loadManifestAlbumPhotos() {
  const manifestFile = path.join(rootDir, 'public', 'assets-manifest.json');
  if (!fs.existsSync(manifestFile)) return SAMPLE_ALBUM_PHOTOS;
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (!Array.isArray(manifest.photos) || manifest.photos.length === 0) {
      return SAMPLE_ALBUM_PHOTOS;
    }
    const weddingPool = manifest.photos.filter((p) => p.category !== 'studio-owner');
    const sourcePhotos = weddingPool.length > 0 ? weddingPool : manifest.photos;
    return sourcePhotos.map((p, idx) => ({
      id: p.id || `drive-photo-${idx + 1}`,
      externalImageId: p.id || `drive-photo-${idx + 1}`,
      albumCode: 'sample-wedding',
      title: p.title,
      ceremony: p.category || 'wedding',
      hdUrl: p.url,
      thumbUrl: p.thumbUrl || p.url,
      guestTags: [p.category || 'wedding', 'bride', 'groom', 'family', 'friends'],
    }));
  } catch {
    return SAMPLE_ALBUM_PHOTOS;
  }
}

export function createTransactionalStore(dataFilePath = defaultDataFile) {
  const albumList = loadManifestAlbumPhotos();
  let state = {
    fees: { current: structuredClone(DEFAULT_FEES) },
    blockedDates: {},
    bookings: {},
    rateLimits: {},
    notificationLogs: {},
    albumPhotos: Object.fromEntries(albumList.map((p) => [p.id, p])),
    videos: Object.fromEntries(SEED_VIDEOS.map((v) => [v.id, v])),
    mediaMeta: {},
  };

  if (dataFilePath && fs.existsSync(dataFilePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
      state = { ...state, ...parsed };
      // Keep local face-search album pool synced to the latest WebP manifest
      state.albumPhotos = Object.fromEntries(albumList.map((p) => [p.id, p]));
      // Ensure short/reel classification updates from SEED_VIDEOS apply while preserving admin edits
      for (const seed of SEED_VIDEOS) {
        const existing = state.videos?.[seed.id];
        if (!existing) {
          state.videos[seed.id] = structuredClone(seed);
        } else if (existing.isShort !== seed.isShort) {
          state.videos[seed.id] = { ...existing, isShort: seed.isShort };
        }
      }
    } catch {
      // ignore corrupted local dev store and reset to defaults
    }
  }

  function persist() {
    if (!dataFilePath) return;
    fs.mkdirSync(path.dirname(dataFilePath), { recursive: true });
    fs.writeFileSync(dataFilePath, JSON.stringify(state, null, 2));
  }

  const sseClients = new Set();
  function broadcastUpdate(eventType, payload = {}) {
    const data = JSON.stringify({ eventType, ...payload, ts: Date.now() });
    for (const res of sseClients) {
      try {
        res.write(`event: update\ndata: ${data}\n\n`);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  let txQueue = Promise.resolve();

  function parseDocPath(docPath) {
    const [col, id] = docPath.split('/');
    return { col, id };
  }

  function makeSnap(col, id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data === undefined ? undefined : structuredClone(data)),
    };
  }

  const db = {
    doc(docPath) {
      const { col, id } = parseDocPath(docPath);
      return {
        path: docPath,
        async get() {
          return makeSnap(col, id, state[col]?.[id]);
        },
        async set(value) {
          if (!state[col]) state[col] = {};
          state[col][id] = structuredClone(value);
          persist();
          broadcastUpdate('doc_set', { col, id });
        },
        async delete() {
          if (state[col]) {
            delete state[col][id];
            persist();
            broadcastUpdate('doc_delete', { col, id });
          }
        },
      };
    },
    collection(col) {
      return {
        async get() {
          const map = state[col] || {};
          return {
            docs: Object.entries(map).map(([id, data]) => makeSnap(col, id, data)),
          };
        },
      };
    },
    async runTransaction(fn) {
      const run = txQueue.then(async () => {
        // Stage writes on a clone until commit so aborted transactions leave state untouched
        const draft = structuredClone(state);
        const stagedWrites = [];
        const tx = {
          async get(docRef) {
            const { col, id } = parseDocPath(docRef.path);
            return makeSnap(col, id, draft[col]?.[id]);
          },
          set(docRef, value) {
            const { col, id } = parseDocPath(docRef.path);
            if (!draft[col]) draft[col] = {};
            draft[col][id] = structuredClone(value);
            stagedWrites.push({ col, id });
          },
          delete(docRef) {
            const { col, id } = parseDocPath(docRef.path);
            if (draft[col]) {
              delete draft[col][id];
            }
            stagedWrites.push({ col, id });
          },
        };

        const result = await fn(tx);
        state = draft;
        if (stagedWrites.length > 0) {
          persist();
          broadcastUpdate('tx_commit', { count: stagedWrites.length });
        }
        return result;
      });
      txQueue = run.catch(() => {});
      return run;
    },
    addSseClient(res) {
      sseClients.add(res);
    },
    removeSseClient(res) {
      sseClients.delete(res);
    },
  };

  return db;
}

const ADMIN_PASSCODE = process.env.LOCAL_ADMIN_PASSCODE || 'DeepRewa@2026';
const ADMIN_EMAIL = process.env.LOCAL_ADMIN_EMAIL || STUDIO_INFO.defaultAdminEmails[0];
const LOCAL_ADMIN_TOKEN = 'local-admin-session-token';

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function isLocalAdmin(req) {
  const auth = req.headers.authorization || '';
  return auth === `Bearer ${LOCAL_ADMIN_TOKEN}`;
}

export function createLocalApiServer({ db = createTransactionalStore(), maxBookingHits = 8 } = {}) {
  return http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = urlObj.pathname.replace(/^\/api/, '') || '/';
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      });
      res.end();
      return;
    }

    try {
      if (method === 'GET' && pathname === '/health') {
        sendJson(res, 200, { ok: true, mode: 'local-dev-server' });
        return;
      }

      if (method === 'GET' && pathname === '/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'Access-Control-Allow-Origin': '*',
        });
        res.write('event: connected\ndata: {"ok":true}\n\n');
        db.addSseClient(res);
        req.on('close', () => db.removeSseClient(res));
        return;
      }

      if (method === 'GET' && pathname === '/fees') {
        const fees = await getFees(db);
        sendJson(res, 200, { ok: true, fees });
        return;
      }

      if (method === 'GET' && pathname === '/availability') {
        const blockedDates = await listBlockedDates(db);
        sendJson(res, 200, { ok: true, blockedDates });
        return;
      }

      if (method === 'GET' && pathname === '/media') {
        const catalog = await listCatalogMedia(db);
        sendJson(res, 200, { ok: true, ...catalog });
        return;
      }

      if (method === 'POST' && pathname === '/bookings') {
        const body = await readJsonBody(req);
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await createBookingAtomic(db, body, {
          ip,
          maxHits: maxBookingHits,
        });
        if (!result.ok) {
          sendJson(res, result.status, result);
          return;
        }
        sendJson(res, 201, {
          ok: true,
          booking: result.booking,
          whatsappUrl: buildWhatsAppBookingUrl(result.booking),
          notificationReport: result.notificationReport,
        });
        return;
      }

      if (method === 'POST' && pathname === '/face-search') {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const rate = await checkRateLimit(db, {
          ip,
          scope: 'face_search',
          maxHits: 20,
          windowMs: 10 * 60 * 1000,
        });
        if (!rate.allowed) {
          sendJson(res, 429, { ok: false, message: 'Too many requests. Please wait.' });
          return;
        }
        const body = await readJsonBody(req);
        const selfieBuffer = decodeBase64Image(body?.imageBase64);
        if (!selfieBuffer) {
          sendJson(res, 400, { ok: false, message: 'Please upload a valid JPEG, PNG, or WebP selfie.' });
          return;
        }
        const snap = await db.collection('albumPhotos').get();
        const indexedPhotos = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const result = await searchGuestFaces({
          selfieBuffer,
          albumCode: String(body?.albumCode || 'sample-wedding'),
          guestHint: String(body?.guestHint || ''),
          indexedPhotos,
        });
        sendJson(res, result.status || 200, result);
        return;
      }

      if (method === 'POST' && pathname === '/admin/login') {
        const body = await readJsonBody(req);
        const email = String(body?.email || '').trim().toLowerCase();
        const password = String(body?.password || '');
        const allowedEmails = new Set([
          ADMIN_EMAIL.toLowerCase(),
          ...STUDIO_INFO.defaultAdminEmails.map((e) => e.toLowerCase()),
        ]);
        if (!allowedEmails.has(email) || password !== ADMIN_PASSCODE) {
          sendJson(res, 401, { ok: false, message: 'Invalid admin email or passcode.' });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          token: LOCAL_ADMIN_TOKEN,
          user: { email, role: 'admin' },
        });
        return;
      }

      if (pathname.startsWith('/admin/')) {
        if (!isLocalAdmin(req)) {
          sendJson(res, 403, { ok: false, message: 'Admin authentication required.' });
          return;
        }

        if (method === 'GET' && pathname === '/admin/bookings') {
          const snap = await db.collection('bookings').get();
          const bookings = snap.docs
            .map((d) => d.data())
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
          const blockedDates = await listBlockedDates(db);
          const fees = await getFees(db);
          const logsSnap = await db.collection('notificationLogs').get();
          const notificationLogs = logsSnap.docs.map((d) => d.data());
          sendJson(res, 200, { ok: true, bookings, blockedDates, fees, notificationLogs });
          return;
        }

        if (method === 'PATCH' && pathname.startsWith('/admin/bookings/')) {
          const bookingId = decodeURIComponent(
            pathname.replace('/admin/bookings/', '').replace('/status', '')
          );
          const body = await readJsonBody(req);
          const result = await updateBookingStatusAtomic(db, {
            bookingId,
            nextStatus: body?.status,
            adminEmail: ADMIN_EMAIL,
          });
          sendJson(res, result.status, result);
          return;
        }

        if (method === 'POST' && pathname === '/admin/blocked-dates') {
          const body = await readJsonBody(req);
          const result = await manualBlockDateAtomic(db, {
            date: body?.date,
            blocked: Boolean(body?.blocked),
            reason: body?.reason,
            adminEmail: ADMIN_EMAIL,
          });
          sendJson(res, result.status, result);
          return;
        }

        if (method === 'PUT' && pathname === '/admin/fees') {
          const body = await readJsonBody(req);
          const validation = validateFeesUpdate(body);
          if (!validation.valid) {
            sendJson(res, 400, { ok: false, message: validation.error });
            return;
          }
          await db.doc('fees/current').set(validation.fees);
          sendJson(res, 200, { ok: true, fees: validation.fees });
          return;
        }

        if (method === 'GET' && pathname === '/admin/bookings.csv') {
          const snap = await db.collection('bookings').get();
          const bookings = snap.docs
            .map((d) => d.data())
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
          const csv = buildBookingsCsv(bookings);
          res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="deep-digital-studio-bookings.csv"',
            'Access-Control-Allow-Origin': '*',
          });
          res.end(csv);
          return;
        }

        if (method === 'POST' && pathname === '/admin/sync-youtube') {
          const syncRes = await syncYoutubeChannelToDb(db);
          sendJson(res, 200, syncRes);
          return;
        }

        if (method === 'PATCH' && pathname.startsWith('/admin/media/')) {
          const id = decodeURIComponent(pathname.replace('/admin/media/', ''));
          const body = await readJsonBody(req);
          const result = await updateMediaControl(db, {
            id,
            kind: body?.kind,
            hidden: body?.hidden,
            featured: body?.featured,
            order: body?.order,
            category: body?.category,
          });
          sendJson(res, result.status, result);
          return;
        }
      }

      sendJson(res, 404, { ok: false, message: 'Not found' });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        message: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  });
}

// Start directly when executed as main CLI script
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.API_PORT || 5001);
  const server = createLocalApiServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`[local-api] Listening on http://127.0.0.1:${port}`);
  });
}
