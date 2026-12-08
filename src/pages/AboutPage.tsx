import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

export function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img
            src="/assets/photos/wedding/thumbs/wedding-films.webp"
            alt="Deep Digital Studio crew filming a wedding"
          />
        </div>
        <div className="wrap">
          <span className="eyebrow">About Us</span>
          <h1>
            We film weddings <span className="it">like stories</span>
          </h1>
          <p className="lead">
            Rewa ki ek passionate creative crew — obsessed with golden light, rituals, aur un real
            moments se jinke liye kisi ko pose karne ki zaroorat nahi padti.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap grid-2" style={{ alignItems: 'center' }}>
          <div>
            <span className="eyebrow">Our Story</span>
            <h2 style={{ margin: '0.6rem 0 1rem' }}>
              Light, gold and <span className="it">every emotion</span> in between.
            </h2>
            <p className="lead">
              Deep Digital Studio Rewa mein ek simple belief ke saath shuru hua — shaadi sirf ek
              shoot nahi, ek zinda yaad hai jo saalon baad bhi mehsoos honi chahiye. Pehli haldi ki
              hansi se aakhri vidai ke aansu tak, hum har rasm ko waise hi film karte hain jaise
              aapne use jiya.
            </p>
            <p className="lead">
              Aaj hum Rewa, Mauganj, Sidhi, Satna, Prayagraj, Jabalpur aur Bhopal mein multi-day
              weddings cover karte hain — photographers, cinematographer, licensed drone pilot aur
              colorist ki hand-picked team ke saath.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <Link className="btn btn-gold" to="/packages">
                Plan My Wedding
              </Link>
              <Link className="btn btn-ghost" to="/portfolio">
                See Our Work
              </Link>
            </div>
          </div>

          <div className="frame">
            <img
              src="/assets/photos/studio-owner/edit-5.webp"
              alt="Deep Digital Studio founder portrait"
              loading="lazy"
              decoding="async"
            />
            <span className="badge-pill">Studio Founder · Rewa, MP</span>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Behind the Lens</span>
              <h2>
                Studio <span className="it">Owner &amp; Crew</span>
              </h2>
            </div>
          </div>

          <div className="grid-3">
            {[
              '/assets/photos/studio-owner/thumbs/edit-3-2.webp',
              '/assets/photos/studio-owner/thumbs/edit-7-2-2.webp',
              '/assets/photos/studio-owner/thumbs/img-20260621-190332-987.webp',
            ].map((src, idx) => (
              <figure key={src} className="tilt" style={{ margin: 0 }}>
                <img
                  src={src}
                  alt={`Deep Digital Studio team portrait ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover' }}
                />
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">How We Work</span>
              <h2>
                A calm crew, <span className="it">unforgettable frames.</span>
              </h2>
            </div>
          </div>

          <div className="grid-3">
            {[
              {
                num: '01 · Listen',
                desc: 'Hum ek call se shuru karte hain — aapki rituals, venue ki lighting, aur family moments samajhne ke liye.',
              },
              {
                num: '02 · Film',
                desc: 'Unobtrusive coverage. No forced poses — sirf asli khushi, candid glances aur royal traditional framing.',
              },
              {
                num: '03 · Deliver',
                desc: 'Hand-graded 4K films, 12×36 printed albums aur AI-searchable private guest gallery within 3–5 weeks.',
              },
            ].map((step) => (
              <div key={step.num} className="panel">
                <h3 style={{ color: 'var(--gold-l)', fontSize: '1.55rem' }}>{step.num}</h3>
                <p className="lead" style={{ marginTop: '0.6rem' }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap grid-2">
          <div className="panel">
            <h3>Why couples choose us</h3>
            <ul className="checks">
              {[
                '27+ wedding films & reels published on @Deepunfilterd',
                '4K cinematic capture with aerial drone coverage',
                'Multi-day, full-ritual documentation (Haldi, Mehndi, Tilak, Shaadi)',
                'Local to Rewa — we know every mandap, palace & golden-hour spot',
              ].map((t) => (
                <li key={t}>
                  <Check size={16} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel">
            <h3>What you get</h3>
            <ul className="checks">
              {[
                'Teaser film within 7 days of the wedding',
                'Highlight film + full ceremony edit in Full HD / 4K',
                'Premium printed album (25 pages to 12×36 50 sheets) + pendrive',
                'AI Face Search gallery taaki har guest apni selfie se apni HD photos paa sake',
              ].map((t) => (
                <li key={t}>
                  <Check size={16} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
