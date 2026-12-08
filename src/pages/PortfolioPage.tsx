import { Link } from 'react-router-dom';
import { ScanFace } from 'lucide-react';
import { STUDIO } from '../lib/api';
import { useStudio } from '../context/StudioContext';
import { ReelGallery } from '../components/ReelGallery';

export function PortfolioPage() {
  const { visiblePhotos, visibleReels, visibleInstagramReels, visibleFilms } = useStudio();
  const allVisibleVideos = [...visibleReels, ...visibleInstagramReels, ...visibleFilms];

  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img
            src="/assets/photos/haldi/thumbs/haldi-amp-mehendi.webp"
            alt="Deep Digital Studio wedding portfolio"
          />
        </div>
        <div className="wrap">
          <span className="eyebrow">Portfolio, Films &amp; Reels</span>
          <h1>
            Every rasm, <span className="it">remembered</span>
          </h1>
          <p className="lead">
            Studio ke asli WebP wedding frames, YouTube Reels &amp; 4K films (@Deepunfilterd), aur
            Instagram Reels (@deepdigitalstudio_rewa) — sab ek hi gallery me.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Selected Work</span>
              <h2>
                Gallery &amp; <span className="it">Reels</span>
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <a
                className="btn btn-ghost btn-sm"
                href={STUDIO.instagram}
                target="_blank"
                rel="noreferrer"
              >
                Instagram @deepdigitalstudio_rewa
              </a>
              <a
                className="btn btn-ghost btn-sm"
                href={STUDIO.youtube}
                target="_blank"
                rel="noreferrer"
              >
                YouTube @Deepunfilterd
              </a>
              <Link className="btn btn-ghost btn-sm" to="/face-search">
                <ScanFace size={15} /> Find My Photos (AI)
              </Link>
              <Link className="btn btn-gold btn-sm" to="/packages">
                Check Date Availability
              </Link>
            </div>
          </div>

          <ReelGallery videos={allVisibleVideos} photos={visiblePhotos} showFilters />
        </div>
      </section>
    </>
  );
}
