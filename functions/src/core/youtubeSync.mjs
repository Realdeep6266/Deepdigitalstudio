export const YOUTUBE_CHANNEL_ID = 'UCL7-seWZLITPw-oAhEFrgUA';

export function inferVideoCategory(title, durationStr = '', isShort = false) {
  const lower = String(title || '').toLowerCase();
  if (isShort || lower.includes('#shorts')) return 'reels';
  if (lower.includes('haldi')) return 'haldi';
  if (lower.includes('mehandi') || lower.includes('mehndi')) return 'mehndi';
  if (lower.includes('tilak')) return 'tilak';
  if (lower.includes('engage')) return 'engagement';
  if (lower.includes('reel') || durationStr === '0:36' || durationStr === '0:39') return 'reels';
  return 'films';
}

// Initial verified catalog from https://www.youtube.com/@Deepunfilterd (23 Videos + 4 Shorts)
export const SEED_VIDEOS = [
  // Shorts / Vertical Reels
  { id: 'rN7_n05KiTs', title: 'Drone Love 🥰❤🩹 #drone #village', duration: 'Short', isShort: true, category: 'reels' },
  { id: '67UbdGIbwx0', title: "Don't Miss This Video Agar Rewa Se Ho To ⚠️😎 #shorts #viral", duration: 'Short', isShort: true, category: 'reels' },
  { id: 'mWHHYpablOI', title: 'Drone FREE!? Only First 10 Couples 🚁❤️', duration: 'Short', isShort: true, category: 'reels' },
  { id: '2kRvvsEtwco', title: 'Can’t stop myself from vibing 😩🔥 #bhojpuri #yoyo #maniac', duration: 'Short', isShort: true, category: 'reels' },
  // Short vertical-style reels in uploads
  { id: 'iPe67hrPiXM', title: 'COUPLES Reels', duration: '0:36', isShort: true, category: 'reels' },
  { id: 'sFSo_ucfCbk', title: 'Alishiba Haldi Ceremony 2026 | Cinematic Haldi Film | Deep Digital Studio', duration: '0:39', isShort: true, category: 'haldi' },
  { id: 'mhJ_ftLwHZM', title: 'Johny ❤️ Alishiba Wedding Teaser 2026 | A Cinematic Love Story | Deep Digital Studio', duration: '0:59', isShort: true, category: 'reels' },
  // Wedding Films & Teasers
  { id: 'fF4bsbS2Mt0', title: 'ANIKET & VAISHALI TEASER', duration: '1:08', isShort: false, category: 'films' },
  { id: '5oEVMhELTC0', title: 'Raj ❤️ Kajal | A Cinematic Wedding Teaser 2026 | Deep Digital Studio Rewa', duration: '1:33', isShort: false, category: 'films' },
  { id: 'k4FbQT-CVlI', title: 'SHIVAM REWA', duration: '1:15', isShort: false, category: 'films' },
  { id: 'dYOl1DquwBM', title: 'SANSO KI MALA', duration: '1:31', isShort: false, category: 'films' },
  { id: 'Dt9q2K0LDxw', title: 'REEL 1', duration: '3:41', isShort: false, category: 'reels' },
  { id: 'HetTex0sasc', title: 'Neetesh ❤️ Ani | Cinematic Wedding Film | Deep Digital Studio | Rewa 2026', duration: '7:59', isShort: false, category: 'films' },
  { id: '9jInyFtx2CM', title: 'Haldi Ceremony Cinematic Shoot | Deep Digital Studio #haldi', duration: '7:40', isShort: false, category: 'haldi' },
  { id: 'YoTK0aR4XU8', title: 'HALDI SANDEEP', duration: '8:12', isShort: false, category: 'haldi' },
  { id: '7TPhALezJIc', title: 'HALDI ANI', duration: '11:31', isShort: false, category: 'haldi' },
  { id: 'CQ0iGFFiivg', title: 'SHIVAM SINGH REWA HALDI', duration: '13:40', isShort: false, category: 'haldi' },
  { id: 'iVS9lXr0YMw', title: 'NEW TILAK SHIVAM REWA', duration: '10:44', isShort: false, category: 'tilak' },
  { id: 't7P_EvTbLWE', title: 'TILAK', duration: '12:19', isShort: false, category: 'tilak' },
  { id: 'fZdmW8sPo5g', title: 'Alishiba Mehendi Ceremony 2026 💚 | Full Mehendi Highlights | Wedding Vibes', duration: '14:22', isShort: false, category: 'mehndi' },
  { id: 'JNmUnEUK8hk', title: 'MEHANDI ANI', duration: '28:00', isShort: false, category: 'mehndi' },
  { id: 'i7MvqZPPivk', title: 'ASTIK NEHA ENGAGEMENT SHOOT', duration: '13:27', isShort: false, category: 'engagement' },
  { id: 'hTb9sPvAjG4', title: 'SONU & JYOTI FINAL WEDDING VIDEO', duration: '1:03:00', isShort: false, category: 'films' },
  { id: 'jXB35OwkXTE', title: 'ANIKET VAISHALI WEDDING VIDEO', duration: '1:12:00', isShort: false, category: 'films' },
  { id: 'MzJj4BJkVoM', title: 'Aakash ❤️ Shivani Wedding Film 2026 | Cinematic Wedding Video | DEEP DIGITAL STUDIO REWA', duration: '1:31:00', isShort: false, category: 'films' },
  { id: 'vKCJC4n57Ts', title: 'Ankit & Pragati Wedding Film | Cinematic Wedding Video 2026 | Deep Digital Studio', duration: '1:36:00', isShort: false, category: 'films' },
  { id: 'iVPSp__62IA', title: 'ASHISH & LALITA FINAL WEDDING VIDEO', duration: '1:52:00', isShort: false, category: 'films' },
].map((v, idx) => ({
  ...v,
  thumbnail: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
  order: idx + 1,
  featured: idx === 0 || v.id === 'vKCJC4n57Ts' || v.id === '5oEVMhELTC0',
  hidden: false,
}));

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseYoutubeIsoDuration(iso) {
  const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  if (h > 0) return `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

/**
 * Fetches latest uploads from YouTube (Data API v3 uploads playlist if YOUTUBE_API_KEY
 * is set, or the public YouTube Atom RSS feed for channel UCL7-seWZLITPw-oAhEFrgUA).
 * Merges into Firestore `videos` collection while preserving admin hide/feature/order settings.
 */
export async function syncYoutubeChannelToDb(db) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const fetched = [];

  try {
    if (apiKey) {
      const playlistId = `UU${YOUTUBE_CHANNEL_ID.slice(2)}`;
      const plUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${playlistId}&key=${apiKey}`;
      const plResp = await fetch(plUrl);
      if (plResp.ok) {
        const plJson = await plResp.json();
        const ids = (plJson.items || [])
          .map((it) => it.contentDetails?.videoId)
          .filter(Boolean);
        if (ids.length > 0) {
          const detUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${ids.join(',')}&key=${apiKey}`;
          const detResp = await fetch(detUrl);
          if (detResp.ok) {
            const detJson = await detResp.json();
            for (const item of detJson.items || []) {
              const title = item.snippet?.title || '';
              const dur = parseYoutubeIsoDuration(item.contentDetails?.duration);
              const isShort =
                title.toLowerCase().includes('#shorts') ||
                (dur.startsWith('0:') && Number(dur.split(':')[1]) <= 60);
              fetched.push({
                id: item.id,
                title,
                duration: isShort ? 'Short' : dur,
                thumbnail:
                  item.snippet?.thumbnails?.high?.url ||
                  `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
                publishedAt: item.snippet?.publishedAt || '',
                isShort,
                category: inferVideoCategory(title, dur, isShort),
              });
            }
          }
        }
      }
    }

    if (fetched.length === 0) {
      const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;
      const resp = await fetch(rssUrl);
      if (resp.ok) {
        const xml = await resp.text();
        const entries = xml.split('<entry>').slice(1);
        for (const entry of entries) {
          const idM = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
          const titleM = entry.match(/<title>([^<]+)<\/title>/);
          const pubM = entry.match(/<published>([^<]+)<\/published>/);
          const linkM = entry.match(/<link[^>]+href="([^"]+)"/);
          if (!idM) continue;
          const id = idM[1].trim();
          const title = decodeXmlEntities(titleM ? titleM[1].trim() : id);
          const isShort =
            Boolean(linkM && linkM[1].includes('/shorts/')) ||
            title.toLowerCase().includes('#shorts');
          fetched.push({
            id,
            title,
            duration: isShort ? 'Short' : '',
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
            publishedAt: pubM ? pubM[1].trim() : '',
            isShort,
            category: inferVideoCategory(title, '', isShort),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[youtubeSync] Live fetch warning:', err instanceof Error ? err.message : err);
  }

  const existingSnap = await db.collection('videos').get();
  const existingMap = new Map(existingSnap.docs.map((d) => [d.id, d.data()]));

  // Combine seed + newly fetched items so nothing already cataloged is lost
  const mergedMap = new Map();
  for (const v of SEED_VIDEOS) {
    mergedMap.set(v.id, v);
  }
  for (const v of fetched) {
    const prev = mergedMap.get(v.id) || {};
    mergedMap.set(v.id, {
      ...prev,
      ...v,
      duration: v.duration || prev.duration || (v.isShort ? 'Short' : ''),
      isShort: prev.isShort ?? v.isShort,
      category: prev.category || v.category,
    });
  }

  const nowIso = new Date().toISOString();
  let orderCounter = existingSnap.docs.length + 1;
  for (const [id, item] of mergedMap.entries()) {
    const prevDb = existingMap.get(id);
    await db.doc(`videos/${id}`).set({
      id,
      title: item.title,
      thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: item.duration || '',
      isShort: Boolean(item.isShort),
      category: item.category || 'films',
      publishedAt: item.publishedAt || prevDb?.publishedAt || '',
      hidden: prevDb?.hidden ?? item.hidden ?? false,
      featured: prevDb?.featured ?? item.featured ?? false,
      order: prevDb?.order ?? item.order ?? orderCounter++,
      updatedAt: nowIso,
    });
  }

  return {
    ok: true,
    channelId: YOUTUBE_CHANNEL_ID,
    totalVideos: mergedMap.size,
    fetchedFromLiveFeed: fetched.length,
    syncedAt: nowIso,
  };
}

export async function listCatalogMedia(db) {
  const [videosSnap, metaSnap] = await Promise.all([
    db.collection('videos').get(),
    db.collection('mediaMeta').get(),
  ]);

  let videos = videosSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (videos.length === 0) {
    for (const v of SEED_VIDEOS) {
      await db.doc(`videos/${v.id}`).set(v);
    }
    videos = SEED_VIDEOS;
  }
  videos.sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999));

  const mediaMeta = Object.fromEntries(metaSnap.docs.map((d) => [d.id, d.data()]));
  return { videos, mediaMeta };
}

