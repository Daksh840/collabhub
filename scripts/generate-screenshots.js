/**
 * App Store Screenshot Generator
 * Uses Puppeteer to render key screens with marketing overlay text.
 * Run: node scripts/generate-screenshots.js
 * Output: screenshots/ directory
 */

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const OUTPUT_DIR = path.join(__dirname, '..', 'screenshots');

const DIMENSIONS = {
  iphone67: { width: 1290, height: 2796, label: 'iPhone 6.7"' },
  ipad: { width: 2048, height: 2732, label: 'iPad 12.9"' },
};

const SCREENS = [
  {
    name: 'home',
    url: '/',
    title: 'Discover Top Creators',
    subtitle: 'Find the perfect influencer for your brand',
  },
  {
    name: 'discover',
    url: '/discover',
    title: 'AI-Powered Matching',
    subtitle: 'Smart recommendations based on your campaign goals',
  },
  {
    name: 'campaign_detail',
    url: '/campaign/demo',
    title: 'Manage Campaigns',
    subtitle: 'Track applications, contracts & deliverables',
  },
  {
    name: 'chat',
    url: '/messages/demo',
    title: 'Real-Time Chat',
    subtitle: 'Collaborate seamlessly with creators',
  },
  {
    name: 'analytics',
    url: '/analytics',
    title: 'Powerful Analytics',
    subtitle: 'Track ROI, engagement & campaign performance',
  },
];

const OVERLAY_HTML = (title, subtitle, bgColor = '#0f0a1e') => `
  <div style="
    position: fixed; top: 0; left: 0; right: 0;
    z-index: 9999;
    background: linear-gradient(180deg, ${bgColor} 0%, transparent 100%);
    padding: 80px 60px 120px;
    text-align: center;
  ">
    <h1 style="
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif;
      font-size: 64px; font-weight: 800; color: #fff;
      margin: 0 0 16px;
      line-height: 1.1;
    ">${title}</h1>
    <p style="
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 32px; color: rgba(255,255,255,0.7);
      margin: 0;
    ">${subtitle}</p>
  </div>
`;

async function generateScreenshots() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const BASE_URL = process.env.APP_URL || 'http://localhost:8081';

  for (const [deviceKey, device] of Object.entries(DIMENSIONS)) {
    console.log(`\n📱 Generating ${device.label} screenshots...`);

    for (const screen of SCREENS) {
      const page = await browser.newPage();
      await page.setViewport({
        width: device.width,
        height: device.height,
        deviceScaleFactor: 1,
      });

      try {
        await page.goto(`${BASE_URL}${screen.url}`, {
          waitUntil: 'networkidle2',
          timeout: 15000,
        });

        // Inject marketing overlay
        await page.evaluate((html) => {
          const overlay = document.createElement('div');
          overlay.innerHTML = html;
          document.body.prepend(overlay);
        }, OVERLAY_HTML(screen.title, screen.subtitle));

        // Wait for render
        await page.waitForTimeout(1000);

        const filename = `${screen.name}_${deviceKey}.png`;
        await page.screenshot({
          path: path.join(OUTPUT_DIR, filename),
          fullPage: false,
        });

        console.log(`  ✓ ${filename} (${device.width}×${device.height})`);
      } catch (err) {
        console.error(`  ✗ Failed: ${screen.name} — ${err.message}`);
      } finally {
        await page.close();
      }
    }
  }

  await browser.close();
  console.log(`\n✅ Screenshots saved to: ${OUTPUT_DIR}`);
}

generateScreenshots().catch(console.error);
