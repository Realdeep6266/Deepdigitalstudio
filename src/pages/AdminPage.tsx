import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarX2,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  Shield,
  Star,
  XCircle,
} from 'lucide-react';
import {
  adminAddVideoOrReel,
  adminDownloadCsv,
  adminLogin,
  adminLogout,
  adminSaveFees,
  adminSyncYoutubeNow,
  adminToggleBlockedDate,
  adminUpdateBookingStatus,
  adminUpdateMedia,
  fetchAdminDashboard,
  formatINR,
  getSavedAdminSession,
  isAdminEmailVerified,
  sendAdminVerificationEmail,
  STUDIO,
} from '../lib/api';
import { parseVideoOrReelUrl } from '../lib/mediaCatalog';
import { isFirebaseConfigured } from '../lib/firebase';
import { useStudio } from '../context/StudioContext';
import type { BlockedDateEntry, BookingRecord, FeesConfig, MediaItem } from '../types/studio';

export function AdminPage() {
  const [session, setSession] = useState<{ token: string; email: string } | null>(() =>
    getSavedAdminSession()
  );
  const [email, setEmail] = useState('deepdigitalstudiorewa@gmail.com');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const { allPhotos, allVideos } = useStudio();
  const [tab, setTab] = useState<'bookings' | 'dates' | 'fees' | 'media'>('bookings');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'videos' | 'photos'>('all');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateEntry[]>([]);
  const [editableFees, setEditableFees] = useState<FeesConfig | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [blockDateInput, setBlockDateInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('Offline Studio Booking');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailUnverified, setEmailUnverified] = useState(false);

  async function loadDashboard(activeSession: { token: string; email: string }) {
    setLoading(true);
    try {
      const verified = await isAdminEmailVerified();
      setEmailUnverified(!verified);
      const data = await fetchAdminDashboard(activeSession.token);
      setBookings(data.bookings);
      setBlockedDates(data.blockedDates);
      setEditableFees(data.fees);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session) {
      void loadDashboard(session);
    }
  }, [session?.token]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const nextSession = await adminLogin(email, password);
      setSession(nextSession);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  async function handleStatusChange(bookingId: string, nextStatus: BookingRecord['status']) {
    if (!session) return;
    setFeedback('');
    try {
      await adminUpdateBookingStatus(session.token, bookingId, nextStatus);
      setFeedback(`Booking ${bookingId} marked as ${nextStatus}.`);
      await loadDashboard(session);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Action failed');
    }
  }

  async function handleManualBlock(blocked: boolean, targetDate?: string) {
    if (!session) return;
    const d = targetDate || blockDateInput;
    if (!d) return;
    setFeedback('');
    try {
      await adminToggleBlockedDate(session.token, {
        date: d,
        blocked,
        reason: blockReasonInput,
      });
      setFeedback(blocked ? `Date ${d} blocked manually.` : `Date ${d} freed.`);
      await loadDashboard(session);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update date');
    }
  }

  async function handleSaveFees(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !editableFees) return;
    setFeedback('');
    try {
      const res = await adminSaveFees(session.token, editableFees);
      setEditableFees(res.fees);
      setFeedback('All fees updated LIVE across website & booking calculator!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save fees');
    }
  }

  async function handleMediaToggle(
    item: MediaItem,
    patch: { hidden?: boolean; featured?: boolean; order?: number }
  ) {
    if (!session) return;
    setFeedback('');
    try {
      await adminUpdateMedia(session.token, item.id, {
        kind: item.type,
        ...patch,
      });
      setFeedback(`Updated "${item.title}" in Firestore/catalog.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Media update failed');
    }
  }

  async function handleReorder(list: MediaItem[], index: number, delta: number) {
    const swapIdx = index + delta;
    if (swapIdx < 0 || swapIdx >= list.length || !session) return;
    const current = list[index];
    const neighbor = list[swapIdx];
    const currentOrder = current.order ?? index + 1;
    const neighborOrder = neighbor.order ?? swapIdx + 1;
    await adminUpdateMedia(session.token, current.id, {
      kind: current.type,
      order: neighborOrder === currentOrder ? swapIdx + 1 : neighborOrder,
    });
    await adminUpdateMedia(session.token, neighbor.id, {
      kind: neighbor.type,
      order: currentOrder === neighborOrder ? index + 1 : currentOrder,
    });
    setFeedback(`Reordered "${current.title}".`);
  }

  async function handleSyncYoutube() {
    if (!session) return;
    setFeedback('');
    try {
      const res = await adminSyncYoutubeNow(session.token);
      setFeedback(`Synced ${res.totalVideos} YouTube videos from @Deepunfilterd.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'YouTube sync failed');
    }
  }

  async function handleAddMediaUrl(e: React.FormEvent) {
    e.preventDefault();
    setFeedback('');
    const parsed = parseVideoOrReelUrl(newMediaUrl, { title: newMediaTitle });
    if (!parsed) {
      setFeedback('Valid YouTube Video/Short ya Instagram Reel URL paste karein.');
      return;
    }
    try {
      await adminAddVideoOrReel(parsed);
      setNewMediaUrl('');
      setNewMediaTitle('');
      setFeedback(
        `${parsed.platform === 'instagram' ? 'Instagram Reel' : 'YouTube Video'} "${parsed.title}" live website me add ho gaya!`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to add video/reel');
    }
  }

  if (!session) {
    return (
      <section className="admin-login-sec">
        <div className="wrap" style={{ maxWidth: 460, margin: 'auto' }}>
          <form className="panel" onSubmit={handleLogin}>
            <span className="eyebrow">
              <Lock size={13} /> Studio Owner Only
            </span>
            <h1 style={{ fontSize: '2.4rem', margin: '0.5rem 0 0.8rem' }}>
              Admin <span className="it">Login</span>
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: '1.2rem' }}>
              {isFirebaseConfigured
                ? 'Apne authorized Firebase Studio Admin email/password se sign in karein.'
                : `Local Dev Mode: default email ${STUDIO.name.includes('Deep') ? 'deepdigitalstudiorewa@gmail.com' : ''} / passcode DeepRewa@2026`}
            </p>
            <div className="field">
              <label htmlFor="adm-email">Admin Email</label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-pass">Password / Passcode</label>
              <input
                id="adm-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {authError && <p style={{ color: '#ff9d8f', fontSize: '0.86rem' }}>{authError}</p>}
            <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>
              <Shield size={15} /> Sign In to Admin Panel
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredBookings =
    statusFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  return (
    <section className="sec admin-sec">
      <div className="wrap">
        <div className="sec-head" style={{ marginBottom: '1.5rem' }}>
          <div>
            <span className="eyebrow">Studio Control Center</span>
            <h2>
              Deep Digital <span className="it">Admin</span>
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Signed in as {session.email}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => void adminDownloadCsv(session.token)}
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                void adminLogout();
                setSession(null);
              }}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`}
            onClick={() => setTab('bookings')}
          >
            Bookings ({bookings.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'dates' ? 'active' : ''}`}
            onClick={() => setTab('dates')}
          >
            Blocked Dates ({blockedDates.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'fees' ? 'active' : ''}`}
            onClick={() => setTab('fees')}
          >
            Live Fees Editor
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'media' ? 'active' : ''}`}
            onClick={() => setTab('media')}
          >
            Media ({allPhotos.length + allVideos.length})
          </button>
        </div>

        {emailUnverified && (
          <div
            className="panel"
            style={{
              padding: '0.85rem 1.1rem',
              marginBottom: '1.2rem',
              borderColor: '#ff9d8f',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span style={{ color: '#ff9d8f', fontSize: '0.88rem' }}>
              Aapka Firebase email verified nahi hai — Firestore write permissions ke liye email verify karein.
            </span>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => {
                void sendAdminVerificationEmail()
                  .then(() =>
                    setFeedback(
                      'Verification email bhej diya gaya hai. Inbox me link click karne ke baad logout karke dobara login karein.'
                    )
                  )
                  .catch((err) =>
                    setFeedback(err instanceof Error ? err.message : 'Verification email failed')
                  );
              }}
            >
              Send Verification Email
            </button>
          </div>
        )}

        {feedback && (
          <div
            className="panel"
            style={{
              padding: '0.8rem 1.1rem',
              marginBottom: '1.2rem',
              borderColor: 'var(--gold-l)',
              color: 'var(--gold-l)',
            }}
          >
            {feedback}
          </div>
        )}

        {loading && <p className="lead">Loading studio records...</p>}

        {/* Bookings Tab */}
        {tab === 'bookings' && (
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <h3>All Customer Bookings</h3>
              <select
                aria-label="Filter bookings by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: 'var(--hair)',
                  borderRadius: 10,
                  color: 'var(--ivory)',
                  padding: '0.45rem 0.8rem',
                }}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {filteredBookings.length === 0 ? (
              <p className="lead">Abhi koi bookings nahi hain.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Client</th>
                      <th>Package &amp; Functions</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td data-label="Booking">
                          <strong style={{ overflowWrap: 'anywhere' }}>{b.id}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                            {new Date(b.createdAt).toLocaleDateString('en-IN')}
                          </div>
                        </td>
                        <td data-label="Client">
                          <div style={{ overflowWrap: 'anywhere' }}>{b.name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--gold-l)' }}>{b.phone}</div>
                          {b.venue && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                              {b.venue}
                            </div>
                          )}
                        </td>
                        <td data-label="Package & Functions">
                          <div>{b.packageName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                            {b.functionDates.map((f) => `${f.ceremonyLabel}: ${f.date}`).join(' · ')}
                          </div>
                        </td>
                        <td data-label="Total">
                          <strong>{formatINR(b.totalAmount)}</strong>
                        </td>
                        <td data-label="Status">
                          <span className={`status-pill status-${b.status}`}>{b.status}</span>
                        </td>
                        <td data-label="Actions">
                          <div className="admin-row-actions">
                            {b.status !== 'confirmed' && (
                              <button
                                type="button"
                                className="btn btn-gold btn-sm"
                                onClick={() => void handleStatusChange(b.id, 'confirmed')}
                              >
                                <CheckCircle2 size={13} /> Confirm
                              </button>
                            )}
                            {b.status !== 'cancelled' && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => void handleStatusChange(b.id, 'cancelled')}
                              >
                                <XCircle size={13} /> Cancel (Free Dates)
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Blocked Dates Tab */}
        {tab === 'dates' && (
          <div className="grid-2">
            <div className="panel">
              <h3>Manually Block a Date</h3>
              <p className="lead" style={{ fontSize: '0.88rem' }}>
                Offline booking ya studio unavailability ke liye koi bhi date turant block karein.
              </p>
              <div className="field">
                <label htmlFor="blk-date">Date</label>
                <input
                  id="blk-date"
                  type="date"
                  value={blockDateInput}
                  onChange={(e) => setBlockDateInput(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="blk-reason">Reason</label>
                <input
                  id="blk-reason"
                  value={blockReasonInput}
                  onChange={(e) => setBlockReasonInput(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => void handleManualBlock(true)}
              >
                <CalendarX2 size={15} /> Block Date
              </button>
            </div>

            <div className="panel">
              <h3>Currently Unavailable Dates</h3>
              {blockedDates.length === 0 ? (
                <p className="lead">Abhi saari dates available hain.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.6rem', marginTop: '0.8rem' }}>
                  {blockedDates
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((d) => (
                      <div
                        key={d.date}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.65rem 0.9rem',
                          borderRadius: 10,
                          border: 'var(--hair)',
                          background: 'rgba(255,255,255,0.03)',
                        }}
                      >
                        <div>
                          <strong>{d.date}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {d.reason || d.status}
                          </div>
                        </div>
                        {!d.bookingId && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void handleManualBlock(false, d.date)}
                          >
                            Unblock
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Live Fees Editor Tab */}
        {tab === 'fees' && editableFees && (
          <form className="panel" onSubmit={handleSaveFees}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.2rem' }}>
              <div>
                <h3>Edit All Package &amp; Custom Fees Live</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: 0 }}>
                  Save karte hi website ke Packages aur Custom Builder par naye prices live ho jaayenge.
                </p>
              </div>
              <button type="submit" className="btn btn-gold">
                <Save size={15} /> Save Fees Live
              </button>
            </div>

            <div className="grid-3">
              {Object.values(editableFees.packages).map((pkg) => (
                <div key={pkg.id} className="panel" style={{ padding: '1rem' }}>
                  <h4 style={{ fontSize: '1.15rem', color: 'var(--gold-l)', marginBottom: '0.6rem' }}>
                    {pkg.name}
                  </h4>
                  <div className="field">
                    <label htmlFor={`fee-now-${pkg.id}`}>Current Price (INR)</label>
                    <input
                      id={`fee-now-${pkg.id}`}
                      type="number"
                      min={0}
                      value={pkg.price}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditableFees((prev) =>
                          prev
                            ? {
                                ...prev,
                                packages: {
                                  ...prev.packages,
                                  [pkg.id]: { ...pkg, price: val },
                                },
                              }
                            : prev
                        );
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`fee-was-${pkg.id}`}>Old Strikethrough Price (INR)</label>
                    <input
                      id={`fee-was-${pkg.id}`}
                      type="number"
                      min={0}
                      value={pkg.wasPrice}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditableFees((prev) =>
                          prev
                            ? {
                                ...prev,
                                packages: {
                                  ...prev.packages,
                                  [pkg.id]: { ...pkg, wasPrice: val },
                                },
                              }
                            : prev
                        );
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <h3 style={{ margin: '1.6rem 0 0.8rem' }}>Drone &amp; Custom Builder Line Items</h3>
            <div className="grid-4">
              <div className="field">
                <label htmlFor="fee-drone-day">Drone Per Day (INR)</label>
                <input
                  id="fee-drone-day"
                  type="number"
                  min={0}
                  value={editableFees.dronePerDay}
                  onChange={(e) =>
                    setEditableFees((prev) =>
                      prev ? { ...prev, dronePerDay: Number(e.target.value) } : prev
                    )
                  }
                />
              </div>

              {Object.entries(editableFees.customItems.ceremonies).map(([k, item]) => (
                <div key={k} className="field">
                  <label htmlFor={`fee-cer-${k}`}>Custom: {item.label}</label>
                  <input
                    id={`fee-cer-${k}`}
                    type="number"
                    min={0}
                    value={item.price}
                    onChange={(e) =>
                      setEditableFees((prev) =>
                        prev
                          ? {
                              ...prev,
                              customItems: {
                                ...prev.customItems,
                                ceremonies: {
                                  ...prev.customItems.ceremonies,
                                  [k]: { ...item, price: Number(e.target.value) },
                                },
                              },
                            }
                          : prev
                      )
                    }
                  />
                </div>
              ))}

              {(
                [
                  'photographerTwo',
                  'cinematographer',
                  'cinematicShoot',
                  'traditionalShoot',
                  'candid',
                  'drone',
                  'reels',
                ] as const
              ).map((k) => {
                const item = editableFees.customItems[k];
                return (
                  <div key={k} className="field">
                    <label htmlFor={`fee-cust-${k}`}>{item.label}</label>
                    <input
                      id={`fee-cust-${k}`}
                      type="number"
                      min={0}
                      value={item.price}
                      onChange={(e) =>
                        setEditableFees((prev) =>
                          prev
                            ? {
                                ...prev,
                                customItems: {
                                  ...prev.customItems,
                                  [k]: { ...item, price: Number(e.target.value) },
                                },
                              }
                            : prev
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          </form>
        )}

        {/* Media & Gallery Tab (Hide / Feature / Reorder) */}
        {tab === 'media' && (
          <div className="panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.8rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h3>Gallery Photos, YouTube &amp; Instagram Reels</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: 0 }}>
                  Har photo, YouTube video aur Instagram reel ko Hide, Feature, Reorder ya naya link add karein.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`tab-btn ${mediaFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setMediaFilter('all')}
                >
                  All ({allVideos.length + allPhotos.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${mediaFilter === 'videos' ? 'active' : ''}`}
                  onClick={() => setMediaFilter('videos')}
                >
                  Videos ({allVideos.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${mediaFilter === 'photos' ? 'active' : ''}`}
                  onClick={() => setMediaFilter('photos')}
                >
                  Photos ({allPhotos.length})
                </button>
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => void handleSyncYoutube()}
                >
                  <RefreshCw size={13} /> Sync YouTube Now
                </button>
              </div>
            </div>

            <form
              onSubmit={handleAddMediaUrl}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.65rem',
                alignItems: 'end',
                padding: '0.85rem',
                marginBottom: '1rem',
                borderRadius: 12,
                border: 'var(--hair)',
                background: 'rgba(255,255,255,0.03)',
              }}
            >
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="add-media-url">YouTube / Instagram Reel Link</label>
                <input
                  id="add-media-url"
                  placeholder="https://www.instagram.com/reel/... ya youtube.com/watch?v=..."
                  value={newMediaUrl}
                  onChange={(e) => setNewMediaUrl(e.target.value)}
                  required
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="add-media-title">Title / Caption (Optional)</label>
                <input
                  id="add-media-title"
                  placeholder="e.g., Rewa Wedding Teaser 2026"
                  value={newMediaTitle}
                  onChange={(e) => setNewMediaTitle(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-gold btn-sm" style={{ height: 42 }}>
                + Add Video / Reel
              </button>
            </form>

            {(() => {
              const rows =
                mediaFilter === 'videos'
                  ? allVideos
                  : mediaFilter === 'photos'
                  ? allPhotos
                  : [...allVideos, ...allPhotos];
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.7rem' }}>
                  {rows.map((item, idx) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        padding: '0.7rem 0.9rem',
                        borderRadius: 12,
                        minWidth: 0,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        border: item.featured
                          ? '1px solid var(--gold-l)'
                          : '1px solid rgba(255,255,255,0.08)',
                        background: item.hidden
                          ? 'rgba(226,109,90,0.07)'
                          : 'rgba(255,255,255,0.03)',
                        opacity: item.hidden ? 0.65 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: '1 1 200px', maxWidth: '100%' }}>
                        <img
                          src={item.thumbUrl || item.url}
                          alt={item.title}
                          loading="lazy"
                          style={{
                            width: 56,
                            height: 56,
                            borderRadius: 8,
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: '0.92rem',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.title}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                            {(item.platform || item.type).toUpperCase()} · {item.category} · #{item.order ?? idx + 1}
                            {item.featured ? ' · FEATURED' : ''}
                            {item.hidden ? ' · HIDDEN' : ''}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Move Up"
                          disabled={idx === 0}
                          onClick={() => void handleReorder(rows, idx, -1)}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Move Down"
                          disabled={idx === rows.length - 1}
                          onClick={() => void handleReorder(rows, idx, 1)}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${item.featured ? 'btn-gold' : 'btn-ghost'}`}
                          onClick={() =>
                            void handleMediaToggle(item, { featured: !item.featured })
                          }
                        >
                          <Star size={13} /> {item.featured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            void handleMediaToggle(item, { hidden: !item.hidden })
                          }
                        >
                          {item.hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                          {item.hidden ? 'Show' : 'Hide'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </section>
  );
}
