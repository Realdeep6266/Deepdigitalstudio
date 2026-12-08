import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
} from 'firebase/firestore';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from './firebase';
import { FALLBACK_VIDEOS, mergeCatalogVideos } from './mediaCatalog';
import type {
  AssetsManifest,
  BlockedDateEntry,
  BookingRecord,
  CustomSelection,
  FeesConfig,
  FunctionDateInput,
  MediaMetaOverride,
  VideoRecord,
} from '../types/studio';

export const STUDIO = {
  name: 'Deep Digital Studio',
  city: 'Rewa · MP',
  phone: '6266944953',
  whatsappNumber: '916266944953',
  address: 'Vill/Post Patehara, Rewa, Madhya Pradesh 486447',
  hours: 'Open daily · 9:00 AM – 9:00 PM',
  instagram: 'https://www.instagram.com/deepdigitalstudio_rewa/',
  youtube: 'https://www.youtube.com/@Deepunfilterd',
};

export const PACKAGE_COVERS: Record<string, string> = {
  standard: '/assets/photos/wedding/thumbs/traditional-photography.webp',
  'standard-drone': '/assets/photos/wedding/thumbs/drone-videography.webp',
  premium: '/assets/photos/wedding/thumbs/cinematic-film.webp',
  'all-in-one': '/assets/photos/wedding/thumbs/wedding-films.webp',
  engagement: '/assets/photos/wedding/thumbs/candid-photography.webp',
  'pre-wedding': '/assets/photos/pre-wedding/thumbs/pre-wedding-shoot.webp',
  drone: '/assets/photos/wedding/thumbs/drone-videography.webp',
};

export const CEREMONIES = [
  { key: 'haldi', label: 'Haldi', hinglish: 'Haldi Ceremony' },
  { key: 'mehndi', label: 'Mehndi', hinglish: 'Mehndi Night' },
  { key: 'tilak', label: 'Tilak', hinglish: 'Tilak & Sangeet' },
  { key: 'shaadi', label: 'Shaadi (Wedding)', hinglish: 'Shaadi & Vidai' },
  { key: 'engagement', label: 'Engagement', hinglish: 'Engagement / Ring Ceremony' },
  { key: 'preWedding', label: 'Pre-Wedding', hinglish: 'Pre-Wedding Shoot' },
];

