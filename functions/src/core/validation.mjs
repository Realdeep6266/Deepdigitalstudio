import { CEREMONY_OPTIONS, DEFAULT_FEES, STUDIO_INFO } from './defaults.mjs';

const VALID_CEREMONIES = new Set(CEREMONY_OPTIONS.map((c) => c.key));

export function sanitizeText(value, maxLen = 120) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizeIndianPhone(raw) {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return false;
  }
  // Check against current date in IST (Asia/Kolkata = UTC+5:30)
  const nowIst = new Date(Date.now() + 330 * 60 * 1000);
  const todayIso = nowIst.toISOString().slice(0, 10);
  const maxDate = new Date(nowIst);
  maxDate.setUTCFullYear(maxDate.getUTCFullYear() + 2);
  const maxIso = maxDate.toISOString().slice(0, 10);
  return dateStr >= todayIso && dateStr <= maxIso;
}

export function computeBookingPricing(input, feesInput = DEFAULT_FEES) {
  const fees = feesInput || DEFAULT_FEES;
  const dronePerDay = Number(fees.dronePerDay ?? 5000);
  const uniqueDates = [...new Set(input.functionDates.map((f) => f.date))];
  const uniqueDayCount = Math.max(1, uniqueDates.length);

  if (input.packageId === 'custom') {
    const sel = input.customSelection;
    const customFees = fees.customItems || DEFAULT_FEES.customItems;
    let baseAmount = 0;
    const lineItems = [];

    for (const ceremonyKey of sel.ceremonies) {
      const item = customFees.ceremonies?.[ceremonyKey];
      if (!item) continue;
      baseAmount += Number(item.price || 0);
      lineItems.push({ label: item.label, amount: Number(item.price || 0) });
    }

    if (sel.photographers === 2) {
      const amt = Number(customFees.photographerTwo?.price ?? 8000);
      baseAmount += amt;
      lineItems.push({ label: customFees.photographerTwo?.label || '2 Photographers', amount: amt });
    } else {
      const amt = Number(customFees.photographerOne?.price ?? 0);
      baseAmount += amt;
      lineItems.push({ label: customFees.photographerOne?.label || '1 Photographer', amount: amt });
    }

    const booleanKeys = [
      'cinematographer',
      'cinematicShoot',
      'traditionalShoot',
      'candid',
      'reels',
    ];
    for (const key of booleanKeys) {
      if (sel[key]) {
        const item = customFees[key];
        const amt = Number(item?.price || 0);
        baseAmount += amt;
        lineItems.push({ label: item?.label || key, amount: amt });
      }
    }

    let droneFee = 0;
    let droneDiscount = 0;
    const droneUnitPrice = Number(customFees.drone?.price ?? dronePerDay);
    if (sel.drone) {
      const rawDrone = droneUnitPrice * uniqueDayCount;
      if (input.paymentOption === 'upfront_100' && sel.ceremonies.includes('shaadi')) {
        droneDiscount = rawDrone;
        droneFee = 0;
        lineItems.push({
          label: `Drone Coverage (${uniqueDayCount} day${uniqueDayCount > 1 ? 's' : ''} — FREE with 100% upfront)`,
          amount: 0,
        });
      } else {
        droneFee = rawDrone;
        lineItems.push({
          label: `Drone Coverage (${uniqueDayCount} day${uniqueDayCount > 1 ? 's' : ''} × ₹${droneUnitPrice.toLocaleString('en-IN')})`,
          amount: droneFee,
        });
      }
    }

    return {
      packageName: 'Custom Wedding Collection',
      baseAmount,
      droneDays: sel.drone ? uniqueDayCount : 0,
      droneFee,
      droneDiscount,
      totalAmount: baseAmount + droneFee,
      lineItems,
    };
  }

  const pkg = fees.packages?.[input.packageId];
  if (!pkg) {
    throw new Error(`Unknown package: ${input.packageId}`);
  }

  const baseAmount = Number(pkg.price || 0);
  const lineItems = [{ label: pkg.name, amount: baseAmount }];
  let droneFee = 0;
  let droneDiscount = 0;
  let droneDays = 0;

  if (pkg.droneIncluded) {
    droneDays = uniqueDayCount;
    lineItems.push({ label: 'Drone Aerial Coverage (Included)', amount: 0 });
  } else if (input.includeDrone) {
    droneDays = uniqueDayCount;
    const rawDrone = dronePerDay * uniqueDayCount;
    if (pkg.supportsDroneFreeUpfront && input.paymentOption === 'upfront_100') {
      droneDiscount = rawDrone;
      droneFee = 0;
      lineItems.push({
        label: `Drone Shoot (${uniqueDayCount} day${uniqueDayCount > 1 ? 's' : ''} — FREE with 100% upfront)`,
        amount: 0,
      });
    } else {
      droneFee = rawDrone;
      lineItems.push({
        label: `Drone Shoot (${uniqueDayCount} day${uniqueDayCount > 1 ? 's' : ''} × ₹${dronePerDay.toLocaleString('en-IN')})`,
        amount: droneFee,
      });
    }
  }

  return {
    packageName: pkg.name,
    baseAmount,
    droneDays,
    droneFee,
    droneDiscount,
    totalAmount: baseAmount + droneFee,
    lineItems,
  };
}

