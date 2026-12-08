import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STUDIO } from '../lib/api';
import { useStudio } from '../context/StudioContext';

export function ContactPage() {
  const { blockedMap, fees } = useStudio();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [ceremony, setCeremony] = useState('Shaadi (Wedding)');
  const [date, setDate] = useState('');
  const [pkg, setPkg] = useState('Premium Wedding Package — ₹49,000');
  const [message, setMessage] = useState('');

  const isDateBlocked = date ? blockedMap.has(date) : false;

  function handleWhatsAppSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = [
      `Namaste ${STUDIO.name}!`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Ceremony: ${ceremony}`,
      `Preferred Date: ${date || 'Flexible'}`,
      `Package: ${pkg}`,
      message ? `Details: ${message}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    window.open(
      `https://wa.me/${STUDIO.whatsappNumber}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img src="/assets/photos/wedding/thumbs/drone-videography.webp" alt="Contact Deep Digital Studio Rewa" />
        </div>
        <div className="wrap">
          <span className="eyebrow">Contact</span>
          <h1>
            Let&apos;s save your <span className="it">date</span>
          </h1>
          <p className="lead">
            Dates, venue aur rituals batayein — ya seedhe Packages page par live calendar se apni
            dates lock karein.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap grid-2">
          <div className="panel">
            <span className="eyebrow">Quick WhatsApp Enquiry</span>
            <h2 style={{ fontSize: '2rem', margin: '0.45rem 0 1.1rem' }}>
              Check your <span className="it">date</span>
            </h2>
            <form onSubmit={handleWhatsAppSubmit}>
              <div className="field">
                <label htmlFor="c-name">Your Name</label>
                <input
                  id="c-name"
                  required
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="c-phone">Phone / WhatsApp</label>
                <input
                  id="c-phone"
                  required
                  inputMode="tel"
                  placeholder="10-digit mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="c-ceremony">Ceremony</label>
                <select
                  id="c-ceremony"
                  value={ceremony}
                  onChange={(e) => setCeremony(e.target.value)}
                >
                  <option>Shaadi (Wedding)</option>
                  <option>Haldi &amp; Mehndi</option>
                  <option>Tilak</option>
                  <option>Engagement</option>
                  <option>Pre-Wedding Shoot</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-date">
                  Wedding Date{' '}
                  {date && (
                    <span style={{ color: isDateBlocked ? '#ff9d8f' : 'var(--success)' }}>
                      · {isDateBlocked ? 'Already Booked' : 'Available'}
                    </span>
                  )}
                </label>
                <input
                  id="c-date"
                  type="date"
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="c-pkg">Package</label>
                <select id="c-pkg" value={pkg} onChange={(e) => setPkg(e.target.value)}>
                  {Object.values(fees.packages).map((p) => (
                    <option key={p.id} value={`${p.name} — ₹${p.price.toLocaleString('en-IN')}`}>
                      {p.name} — ₹{p.price.toLocaleString('en-IN')}
                    </option>
                  ))}
                  <option value="Custom Collection">Custom Collection</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-msg">Message</label>
                <textarea
                  id="c-msg"
                  placeholder="Venue, city, number of days..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-gold">
                  <MessageCircle size={16} /> Send on WhatsApp
                </button>
                <Link className="btn btn-ghost" to="/packages">
                  Lock Dates Online
                </Link>
              </div>
            </form>
          </div>

          <div style={{ display: 'grid', gap: '1.4rem', alignContent: 'start' }}>
            <div className="panel">
              <h3>Talk to us</h3>
              <ul className="checks">
                <li>
                  <Phone size={16} color="var(--gold-l)" />
                  <a href={`tel:${STUDIO.phone}`}>Call · {STUDIO.phone}</a>
                </li>
                <li>
                  <MessageCircle size={16} color="var(--gold-l)" />
                  <a href={`https://wa.me/${STUDIO.whatsappNumber}`} target="_blank" rel="noreferrer">
                    WhatsApp · {STUDIO.phone}
                  </a>
                </li>
                <li>
                  <MapPin size={16} color="var(--gold-l)" />
                  <span>{STUDIO.address}</span>
                </li>
                <li>
                  <Clock size={16} color="var(--gold-l)" />
                  <span>{STUDIO.hours}</span>
                </li>
              </ul>
            </div>

            <div className="panel">
              <h3>Travel &amp; Availability</h3>
              <p className="lead">
                Hum Rewa, Satna, Sidhi, Mauganj, Prayagraj, Jabalpur aur Bhopal mein regular shoots
                karte hain. Outstation weddings ke liye travel &amp; stay client-arranged hota hai.
              </p>
            </div>

            <img
              src="/assets/photos/pre-wedding/thumbs/pre-wedding-shoot.webp"
              alt="Pre-wedding photography by Deep Digital Studio"
              loading="lazy"
              decoding="async"
              style={{ borderRadius: 18, width: '100%', height: 250, objectFit: 'cover', border: 'var(--hair)' }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
