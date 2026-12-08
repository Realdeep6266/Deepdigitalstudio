import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Play, Sparkles, X } from 'lucide-react';
import type { MediaItem } from '../types/studio';
import { STUDIO } from '../lib/api';
import { useStudio } from '../context/StudioContext';

interface ReelGalleryProps {
  videos: MediaItem[];
  photos: MediaItem[];
  showFilters?: boolean;
  maxItems?: number;
  layoutMode?: 'mixed' | 'reels-only' | 'films-only';
  initialFilter?: string;
}

const FILTER_CHIPS = [
  { key: 'all', label: 'All' },
  { key: 'instagram', label: 'Instagram Reels' },
  { key: 'reels', label: 'All Reels' },
  { key: 'films', label: 'Wedding Films' },
  { key: 'haldi', label: 'Haldi' },
  { key: 'mehndi', label: 'Mehndi' },
  { key: 'wedding', label: 'Wedding' },
  { key: 'pre-wedding', label: 'Pre-Wedding' },
];

export function ReelGallery({
  videos,
  photos,
  showFilters = true,
  maxItems,
  layoutMode = 'mixed',
  initialFilter = 'all',
}: ReelGalleryProps) {
  const { manifestLoaded } = useStudio();
  const [filter, setFilter] = useState<string>(initialFilter);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [visibleLimit, setVisibleLimit] = useState<number>(24);

  const items = useMemo(() => {
    if (layoutMode === 'reels-only') {
      const reels = videos.filter((v) => v.isShort || v.category === 'reels');
      return maxItems ? reels.slice(0, maxItems) : reels;
    }
    if (layoutMode === 'films-only') {
      const films = videos.filter((v) => !v.isShort && v.category !== 'reels');
      return maxItems ? films.slice(0, maxItems) : films;
    }

    const ytReels = videos.filter(
      (v) => v.platform !== 'instagram' && (v.isShort || v.category === 'reels')
    );
    const igReels = videos.filter((v) => v.platform === 'instagram');
    const films = videos.filter(
      (v) => v.platform !== 'instagram' && !v.isShort && v.category !== 'reels'
    );

    let list: MediaItem[] = [];
    if (filter === 'all') {
      list = [...ytReels, ...igReels.slice(0, 6), ...films.slice(0, 6), ...photos];
    } else if (filter === 'instagram') {
      list = igReels;
    } else if (filter === 'reels') {
      list = [...ytReels, ...igReels];
    } else if (filter === 'films') {
      list = films;
    } else if (filter === 'haldi') {
      list = [...videos, ...photos].filter(
        (i) => i.category === 'haldi' || i.url.includes('haldi-amp-mehendi')
      );
    } else if (filter === 'mehndi') {
      list = [...videos, ...photos].filter(
        (i) => i.category === 'mehndi' || i.url.includes('haldi-amp-mehendi')
      );
    } else {
      list = [...videos, ...photos].filter((i) => i.category === filter);
    }

    return maxItems ? list.slice(0, maxItems) : list;
  }, [videos, photos, filter, maxItems, layoutMode]);

  const activeItem = activeIndex !== null ? items[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items.length]);

  const gridClass = layoutMode === 'films-only' ? 'films-grid' : 'reel-grid';

  return (
    <div>
      {showFilters && (
        <div className="tabs" role="tablist" aria-label="Gallery categories">
          {FILTER_CHIPS.map((cat) => (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={filter === cat.key}
              className={`tab-btn ${filter === cat.key ? 'active' : ''}`}
              onClick={() => {
                setFilter(cat.key);
                setActiveIndex(null);
                setVisibleLimit(24);
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {!manifestLoaded && items.length === 0 ? (
        <div className={gridClass} aria-busy="true" aria-label="Loading gallery">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="reel-card" style={{ opacity: 0.55 }}>
              <div className="reel-media blur-placeholder" />
              <div className="reel-body">
                <span>Loading...</span>
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center' }}>
          <p className="lead" style={{ marginInline: 'auto' }}>
            Is category me abhi koi items visible nahi hain.
          </p>
        </div>
      ) : (
        <>
        <div className={gridClass}>
          {(maxItems ? items : items.slice(0, visibleLimit)).map((item, idx) => {
            const thumbSrc =
              item.type === 'video'
                ? item.thumbUrl || item.posterUrl || ''
                : item.thumbUrl || item.url;
            const isLoaded = Boolean(loadedMap[item.id]);
            const mediaClass =
              layoutMode === 'films-only' || (item.type === 'video' && !item.isShort)
                ? 'film-thumb-media'
                : 'reel-media';

            return (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                className="reel-card"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Open ${item.title}`}
              >
                <div className={`${mediaClass} blur-placeholder`}>
                  <img
                    src={thumbSrc}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className={isLoaded ? 'img-loaded' : 'img-blur'}
                    onLoad={() =>
                      setLoadedMap((prev) =>
                        prev[item.id] ? prev : { ...prev, [item.id]: true }
                      )
                    }
                  />
                  {item.type === 'video' && (
                    <div className="reel-play-overlay">
                      <span className="reel-play-circle">
                        <Play size={22} fill="currentColor" style={{ marginLeft: 2 }} />
                      </span>
                    </div>
                  )}
                  {item.duration && (
                    <span className="dur-badge">{item.duration}</span>
                  )}
                </div>
                <div className="reel-body">
                  <h3>{item.title}</h3>
                  <span className="reel-tag">
                    {item.type === 'video'
                      ? item.platform === 'instagram'
                        ? 'Instagram Reel'
                        : item.isShort
                        ? 'YouTube Reel'
                        : 'Film'
                      : item.category}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {!maxItems && items.length > visibleLimit && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.75rem' }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setVisibleLimit((prev) => prev + 24)}
            >
              Load More ({items.length - visibleLimit} remaining)
            </button>
          </div>
        )}
        </>
      )}

      {activeItem && activeIndex !== null && (
        <div
          className="fs-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveIndex(null);
          }}
        >
          <div
            className={`fs-player-shell ${
              activeItem.type === 'photo' || !activeItem.isShort ? 'photo-mode' : ''
            }`}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <span className="eyebrow" style={{ fontSize: '0.62rem' }}>
                  {activeItem.category}
                </span>
                <h3
                  style={{
                    fontSize: '1.15rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeItem.title}
                </h3>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveIndex(null)}
                aria-label="Close fullscreen player"
              >
                <X size={16} />
              </button>
            </div>

            <div className="fs-media-box">
              {activeItem.type === 'video' ? (
                activeItem.platform === 'instagram' ? (
                  <iframe
                    key={activeItem.id}
                    src={activeItem.url}
                    title={activeItem.title}
                    loading="lazy"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                    style={{
                      width: '100%',
                      height: 'min(74svh, 640px)',
                      border: 0,
                      display: 'block',
                      background: '#fff',
                    }}
                  />
                ) : (
                  <iframe
                    key={activeItem.id}
                    src={`https://www.youtube-nocookie.com/embed/${activeItem.youtubeId || activeItem.id}?autoplay=1&rel=0`}
                    title={activeItem.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{
                      width: '100%',
                      height: activeItem.isShort ? 'min(74svh, 640px)' : 'min(62svh, 500px)',
                      border: 0,
                      display: 'block',
                    }}
                  />
                )
              ) : (
                <img src={activeItem.url} alt={activeItem.title} />
              )}
            </div>

            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.55rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setActiveIndex((activeIndex - 1 + items.length) % items.length)
                }
              >
                <ChevronLeft size={16} /> Prev
              </button>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {activeItem.externalUrl && (
                  <a
                    className="btn btn-ghost btn-sm"
                    href={activeItem.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} />{' '}
                    {activeItem.platform === 'instagram' ? 'Open on Instagram' : 'Open on YouTube'}
                  </a>
                )}
                <a
                  className="btn btn-gold btn-sm"
                  href={`https://wa.me/${STUDIO.whatsappNumber}?text=${encodeURIComponent(
                    `Namaste Deep Digital Studio! Mujhe "${activeItem.title}" jaisi wedding coverage chahiye.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Sparkles size={14} /> Book Similar
                </a>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
