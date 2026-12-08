import { Link } from 'react-router-dom';
import { ScanFace } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { ReelGallery } from '../components/ReelGallery';

export function PortfolioPage() {
  const { visiblePhotos, visibleReels, visibleFilms } = useStudio();
  const allVisibleVideos = [...visibleReels, ...visibleFilms];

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
            Studio ke asli WebP wedding frames, vertical YouTube Reels aur 4K films — thumbnails
            pehle load hote hain taaki mobile par gallery 1 second se kam me khule.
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
