import crypto from 'node:crypto';
import { RekognitionClient, SearchFacesByImageCommand, IndexFacesCommand } from '@aws-sdk/client-rekognition';

const MAX_SELFIE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateSelfieBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 32) {
    return { valid: false, error: 'Selfie image is empty or corrupted.' };
  }
  if (buffer.length > MAX_SELFIE_BYTES) {
    return { valid: false, error: 'Selfie exceeds 5 MB limit.' };
  }
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    return { valid: false, error: 'Only JPEG, PNG, or WebP selfies are supported.' };
  }
  return { valid: true };
}

export function decodeBase64Image(dataUrlOrBase64) {
  if (typeof dataUrlOrBase64 !== 'string' || !dataUrlOrBase64.trim()) {
    return null;
  }
  const base64 = dataUrlOrBase64.includes(',')
    ? dataUrlOrBase64.split(',').pop()
    : dataUrlOrBase64;
  try {
    return Buffer.from(base64, 'base64');
  } catch {
    return null;
  }
}

export function hasAwsRekognitionConfig() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_REKOGNITION_COLLECTION_ID
  );
}

/**
 * Searches indexed album photos using AWS Rekognition (in production) or
 * deterministic local matching (when AWS credentials are not yet configured).
 * The uploaded selfie buffer is NEVER written to storage/database and is zeroed
 * immediately in the finally block.
 */
export async function searchGuestFaces({
  selfieBuffer,
  albumCode = 'sample-wedding',
  guestHint = '',
  indexedPhotos = [],
}) {
  const check = validateSelfieBuffer(selfieBuffer);
  if (!check.valid) {
    return { ok: false, status: 400, message: check.error };
  }

  try {
    if (hasAwsRekognitionConfig()) {
      const client = new RekognitionClient({
        region: process.env.AWS_REGION || 'ap-south-1',
      });
      const cmd = new SearchFacesByImageCommand({
        CollectionId: process.env.AWS_REKOGNITION_COLLECTION_ID,
        Image: { Bytes: selfieBuffer },
        FaceMatchThreshold: Number(process.env.FACE_MATCH_THRESHOLD || 82),
        MaxFaces: 60,
      });
      const resp = await client.send(cmd);
      const faceMatches = resp.FaceMatches || [];
      const matchedExternalIds = new Map();
      for (const m of faceMatches) {
        const extId = m.Face?.ExternalImageId;
        const sim = Number(m.Similarity || 0);
        if (extId && (!matchedExternalIds.has(extId) || matchedExternalIds.get(extId) < sim)) {
          matchedExternalIds.set(extId, sim);
        }
      }

      const matches = indexedPhotos
        .filter((p) => (!albumCode || p.albumCode === albumCode) && matchedExternalIds.has(p.externalImageId || p.id))
        .map((p) => ({
          id: p.id,
          title: p.title,
          ceremony: p.ceremony,
          url: p.hdUrl || p.url,
          thumbUrl: p.thumbUrl || p.hdUrl || p.url,
          similarity: Math.round((matchedExternalIds.get(p.externalImageId || p.id) || 90) * 10) / 10,
        }))
        .sort((a, b) => b.similarity - a.similarity);

      return {
        ok: true,
        status: 200,
        provider: 'aws-rekognition',
        faceDataRetained: false,
        matches,
      };
    }

    // Local / unconfigured fallback mode so UI & API flows can be verified safely
    const albumPool = indexedPhotos.filter((p) => !albumCode || p.albumCode === albumCode);
    const normalizedHint = String(guestHint || '').trim().toLowerCase();
    const digest = crypto.createHash('sha256').update(selfieBuffer).digest();

    let matches = [];
    if (normalizedHint) {
      matches = albumPool
        .filter((p) =>
          (p.guestTags || []).some((tag) => tag.toLowerCase().includes(normalizedHint))
        )
        .map((p, idx) => ({
          id: p.id,
          title: p.title,
          ceremony: p.ceremony,
          url: p.hdUrl || p.url,
          thumbUrl: p.thumbUrl || p.hdUrl || p.url,
          similarity: Number(Math.max(82, 96.4 - idx * 1.1).toFixed(1)),
        }));
    }

    // If no hint or no tag matched, deterministically pick matching subset based on selfie hash
    if (matches.length === 0 && albumPool.length > 0) {
      const start = digest[0] % albumPool.length;
      const count = Math.min(albumPool.length, 4 + (digest[1] % 3));
      for (let i = 0; i < count; i += 1) {
        const p = albumPool[(start + i) % albumPool.length];
        matches.push({
          id: p.id,
          title: p.title,
          ceremony: p.ceremony,
          url: p.hdUrl || p.url,
          thumbUrl: p.thumbUrl || p.hdUrl || p.url,
          similarity: Number((95.2 - i * 2.3).toFixed(1)),
        });
      }
    }

    return {
      ok: true,
      status: 200,
      provider: 'demo-local',
      faceDataRetained: false,
      note: 'Demo matching active locally. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_REKOGNITION_COLLECTION_ID for live biometric matching.',
      matches,
    };
  } finally {
    // Zero out in-memory biometric bytes immediately
    selfieBuffer.fill(0);
  }
}

export async function indexAlbumPhotoFace({ imageBuffer, externalImageId }) {
  if (!hasAwsRekognitionConfig()) {
    return { indexed: false, provider: 'demo-local' };
  }
  const client = new RekognitionClient({
    region: process.env.AWS_REGION || 'ap-south-1',
  });
  const cmd = new IndexFacesCommand({
    CollectionId: process.env.AWS_REKOGNITION_COLLECTION_ID,
    ExternalImageId: externalImageId,
    Image: { Bytes: imageBuffer },
    DetectionAttributes: ['DEFAULT'],
  });
  const resp = await client.send(cmd);
  return {
    indexed: true,
    provider: 'aws-rekognition',
    faceRecordsCount: (resp.FaceRecords || []).length,
  };
}
