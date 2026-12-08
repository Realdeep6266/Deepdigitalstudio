import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('firestore.rules enforces public-read only on blockedDates/fees and admin-only on bookings & PII', () => {
  const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');

  assert.match(rules, /match \/blockedDates\/\{dateId\}\s*\{\s*allow read: if true;\s*allow write: if isAdmin\(\);/s);
  assert.match(rules, /match \/fees\/\{docId\}\s*\{\s*allow read: if true;\s*allow write: if isAdmin\(\);/s);
  assert.match(rules, /match \/videos\/\{videoId\}\s*\{\s*allow read: if true;\s*allow write: if isAdmin\(\);/s);
  assert.match(rules, /match \/mediaMeta\/\{mediaId\}\s*\{\s*allow read: if true;\s*allow write: if isAdmin\(\);/s);
  assert.match(rules, /match \/bookings\/\{bookingId\}\s*\{\s*allow read, write: if isAdmin\(\);/s);
  assert.match(rules, /match \/rateLimits\/\{limitId\}\s*\{\s*allow read, write: if false;/s);
  assert.match(rules, /match \/albumPhotos\/\{photoId\}\s*\{\s*allow read, write: if isAdmin\(\);/s);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/s);
});

test('storage.rules protects private client albums and forbids persistent public selfie uploads', () => {
  const rules = fs.readFileSync(path.join(rootDir, 'storage.rules'), 'utf8');

  assert.match(rules, /match \/private-albums\/\{allPaths=\*\*\}\s*\{\s*allow read, write: if isAdmin\(\);/s);
  assert.match(rules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;/s);
});
