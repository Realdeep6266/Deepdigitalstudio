import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createLocalApiServer, createTransactionalStore } from '../../server/local-dev-server.mjs';
import { computeBookingPricing, escapeCsvCell } from '../src/core/validation.mjs';
import { DEFAULT_FEES } from '../src/core/defaults.mjs';

function futureIsoDate(daysAhead) {
  const dt = new Date(Date.now() + (daysAhead * 86400 + 330 * 60) * 1000);
  return dt.toISOString().slice(0, 10);
}

async function startTestServer(opts = {}) {
  const db = createTransactionalStore(null);
  const server = createLocalApiServer({ db, ...opts });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl, db };
}

test('computeBookingPricing applies 100% upfront free drone on Premium and charges ₹5,000/day otherwise', () => {
  const d1 = futureIsoDate(20);
  const d2 = futureIsoDate(21);

  const standardUpfront = computeBookingPricing(
    {
      packageId: 'premium',
      paymentOption: 'upfront_100',
      includeDrone: true,
      functionDates: [
        { ceremonyKey: 'haldi', ceremonyLabel: 'Haldi', date: d1 },
        { ceremonyKey: 'shaadi', ceremonyLabel: 'Shaadi', date: d2 },
      ],
    },
    DEFAULT_FEES
  );
  assert.equal(standardUpfront.totalAmount, 49000);
  assert.equal(standardUpfront.droneFee, 0);
  assert.equal(standardUpfront.droneDiscount, 10000);

  const payLater = computeBookingPricing(
    {
      packageId: 'premium',
      paymentOption: 'standard_booking',
      includeDrone: true,
      functionDates: [
        { ceremonyKey: 'haldi', ceremonyLabel: 'Haldi', date: d1 },
        { ceremonyKey: 'shaadi', ceremonyLabel: 'Shaadi', date: d2 },
      ],
    },
    DEFAULT_FEES
  );
  assert.equal(payLater.droneFee, 10000);
  assert.equal(payLater.totalAmount, 59000);
});

test('atomic transaction prevents concurrent double-booking on the same date', async () => {
  const { server, baseUrl } = await startTestServer({ maxBookingHits: 50 });
  const targetDate = futureIsoDate(30);

  try {
    const payloadA = {
      name: 'Aarav Tiwari',
      phone: '9876543210',
      packageId: 'standard',
      paymentOption: 'standard_booking',
      includeDrone: false,
      functionDates: [{ ceremonyKey: 'shaadi', ceremonyLabel: 'Shaadi', date: targetDate }],
    };
    const payloadB = {
      name: 'Priya Singh',
      phone: '9876543211',
      packageId: 'premium',
      paymentOption: 'upfront_100',
      includeDrone: true,
      functionDates: [{ ceremonyKey: 'shaadi', ceremonyLabel: 'Shaadi', date: targetDate }],
    };

    const [resA, resB] = await Promise.all([
      fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadA),
      }),
      fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadB),
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    assert.deepEqual(statuses, [201, 409], 'Exactly one booking succeeds and the concurrent duplicate gets 409 Conflict');
  } finally {
    server.close();
  }
});

