import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, MessageCircle, Phone, Instagram, Youtube, X } from 'lucide-react';
import { STUDIO } from '../lib/api';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/packages', label: 'Packages' },
  { to: '/face-search', label: 'Find My Photos' },
  { to: '/contact', label: 'Contact' },
];

export function Layout({
  children,
  adminStandalone = false,
}: {
  children: React.ReactNode;
  adminStandalone?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    if (mobileOpen) window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (adminStandalone) {
    return (
      <>
        <header className="nav scrolled">
          <div className="wrap navbar">
            <Link className="brand" to="/" aria-label="Deep Digital Studio Admin">
              <span className="brand-mark" aria-hidden="true">
                D
              </span>
              <span>
                <b>{STUDIO.name}</b>
                <small>Studio Admin Panel</small>
              </span>
            </Link>
          </div>
        </header>
        <main id="main">{children}</main>
      </>
    );
  }

  return (
    <>
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap navbar">
          <Link className="brand" to="/" aria-label="Deep Digital Studio home">
            <span className="brand-mark" aria-hidden="true">
              D
            </span>
            <span>
              <b>{STUDIO.name}</b>
              <small>{STUDIO.city}</small>
            </span>
          </Link>

          <nav className="links" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-cta">
            <Link className="btn btn-gold btn-sm desktop-only" to="/packages#book">
              Book Now
            </Link>
            <button
              type="button"
              className="burger"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/admin" onClick={() => setMobileOpen(false)}>
            Studio Admin
          </NavLink>
          <div className="mobile-drawer-actions">
            <Link
              className="btn btn-gold"
              to="/packages#book"
              onClick={() => setMobileOpen(false)}
            >
              Book Wedding Dates
            </Link>
            <a className="btn btn-ghost" href={`tel:${STUDIO.phone}`}>
              <Phone size={15} /> Call {STUDIO.phone}
            </a>
          </div>
        </div>
      )}

      <main id="main">{children}</main>

      <footer>
        <div className="wrap">
          <div className="fgrid">
            <div>
              <div className="brand" style={{ marginBottom: '0.9rem' }}>
                <span className="brand-mark" aria-hidden="true">
                  D
                </span>
                <span>
                  <b>{STUDIO.name}</b>
                  <small>{STUDIO.city}</small>
                </span>
              </div>
              <p className="lead" style={{ fontSize: '0.92rem' }}>
                Cinematic wedding photography &amp; 4K films from Rewa, Madhya Pradesh — light,
                gold and har emotion in between.
              </p>
            </div>

            <div>
              <h4>Explore</h4>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/about">About</Link></li>
                <li><Link to="/portfolio">Portfolio &amp; Reels</Link></li>
                <li><Link to="/packages">Packages &amp; Booking</Link></li>
                <li><Link to="/face-search">AI Guest Face Search</Link></li>
              </ul>
            </div>

            <div>
              <h4>Services</h4>
              <ul>
                <li><Link to="/services">Wedding Photography</Link></li>
                <li><Link to="/services">Cinematic 4K Films</Link></li>
                <li><Link to="/services">Pre-Wedding Shoots</Link></li>
                <li><Link to="/services">Drone Coverage</Link></li>
                <li><Link to="/admin">Admin Portal</Link></li>
              </ul>
            </div>

            <div>
              <h4>Contact</h4>
              <ul>
                <li>
                  <a href={`tel:${STUDIO.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Phone size={14} color="var(--gold-l)" /> {STUDIO.phone}
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${STUDIO.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                  >
                    <MessageCircle size={14} color="var(--gold-l)" /> WhatsApp
                  </a>
                </li>
                <li>
                  <a
                    href={STUDIO.instagram}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                  >
                    <Instagram size={14} color="var(--gold-l)" /> Instagram
                  </a>
                </li>
                <li>
                  <a
                    href={STUDIO.youtube}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                  >
                    <Youtube size={14} color="var(--gold-l)" /> YouTube
                  </a>
                </li>
                <li>{STUDIO.address}</li>
              </ul>
            </div>
          </div>

          <div className="copy">
            <span>© {new Date().getFullYear()} {STUDIO.name}. All memories reserved.</span>
            <span>Rewa · Madhya Pradesh · India</span>
          </div>
        </div>
      </footer>

      {!location.pathname.startsWith('/admin') && !mobileOpen && (
        <a
          className="wa-float"
          href={`https://wa.me/${STUDIO.whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle size={26} />
        </a>
      )}
    </>
  );
}