export const FALLBACK_FEES: FeesConfig = {
  version: 1,
  updatedAt: '2026-12-07T00:00:00.000Z',
  dronePerDay: 5000,
  packages: {
    standard: {
      id: 'standard',
      name: 'Standard Wedding Package',
      tagline: 'Haldi to wedding, beautifully covered',
      price: 29000,
      wasPrice: 39000,
      badge: '',
      tier: 'standard',
      supportsDroneFreeUpfront: false,
      droneIncluded: false,
      defaultFunctions: ['haldi', 'mehndi', 'tilak', 'shaadi'],
      items: [
        'Haldi + Mehndi Shoot',
        'Tilak Ceremony Shoot',
        'Wedding Shoot',
        'Traditional Photo & Video',
        '1 Premium Album — 25 Pages',
        'Full HD Video with Pendrive',
      ],
    },
    'standard-drone': {
      id: 'standard-drone',
      name: 'Standard + Drone Package',
      tagline: 'Standard coverage + aerial drone & 30-sheet album',
      price: 39000,
      wasPrice: 49000,
      badge: 'Aerial Value',
      tier: 'standard-drone',
      supportsDroneFreeUpfront: false,
      droneIncluded: true,
      defaultFunctions: ['haldi', 'mehndi', 'tilak', 'shaadi'],
      items: [
        'Everything in Standard Wedding Package',
        'Drone Aerial Coverage Included',
        '1 Premium Album — 30 Sheets',
        'Full HD Video with Pendrive',
      ],
    },
    premium: {
      id: 'premium',
      name: 'Premium Wedding Package',
      tagline: 'Hamara most-booked 4K cinematic wedding',
      price: 49000,
      wasPrice: 69000,
      badge: 'Most Popular',
      tier: 'popular',
      supportsDroneFreeUpfront: true,
      droneIncluded: false,
      defaultFunctions: ['haldi', 'mehndi', 'tilak', 'shaadi'],
      items: [
        'Full Cinematic Wedding Shoot',
        'Haldi + Mehndi Shoot',
        'Tilak Ceremony Shoot',
        'Professional Photography',
        'Cinematography',
        '1 Premium Album — 12×36, 50 Sheets',
        'Drone Shoot*',
        'Wedding Highlights & Highlights Video',
        'Full HD Video with Premium Pendrive',
        '3–4 Instagram Reels',
      ],
      note: '*Drone Shoot FREE with 100% upfront payment. Otherwise ₹5,000/day.',
    },
    'all-in-one': {
      id: 'all-in-one',
      name: 'All In One Wedding Package',
      tagline: 'Premium + Pre-Wedding + complete story coverage',
      price: 74999,
      wasPrice: 99000,
      badge: 'Luxury',
      tier: 'luxury',
      supportsDroneFreeUpfront: true,
      droneIncluded: false,
      defaultFunctions: ['preWedding', 'haldi', 'mehndi', 'tilak', 'shaadi'],
      items: [
        'Pre-Wedding Shoot Included',
        'Everything in Premium Wedding Package',
        'Full Cinematic Wedding Shoot',
        '1 Premium Album — 12×36, 50 Sheets',
        'Drone Shoot*',
        '3–4 Instagram Reels + Highlights Video',
        'Complete Wedding Story Coverage',
      ],
      note: '*Drone Shoot FREE with 100% upfront payment. Otherwise ₹5,000/day.',
    },
    engagement: {
      id: 'engagement',
      name: 'Engagement / Ring Ceremony',
      tagline: 'Ring ceremony candid & highlight reel',
      price: 19000,
      wasPrice: 29000,
      badge: 'Ceremony Special',
      tier: 'engage',
      supportsDroneFreeUpfront: false,
      droneIncluded: false,
      defaultFunctions: ['engagement'],
      items: [
        '1 Traditional Photographer',
        '1 Cinematographer',
        '1 Candid Photographer',
        'All Raw Photos',
        '30 Edited Photos',
        '2–3 Min Highlight Reel',
      ],
    },
    'pre-wedding': {
      id: 'pre-wedding',
      name: 'Pre-Wedding Shoot',
      tagline: 'Cinematic song, portraits, teaser & countdown pics',
      price: 24999,
      wasPrice: 34999,
      badge: 'Outdoor Story',
      tier: 'pre',
      supportsDroneFreeUpfront: false,
      droneIncluded: false,
      defaultFunctions: ['preWedding'],
      items: [
        'Cinematic Song',
        'Instagram Reel',
        'Still & Portrait Photos',
        'Teaser Video',
        'Candid Photos',
        'Countdown Pictures',
        'Unlimited Props',
      ],
      exclusions: [
        'Location / Venue Charges',
        'Travel Charges',
        'Stay / Accommodation',
        'Food / Meals',
      ],
    },
  },
  customItems: {
    ceremonies: {
      haldi: { label: 'Haldi', price: 6000 },
      mehndi: { label: 'Mehndi', price: 6000 },
      tilak: { label: 'Tilak', price: 7000 },
      shaadi: { label: 'Shaadi (Wedding)', price: 14000 },
      engagement: { label: 'Engagement', price: 19000 },
      preWedding: { label: 'Pre-Wedding', price: 24999 },
    },
    photographerOne: { label: '1 Photographer (Base)', price: 0 },
    photographerTwo: { label: '2 Photographers (Upgrade)', price: 8000 },
    cinematographer: { label: 'Cinematographer', price: 9000 },
    cinematicShoot: { label: 'Cinematic Shoot', price: 6000 },
    traditionalShoot: { label: 'Traditional Shoot', price: 4000 },
    candid: { label: 'Candid Photography', price: 7000 },
    drone: { label: 'Drone Coverage (per day)', price: 5000 },
    reels: { label: 'Instagram Reels (3–4)', price: 4000 },
  },
};

const API_BASE = String(import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;
}

export async function fetchAssetsManifest(): Promise<AssetsManifest> {
  const res = await fetch('/assets-manifest.json');
  if (!res.ok) {
    return { generatedAt: '', sourceFolder: '/assets', photos: [], videos: [] };
  }
  return res.json();
}