test('admin cancellation frees blocked dates and admin fee updates apply live', async () => {
  const { server, baseUrl } = await startTestServer({ maxBookingHits: 50 });
  const d1 = futureIsoDate(40);
  const d2 = futureIsoDate(41);

  try {
    const bookRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ankit Mishra',
        phone: '9123456789',
        packageId: 'standard',
        paymentOption: 'standard_booking',
        includeDrone: false,
        functionDates: [
          { ceremonyKey: 'haldi', ceremonyLabel: 'Haldi', date: d1 },
          { ceremonyKey: 'shaadi', ceremonyLabel: 'Shaadi', date: d2 },
        ],
      }),
    });
    assert.equal(bookRes.status, 201);
    const created = await bookRes.json();

    // Unauthenticated admin access must fail
    const unauthAdmin = await fetch(`${baseUrl}/api/admin/bookings`);
    assert.equal(unauthAdmin.status, 403);

    // Login as admin
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'deepdigitalstudiorewa@gmail.com', password: 'DeepRewa@2026' }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();

    // Cancel booking -> frees d1 & d2
    const cancelRes = await fetch(`${baseUrl}/api/admin/bookings/${created.booking.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    assert.equal(cancelRes.status, 200);

    const availRes = await fetch(`${baseUrl}/api/availability`);
    const availJson = await availRes.json();
    assert.equal(availJson.blockedDates.length, 0);

    // Update live fee -> Standard 29000 -> 31000
    const updatedFees = structuredClone(DEFAULT_FEES);
    updatedFees.packages.standard.price = 31000;
    const feeRes = await fetch(`${baseUrl}/api/admin/fees`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updatedFees),
    });
    assert.equal(feeRes.status, 200);

    const publicFees = await (await fetch(`${baseUrl}/api/fees`)).json();
    assert.equal(publicFees.fees.packages.standard.price, 31000);
  } finally {
    server.close();
  }
});

test('rate limiting blocks abusive booking bursts with 429 and CSV escapes formula injection', async () => {
  const { server, baseUrl } = await startTestServer({ maxBookingHits: 2 });
  try {
    for (let i = 0; i < 2; i += 1) {
      const r = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Guest',
          phone: '9876500001',
          packageId: 'engagement',
          paymentOption: 'standard_booking',
          includeDrone: false,
          functionDates: [{ ceremonyKey: 'engagement', ceremonyLabel: 'Engagement', date: futureIsoDate(50 + i) }],
        }),
      });
      assert.equal(r.status, 201);
    }

    const blocked = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Guest',
        phone: '9876500001',
        packageId: 'engagement',
        paymentOption: 'standard_booking',
        includeDrone: false,
        functionDates: [{ ceremonyKey: 'engagement', ceremonyLabel: 'Engagement', date: futureIsoDate(55) }],
      }),
    });
    assert.equal(blocked.status, 429);
    assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  } finally {
    server.close();
  }
});

test('face search validates image magic bytes and returns matches without retaining selfie', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const badRes = await fetch(`${baseUrl}/api/face-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: Buffer.from('not-an-image').toString('base64') }),
    });
    assert.equal(badRes.status, 400);

    // Minimal valid JPEG header + bytes
    const fakeJpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 0xaa)]);
    const okRes = await fetch(`${baseUrl}/api/face-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: `data:image/jpeg;base64,${fakeJpeg.toString('base64')}`,
        albumCode: 'sample-wedding',
        guestHint: 'bride',
      }),
    });
    assert.equal(okRes.status, 200);
    const json = await okRes.json();
    assert.equal(json.faceDataRetained, false);
    assert.ok(Array.isArray(json.matches) && json.matches.length >= 1);
    assert.ok(json.matches.every((m) => m.url.endsWith('.webp') && m.thumbUrl?.endsWith('.webp')));
  } finally {
    server.close();
  }
});

test('media catalog exposes 27 YouTube videos and admin can hide, feature, and reorder items', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const mediaRes = await (await fetch(`${baseUrl}/api/media`)).json();
    assert.equal(mediaRes.ok, true);
    assert.equal(mediaRes.videos.length, 27);
    for (const shortId of ['rN7_n05KiTs', '67UbdGIbwx0', 'mWHHYpablOI', '2kRvvsEtwco', 'iPe67hrPiXM', 'sFSo_ucfCbk', 'mhJ_ftLwHZM']) {
      const v = mediaRes.videos.find((item) => item.id === shortId);
      assert.ok(v, `Expected ${shortId} in media catalog`);
      assert.equal(v.isShort, true, `Expected ${shortId} to be classified for reel-style gallery`);
    }

    const loginRes = await (
      await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'deepdigitalstudiorewa@gmail.com', password: 'DeepRewa@2026' }),
      })
    ).json();

    const patchVideo = await fetch(`${baseUrl}/api/admin/media/rN7_n05KiTs`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginRes.token}`,
      },
      body: JSON.stringify({ kind: 'video', hidden: true, featured: false, order: 99 }),
    });
    assert.equal(patchVideo.status, 200);

    const updatedMedia = await (await fetch(`${baseUrl}/api/media`)).json();
    const target = updatedMedia.videos.find((v) => v.id === 'rN7_n05KiTs');
    assert.equal(target.hidden, true);
    assert.equal(target.order, 99);
  } finally {
    server.close();
  }
});
