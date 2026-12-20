import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';
import CleanCSS from 'clean-css';
import { minify as minifyHtml } from 'html-minifier-terser';
import guardConfig from '../guard.config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const WEBGL_HOT_FILES = new Set(['scene3d.js']);
const STATIC_CONFIG_FILES = ['_headers', 'vercel.json', '.htaccess'];

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function copyDir(src, dest) {
  await ensureDir(dest);
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function build() {
  await fs.rm(DIST, { recursive: true, force: true });
  await ensureDir(path.join(DIST, 'assets/css'));
  await ensureDir(path.join(DIST, 'assets/js'));

  // 1. Minify CSS (bỏ toàn bộ comment, không sinh source map)
  const cssDir = path.join(ROOT, 'assets/css');
  const cssCleaner = new CleanCSS({ level: 2, sourceMap: false });
  for (const file of await fs.readdir(cssDir)) {
    if (!file.endsWith('.css')) continue;
    const raw = await fs.readFile(path.join(cssDir, file), 'utf8');
    const output = cssCleaner.minify(raw);
    if (output.errors.length) {
      throw new Error(`CSS minify error in ${file}: ${output.errors.join(', ')}`);
    }
    await fs.writeFile(path.join(DIST, 'assets/css', file), output.styles, 'utf8');
  }

  // 2. Inject runtime guard config + Obfuscate JS theo profile từng file
  const runtimeConfigBanner = `window.__GUARD_CONFIG__=${JSON.stringify({
    DEV_MODE: guardConfig.devMode,
    ALLOWED_DOMAINS: guardConfig.allowedDomains,
    ALLOW_LOCAL_FILE: guardConfig.allowLocalFile,
    ALLOW_IFRAME_ORIGINS: guardConfig.allowIframeOrigins,
    ENABLE_DOMAIN_LOCK: guardConfig.enableDomainLock,
    ENABLE_ANTI_IFRAME: guardConfig.enableAntiIframe,
    ENABLE_DEVTOOLS_GUARD: guardConfig.enableDevtoolsGuard,
    DEVTOOLS_CHECK_INTERVAL_MS: guardConfig.devtoolsCheckIntervalMs,
    DEVTOOLS_SIZE_THRESHOLD: guardConfig.devtoolsSizeThreshold
  })};`;

  const jsDir = path.join(ROOT, 'assets/js');
  for (const file of await fs.readdir(jsDir)) {
    if (!file.endsWith('.js')) continue;
    let raw = await fs.readFile(path.join(jsDir, file), 'utf8');
    if (file === 'guard.js') {
      raw = runtimeConfigBanner + '\n' + raw;
    }
    const profile = WEBGL_HOT_FILES.has(file)
      ? guardConfig.obfuscation.webglSafe
      : guardConfig.obfuscation.standard;

    const obfuscated = JavaScriptObfuscator.obfuscate(raw, {
      ...profile,
      sourceMap: false
    }).getObfuscatedCode();

    await fs.writeFile(path.join(DIST, 'assets/js', file), obfuscated, 'utf8');
  }

  // 3. Minify HTML (xóa comment, nén inline SVG/CSS/JS)
  const rawHtml = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
  const minHtml = await minifyHtml(rawHtml, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeEmptyAttributes: true,
    minifyCSS: true,
    minifyJS: true
  });
  await fs.writeFile(path.join(DIST, 'index.html'), minHtml, 'utf8');

  // 4. Copy âm thanh & cấu hình bảo mật hosting
  await copyDir(path.join(ROOT, 'assets/audio'), path.join(DIST, 'assets/audio'));
  for (const cfgFile of STATIC_CONFIG_FILES) {
    const src = path.join(ROOT, cfgFile);
    try {
      await fs.copyFile(src, path.join(DIST, cfgFile));
    } catch (_) {}
  }

  console.log('Build hoàn tất -> thư mục dist/ (đã minify & obfuscate, không có source map).');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