export function validateBookingInput(rawPayload, fees = DEFAULT_FEES) {
  const errors = [];
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { valid: false, errors: ['Invalid JSON payload.'] };
  }

  const name = sanitizeText(rawPayload.name, 80);
  if (name.length < 2) {
    errors.push('Please enter your full name (at least 2 characters).');
  }

  const phone = normalizeIndianPhone(String(rawPayload.phone || ''));
  if (!phone) {
    errors.push('Please enter a valid 10-digit Indian mobile number.');
  }

  const email = sanitizeText(rawPayload.email || '', 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Email format looks invalid.');
  }

  const venue = sanitizeText(rawPayload.venue || '', 150);
  const notes = sanitizeText(rawPayload.notes || '', 500);
  const packageId = sanitizeText(rawPayload.packageId || '', 40);
  const validPackageIds = new Set([...Object.keys(fees.packages || DEFAULT_FEES.packages), 'custom']);
  if (!validPackageIds.has(packageId)) {
    errors.push('Selected package is invalid.');
  }

  const paymentOption = rawPayload.paymentOption === 'upfront_100' ? 'upfront_100' : 'standard_booking';
  const includeDrone = Boolean(rawPayload.includeDrone);

  const rawFunctions = Array.isArray(rawPayload.functionDates) ? rawPayload.functionDates : [];
  if (rawFunctions.length === 0 || rawFunctions.length > 10) {
    errors.push('Please pick a date for at least one wedding function (max 10).');
  }

  const seenCeremonies = new Set();
  const functionDates = [];
  for (const item of rawFunctions) {
    const ceremonyKey = sanitizeText(item?.ceremonyKey || '', 30);
    const ceremonyMeta = CEREMONY_OPTIONS.find((c) => c.key === ceremonyKey);
    const ceremonyLabel = sanitizeText(item?.ceremonyLabel || ceremonyMeta?.label || ceremonyKey, 60);
    const date = sanitizeText(item?.date || '', 10);

    if (!VALID_CEREMONIES.has(ceremonyKey)) {
      errors.push(`Invalid ceremony type: ${ceremonyKey || 'unknown'}.`);
      continue;
    }
    if (seenCeremonies.has(ceremonyKey)) {
      errors.push(`Duplicate ceremony selected: ${ceremonyLabel}.`);
      continue;
    }
    if (!isValidIsoDate(date)) {
      errors.push(`Invalid or past date for ${ceremonyLabel}: ${date || 'missing'}.`);
      continue;
    }
    seenCeremonies.add(ceremonyKey);
    functionDates.push({ ceremonyKey, ceremonyLabel, date });
  }

  let customSelection = null;
  if (packageId === 'custom') {
    const rawCustom = rawPayload.customSelection || {};
    const ceremonies = Array.isArray(rawCustom.ceremonies)
      ? rawCustom.ceremonies.filter((k) => VALID_CEREMONIES.has(k))
      : [];
    if (ceremonies.length === 0) {
      errors.push('Custom package requires at least one ceremony toggle.');
    }
    const photographers = Number(rawCustom.photographers) === 2 ? 2 : 1;
    customSelection = {
      ceremonies: [...new Set(ceremonies)],
      photographers,
      cinematographer: Boolean(rawCustom.cinematographer),
      cinematicShoot: Boolean(rawCustom.cinematicShoot),
      traditionalShoot: Boolean(rawCustom.traditionalShoot),
      candid: Boolean(rawCustom.candid),
      drone: Boolean(rawCustom.drone),
      reels: Boolean(rawCustom.reels),
    };
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const normalizedInput = {
    name,
    phone,
    email,
    venue,
    notes,
    packageId,
    paymentOption,
    includeDrone,
    functionDates,
    customSelection,
  };

  const pricing = computeBookingPricing(normalizedInput, fees);
  return {
    valid: true,
    errors: [],
    data: normalizedInput,
    pricing,
  };
}