async function safeJson<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchFees(): Promise<FeesConfig> {
  try {
    const res = await fetch(apiUrl('/api/fees'));
    if (!res.ok) return FALLBACK_FEES;
    const json = await safeJson<{ fees?: FeesConfig }>(res);
    return json?.fees || FALLBACK_FEES;
  } catch {
    return FALLBACK_FEES;
  }
}

export async function fetchBlockedDates(): Promise<BlockedDateEntry[]> {
  try {
    const res = await fetch(apiUrl('/api/availability'));
    if (!res.ok) return [];
    const json = await safeJson<{ blockedDates?: BlockedDateEntry[] }>(res);
    return json?.blockedDates || [];
  } catch {
    return [];
  }
}

export async function fetchMediaCatalog(): Promise<{
  videos: VideoRecord[];
  mediaMeta: Record<string, MediaMetaOverride>;
}> {
  try {
    const res = await fetch(apiUrl('/api/media'));
    if (!res.ok) return { videos: [], mediaMeta: {} };
    const json = await safeJson<{
      videos?: VideoRecord[];
      mediaMeta?: Record<string, MediaMetaOverride>;
    }>(res);
    return {
      videos: json?.videos || [],
      mediaMeta: json?.mediaMeta || {},
    };
  } catch {
    return { videos: [], mediaMeta: {} };
  }
}

/**
 * Subscribes to live blocked dates, fees, YouTube videos & media metadata
 * via Firestore onSnapshot in production, or via SSE /api/events locally.
 */
export function subscribeLiveStudioData(callbacks: {
  onBlockedDates: (dates: BlockedDateEntry[]) => void;
  onFees: (fees: FeesConfig) => void;
  onMediaCatalog?: (catalog: {
    videos: VideoRecord[];
    mediaMeta: Record<string, MediaMetaOverride>;
  }) => void;
}): () => void {
  if (isFirebaseConfigured && db) {
    let active = true;
    const unsubDates = onSnapshot(
      collection(db, 'blockedDates'),
      (snap) => {
        const list: BlockedDateEntry[] = snap.docs.map((d) => ({
          date: d.id,
          ...(d.data() as Omit<BlockedDateEntry, 'date'>),
        }));
        callbacks.onBlockedDates(list);
      },
      () => {
        void fetchBlockedDates().then((dates) => {
          if (active) callbacks.onBlockedDates(dates);
        });
      }
    );
    const unsubFees = onSnapshot(
      doc(db, 'fees', 'current'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onFees(snap.data() as FeesConfig);
        } else {
          callbacks.onFees(FALLBACK_FEES);
        }
      },
      () => {
        void fetchFees().then((fees) => {
          if (active) callbacks.onFees(fees);
        });
      }
    );
    let latestVideos: VideoRecord[] = [];
    let latestMeta: Record<string, MediaMetaOverride> = {};
    const unsubVideos = onSnapshot(
      collection(db, 'videos'),
      (snap) => {
        latestVideos = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VideoRecord, 'id'>),
        }));
        callbacks.onMediaCatalog?.({
          videos: mergeCatalogVideos(latestVideos),
          mediaMeta: latestMeta,
        });
      },
      () => {
        void fetchMediaCatalog().then((catalog) => {
          if (active) {
            callbacks.onMediaCatalog?.({
              videos: mergeCatalogVideos(catalog.videos),
              mediaMeta: catalog.mediaMeta,
            });
          }
        });
      }
    );
    const unsubMeta = onSnapshot(
      collection(db, 'mediaMeta'),
      (snap) => {
        latestMeta = Object.fromEntries(
          snap.docs.map((d) => [d.id, d.data() as MediaMetaOverride])
        );
        callbacks.onMediaCatalog?.({ videos: latestVideos, mediaMeta: latestMeta });
      },
      () => {
        // Ignore mediaMeta listener errors and keep existing overrides
      }
    );
    return () => {
      active = false;
      unsubDates();
      unsubFees();
      unsubVideos();
      unsubMeta();
    };
  }

  let active = true;
  const refresh = async () => {
    try {
      const [dates, fees, catalog] = await Promise.all([
        fetchBlockedDates(),
        fetchFees(),
        fetchMediaCatalog(),
      ]);
      if (active) {
        callbacks.onBlockedDates(dates);
        callbacks.onFees(fees);
        callbacks.onMediaCatalog?.(catalog);
      }
    } catch {
      // ignore transient network glitches during dev
    }
  };
  void refresh();

  const es = new EventSource(apiUrl('/api/events'));
  es.addEventListener('update', () => {
    void refresh();
  });

  return () => {
    active = false;
    es.close();
  };
}

