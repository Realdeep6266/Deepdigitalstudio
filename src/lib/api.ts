import { collection, doc, onSnapshot } from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from './firebase';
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
        if (snap.empty) {
          void fetchMediaCatalog().then((catalog) => {
            if (active && catalog.videos.length > 0 && latestVideos.length === 0) {
              latestVideos = catalog.videos;
              callbacks.onMediaCatalog?.({ videos: latestVideos, mediaMeta: latestMeta });
            }
          });
        }
        latestVideos = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VideoRecord, 'id'>) }))
          .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999));
        callbacks.onMediaCatalog?.({ videos: latestVideos, mediaMeta: latestMeta });
      },
      () => {
        void fetchMediaCatalog().then((catalog) => {
          if (active) callbacks.onMediaCatalog?.(catalog);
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

export async function adminLogin(email: string, password: string) {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    sessionStorage.setItem(ADMIN_EMAIL_KEY, cred.user.email || email);
    return { token, email: cred.user.email || email };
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
  if (isFirebaseConfigured && auth?.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return fallbackToken;
}

export async function fetchAdminDashboard(token: string) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl('/api/admin/bookings'), {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unauthorized');
  return json as {
    ok: true;
    bookings: BookingRecord[];
    blockedDates: BlockedDateEntry[];
    fees: FeesConfig;
    notificationLogs: Array<Record<string, unknown>>;
  };
}

export async function adminUpdateBookingStatus(
  token: string,
  bookingId: string,
  status: BookingRecord['status']
) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl(`/api/admin/bookings/${encodeURIComponent(bookingId)}/status`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ status }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Status update failed');
  return json;
}

export async function adminToggleBlockedDate(
  token: string,
  payload: { date: string; blocked: boolean; reason?: string }
) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl('/api/admin/blocked-dates'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to update date');
  return json;
}

export async function adminSaveFees(token: string, fees: FeesConfig) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl('/api/admin/fees'), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(fees),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to save fees');
  return json as { ok: true; fees: FeesConfig };
}

export async function adminDownloadCsv(token: string) {
  const authToken = await getFreshAdminToken(token);
  const res = await fetch(apiUrl('/api/admin/bookings.csv'), {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (!res.ok) throw new Error('Failed to export CSV');
  const blob = await res.blob();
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
  const res = await fetch(apiUrl(`/api/admin/media/${encodeURIComponent(id)}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Media update failed');
  return json;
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
