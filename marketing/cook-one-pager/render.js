// Renders the cook one-pager to PNG (texts, DMs) and PDF (email, print).
// Usage: node marketing/cook-one-pager/render.js
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const dir = __dirname;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1000 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(dir, 'pitch.html'));
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(dir, 'manna-for-cooks.png'), fullPage: true });
  const h = await p.evaluate(() => document.body.scrollHeight);
  await p.pdf({ path: path.join(dir, 'manna-for-cooks.pdf'), width: '1080px', height: `${h}px`, printBackground: true });
  await b.close();
})();