export async function submitBooking(payload: {
  name: string;
  phone: string;
  email?: string;
  venue?: string;
  notes?: string;
  packageId: string;
  paymentOption: 'upfront_100' | 'standard_booking';
  includeDrone: boolean;
  functionDates: FunctionDateInput[];
  customSelection?: CustomSelection | null;
}) {
  const res = await fetch(apiUrl('/api/bookings'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.message || 'Booking failed');
    (err as Error & { code?: string; status?: number }).code = json.code;
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return json as {
    ok: true;
    booking: BookingRecord;
    whatsappUrl: string;
    notificationReport: { mode: string };
  };
}

export async function runFaceSearch(payload: {
  imageBase64: string;
  albumCode?: string;
  guestHint?: string;
}) {
  const res = await fetch(apiUrl('/api/face-search'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Face search failed');
  }
  return json as {
    ok: true;
    provider: string;
    faceDataRetained: boolean;
    note?: string;
    matches: Array<{
      id: string;
      title: string;
      ceremony: string;
      url: string;
      thumbUrl?: string;
      similarity: number;
    }>;
  };
}

// ---- Admin API ----
const ADMIN_TOKEN_KEY = 'dds_admin_token';
const ADMIN_EMAIL_KEY = 'dds_admin_email';

export function getSavedAdminSession(): { token: string; email: string } | null {
  const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
  const email = sessionStorage.getItem(ADMIN_EMAIL_KEY);
  if (token && email) return { token, email };
  return null;
}

function formatFirebaseAuthError(err: unknown): Error {
  const code = typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: string }).code || '')
    : '';
  switch (code) {
    case 'auth/configuration-not-found':
    case 'auth/operation-not-allowed':
      return new Error(
        'Firebase Authentication abhi enable nahi hai. Firebase Console → Authentication → "Get started" click karein, Sign-in method me "Email/Password" enable karein, aur Users tab me admin account add karein.'
      );
    case 'auth/user-not-found':
      return new Error(
        'Ye admin email Firebase Authentication Users me nahi mila. Firebase Console → Authentication → Users me account add karein.'
      );
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return new Error('Galat email ya password. Kripya apna Firebase Admin password check karein.');
    case 'auth/too-many-requests':
      return new Error('Bahut zyada login attempts ho gaye hain. Kuch der baad dobara try karein.');
    default:
      return err instanceof Error ? err : new Error('Login failed');
  }
}

export async function adminLogin(email: string, password: string) {
  if (isFirebaseConfigured && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const token = await cred.user.getIdToken();
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      sessionStorage.setItem(ADMIN_EMAIL_KEY, cred.user.email || email);
      return { token, email: cred.user.email || email };
    } catch (err) {
      throw formatFirebaseAuthError(err);
    }
  }

  const res = await fetch(apiUrl('/api/admin/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Invalid credentials');
  }
  sessionStorage.setItem(ADMIN_TOKEN_KEY, json.token);
  sessionStorage.setItem(ADMIN_EMAIL_KEY, json.user.email);
  return { token: json.token as string, email: json.user.email as string };
}

export async function adminLogout() {
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  sessionStorage.removeItem(ADMIN_EMAIL_KEY);
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
}

async function getFreshAdminToken(fallbackToken: string): Promise<string> {
  if (isFirebaseConfigured && auth) {
    await auth.authStateReady();
    if (auth.currentUser) {
      return auth.currentUser.getIdToken();
    }
  }
  return fallbackToken;
}

export async function isAdminEmailVerified(): Promise<boolean> {
  if (!isFirebaseConfigured || !auth) return true;
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.emailVerified : true;
}

