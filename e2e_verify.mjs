import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const executablePath = fs.existsSync('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')
  ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  : 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const artifactDir = 'C:\\Users\\vella\\.gemini\\antigravity-ide\\brain\\069010de-2776-4c7c-be80-d60754672644';

(async () => {
  const consoleErrors = [];
  const networkErrors = [];

  console.log(`[E2E] Launching browser executable: ${executablePath}`);
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=default']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`[Browser Console Error]: ${msg.text()}`);
      consoleErrors.push(msg.text());
    }
  });

  page.on('response', response => {
    if (response.status() >= 400) {
      console.log(`[Browser Network Error]: ${response.status()} ${response.url()}`);
      networkErrors.push(`${response.status()} ${response.url()}`);
    }
  });

  console.log('[E2E] Navigating to http://localhost:3000/...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  // Fast-forward splash & onboarding to enter main app studio
  console.log('[E2E] Progressing through onboarding to main studio app...');
  for (let i = 0; i < 10; i++) {
    const isAppShell = await page.evaluate(() => !!document.querySelector('.app-shell'));
    if (isAppShell) {
      console.log('[E2E] Reached main app studio shell!');
      break;
    }
    await page.evaluate(() => {
      const btn = document.querySelector('button.primary-button, button.splash-button, button.onboarding-next, button');
      if (btn) (btn).click();
    });
    await new Promise(r => setTimeout(r, 600));
  }

  // 1. Verify Home & Header
  await page.screenshot({ path: path.join(artifactDir, 'screenshot_home.png') });
  console.log('[E2E] Saved screenshot_home.png');

  // 2. Open ThreadView Page
  console.log('[E2E] Navigating to ThreadView page...');
  await page.evaluate(() => {
    const navItems = Array.from(document.querySelectorAll('.nav-item'));
    const btn = navItems.find(el => el.textContent.includes('ThreadView'));
    if (btn) (btn).click();
  });
  await new Promise(r => setTimeout(r, 2500));

  const canvasExists = await page.evaluate(() => {
    return !!document.querySelector('canvas.threadview-webgl-canvas');
  });
  console.log(`[E2E] WebGL Canvas present in ThreadView: ${canvasExists}`);

  await page.screenshot({ path: path.join(artifactDir, 'screenshot_threadview.png') });
  console.log('[E2E] Saved screenshot_threadview.png');

  // 3. Test Gender Switching
  console.log('[E2E] Testing Male / Female gender switching...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('.gender-chip, .pill-button, button'));
    const femaleBtn = buttons.find(b => b.textContent.includes('Female'));
    if (femaleBtn) (femaleBtn).click();
  });
  await new Promise(r => setTimeout(r, 1500));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('.gender-chip, .pill-button, button'));
    const maleBtn = buttons.find(b => b.textContent.includes('Male'));
    if (maleBtn) (maleBtn).click();
  });
  await new Promise(r => setTimeout(r, 1500));

  await page.screenshot({ path: path.join(artifactDir, 'screenshot_gender_switch.png') });
  console.log('[E2E] Saved screenshot_gender_switch.png');

  // 4. Test Wardrobe Page
  console.log('[E2E] Navigating to Wardrobe page...');
  await page.evaluate(() => {
    const navItems = Array.from(document.querySelectorAll('.nav-item'));
    const btn = navItems.find(el => el.textContent.includes('Wardrobe'));
    if (btn) (btn).click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const garmentCount = await page.evaluate(() => {
    return document.querySelectorAll('.garment-card').length;
  });
  console.log(`[E2E] Total Wardrobe Garment Cards rendered: ${garmentCount}`);

  await page.screenshot({ path: path.join(artifactDir, 'screenshot_wardrobe.png') });
  console.log('[E2E] Saved screenshot_wardrobe.png');

  // 5. Test Wardrobe -> ThreadView Selection
  console.log('[E2E] Selecting first Wardrobe garment for ThreadView...');
  await page.evaluate(() => {
    const card = document.querySelector('.garment-card');
    if (card) (card).click();
  });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: path.join(artifactDir, 'screenshot_selected_garment_threadview.png') });
  console.log('[E2E] Saved screenshot_selected_garment_threadview.png');

  // 6. Test Favorites Page
  console.log('[E2E] Navigating to Favorites page...');
  await page.evaluate(() => {
    const navItems = Array.from(document.querySelectorAll('.nav-item'));
    const btn = navItems.find(el => el.textContent.includes('Favorites'));
    if (btn) (btn).click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const favCount = await page.evaluate(() => {
    return document.querySelectorAll('.saved-card').length;
  });
  console.log(`[E2E] Total Favorites Cards rendered: ${favCount}`);

  await page.screenshot({ path: path.join(artifactDir, 'screenshot_favorites.png') });
  console.log('[E2E] Saved screenshot_favorites.png');

  await browser.close();

  console.log('\n======================================');
  console.log(`[E2E VERIFICATION RESULTS]`);
  console.log(`Console Errors: ${consoleErrors.length}`);
  console.log(`Network Errors: ${networkErrors.length}`);
  console.log(`WebGL Canvas Rendered: ${canvasExists}`);
  console.log(`Wardrobe Garments Rendered: ${garmentCount}`);
  console.log(`Favorites Cards Rendered: ${favCount}`);
  console.log('======================================\n');
})();
