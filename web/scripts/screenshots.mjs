// Regenerates the README and brand-kit screenshots (docs/images) from the running app, in light and dark themes.
// Start the app with demo data first (scripts/dev), then: npm run screenshots [-- --base http://localhost:4200]
// Run on demand when the UI changes; CI never runs it.
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'images');
const baseArg = process.argv.indexOf('--base');
const base = baseArg > -1 ? process.argv[baseArg + 1] : 'http://localhost:4200';

const shots = [
  { path: '/', file: 'landing-desktop.png', width: 1440, height: 900, scheme: 'light' },
  { path: '/', file: 'landing-desktop-dark.png', width: 1440, height: 900, scheme: 'dark' },
  { path: '/', file: 'landing-mobile.png', width: 390, height: 844, scheme: 'light', mobile: true },
  { path: '/shop', file: 'shop-desktop.png', width: 1440, height: 900, scheme: 'light' },
  { path: '/shop', file: 'shop-mobile-dark.png', width: 390, height: 844, scheme: 'dark', mobile: true },
];

const browser = await chromium.launch();
try {
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      colorScheme: shot.scheme,
      deviceScaleFactor: shot.mobile ? 2 : 1,
      isMobile: Boolean(shot.mobile),
      hasTouch: Boolean(shot.mobile),
    });
    const page = await context.newPage();
    await page.goto(new URL(shot.path, base).href, { waitUntil: 'networkidle' });
    // Let the hero's one-time entrance finish.
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(out, shot.file) });
    await context.close();
    console.log(`saved docs/images/${shot.file}`);
  }
} finally {
  await browser.close();
}
