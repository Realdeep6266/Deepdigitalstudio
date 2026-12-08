import crypto from 'node:crypto';
import { DEFAULT_FEES } from './defaults.mjs';
import { validateBookingInput, escapeCsvCell } from './validation.mjs';
import { sendOwnerNotifications } from './notifications.mjs';

function hashIp(ip) {
  return crypto.createHash('sha256').update(String(ip || 'unknown')).digest('hex').slice(0, 16);
}

export async function checkRateLimit(db, { ip, phone, scope = 'booking', maxHits = 8, windowMs = 15 * 60 * 1000 }) {
  const now = Date.now();
  const keys = [`${scope}_ip_${hashIp(ip)}`];
  if (phone) {
    keys.push(`${scope}_phone_${phone}`);
  }

  return db.runTransaction(async (tx) => {
    const refs = keys.map((k) => db.doc(`rateLimits/${k}`));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));

    for (const snap of snaps) {
      if (!snap.exists) continue;
      const data = snap.data() || {};
      const timestamps = Array.isArray(data.timestamps)
        ? data.timestamps.filter((t) => now - t < windowMs)
        : [];
      if (timestamps.length >= maxHits) {
        const oldest = timestamps[0] || now;
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        return { allowed: false, retryAfterSec };
      }
    }

    refs.forEach((ref, idx) => {
      const snap = snaps[idx];
      const existing = snap.exists && Array.isArray(snap.data()?.timestamps) ? snap.data().timestamps : [];
      const active = existing.filter((t) => now - t < windowMs);
      active.push(now);
      tx.set(ref, { timestamps: active, updatedAt: new Date(now).toISOString() });
    });

    return { allowed: true, retryAfterSec: 0 };
  });
}

export async function getFees(db) {
  const snap = await db.doc('fees/current').get();
  if (!snap.exists) {
    return DEFAULT_FEES;
  }
  return snap.data();
}

export async function listBlockedDates(db) {
  const snap = await db.collection('blockedDates').get();
  return snap.docs.map((d) => ({
    date: d.id,
    ...d.data(),
  }));
}