export function buildWhatsAppBookingUrl(booking) {
  const fnLines = (booking.functionDates || [])
    .map((f) => `• ${f.ceremonyLabel}: ${f.date}`)
    .join('\n');
  const message = [
    `Namaste ${STUDIO_INFO.name}!`,
    `Maine website se booking request submit ki hai:`,
    `Booking ID: ${booking.id}`,
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    `Package: ${booking.packageName}`,
    booking.venue ? `Venue: ${booking.venue}` : null,
    `Payment Plan: ${booking.paymentOption === 'upfront_100' ? '100% Upfront (Drone Free Eligible)' : 'Standard Booking Advance'}`,
    `Functions & Dates:\n${fnLines}`,
    `Total Estimate: ₹${Number(booking.totalAmount || 0).toLocaleString('en-IN')}`,
    booking.notes ? `Notes: ${booking.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${STUDIO_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function validateFeesUpdate(rawFees) {
  if (!rawFees || typeof rawFees !== 'object') {
    return { valid: false, error: 'Fees payload must be an object.' };
  }
  const dronePerDay = Number(rawFees.dronePerDay);
  if (!Number.isFinite(dronePerDay) || dronePerDay < 0 || dronePerDay > 500000) {
    return { valid: false, error: 'Invalid dronePerDay fee.' };
  }
  const packages = {};
  for (const [id, defaultPkg] of Object.entries(DEFAULT_FEES.packages)) {
    const incoming = rawFees.packages?.[id] || {};
    const price = Number(incoming.price ?? defaultPkg.price);
    const wasPrice = Number(incoming.wasPrice ?? defaultPkg.wasPrice);
    if (!Number.isFinite(price) || price < 0 || price > 2000000) {
      return { valid: false, error: `Invalid price for package ${id}.` };
    }
    if (!Number.isFinite(wasPrice) || wasPrice < 0 || wasPrice > 3000000) {
      return { valid: false, error: `Invalid old price for package ${id}.` };
    }
    packages[id] = {
      ...defaultPkg,
      price: Math.round(price),
      wasPrice: Math.round(wasPrice),
      tagline: sanitizeText(incoming.tagline ?? defaultPkg.tagline, 140),
    };
  }

  const defaultCustom = DEFAULT_FEES.customItems;
  const incomingCustom = rawFees.customItems || {};
  const ceremonies = {};
  for (const [key, def] of Object.entries(defaultCustom.ceremonies)) {
    const p = Number(incomingCustom.ceremonies?.[key]?.price ?? def.price);
    if (!Number.isFinite(p) || p < 0 || p > 500000) {
      return { valid: false, error: `Invalid ceremony price for ${key}.` };
    }
    ceremonies[key] = { label: def.label, price: Math.round(p) };
  }

  const scalarKeys = [
    'photographerOne',
    'photographerTwo',
    'cinematographer',
    'cinematicShoot',
    'traditionalShoot',
    'candid',
    'drone',
    'reels',
  ];
  const customItems = { ceremonies };
  for (const key of scalarKeys) {
    const def = defaultCustom[key];
    const p = Number(incomingCustom[key]?.price ?? def.price);
    if (!Number.isFinite(p) || p < 0 || p > 500000) {
      return { valid: false, error: `Invalid custom fee for ${key}.` };
    }
    customItems[key] = { label: def.label, price: Math.round(p) };
  }

  return {
    valid: true,
    fees: {
      version: Number(rawFees.version || 1) + 1,
      updatedAt: new Date().toISOString(),
      dronePerDay: Math.round(dronePerDay),
      packages,
      customItems,
    },
  };
}
