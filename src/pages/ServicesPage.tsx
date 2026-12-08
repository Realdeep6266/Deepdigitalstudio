import { Link } from 'react-router-dom';
import { Check, ScanFace } from 'lucide-react';

const SERVICES = [
  {
    title: 'Wedding Photography',
    tag: 'Candid + Traditional',
    desc: 'Har rasam, varmala, pheras aur family portraits ko natural skin tones aur warm editorial contrast ke saath capture karte hain.',
    bullets: ['Full-day candid + traditional crew', 'All RAW + colour-graded photos', 'Family group & portrait direction'],
  },
  {
    title: '4K Cinematic Films',
    tag: 'Storytelling',
    desc: 'Multi-camera gimbal & cinema lens setup jo aapki shaadi ko ek real theatre movie jaisa feel deta hai.',
    bullets: ['4K teaser + 3–5 min highlight film', 'Licensed emotional music & live vows audio', '3–4 Instagram vertical reels'],
  },
  {
    title: 'Pre-Wedding Shoots',
    tag: 'Outdoor Concept',
    desc: 'Panna, Khajuraho, Bandhavgarh, Govindgarh ya Bhopal ki royal locations par styled cinematic song & portrait session.',
    bullets: ['Cinematic song + Instagram reel', 'Countdown pictures & save-the-date', 'Unlimited props & pose guidance'],
  },
  {
    title: 'Drone Aerial Coverage',
    tag: '4K Aerial',
    desc: 'Grand baraat entry, palace lighting aur full mandap ka breathtaking sky view. 100% upfront wedding package par FREE!',
    bullets: ['Licensed drone pilot', 'Baraat & venue establishing sweeps', '₹5,000/day or FREE on eligible packages'],
  },
  {
    title: 'Traditional Videography',
    tag: 'Full Rituals',
    desc: 'Haldi, Mehndi, Tilak aur Vivah ke har mantron aur geeton ki complete uncut HD documentation.',
    bullets: ['Full ceremony multi-hour edit', 'Crisp mandap audio recording', 'Delivered on premium pendrive'],
  },
  {
    title: 'Hand-Bound Albums & AI Gallery',
    tag: 'Print + Cloud',
    desc: '12×36 Karizma / Canvera style 50-sheet premium albums ke saath AI Face Search guest photo delivery.',
    bullets: ['25 pages to 50-sheet 12×36 layflat albums', 'Private online album + selfie photo finder', 'Archival print finish'],
  },
];

export function ServicesPage() {
  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img src="/assets/photos/wedding/thumbs/cinematic-film.webp" alt="Wedding cinematography services in Rewa" />
        </div>
        <div className="wrap">
          <span className="eyebrow">Services</span>
          <h1>
            Cinematic coverage, <span className="it">end to end</span>
          </h1>
          <p className="lead">
            Engagement se Vidai tak — photography, 4K cinema, drone aur AI guest gallery sab ek hi
            trusted studio se.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="grid-3">
            {SERVICES.map((svc) => (
              <article key={svc.title} className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="eyebrow" style={{ fontSize: '0.62rem' }}>{svc.tag}</span>
                <h2 style={{ fontSize: '1.85rem', margin: '0.5rem 0 0.4rem' }}>{svc.title}</h2>
                <p className="lead" style={{ fontSize: '0.92rem' }}>{svc.desc}</p>
                <ul className="checks">
                  {svc.bullets.map((b) => (
                    <li key={b}>
                      <Check size={15} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link className="btn btn-ghost btn-sm" to="/packages">
                  See Pricing &amp; Book
                </Link>
              </article>
            ))}
          </div>

          <div className="cta-box" style={{ marginTop: '3rem' }}>
            <span className="eyebrow">Guest Experience Upgrade</span>
            <h2 style={{ margin: '0.6rem 0' }}>
              AI Guest <span className="it">Face Search</span>
            </h2>
            <p className="lead" style={{ marginInline: 'auto' }}>
              Shaadi ke guests ko 2,000 photos scroll karne ki zaroorat nahi — sirf apni selfie
              upload karein aur apni saari HD photos turant download karein.
            </p>
            <div style={{ marginTop: '1.4rem', display: 'flex', gap: '0.8rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link className="btn btn-gold" to="/face-search">
                <ScanFace size={16} /> Open AI Face Search
              </Link>
              <Link className="btn btn-ghost" to="/packages#custom-builder">
                Build Custom Package
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
