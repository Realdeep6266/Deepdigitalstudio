import { useMemo, useState } from 'react';
import { CalendarCheck, Check, Sparkles, XCircle } from 'lucide-react';
import { CEREMONIES, formatINR, PACKAGE_COVERS } from '../lib/api';
import { useStudio } from '../context/StudioContext';
import { BookingCalendarModal } from '../components/BookingCalendarModal';
import type { CustomSelection } from '../types/studio';

export function PackagesPage() {
  const { fees } = useStudio();
  const [selectedPkgId, setSelectedPkgId] = useState<string>('premium');
  const [modalOpen, setModalOpen] = useState(false);

  const [customSelection, setCustomSelection] = useState<CustomSelection>({
    ceremonies: ['haldi', 'mehndi', 'shaadi'],
    photographers: 1,
    cinematographer: true,
    cinematicShoot: true,
    traditionalShoot: true,
    candid: false,
    drone: false,
    reels: true,
  });

  const weddingPackageIds = ['standard', 'standard-drone', 'premium', 'all-in-one'];
  const addonPackageIds = ['engagement', 'pre-wedding'];

  const customTotal = useMemo(() => {
    const c = fees.customItems;
    let total = 0;
    for (const key of customSelection.ceremonies) {
      total += c.ceremonies[key]?.price || 0;
    }
    total +=
      customSelection.photographers === 2
        ? c.photographerTwo.price
        : c.photographerOne.price;
    if (customSelection.cinematographer) total += c.cinematographer.price;
    if (customSelection.cinematicShoot) total += c.cinematicShoot.price;
    if (customSelection.traditionalShoot) total += c.traditionalShoot.price;
    if (customSelection.candid) total += c.candid.price;
    if (customSelection.drone) total += c.drone.price;
    if (customSelection.reels) total += c.reels.price;
    return total;
  }, [customSelection, fees]);

  function toggleCeremony(key: string) {
    setCustomSelection((prev) => {
      const exists = prev.ceremonies.includes(key);
      if (exists && prev.ceremonies.length === 1) {
        return prev; // keep at least 1 ceremony selected
      }
      return {
        ...prev,
        ceremonies: exists
          ? prev.ceremonies.filter((k) => k !== key)
          : [...prev.ceremonies, key],
      };
    });
  }

  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img src="/assets/photos/wedding/thumbs/traditional-photography.webp" alt="Deep Digital Studio wedding packages" />
        </div>
        <div className="wrap">
          <span className="eyebrow">Packages &amp; Live Booking</span>
          <h1>
            Wedding <span className="it">Packages</span>
          </h1>
          <p className="lead">
            Transparent INR pricing, live availability calendar aur instant double-booking
            protection — Rewa, Mauganj, Sidhi, Satna &amp; across MP.
          </p>
        </div>
      </section>

      {/* Main Wedding Packages */}
      <section className="sec" id="book">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Wedding Collections</span>
              <h2>
                Transparent pricing, <span className="it">no surprises.</span>
              </h2>
            </div>
            <p className="lead">
              Kisi bhi package par click karke apni har function (Haldi, Mehndi, Tilak, Shaadi) ki
              live date lock karein.
            </p>
          </div>

          <div className="grid-4">
            {weddingPackageIds.map((id) => {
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
                  <h3 style={{ fontSize: '1.5rem' }}>{p.name}</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: '0.25rem 0 0' }}>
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
                    {p.items.map((item) => (
                      <li key={item}>
                        <Check size={15} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {p.note && (
                    <p
                      style={{
                        fontSize: '0.76rem',
                        color: 'var(--gold-l)',
                        borderTop: 'var(--hair)',
                        paddingTop: '0.65rem',
                        margin: '0 0 1rem',
                      }}
                    >
                      {p.note}
                    </p>
                  )}

                  <button
                    type="button"
                    className={`btn ${p.tier === 'popular' ? 'btn-gold' : 'btn-ghost'}`}
                    onClick={() => {
                      setSelectedPkgId(p.id);
                      setModalOpen(true);
                    }}
                  >
                    <CalendarCheck size={15} /> Book Dates
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Engagement, Pre-Wedding & Drone */}
      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div>
              <span className="eyebrow">Engagement · Pre-Wedding · Drone</span>
              <h2>
                Single Ceremony &amp; <span className="it">Aerial Add-Ons</span>
              </h2>
            </div>
          </div>

          <div className="grid-3">
            {addonPackageIds.map((id) => {
              const p = fees.packages[id];
              if (!p) return null;
              const save = Math.max(0, p.wasPrice - p.price);
              return (
                <article
                  key={p.id}
                  className={`pkgv2 ${p.tier === 'engage' ? 'engage' : 'pre'}`}
                >
                  <div className="pkg-cover">
                    <img
                      src={PACKAGE_COVERS[p.id] || '/assets/photos/wedding/thumbs/candid-photography.webp'}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <span className="eyebrow" style={{ fontSize: '0.6rem' }}>
                    {p.badge || 'Starting At'}
                  </span>
                  <h3 style={{ fontSize: '1.6rem', marginTop: '0.35rem' }}>{p.name}</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: '0.25rem 0 0' }}>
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
                    {p.items.map((item) => (
                      <li key={item}>
                        <Check size={15} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {p.exclusions && p.exclusions.length > 0 && (
                    <div
                      style={{
                        border: '1px dashed rgba(143, 214, 200, 0.4)',
                        borderRadius: 12,
                        padding: '0.8rem 0.9rem',
                        marginBottom: '1rem',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.62rem',
                          letterSpacing: '0.18em',
                          textTransform: 'uppercase',
                          color: '#8fd6c8',
                          fontWeight: 700,
                          marginBottom: 4,
                        }}
                      >
                        Not Included — Client Responsibility
                      </div>
                      {p.exclusions.map((ex) => (
                        <div
                          key={ex}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: '0.82rem',
                            color: 'var(--muted)',
                          }}
                        >
                          <XCircle size={13} color="#e26d5a" /> {ex}
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setSelectedPkgId(p.id);
                      setModalOpen(true);
                    }}
                  >
                    <CalendarCheck size={15} /> Book Dates
                  </button>
                </article>
              );
            })}

            {/* Drone Offer Card */}
            <article className="pkgv2">
              <div className="pkg-cover">
                <img
                  src={PACKAGE_COVERS.drone}
                  alt="Drone Aerial Coverage"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <span className="eyebrow" style={{ fontSize: '0.6rem' }}>
                Cinematic Aerial Coverage
              </span>
              <h3 style={{ fontSize: '1.6rem', marginTop: '0.35rem' }}>Drone Shoot</h3>
              <div className="price-row">
                <span className="now">{formatINR(fees.dronePerDay)}</span>
                <span style={{ color: 'var(--muted)' }}>/ Day</span>
              </div>
              <span className="save-tag">FREE with 100% Upfront Payment*</span>
              <ul className="checks">
                {[
                  'Cinematic Aerial Shots',
                  'Wedding Venue & Mandap Coverage',
                  'Grand Baraat & Couple Entry Shots',
                  'FREE on Premium & All In One with 100% upfront payment',
                  'Subject to weather & venue aviation permission',
                ].map((item) => (
                  <li key={item}>
                    <Check size={15} color="var(--gold-l)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => {
                  setSelectedPkgId('premium');
                  setModalOpen(true);
                }}
              >
                Claim 100% Upfront Offer
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* Custom Package Builder */}
      <section className="sec" id="custom-builder" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="panel">
            <div className="sec-head" style={{ marginBottom: '1.5rem' }}>
              <div>
                <span className="eyebrow">Custom Collection Builder</span>
                <h2>
                  Apna Package <span className="it">Khud Banayein</span>
                </h2>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                  Live Estimate
                </div>
                <div
                  data-testid="custom-live-total"
                  style={{ fontFamily: 'var(--serif)', fontSize: '2.6rem', color: 'var(--gold-l)', lineHeight: 1 }}
                >
                  {formatINR(customTotal)}
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <h3 style={{ marginBottom: '0.75rem' }}>1. Ceremonies Chunein</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.65rem' }}>
                  {CEREMONIES.map((cer) => {
                    const active = customSelection.ceremonies.includes(cer.key);
                    const price = fees.customItems.ceremonies[cer.key]?.price || 0;
                    return (
                      <button
                        key={cer.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCeremony(cer.key)}
                        className="panel"
                        style={{
                          padding: '0.85rem 1rem',
                          borderRadius: 12,
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderColor: active ? 'var(--gold-l)' : undefined,
                          background: active
                            ? 'linear-gradient(140deg, rgba(240,210,138,0.18), rgba(58,17,20,0.45))'
                            : undefined,
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{cer.label}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--gold-l)' }}>
                          {formatINR(price)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <h3 style={{ margin: '1.4rem 0 0.75rem' }}>2. Photographers (Exclusive Choice)</h3>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {[1, 2].map((count) => {
                    const active = customSelection.photographers === count;
                    const price =
                      count === 2
                        ? fees.customItems.photographerTwo.price
                        : fees.customItems.photographerOne.price;
                    return (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={active}
                        className={`tab-btn ${active ? 'active' : ''}`}
                        onClick={() =>
                          setCustomSelection((prev) => ({
                            ...prev,
                            photographers: count as 1 | 2,
                          }))
                        }
                      >
                        {count} Photographer{count > 1 ? 's' : ''} ({price === 0 ? 'Included' : `+${formatINR(price)}`})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 style={{ marginBottom: '0.75rem' }}>3. Crew, Shoot Style &amp; Deliverables</h3>
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                  {(
                    [
                      ['cinematographer', fees.customItems.cinematographer],
                      ['cinematicShoot', fees.customItems.cinematicShoot],
                      ['traditionalShoot', fees.customItems.traditionalShoot],
                      ['candid', fees.customItems.candid],
                      ['drone', fees.customItems.drone],
                      ['reels', fees.customItems.reels],
                    ] as const
                  ).map(([key, item]) => {
                    const checked = customSelection[key];
                    return (
                      <label
                        key={key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem 0.95rem',
                          borderRadius: 12,
                          border: checked
                            ? '1px solid var(--gold-l)'
                            : '1px solid rgba(255,255,255,0.09)',
                          background: checked ? 'rgba(240,210,138,0.1)' : 'rgba(255,255,255,0.02)',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCustomSelection((prev) => ({
                                ...prev,
                                [key]: e.target.checked,
                              }))
                            }
                          />
                          {item.label}
                        </span>
                        <strong style={{ color: 'var(--gold-l)' }}>+{formatINR(item.price)}</strong>
                      </label>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ width: '100%', marginTop: '1.25rem' }}
                  onClick={() => {
                    setSelectedPkgId('custom');
                    setModalOpen(true);
                  }}
                >
                  <Sparkles size={16} /> Pick Dates &amp; Book Custom ({formatINR(customTotal)})
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <BookingCalendarModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        packageId={selectedPkgId}
        customSelection={selectedPkgId === 'custom' ? customSelection : undefined}
      />
    </>
  );
}
