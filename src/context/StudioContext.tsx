import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  FALLBACK_FEES,
  fetchAssetsManifest,
  subscribeLiveStudioData,
} from '../lib/api';
import { mergeCatalogVideos } from '../lib/mediaCatalog';
import type {
  AssetsManifest,
  BlockedDateEntry,
  FeesConfig,
  MediaItem,
  MediaMetaOverride,
  VideoRecord,
} from '../types/studio';

interface StudioContextValue {
  fees: FeesConfig;
  blockedDates: BlockedDateEntry[];
  blockedMap: Map<string, BlockedDateEntry>;
  manifest: AssetsManifest;
  allPhotos: MediaItem[];
  allVideos: MediaItem[];
  visiblePhotos: MediaItem[];
  visibleReels: MediaItem[];
  visibleInstagramReels: MediaItem[];
  visibleFilms: MediaItem[];
  manifestLoaded: boolean;
  isLiveReady: boolean;
}

const StudioContext = createContext<StudioContextValue>({
  fees: FALLBACK_FEES,
  blockedDates: [],
  blockedMap: new Map(),
  manifest: { generatedAt: '', sourceFolder: '/assets', photos: [], videos: [] },
  allPhotos: [],
  allVideos: [],
  visiblePhotos: [],
  visibleReels: [],
  visibleInstagramReels: [],
  visibleFilms: [],
  manifestLoaded: false,
  isLiveReady: false,
});

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [fees, setFees] = useState<FeesConfig>(FALLBACK_FEES);
  const [blockedDates, setBlockedDates] = useState<BlockedDateEntry[]>([]);
  const [manifest, setManifest] = useState<AssetsManifest>({
    generatedAt: '',
    sourceFolder: '/assets',
    photos: [],
    videos: [],
  });
  const [rawVideos, setRawVideos] = useState<VideoRecord[]>(() => mergeCatalogVideos([]));
  const [mediaMeta, setMediaMeta] = useState<Record<string, MediaMetaOverride>>({});
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [isLiveReady, setIsLiveReady] = useState(false);

  useEffect(() => {
    void fetchAssetsManifest()
      .then(setManifest)
      .finally(() => setManifestLoaded(true));
    const unsubscribe = subscribeLiveStudioData({
      onBlockedDates: (dates) => {
        setBlockedDates(dates);
        setIsLiveReady(true);
      },
      onFees: (nextFees) => {
        setFees(nextFees);
        setIsLiveReady(true);
      },
      onMediaCatalog: ({ videos, mediaMeta: nextMeta }) => {
        setRawVideos(mergeCatalogVideos(videos));
        setMediaMeta(nextMeta);
      },
    });
    return unsubscribe;
  }, []);

  const blockedMap = useMemo(() => {
    const map = new Map<string, BlockedDateEntry>();
    for (const entry of blockedDates) {
      if (entry.status !== 'available') {
        map.set(entry.date, entry);
      }
    }
    return map;
  }, [blockedDates]);

  const allPhotos = useMemo(() => {
    return manifest.photos
      .map((p, idx) => {
        const meta = mediaMeta[p.id];
        return {
          ...p,
          hidden: Boolean(meta?.hidden),
          featured: Boolean(meta?.featured),
          order: meta?.order ?? idx + 1,
          category: meta?.category || p.category,
        };
      })
      .sort((a, b) => {
        if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
        return Number(a.order ?? 999) - Number(b.order ?? 999);
      });
  }, [manifest.photos, mediaMeta]);

  const allVideos = useMemo(() => {
    return rawVideos
      .map((v, idx) => {
        const isIg =
          v.platform === 'instagram' || Boolean(v.instagramCode) || v.id.startsWith('ig-');
        const igCode = v.instagramCode || (v.id.startsWith('ig-') ? v.id.slice(3) : '');
        return {
          id: v.id,
          type: 'video' as const,
          platform: (isIg ? 'instagram' : 'youtube') as 'instagram' | 'youtube',
          title: v.title,
          category: v.category || (isIg ? 'instagram' : v.isShort ? 'reels' : 'films'),
          url: isIg
            ? `https://www.instagram.com/reel/${igCode}/embed/`
            : `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`,
          thumbUrl: v.thumbnail,
          posterUrl: v.thumbnail,
          youtubeId: isIg ? undefined : v.id,
          instagramCode: isIg ? igCode : undefined,
          externalUrl:
            v.externalUrl ||
            (isIg
              ? `https://www.instagram.com/deepdigitalstudio_rewa/reel/${igCode}/`
              : `https://www.youtube.com/watch?v=${v.id}`),
          isShort: isIg ? true : Boolean(v.isShort),
          duration: v.duration || (isIg ? 'IG Reel' : ''),
          hidden: Boolean(v.hidden),
          featured: Boolean(v.featured),
          order: v.order ?? idx + 1,
        };
      })
      .sort((a, b) => {
        if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
        return Number(a.order ?? 999) - Number(b.order ?? 999);
      });
  }, [rawVideos]);

  const visiblePhotos = useMemo(
    () => allPhotos.filter((p) => !p.hidden),
    [allPhotos]
  );

  const visibleReels = useMemo(
    () =>
      allVideos.filter(
        (v) =>
          !v.hidden &&
          v.platform !== 'instagram' &&
          (v.isShort || v.category === 'reels')
      ),
    [allVideos]
  );

  const visibleInstagramReels = useMemo(
    () => allVideos.filter((v) => !v.hidden && v.platform === 'instagram'),
    [allVideos]
  );

  const visibleFilms = useMemo(
    () =>
      allVideos.filter(
        (v) =>
          !v.hidden &&
          v.platform !== 'instagram' &&
          !v.isShort &&
          v.category !== 'reels'
      ),
    [allVideos]
  );

  return (
    <StudioContext.Provider
      value={{
        fees,
        blockedDates,
        blockedMap,
        manifest,
        allPhotos,
        allVideos,
        visiblePhotos,
        visibleReels,
        visibleInstagramReels,
        visibleFilms,
        manifestLoaded,
        isLiveReady,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  return useContext(StudioContext);
}