export async function sendAdminVerificationEmail(): Promise<void> {
  if (!isFirebaseConfigured || !auth) return;
  await auth.authStateReady();
  if (auth.currentUser && !auth.currentUser.emailVerified) {
    await sendEmailVerification(auth.currentUser);
  }
}

function csvEscapeCell(val: unknown): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function buildBookingsCsvClient(bookings: BookingRecord[]): string {
  const headers = [
    'Booking ID',
    'Created At',
    'Status',
    'Name',
    'Phone',
    'Email',
    'Venue',
    'Package',
    'Payment Option',
    'Drone Included',
    'Function Dates',
    'Total INR',
  ];
  const rows = bookings.map((b) => [
    b.id,
    b.createdAt,
    b.status,
    b.name,
    b.phone,
    b.email || '',
    b.venue || '',
    b.packageName,
    b.paymentOption,
    b.includeDrone ? 'Yes' : 'No',
    (b.functionDates || []).map((f) => `${f.ceremonyLabel}: ${f.date}`).join(' | '),
    b.totalAmount,
  ]);
  return [headers, ...rows].map((row) => row.map(csvEscapeCell).join(',')).join('\n');
}

async function fetchAdminDashboardFromFirestore() {
  if (!db) throw new Error('Firestore not configured');
  const [bookingsSnap, datesSnap, feesSnap, logsSnap] = await Promise.all([
    getDocs(query(collection(db, 'bookings'), orderBy('createdAt', 'desc'))),
    getDocs(collection(db, 'blockedDates')),
    getDoc(doc(db, 'fees', 'current')),
    getDocs(query(collection(db, 'notificationLogs'), orderBy('createdAt', 'desc'))).catch(() => null),
  ]);
  return {
    ok: true as const,
    bookings: bookingsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookingRecord, 'id'>) })),
    blockedDates: datesSnap.docs.map((d) => ({
      date: d.id,
      ...(d.data() as Omit<BlockedDateEntry, 'date'>),
    })),
    fees: feesSnap.exists() ? (feesSnap.data() as FeesConfig) : FALLBACK_FEES,
    notificationLogs: logsSnap ? logsSnap.docs.slice(0, 30).map((d) => d.data()) : [],
  };
}