export async function updateMediaControl(db, { id, kind, hidden, featured, order, category }) {
  if (!id) {
    return { ok: false, status: 400, message: 'Media ID is required.' };
  }
  const nowIso = new Date().toISOString();

  if (kind === 'video') {
    const ref = db.doc(`videos/${id}`);
    const snap = await ref.get();
    if (!snap.exists) {
      return { ok: false, status: 404, message: 'Video not found.' };
    }
    const prev = snap.data();
    const next = {
      ...prev,
      hidden: hidden !== undefined ? Boolean(hidden) : Boolean(prev.hidden),
      featured: featured !== undefined ? Boolean(featured) : Boolean(prev.featured),
      order: order !== undefined && Number.isFinite(Number(order)) ? Number(order) : Number(prev.order ?? 999),
      category: category || prev.category || 'films',
      updatedAt: nowIso,
    };
    await ref.set(next);
    return { ok: true, status: 200, item: next };
  }

  const metaRef = db.doc(`mediaMeta/${id}`);
  const metaSnap = await metaRef.get();
  const prevMeta = metaSnap.exists ? metaSnap.data() : {};
  const nextMeta = {
    id,
    hidden: hidden !== undefined ? Boolean(hidden) : Boolean(prevMeta.hidden),
    featured: featured !== undefined ? Boolean(featured) : Boolean(prevMeta.featured),
    order: order !== undefined && Number.isFinite(Number(order)) ? Number(order) : Number(prevMeta.order ?? 999),
    category: category || prevMeta.category || undefined,
    updatedAt: nowIso,
  };
  await metaRef.set(nextMeta);
  return { ok: true, status: 200, item: nextMeta };
}
