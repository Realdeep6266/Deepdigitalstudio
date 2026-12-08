import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CEREMONIES, formatINR, submitBooking } from '../lib/api';
import { useStudio } from '../context/StudioContext';
import type { BookingRecord, CustomSelection, FunctionDateInput } from '../types/studio';

interface BookingCalendarModalProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  customSelection?: CustomSelection;
  initialDate?: string;
  initialCeremony?: string;
}

function getTodayIstIso() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function getMonthDays(year: number, monthIndex: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push({ iso: `${year}-${mm}-${dd}`, day: d });
  }
  return cells;
}

export function BookingCalendarModal({
  open,
  onClose,
  packageId,
  customSelection,
  initialDate,
  initialCeremony,
}: BookingCalendarModalProps) {
  const { fees, blockedMap } = useStudio();
  const pkg = packageId === 'custom' ? null : fees.packages[packageId];

  const targetFunctions = useMemo(() => {
    if (packageId === 'custom' && customSelection) {
      return customSelection.ceremonies.map((key) => {
        const meta = CEREMONIES.find((c) => c.key === key);
        return { key, label: meta?.label || key };
      });
    }
    const keys = pkg?.defaultFunctions || ['shaadi'];
    return keys.map((key) => {
      const meta = CEREMONIES.find((c) => c.key === key);
      return { key, label: meta?.label || key };
    });
  }, [packageId, customSelection, pkg]);

  const [functionDateMap, setFunctionDateMap] = useState<Record<string, string>>({});
  const [activeCeremonyKey, setActiveCeremonyKey] = useState<string>('');
  const [paymentOption, setPaymentOption] = useState<'standard_booking' | 'upfront_100'>('standard_booking');
  const [includeDrone, setIncludeDrone] = useState<boolean>(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [venue, setVenue] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedResult, setConfirmedResult] = useState<{
    booking: BookingRecord;
    whatsappUrl: string;
  } | null>(null);

  const todayIso = getTodayIstIso();
  const [viewYear, setViewYear] = useState(() => Number(todayIso.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayIso.slice(5, 7)) - 1);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setConfirmedResult(null);
    setFunctionDateMap({});
    setViewYear(Number(todayIso.slice(0, 4)));
    setViewMonth(Number(todayIso.slice(5, 7)) - 1);
    setIncludeDrone(
      Boolean(pkg?.droneIncluded || pkg?.supportsDroneFreeUpfront || customSelection?.drone)
    );
    const firstKey = initialCeremony && targetFunctions.some((f) => f.key === initialCeremony)
      ? initialCeremony
      : targetFunctions[0]?.key || 'shaadi';
    setActiveCeremonyKey(firstKey);
    if (initialDate && !blockedMap.has(initialDate)) {
      setFunctionDateMap({ [firstKey]: initialDate });
    }
  }, [open, packageId]);

  const assignedFunctions: FunctionDateInput[] = useMemo(() => {
    return targetFunctions
      .filter((f) => Boolean(functionDateMap[f.key]))
      .map((f) => ({
        ceremonyKey: f.key,
        ceremonyLabel: f.label,
        date: functionDateMap[f.key],
      }));
  }, [targetFunctions, functionDateMap]);

  const uniqueSelectedDates = useMemo(
    () => [...new Set(assignedFunctions.map((f) => f.date))],
    [assignedFunctions]
  );

  const pricingPreview = useMemo(() => {
    const dayCount = Math.max(1, uniqueSelectedDates.length);
    const droneRate = fees.dronePerDay || 5000;
    if (packageId === 'custom' && customSelection) {
      let base = 0;
      for (const c of customSelection.ceremonies) {
        base += fees.customItems.ceremonies[c]?.price || 0;
      }
      base += customSelection.photographers === 2
        ? fees.customItems.photographerTwo.price
        : fees.customItems.photographerOne.price;
      if (customSelection.cinematographer) base += fees.customItems.cinematographer.price;
      if (customSelection.cinematicShoot) base += fees.customItems.cinematicShoot.price;
      if (customSelection.traditionalShoot) base += fees.customItems.traditionalShoot.price;
      if (customSelection.candid) base += fees.customItems.candid.price;
      if (customSelection.reels) base += fees.customItems.reels.price;
      const droneEligibleFree =
        paymentOption === 'upfront_100' && customSelection.ceremonies.includes('shaadi');
      const droneFee = customSelection.drone
        ? droneEligibleFree
          ? 0
          : (fees.customItems.drone.price || droneRate) * dayCount
        : 0;
      return { base, droneFee, total: base + droneFee, droneFree: customSelection.drone && droneEligibleFree };
    }

    const base = pkg?.price || 0;
    if (pkg?.droneIncluded) {
      return { base, droneFee: 0, total: base, droneFree: true };
    }
    if (!includeDrone) {
      return { base, droneFee: 0, total: base, droneFree: false };
    }
    const free = Boolean(pkg?.supportsDroneFreeUpfront && paymentOption === 'upfront_100');
    const droneFee = free ? 0 : droneRate * dayCount;
    return { base, droneFee, total: base + droneFee, droneFree: free };
  }, [packageId, customSelection, pkg, fees, includeDrone, paymentOption, uniqueSelectedDates]);

  if (!open) return null;

  const monthCells = getMonthDays(viewYear, viewMonth);
  const monthLabel = new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  function shiftMonth(delta: number) {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  }

  function handlePickDate(iso: string) {
    if (!activeCeremonyKey || blockedMap.has(iso) || iso < todayIso) return;
    const nextMap = { ...functionDateMap, [activeCeremonyKey]: iso };
    setFunctionDateMap(nextMap);

    // Auto-advance to the next unassigned ceremony for smooth multi-day UX
    const nextUnassigned = targetFunctions.find((f) => !nextMap[f.key]);
    if (nextUnassigned) {
      setActiveCeremonyKey(nextUnassigned.key);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const missing = targetFunctions.filter((f) => !functionDateMap[f.key]);
    if (missing.length > 0) {
      setErrorMsg(`Please har function ke liye date chunein: ${missing.map((m) => m.label).join(', ')}`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitBooking({
        name,
        phone,
        venue,
        notes,
        packageId,
        paymentOption,
        includeDrone,
        functionDates: assignedFunctions,
        customSelection: packageId === 'custom' ? customSelection : null,
      });
      setConfirmedResult({ booking: res.booking, whatsappUrl: res.whatsappUrl });
      // Automatically launch prefilled WhatsApp message to 916266944953
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fs-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Wedding Date Booking Calendar"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="panel"
        style={{
          width: 'min(100%, 920px)',
          maxHeight: '92svh',
          overflowY: 'auto',
          background: '#120d0c',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.2rem',
          }}
        >
          <div>
            <span className="eyebrow">Live Date Locking</span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', marginTop: '0.3rem' }}>
              {pkg ? pkg.name : 'Custom Wedding Collection'}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close booking modal"
          >
            <X size={16} />
          </button>
        </div>

        {confirmedResult ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <CheckCircle2 size={54} color="var(--success)" style={{ margin: '0 auto 0.8rem' }} />
            <h3 style={{ fontSize: '2rem', color: 'var(--gold-l)' }}>
              Booking Confirmed in System!
            </h3>
            <p className="lead" style={{ marginInline: 'auto', marginTop: '0.5rem' }}>
              Aapki dates live lock ho chuki hain aur studio owner ko instant alert bhej diya gaya hai.
              Booking ID: <strong>{confirmedResult.booking.id}</strong>
            </p>
            <div
              className="panel"
              style={{ maxWidth: 520, margin: '1.2rem auto', textAlign: 'left' }}
            >
              <div><strong>Name:</strong> {confirmedResult.booking.name}</div>
              <div><strong>Phone:</strong> {confirmedResult.booking.phone}</div>
              <div><strong>Total:</strong> {formatINR(confirmedResult.booking.totalAmount)}</div>
              <div style={{ marginTop: '0.5rem' }}>
                <strong>Dates Locked:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem' }}>
                  {confirmedResult.booking.functionDates.map((f) => (
                    <li key={f.ceremonyKey}>{f.ceremonyLabel}: {f.date}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                className="btn btn-gold"
                href={confirmedResult.whatsappUrl}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={16} /> Open WhatsApp Details
              </a>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              {/* Left: Function Selector & Live Calendar */}
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: 0 }}>
                  Step 1: Har function select karke neeche calendar se date chunein. Red/crossed
                  dates already booked hain.
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
                  {targetFunctions.map((fn) => {
                    const picked = functionDateMap[fn.key];
                    const isActive = activeCeremonyKey === fn.key;
                    return (
                      <button
                        key={fn.key}
                        type="button"
                        className={`tab-btn ${isActive ? 'active' : ''}`}
                        onClick={() => setActiveCeremonyKey(fn.key)}
                        style={{
                          borderColor: picked ? 'var(--success)' : undefined,
                        }}
                      >
                        {fn.label} {picked ? `· ${picked}` : '· Pick Date'}
                      </button>
                    );
                  })}
                </div>

                <div
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: 'var(--hair)',
                    borderRadius: 14,
                    padding: '1rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.75rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => shiftMonth(-1)}
                      aria-label="Previous month"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <strong style={{ fontFamily: 'var(--serif)', fontSize: '1.2rem' }}>
                      <CalendarIcon size={14} style={{ display: 'inline', marginRight: 6 }} />
                      {monthLabel}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => shiftMonth(1)}
                      aria-label="Next month"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div
                    className="cal-grid"
                    style={{
                      fontSize: '0.65rem',
                      textAlign: 'center',
                      color: 'var(--gold)',
                      marginBottom: '0.35rem',
                    }}
                  >
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  <div className="cal-grid">
                    {monthCells.map((cell, idx) => {
                      if (!cell) return <div key={`empty-${idx}`} />;
                      const isBlocked = blockedMap.has(cell.iso);
                      const isPast = cell.iso < todayIso;
                      const isSelected = Object.values(functionDateMap).includes(cell.iso);
                      const isCurrentFn = functionDateMap[activeCeremonyKey] === cell.iso;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isBlocked || isPast}
                          title={
                            isBlocked
                              ? `Unavailable: ${blockedMap.get(cell.iso)?.reason || 'Booked'}`
                              : cell.iso
                          }
                          className={`cal-day ${isBlocked ? 'blocked' : ''} ${
                            isPast ? 'past' : ''
                          } ${isSelected || isCurrentFn ? 'selected' : ''}`}
                          onClick={() => handlePickDate(cell.iso)}
                        >
                          <span>{cell.day}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '1rem',
                      marginTop: '0.75rem',
                      fontSize: '0.72rem',
                      color: 'var(--muted)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>Gold = Selected</span>
                    <span style={{ color: '#f3a194' }}>Red Crossed = Booked / Unavailable</span>
                  </div>
                </div>
              </div>

              {/* Right: Client Details & Total */}
              <div>
                <div className="field">
                  <label htmlFor="bk-name">Your Full Name *</label>
                  <input
                    id="bk-name"
                    required
                    placeholder="e.g., Ankit Tiwari"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="bk-phone">WhatsApp / Mobile Number (10 digits) *</label>
                  <input
                    id="bk-phone"
                    required
                    inputMode="tel"
                    placeholder="e.g., 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="bk-venue">Venue / City (Rewa, Satna, Sidhi...)</label>
                  <input
                    id="bk-venue"
                    placeholder="e.g., Hotel Landmark, Rewa"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  />
                </div>

                {!pkg?.droneIncluded && packageId !== 'custom' && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      marginBottom: '0.75rem',
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={includeDrone}
                      onChange={(e) => setIncludeDrone(e.target.checked)}
                    />
                    Include Drone Aerial Shoot ({formatINR(fees.dronePerDay)}/day)
                  </label>
                )}

                {(pkg?.supportsDroneFreeUpfront ||
                  (packageId === 'custom' && customSelection?.drone)) && (
                  <div className="field">
                    <label htmlFor="bk-pay">Payment Plan (*Drone FREE Offer)</label>
                    <select
                      id="bk-pay"
                      value={paymentOption}
                      onChange={(e) =>
                        setPaymentOption(
                          e.target.value as 'standard_booking' | 'upfront_100'
                        )
                      }
                    >
                      <option value="standard_booking">
                        Standard Booking Advance (Drone ₹{fees.dronePerDay.toLocaleString('en-IN')}/day)
                      </option>
                      <option value="upfront_100">
                        100% Upfront Payment — Drone FREE!
                      </option>
                    </select>
                  </div>
                )}

                <div className="field">
                  <label htmlFor="bk-notes">Special Notes</label>
                  <textarea
                    id="bk-notes"
                    placeholder="Extra rituals, timing, ya koi khas request..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    style={{ minHeight: 68 }}
                  />
                </div>

                <div
                  style={{
                    background: 'rgba(240, 210, 138, 0.08)',
                    border: 'var(--hair)',
                    borderRadius: 12,
                    padding: '0.9rem 1rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                    <span>Package / Coverage</span>
                    <span>{formatINR(pricingPreview.base)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginTop: 4 }}>
                    <span>
                      Drone ({uniqueSelectedDates.length || 1} day
                      {(uniqueSelectedDates.length || 1) > 1 ? 's' : ''})
                    </span>
                    <span>
                      {pricingPreview.droneFree ? (
                        <strong style={{ color: 'var(--success)' }}>FREE</strong>
                      ) : (
                        formatINR(pricingPreview.droneFee)
                      )}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: 'var(--hair)',
                      fontFamily: 'var(--serif)',
                      fontSize: '1.55rem',
                      color: 'var(--gold-l)',
                    }}
                  >
                    <span>Total Estimate</span>
                    <strong>{formatINR(pricingPreview.total)}</strong>
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    style={{
                      color: '#ff9d8f',
                      background: 'rgba(226,109,90,0.14)',
                      border: '1px solid rgba(226,109,90,0.4)',
                      borderRadius: 10,
                      padding: '0.65rem 0.85rem',
                      fontSize: '0.85rem',
                    }}
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-gold"
                  style={{ width: '100%' }}
                  disabled={submitting}
                >
                  <Sparkles size={16} />
                  {submitting ? 'Locking Dates...' : 'Confirm Booking & Open WhatsApp'}
                </button>

                <p
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.75rem',
                    color: 'var(--muted)',
                    marginTop: '0.6rem',
                  }}
                >
                  <ShieldCheck size={14} color="var(--gold-l)" />
                  Atomic double-booking protection — booking lock hote hi dates sabke liye unavailable ho jaati hain.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