export async function createBookingAtomic(db, rawPayload, meta = {}) {
  const fees = await getFees(db);
  const validation = validateBookingInput(rawPayload, fees);
  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: validation.errors[0],
      errors: validation.errors,
    };
  }

  const rate = await checkRateLimit(db, {
    ip: meta.ip || '127.0.0.1',
    phone: validation.data.phone,
    scope: 'booking',
    maxHits: meta.maxHits ?? 8,
    windowMs: meta.windowMs ?? 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      code: 'RATE_LIMITED',
      message: `Bahut zyada requests — please ${rate.retryAfterSec}s baad try karein.`,
      retryAfterSec: rate.retryAfterSec,
    };
  }

  const bookingId = `DDS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const uniqueDates = [...new Set(validation.data.functionDates.map((f) => f.date))].sort();
  const nowIso = new Date().toISOString();

  const txResult = await db.runTransaction(async (tx) => {
    const dateRefs = uniqueDates.map((dateStr) => db.doc(`blockedDates/${dateStr}`));
    const dateSnaps = await Promise.all(dateRefs.map((ref) => tx.get(ref)));

    const conflictingDates = [];
    for (let i = 0; i < dateSnaps.length; i += 1) {
      const snap = dateSnaps[i];
      if (snap.exists && snap.data()?.status !== 'available') {
        conflictingDates.push({
          date: uniqueDates[i],
          reason: snap.data()?.reason || 'Already booked',
        });
      }
    }

    if (conflictingDates.length > 0) {
      return {
        ok: false,
        status: 409,
        code: 'DATE_CONFLICT',
        message: `Ye dates already booked hain: ${conflictingDates.map((c) => c.date).join(', ')}. Please koi aur date chunein.`,
        conflictingDates,
      };
    }

    const bookingDoc = {
      id: bookingId,
      name: validation.data.name,
      phone: validation.data.phone,
      email: validation.data.email || '',
      venue: validation.data.venue || '',
      notes: validation.data.notes || '',
      packageId: validation.data.packageId,
      packageName: validation.pricing.packageName,
      paymentOption: validation.data.paymentOption,
      includeDrone: validation.data.includeDrone || Boolean(validation.data.customSelection?.drone),
      customSelection: validation.data.customSelection || null,
      functionDates: validation.data.functionDates,
      uniqueDates,
      baseAmount: validation.pricing.baseAmount,
      droneDays: validation.pricing.droneDays,
      droneFee: validation.pricing.droneFee,
      droneDiscount: validation.pricing.droneDiscount,
      totalAmount: validation.pricing.totalAmount,
      pricingBreakdown: validation.pricing.lineItems,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    tx.set(db.doc(`bookings/${bookingId}`), bookingDoc);

    // Store ONLY non-PII availability metadata in public blockedDates collection
    for (let i = 0; i < uniqueDates.length; i += 1) {
      const d = uniqueDates[i];
      const ceremonies = validation.data.functionDates
        .filter((f) => f.date === d)
        .map((f) => f.ceremonyLabel);
      tx.set(dateRefs[i], {
        date: d,
        status: 'booked',
        bookingId,
        ceremonies,
        reason: `Booked (${ceremonies.join(', ')})`,
        lockedAt: nowIso,
      });
    }

    return { ok: true, status: 201, booking: bookingDoc };
  });

  if (!txResult.ok) {
    return txResult;
  }

  let notificationReport = null;
  try {
    notificationReport = await sendOwnerNotifications(txResult.booking);
    await db.doc(`notificationLogs/${bookingId}`).set({
      bookingId,
      createdAt: nowIso,
      ...notificationReport,
    });
  } catch (err) {
    notificationReport = {
      mode: 'error',
      error: err instanceof Error ? err.message : 'Notification dispatch failed',
    };
  }

  return {
    ok: true,
    status: 201,
    booking: txResult.booking,
    notificationReport,
  };
}

export async function updateBookingStatusAtomic(db, { bookingId, nextStatus, adminEmail }) {
  const allowed = new Set(['pending', 'confirmed', 'cancelled', 'completed']);
  if (!allowed.has(nextStatus)) {
    return { ok: false, status: 400, message: 'Invalid status value.' };
  }

  return db.runTransaction(async (tx) => {
    const bookingRef = db.doc(`bookings/${bookingId}`);
    const bookingSnap = await tx.get(bookingRef);
    if (!bookingSnap.exists) {
      return { ok: false, status: 404, message: 'Booking not found.' };
    }

    const booking = bookingSnap.data();
    const uniqueDates = Array.isArray(booking.uniqueDates) ? booking.uniqueDates : [];
    const dateRefs = uniqueDates.map((d) => db.doc(`blockedDates/${d}`));
    const dateSnaps = await Promise.all(dateRefs.map((r) => tx.get(r)));

    if (nextStatus === 'cancelled') {
      dateSnaps.forEach((snap, idx) => {
        if (snap.exists && snap.data()?.bookingId === bookingId) {
          tx.delete(dateRefs[idx]);
        }
      });
    } else if (booking.status === 'cancelled') {
      // Re-activating a cancelled booking: ensure none of its dates were taken in the meantime
      const taken = [];
      dateSnaps.forEach((snap, idx) => {
        if (snap.exists && snap.data()?.bookingId !== bookingId) {
          taken.push(uniqueDates[idx]);
        }
      });
      if (taken.length > 0) {
        return {
          ok: false,
          status: 409,
          message: `Cannot restore booking — date(s) already taken: ${taken.join(', ')}`,
        };
      }
      const nowIso = new Date().toISOString();
      uniqueDates.forEach((d, idx) => {
        const ceremonies = (booking.functionDates || [])
          .filter((f) => f.date === d)
          .map((f) => f.ceremonyLabel);
        tx.set(dateRefs[idx], {
          date: d,
          status: nextStatus === 'confirmed' ? 'confirmed' : 'booked',
          bookingId,
          ceremonies,
          reason: `Booked (${ceremonies.join(', ')})`,
          lockedAt: nowIso,
        });
      });
    } else if (nextStatus === 'confirmed') {
      dateSnaps.forEach((snap, idx) => {
        if (snap.exists && snap.data()?.bookingId === bookingId) {
          tx.set(dateRefs[idx], {
            ...snap.data(),
            status: 'confirmed',
          });
        }
      });
    }

    const updated = {
      ...booking,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
      updatedBy: adminEmail || 'admin',
    };
    tx.set(bookingRef, updated);
    return { ok: true, status: 200, booking: updated };
  });
}

export async function manualBlockDateAtomic(db, { date, blocked, reason, adminEmail }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) {
    return { ok: false, status: 400, message: 'Invalid date format (expected YYYY-MM-DD).' };
  }

  return db.runTransaction(async (tx) => {
    const ref = db.doc(`blockedDates/${date}`);
    const snap = await tx.get(ref);

    if (blocked) {
      if (snap.exists && snap.data()?.bookingId) {
        return {
          ok: false,
          status: 409,
          message: `Date ${date} already has customer booking ${snap.data().bookingId}.`,
        };
      }
      const docData = {
        date,
        status: 'manual_block',
        reason: String(reason || 'Studio Unavailable / Offline Booking').slice(0, 100),
        lockedAt: new Date().toISOString(),
        lockedBy: adminEmail || 'admin',
      };
      tx.set(ref, docData);
      return { ok: true, status: 200, blockedDate: docData };
    }

    if (snap.exists && snap.data()?.bookingId) {
      return {
        ok: false,
        status: 409,
        message: `Date ${date} belongs to active booking ${snap.data().bookingId}. Cancel the booking to free it.`,
      };
    }

    tx.delete(ref);
    return { ok: true, status: 200, freed: date };
  });
}

export function buildBookingsCsv(bookings) {
  const headers = [
    'Booking ID',
    'Status',
    'Client Name',
    'Phone',
    'Package',
    'Functions & Dates',
    'Venue',
    'Payment Plan',
    'Base Amount (INR)',
    'Drone Fee (INR)',
    'Total Amount (INR)',
    'Created At',
  ];
  const rows = [headers.map(escapeCsvCell).join(',')];

  for (const b of bookings) {
    const fnSummary = (b.functionDates || [])
      .map((f) => `${f.ceremonyLabel}: ${f.date}`)
      .join(' | ');
    rows.push(
      [
        b.id,
        b.status,
        b.name,
        b.phone,
        b.packageName,
        fnSummary,
        b.venue || '',
        b.paymentOption,
        b.baseAmount ?? 0,
        b.droneFee ?? 0,
        b.totalAmount ?? 0,
        b.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}
