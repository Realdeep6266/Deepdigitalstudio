import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Check, Film, Phone, Play, ScanFace, Sparkles, VolumeX, X } from 'lucide-react';
import { CEREMONIES, formatINR, PACKAGE_COVERS, STUDIO } from '../lib/api';
import { useStudio } from '../context/StudioContext';
import { ReelGallery } from '../components/ReelGallery';
import { BookingCalendarModal } from '../components/BookingCalendarModal';

export function HomePage() {
  const { fees, blockedMap, visiblePhotos, visibleReels, visibleInstagramReels, visibleFilms } = useStudio();
  const totalVideoCount = Math.max(
    35,
    visibleReels.length + visibleInstagramReels.length + visibleFilms.length
  );
  const navigate = useNavigate();

  const [quickCeremony, setQuickCeremony] = useState('shaadi');
  const [quickDate, setQuickDate] = useState('');
  const [quickPkg, setQuickPkg] = useState('premium');
  const [modalOpen, setModalOpen] = useState(false);
  const [heroFilmOpen, setHeroFilmOpen] = useState(false);
  const [heroLoopIdx, setHeroLoopIdx] = useState(0);

  const heroFilm =
    visibleFilms.find((f) => f.featured) ||
    visibleFilms[0] || {
      id: '5oEVMhELTC0',
      youtubeId: '5oEVMhELTC0',
      title: 'Raj ❤️ Kajal | A Cinematic Wedding Teaser 2026 | Deep Digital Studio Rewa',
      thumbUrl: '/assets/photos/wedding/wedding-photography.webp',
    };

  const heroLoopFrames = useMemo(() => {
    const filmThumbs = visibleFilms
      .slice(0, 4)
      .map((f) => f.thumbUrl || f.posterUrl)
      .filter((src): src is string => Boolean(src));
    const featuredPhoto =
      visiblePhotos.find((p) => p.featured)?.url ||
      '/assets/photos/wedding/wedding-photography.webp';
    return filmThumbs.length > 0 ? [featuredPhoto, ...filmThumbs] : [featuredPhoto];
  }, [visibleFilms, visiblePhotos]);

  useEffect(() => {
    if (heroLoopFrames.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroLoopIdx((prev) => (prev + 1) % heroLoopFrames.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [heroLoopFrames.length]);

  const heroBgPhoto = heroLoopFrames[heroLoopIdx % heroLoopFrames.length];

  const heroFramePhoto =
    visiblePhotos.find((p) => p.url.includes('bride-story'))?.thumbUrl ||
    '/assets/photos/wedding/thumbs/bride-story.webp';

  const dateStatus = quickDate
    ? blockedMap.has(quickDate)
      ? 'blocked'
      : 'available'
    : null;

  const featuredPkgIds = ['standard', 'standard-drone', 'premium', 'all-in-one'];

  return (
    <>
      {/* Hero with Studio Photo + Featured YouTube Film Backdrop (muted looping thumbnail, plays on tap) */}
      <section className="hero">
        <div
          className="hero-bg hero-film-backdrop"
          role="button"
          tabIndex={0}
          aria-label={`Play featured wedding film: ${heroFilm.title}`}
          onClick={() => setHeroFilmOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setHeroFilmOpen(true);
            }
          }}
          style={{
            backgroundImage: `url("${heroBgPhoto}")`,
            cursor: 'pointer',
          }}
        />
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">Cinematic Wedding Films · Rewa, MP</span>
            <h1>
              Your Wedding, <span className="it">Fully Felt.</span>
            </h1>
            <p className="lead">
              Har rasm, har emotion — captured in light and gold. Traditional coverage, candid
              frames aur 4K cinematic films Rewa aur poora Vindhya region ke multi-day Indian
              weddings ke liye.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => setModalOpen(true)}
              >
                <CalendarCheck size={16} /> Plan My Wedding
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setHeroFilmOpen(true)}
              >
                <Play size={15} /> Play Featured Film
              </button>
              <Link className="btn btn-ghost" to="/face-search">
                <ScanFace size={16} /> Guest Face Search
              </Link>
            </div>
            <div className="hero-meta">
              <span>{totalVideoCount}+ Wedding Films &amp; Reels</span>
              <span>Drone Coverage</span>
              <span>Candid + Traditional</span>
            </div>
          </div>

          <button
            type="button"
            className="frame"
            onClick={() => setHeroFilmOpen(true)}
            aria-label={`Play ${heroFilm.title}`}
            style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
          >
            <img
              src={heroFramePhoto}
              alt="Deep Digital Studio real wedding bridal portrait"
              decoding="async"
            />
            <span className="badge-pill">
              <VolumeX size={11} style={{ display: 'inline', marginRight: 5 }} />
              Muted Loop · Tap to Play 4K Film
            </span>
          </button>
        </div>
      </section>

      {/* Cream Enquiry & Live Availability Bar */}
      <section className="enquiry">
        <div className="wrap">
          <div className="enquiry-card">
            <div>
              <label htmlFor="q-ceremony">Ceremony</label>
              <select
                id="q-ceremony"
                value={quickCeremony}
                onChange={(e) => setQuickCeremony(e.target.value)}
              >
                {CEREMONIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.hinglish}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-date">
                Wedding / Event Date{' '}
                {dateStatus === 'blocked' && (
                  <span style={{ color: '#b42318' }}>· Booked!</span>
                )}
                {dateStatus === 'available' && (
                  <span style={{ color: '#157347' }}>· Available</span>
                )}
              </label>
              <input
                id="q-date"
                type="date"
                value={quickDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setQuickDate(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="q-pkg">Package</label>
              <select
                id="q-pkg"
                value={quickPkg}
                onChange={(e) => setQuickPkg(e.target.value)}
              >
                {Object.values(fees.packages).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatINR(p.price)}
                  </option>
                ))}
                <option value="custom">Custom Collection Builder</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-gold"
              onClick={() => {
                if (quickPkg === 'custom') {
                  navigate('/packages#custom-builder');
                  return;
                }
                setModalOpen(true);
              }}
            >
              {dateStatus === 'blocked' ? 'Pick Another Date' : 'Check Availability'}
            </button>
          </div>
        </div>
      </section>

      {/* Signature Coverage */}
      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">What we shoot</span>
              <h2>
                Signature <span className="it">Coverage</span>
              </h2>
            </div>
            <p className="lead">
              Four crafts, ek story — shot with cinema glass, warm golden grade, cut like a film.
            </p>
          </div>

          <div className="grid-4">
            {[
              {
                img: '/assets/photos/wedding/thumbs/wedding-photography.webp',
                title: 'Wedding Photography',
                desc: 'Har ritual, har muskaan — framed with warmth and patience.',
                chips: ['Candid', 'Traditional', 'All RAW'],
              },
              {
                img: '/assets/photos/wedding/thumbs/cinematic-film.webp',
                title: 'Cinematic Films',
                desc: '4K highlight films & teasers scored to your wedding soundtrack.',
                chips: ['4K', 'Teaser', 'Reels'],
              },
              {
                img: '/assets/photos/pre-wedding/thumbs/pre-wedding-shoot.webp',
                title: 'Pre-Wedding Stories',
                desc: 'Location scouted, styled and directed — shehnai se pehle.',
                chips: ['Concept', 'Save the Date'],
              },
              {
                img: '/assets/photos/wedding/thumbs/drone-videography.webp',
                title: 'Drone & Events',
                desc: 'Baraat, entry aur mandap ka grand aerial sweep.',
                chips: ['Aerial', 'Multi-Cam'],
              },
            ].map((card) => (
              <article key={card.title} className="tilt">
                <figure>
                  <img src={card.img} alt={card.title} loading="lazy" decoding="async" />
                </figure>
                <div className="body">
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                  <div className="chips">
                    {card.chips.map((c) => (
                      <span key={c} className="chip">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Explore by Ceremony */}
      <section
        className="sec"
        style={{
          background:
            'radial-gradient(80% 60% at 50% 0%, rgba(58,17,20,0.28), transparent)',
        }}
      >
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Rasm by rasm</span>
              <h2>
                Explore by <span className="it">Ceremony</span>
              </h2>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/packages">
              Book Multi-Day Dates
            </Link>
          </div>

          <div className="grid-4">
            {[
              { tag: 'Day One', title: 'Haldi & Mehndi', img: '/assets/photos/haldi/thumbs/haldi-amp-mehendi.webp' },
              { tag: 'The Vows', title: 'Bridal & Pheras', img: '/assets/photos/wedding/thumbs/bride-story-2.webp' },
              { tag: 'Candid', title: 'Real Emotions', img: '/assets/photos/wedding/thumbs/candid-photography.webp' },
              { tag: 'Keepsake', title: 'Hand-Bound Albums', img: '/assets/photos/album/thumbs/wedding-album.webp' },
            ].map((tile) => (
              <figure key={tile.title} className="tile" style={{ margin: 0 }}>
                <img src={tile.img} alt={tile.title} loading="lazy" decoding="async" />
                <figcaption>
                  <span>{tile.tag}</span>
                  <h3>{tile.title}</h3>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Cinematic Reels (YouTube Shorts & Vertical Reels) */}
      <section className="sec" id="reels">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Vertical Reels · @Deepunfilterd</span>
              <h2>
                Cinematic <span className="it">Reels</span>
              </h2>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/portfolio">
              Open Full Gallery
            </Link>
          </div>

          <ReelGallery
            videos={visibleReels}
            photos={[]}
            showFilters={false}
            layoutMode="reels-only"
            maxItems={4}
          />
        </div>
      </section>

      {/* Longer Wedding Films Section */}
      <section className="sec" id="films" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Teasers &amp; Full Stories</span>
              <h2>
                Wedding <span className="it">Films</span>
              </h2>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/portfolio">
              <Film size={14} /> Watch All {visibleFilms.length} Films
            </Link>
          </div>

          <ReelGallery
            videos={visibleFilms}
            photos={[]}
            showFilters={false}
            layoutMode="films-only"
            maxItems={4}
          />
        </div>
      </section>

      {/* Instagram Reels (@deepdigitalstudio_rewa) */}
      <section className="sec" id="instagram-reels" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Instagram Reels · @deepdigitalstudio_rewa</span>
              <h2>
                Latest on <span className="it">Instagram</span>
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <a
                className="btn btn-ghost btn-sm"
                href={STUDIO.instagram}
                target="_blank"
                rel="noreferrer"
              >
                Follow @deepdigitalstudio_rewa
              </a>
              <Link className="btn btn-gold btn-sm" to="/portfolio">
                View All {visibleInstagramReels.length} Reels
              </Link>
            </div>
          </div>

          <ReelGallery
            videos={visibleInstagramReels}
            photos={[]}
            showFilters={false}
            layoutMode="reels-only"
            maxItems={4}
          />
        </div>
      </section>

      {/* Packages Preview */}
      <section className="sec" id="packages">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Transparent INR Pricing</span>
              <h2>
                Wedding <span className="it">Packages</span>
              </h2>
            </div>
            <Link className="btn btn-gold btn-sm" to="/packages#custom-builder">
              <Sparkles size={14} /> Custom Package Builder
            </Link>
          </div>

          <div className="grid-4">
            {featuredPkgIds.map((id) => {
              const p = fees.packages[id];
              if (!p) return null;
              const save = Math.max(0, p.wasPrice - p.price);
              return (
                <article
                  key={p.id}
                  className={`pkgv2 ${p.tier === 'popular' ? 'popular' : ''} ${
                    p.tier === 'luxury' ? 'luxury' : ''
                  }`}
                >
                  {p.badge && <span className="pkg-badge">{p.badge}</span>}
                  <div className="pkg-cover">
                    <img
                      src={PACKAGE_COVERS[p.id] || '/assets/photos/wedding/thumbs/wedding-photography.webp'}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <h3 style={{ fontSize: '1.45rem' }}>{p.name}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '0.25rem 0 0' }}>
                    {p.tagline}
                  </p>
                  <div className="price-row">
                    {p.wasPrice > p.price && (
                      <span className="was">{formatINR(p.wasPrice)}</span>
                    )}
                    <span className="now">{formatINR(p.price)}</span>
                  </div>
                  {save > 0 && <span className="save-tag">You save {formatINR(save)}</span>}

                  <ul className="checks">
                    {p.items.slice(0, 6).map((item) => (
                      <li key={item}>
                        <Check size={15} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className={`btn ${p.tier === 'popular' ? 'btn-gold' : 'btn-ghost'}`}
                    onClick={() => {
                      setQuickPkg(p.id);
                      setModalOpen(true);
                    }}
                  >
                    Book This Package
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="sec stats">
        <div className="wrap grid-4">
          <div className="stat">
            <b>{totalVideoCount}+</b>
            <span>YouTube &amp; Insta Reels</span>
          </div>
          <div className="stat">
            <b>4K + Drone</b>
            <span>Aerial Coverage</span>
          </div>
          <div className="stat">
            <b>Multi-Day</b>
            <span>Full Rituals</span>
          </div>
          <div className="stat">
            <b>Rewa</b>
            <span>&amp; Across MP</span>
          </div>
        </div>
      </section>

      {/* AI Face Search + Custom Collection CTA */}
      <section className="sec">
        <div className="wrap">
          <div className="cta-box">
            <span className="eyebrow">AI Guest Photo Finder &amp; Custom Booking</span>
            <h2 style={{ margin: '0.7rem 0' }}>
              Build a <span className="it">Custom Collection</span>
            </h2>
            <p className="lead" style={{ marginInline: 'auto' }}>
              Haldi, Mehndi, Tilak, Shaadi — apni marzi ke crew aur camera options toggle karein,
              live calendar par dates lock karein, ya guest selfie se apni HD photos dhoondhein.
            </p>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.85rem',
                justifyContent: 'center',
                marginTop: '1.6rem',
              }}
            >
              <Link className="btn btn-gold" to="/packages#custom-builder">
                Build Custom Package
              </Link>
              <Link className="btn btn-ghost" to="/face-search">
                <ScanFace size={16} /> Try AI Face Search
              </Link>
              <a className="btn btn-ghost" href={`tel:${STUDIO.phone}`}>
                <Phone size={15} /> Call {STUDIO.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {heroFilmOpen && (
        <div
          className="fs-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={heroFilm.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setHeroFilmOpen(false);
          }}
        >
          <div className="fs-player-shell photo-mode">
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.2rem' }}>{heroFilm.title}</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setHeroFilmOpen(false)}
                aria-label="Close film player"
              >
                <X size={16} />
              </button>
            </div>
            <div className="fs-media-box">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${heroFilm.youtubeId || heroFilm.id}?autoplay=1&rel=0`}
                title={heroFilm.title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ width: '100%', height: 'min(62svh, 520px)', border: 0, display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

      <BookingCalendarModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        packageId={quickPkg === 'custom' ? 'premium' : quickPkg}
        initialDate={quickDate}
        initialCeremony={quickCeremony}
      />
    </>
  );
}
