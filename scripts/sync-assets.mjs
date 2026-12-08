import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceAssetsDir = path.join(rootDir, 'assets');
const publicAssetsDir = path.join(rootDir, 'public', 'assets');
const manifestPath = path.join(rootDir, 'public', 'assets-manifest.json');

const IMAGE_EXTS = new Set(['.webp', '.jpg', '.jpeg', '.png', '.avif']);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function inferCategory(relPath) {
  const parts = relPath.split('/');
  // Expect photos/<category>/<file>.webp
  if (parts[0] === 'photos' && parts.length >= 3 && parts[1] !== 'thumbs') {
    return parts[1].toLowerCase();
  }
  const lower = relPath.toLowerCase();
  if (lower.includes('haldi')) return 'haldi';
  if (lower.includes('mehndi') || lower.includes('mehandi')) return 'mehndi';
  if (lower.includes('tilak')) return 'tilak';
  if (lower.includes('pre-wedding') || lower.includes('prewedding')) return 'pre-wedding';
  if (lower.includes('album')) return 'album';
  if (lower.includes('studio-owner')) return 'studio-owner';
  return 'wedding';
}

function formatTitle(filename) {
  return path
    .basename(filename, path.extname(filename))
    .replace(/-amp-/gi, ' & ')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function walkDir(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath, baseDir));
    } else if (entry.isFile()) {
      results.push({
        fullPath,
        relPath: path.relative(baseDir, fullPath).replace(/\\/g, '/'),
        stat: fs.statSync(fullPath),
      });
    }
  }
  return results;
}

function linkOrCopy(src, dest) {
  ensureDir(path.dirname(dest));
  if (fs.existsSync(dest)) {
    const srcStat = fs.statSync(src);
    const destStat = fs.statSync(dest);
    if (srcStat.size === destStat.size && Math.floor(srcStat.mtimeMs) === Math.floor(destStat.mtimeMs)) {
      return;
    }
    fs.unlinkSync(dest);
  }
  try {
    fs.linkSync(src, dest);
  } catch {
    fs.copyFileSync(src, dest);
  }
}

function cleanStalePublicFiles(expectedRelPaths) {
  const existingPublic = walkDir(publicAssetsDir);
  for (const f of existingPublic) {
    if (!expectedRelPaths.has(f.relPath)) {
      fs.unlinkSync(f.fullPath);
    }
  }
}

function syncAssets() {
  ensureDir(sourceAssetsDir);
  ensureDir(publicAssetsDir);

  const files = walkDir(sourceAssetsDir);
  const expectedRelPaths = new Set(files.map((f) => f.relPath));
  cleanStalePublicFiles(expectedRelPaths);

  const photos = [];

  for (const file of files) {
    const ext = path.extname(file.relPath).toLowerCase();
    const destPath = path.join(publicAssetsDir, file.relPath);
    linkOrCopy(file.fullPath, destPath);

    // Skip /thumbs/ files from main photo entries — pair them as thumbUrl on the parent photo
    if (file.relPath.includes('/thumbs/') || !IMAGE_EXTS.has(ext)) {
      continue;
    }

    const dirName = path.posix.dirname(file.relPath);
    const baseName = path.posix.basename(file.relPath);
    const thumbRel = `${dirName}/thumbs/${baseName}`;
    const thumbFull = path.join(sourceAssetsDir, thumbRel);
    const thumbUrl = fs.existsSync(thumbFull) ? `/assets/${thumbRel}` : `/assets/${file.relPath}`;

    const slugId = `photo-${file.relPath.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}`;
    photos.push({
      id: slugId,
      type: 'photo',
      title: formatTitle(file.relPath),
      category: inferCategory(file.relPath),
      url: `/assets/${file.relPath}`,
      thumbUrl,
      sizeBytes: file.stat.size,
    });
  }

  // Deterministic clean order (signature & ceremony photos first, then DSC/edits)
  photos.sort((a, b) => a.url.localeCompare(b.url));

  const manifest = {
    generatedAt: new Date().toISOString(),
    sourceFolder: '/assets',
    photos,
    videos: [],
  };

  ensureDir(path.dirname(manifestPath));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[sync-assets] Indexed ${photos.length} WebP studio photos from /assets -> public/assets-manifest.json`);
}

syncAssets();
