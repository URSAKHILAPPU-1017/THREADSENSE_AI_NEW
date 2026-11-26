const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  console.log('============================================================');
  console.log('STARTING COMPLETE THREADSENSE AI BROWSER VERIFICATION');
  console.log('============================================================');

  let executablePath;
  if (fs.existsSync('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')) {
    executablePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  } else if (fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')) {
    executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  }

  const browser = await puppeteer.launch({
    headless: "new",
    executablePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
      console.error(`[Browser Error Console] ${msg.text()}`);
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push(err.toString());
    console.error(`[Page Error] ${err.toString()}`);
  });

  console.log('\n[TEST 1] Loading Application...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.sidebar-nav', { timeout: 10000 });
  await page.screenshot({ path: 'test_1_home.png' });
  console.log('React Shell Hydrated. Page Title:', await page.title());

  async function navigateTo(viewId) {
    const success = await page.evaluate((v) => {
      // Find navigation button with data or click handler or text
      const buttons = Array.from(document.querySelectorAll('.sidebar-nav button, .nav-item'));
      for (const btn of buttons) {
        const text = (btn.innerText || btn.textContent || '').toLowerCase();
        if (text.includes(v.toLowerCase())) {
          btn.click();
          return btn.innerText.trim();
        }
      }
      return null;
    }, viewId);
    console.log(`Navigate to '${viewId}':`, success ? `SUCCESS (${success})` : 'FAILED');
    await new Promise(r => setTimeout(r, 1500));
  }

  // TEST 2: Wardrobe
  console.log('\n[TEST 2] Testing Wardrobe View & Garment Cards...');
  await navigateTo('Wardrobe');
  await page.screenshot({ path: 'test_2_wardrobe.png' });

  // TEST 3: Select Wardrobe Garment
  console.log('\n[TEST 3] Selecting Garment to Update Active Outfit...');
  const garmentSelectResult = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.garment-card, .garment-item, button'));
    const garmentCard = cards.find(c => {
      const txt = c.innerText || c.textContent || '';
      return txt.includes('Oxford') || txt.includes('Tee') || txt.includes('Jeans');
    });
    if (garmentCard) {
      garmentCard.click();
      return garmentCard.innerText.trim().slice(0, 30);
    }
    return null;
  });
  console.log('Garment selected from Wardrobe:', garmentSelectResult);
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: 'test_3_garment_selected.png' });

  // TEST 4: ThreadView
  console.log('\n[TEST 4] Testing ThreadView 3D Human Rendering...');
  await navigateTo('ThreadView');
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: 'test_4_threadview.png' });

  const canvas = await page.$('canvas');
  console.log('3D WebGL Canvas present in ThreadView:', !!canvas);

  // TEST 5: Gender Toggle
  console.log('\n[TEST 5] Testing Gender Toggle (Male <-> Female)...');
  const genderClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const femaleBtn = buttons.find(b => (b.innerText || b.textContent || '').includes('Female'));
    if (femaleBtn) {
      femaleBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Female model toggle:', genderClicked);
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'test_5_female_toggle.png' });

  // TEST 6: Favorites
  console.log('\n[TEST 6] Testing Favorites View...');
  await navigateTo('Favorites');
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: 'test_6_favorites.png' });

  console.log('\n============================================================');
  console.log(`ALL VERIFICATION TESTS COMPLETED! Total Console Errors: ${consoleErrors.length}`);
  console.log('============================================================');

  await browser.close();
})();
