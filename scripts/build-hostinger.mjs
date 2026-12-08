import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outRoot = path.join(rootDir, 'hostinger-deploy');
const websiteDir = path.join(outRoot, 'website');
const adminDir = path.join(outRoot, 'admin-panel');

const HTACCESS_CONTENT = `<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
</IfModule>
`;

function runViteBuild(outDir, extraEnv = {}) {
  const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
  execFileSync(process.execPath, [viteBin, 'build', '--outDir', outDir, '--emptyOutDir'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

function buildHostingerPackages() {
  // 1. Sync real WebP studio assets -> public/assets & public/assets-manifest.json
  execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'sync-assets.mjs')], {
    cwd: rootDir,
    stdio: 'inherit',
  });

  // 2. Clean previous output
  fs.rmSync(outRoot, { recursive: true, force: true });
  fs.mkdirSync(websiteDir, { recursive: true });
  fs.mkdirSync(adminDir, { recursive: true });

  // 3. Build main public website -> hostinger-deploy/website
  console.log('\n[build-hostinger] Building 1/2: Main Website -> hostinger-deploy/website');
  runViteBuild(websiteDir, { VITE_APP_MODE: 'website' });
  fs.writeFileSync(path.join(websiteDir, '.htaccess'), HTACCESS_CONTENT);

  // 4. Build standalone 1-page Admin Panel -> hostinger-deploy/admin-panel
  console.log('\n[build-hostinger] Building 2/2: 1-Page Admin Panel -> hostinger-deploy/admin-panel');
  runViteBuild(adminDir, { VITE_APP_MODE: 'admin' });
  fs.writeFileSync(path.join(adminDir, '.htaccess'), HTACCESS_CONTENT);

  console.log('\n[build-hostinger] Done! Ready for Hostinger upload:');
  console.log(`  1. Website     : ${websiteDir}`);
  console.log(`  2. Admin Panel : ${adminDir}`);
}

buildHostingerPackages();