export async function fetchAdminDashboard(token: string) {
  const authToken = await getFreshAdminToken(token);
  try {
    const res = await fetch(apiUrl('/api/admin/bookings'), {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const json = await safeJson<{
      ok: true;
      bookings: BookingRecord[];
      blockedDates: BlockedDateEntry[];
      fees: FeesConfig;
      notificationLogs: Array<Record<string, unknown>>;
      message?: string;
    }>(res);
    if (res.ok && json) return json;
    if (res.status === 401 || res.status === 403) {
      throw new Error(json?.message || 'Unauthorized');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Unauthorized') throw err;
  }
  if (isFirebaseConfigured && db && auth?.currentUser) {
    return fetchAdminDashboardFromFirestore();
  }
  throw new Error('Admin backend unreachable');
}

export async function adminUpdateBookingStatus(
  token: string,
  bookingId: string,
  status: BookingRecord['status']
) {
  const authToken = await getFreshAdminToken(token);
  try {
    const res = await fetch(apiUrl(`/api/admin/bookings/${encodeURIComponent(bookingId)}/status`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    const json = await safeJson<{ ok?: boolean; message?: string }>(res);
    if (res.ok && json) return json;
    if (res.status === 401 || res.status === 403) {
      throw new Error(json?.message || 'Status update failed');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Status update failed') throw err;
  }

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const firestore = db;
    await runTransaction(firestore, async (tx) => {
      const bookingRef = doc(firestore, 'bookings', bookingId);
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) throw new Error('Booking not found');
      const booking = bookingSnap.data() as BookingRecord;
      tx.set(bookingRef, { ...booking, status, updatedAt: new Date().toISOString() });
      for (const fn of booking.functionDates || []) {
        const dateRef = doc(firestore, 'blockedDates', fn.date);
        if (status === 'cancelled') {
          tx.delete(dateRef);
        } else {
          tx.set(dateRef, {
            date: fn.date,
            status: status === 'confirmed' ? 'confirmed' : 'pending',
            bookingId,
            ceremony: fn.ceremonyLabel,
            reason: `${fn.ceremonyLabel} (${status})`,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    });
    return { ok: true };
  }
  throw new Error('Status update failed');
}

export async function adminToggleBlockedDate(
  token: string,
  payload: { date: string; blocked: boolean; reason?: string }
) {
  const authToken = await getFreshAdminToken(token);
  try {
    const res = await fetch(apiUrl('/api/admin/blocked-dates'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await safeJson<{ ok?: boolean; message?: string }>(res);
    if (res.ok && json) return json;
    if (res.status === 401 || res.status === 403) {
      throw new Error(json?.message || 'Failed to update date');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Failed to update date') throw err;
  }

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const dateRef = doc(db, 'blockedDates', payload.date);
    if (payload.blocked) {
      await setDoc(dateRef, {
        date: payload.date,
        status: 'blocked',
        reason: payload.reason || 'Offline Studio Booking',
        updatedAt: new Date().toISOString(),
      });
    } else {
      await deleteDoc(dateRef);
    }
    return { ok: true };
  }
  throw new Error('Failed to update date');
}

export async function adminSaveFees(token: string, fees: FeesConfig) {
  const authToken = await getFreshAdminToken(token);
  try {
    const res = await fetch(apiUrl('/api/admin/fees'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(fees),
    });
    const json = await safeJson<{ ok: true; fees: FeesConfig; message?: string }>(res);
    if (res.ok && json) return json;
    if (res.status === 401 || res.status === 403) {
      throw new Error(json?.message || 'Failed to save fees');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Failed to save fees') throw err;
  }

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const updated: FeesConfig = {
      ...fees,
      version: Number(fees.version || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'fees', 'current'), updated);
    return { ok: true as const, fees: updated };
  }
  throw new Error('Failed to save fees');
}

export async function adminDownloadCsv(token: string) {
  const authToken = await getFreshAdminToken(token);
  let csvText = '';
  try {
    const res = await fetch(apiUrl('/api/admin/bookings.csv'), {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.toLowerCase().includes('text/csv')) {
      csvText = await res.text();
    }
  } catch {
    // Fallback to Firestore below
  }
  if (!csvText && isFirebaseConfigured && db && auth?.currentUser) {
    const dash = await fetchAdminDashboardFromFirestore();
    csvText = buildBookingsCsvClient(dash.bookings);
  }
  if (!csvText) throw new Error('Failed to export CSV');
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `deep-digital-studio-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function adminUpdateMedia(
  token: string,
  id: string,
  payload: {
    kind: 'photo' | 'video';
    hidden?: boolean;
    featured?: boolean;
    order?: number;
    category?: string;
  }
) {
  const authToken = await getFreshAdminToken(token);
  try {
    const res = await fetch(apiUrl(`/api/admin/media/${encodeURIComponent(id)}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await safeJson<{ ok?: boolean; message?: string }>(res);
    if (res.ok && json) return json;
    if (res.status === 401 || res.status === 403) {
      throw new Error(json?.message || 'Media update failed');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Media update failed') throw err;
  }

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const colName = payload.kind === 'video' ? 'videos' : 'mediaMeta';
    const ref = doc(db, colName, id);
    const snap = await getDoc(ref);
    const fallbackBase =
      payload.kind === 'video' ? FALLBACK_VIDEOS.find((v) => v.id === id) || {} : {};
    const prev = snap.exists() ? snap.data() : fallbackBase;
    await setDoc(ref, {
      ...prev,
      id,
      ...(payload.hidden !== undefined ? { hidden: payload.hidden } : {}),
      ...(payload.featured !== undefined ? { featured: payload.featured } : {}),
      ...(payload.order !== undefined ? { order: payload.order } : {}),
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  }
  throw new Error('Media update failed');
}

export async function adminAddVideoOrReel(video: VideoRecord) {
  if (isFirebaseConfigured && db && auth?.currentUser) {
    const ref = doc(db, 'videos', video.id);
    await setDoc(ref, {
      ...video,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  }
  throw new Error('Firebase Admin login required to save new video/reel');
}

export async function adminSyncYoutubeNow(token: string) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl('/api/admin/sync-youtube'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'YouTube sync failed');
  return json as { ok: true; totalVideos: number; fetchedFromLiveFeed: number; syncedAt: string };
}
