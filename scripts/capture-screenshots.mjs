import puppeteer from 'puppeteer';
import { mkdir } from 'node:fs/promises';

const OUT = 'docs/play-store-assets/screenshots';
await mkdir(OUT, { recursive: true });

const VIEWPORT = { width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const browser = await puppeteer.launch({ headless: 'new' });

async function newPage() {
  const page = await browser.newPage();
  await page.setViewport(VIEWPORT);
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 1500));
  return page;
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`captured: ${name}.png`);
}

async function clickByText(page, text) {
  return await page.evaluate((t) => {
    const els = Array.from(document.querySelectorAll('button, [role="button"]'));
    const el = els.find((e) => e.textContent.trim().toUpperCase().includes(t.toUpperCase()));
    if (el) { el.click(); return true; }
    return false;
  }, text);
}

async function clickExact(page, text) {
  return await page.evaluate((t) => {
    const els = Array.from(document.querySelectorAll('button'));
    const el = els.find((e) => e.textContent.trim() === t);
    if (el) { el.click(); return true; }
    return false;
  }, text);
}

// 1. Main menu (Spanish, default state)
{
  const page = await newPage();
  await shot(page, '01-main-menu');
  await page.close();
}

// 2. Sprint Party config with 8 players + names filled
{
  const page = await newPage();
  await clickByText(page, 'SPRINT');
  await new Promise((r) => setTimeout(r, 400));
  // bump to 8 players
  for (let i = 0; i < 8; i++) await clickExact(page, '+');
  await new Promise((r) => setTimeout(r, 300));
  // fill names
  await page.evaluate(() => {
    const names = ['Diego', 'María', 'Carlos', 'Lucía', 'Pablo', 'Sara', 'Marc', 'Elena'];
    const inputs = document.querySelectorAll('input[type="text"]');
    inputs.forEach((inp, i) => {
      if (names[i]) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(inp, names[i]);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  });
  await new Promise((r) => setTimeout(r, 500));
  await shot(page, '02-party-config-8-players');
  await page.close();
}

// 3. Target mode config
{
  const page = await newPage();
  await clickByText(page, 'OBJETIVO');
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, '03-target-mode-config');
  await page.close();
}

// 4. Single Flick (Latigazo) mode config
{
  const page = await newPage();
  await clickByText(page, 'LATIGAZO');
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, '04-single-flick-config');
  await page.close();
}

// 5. Rankings / leaderboard
{
  const page = await newPage();
  await clickByText(page, 'RANKINGS');
  await new Promise((r) => setTimeout(r, 800));
  await shot(page, '05-rankings');
  await page.close();
}

await browser.close();
console.log('Done. Files in', OUT);
