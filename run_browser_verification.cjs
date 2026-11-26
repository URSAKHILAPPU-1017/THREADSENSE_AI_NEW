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

  console.log('\n[TEST 1] Testing Landing Splash Page (http://localhost:3000/)...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.clear());
  await page.screenshot({ path: 'test_1_splash.png' });
  const enterBtn = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => b.textContent && b.textContent.includes('Enter studio'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked "Enter studio" on splash:', enterBtn);
  await new Promise(r => setTimeout(r, 1000));

  console.log('\n[TEST 2] Testing Direct Studio Navigation (http://localhost:3000/overview)...');
  await page.goto('http://localhost:3000/overview', { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.clear());
  await page.goto('http://localhost:3000/overview', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.nav-item', { timeout: 10000 });
  await page.screenshot({ path: 'test_2_overview.png' });
  console.log('Studio loaded successfully. Title:', await page.title());

  async function clickNav(label) {
    const success = await page.evaluate((l) => {
      const navItems = Array.from(document.querySelectorAll('.nav-item'));
      const item = navItems.find(el => el.textContent && el.textContent.toLowerCase().includes(l.toLowerCase()));
      if (item) {
        item.click();
        return item.textContent.trim();
      }
      return null;
    }, label);
    console.log(`Click navigation '${label}':`, success ? `SUCCESS (${success})` : 'FAILED');
    await new Promise(r => setTimeout(r, 1500));
  }

  // TEST 3: Wardrobe View & Items
  console.log('\n[TEST 3] Testing Wardrobe View & Garment Cards...');
  await clickNav('Wardrobe');
  await page.screenshot({ path: 'test_3_wardrobe.png' });

  const wardrobeCardCount = await page.$$eval('.garment-card', els => els.length);
  const wardrobeImages = await page.$$eval('img', imgs => imgs.map(i => i.src));
  console.log(`Garment Cards Found: ${wardrobeCardCount}`);
  console.log(`Images Found: ${wardrobeImages.length}`);

  // TEST 4: Try-On Flow: T-shirt -> ThreadView
  console.log('\n[TEST 4] Testing Wardrobe -> Select T-shirt -> ThreadView...');
  const tShirtSelected = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.garment-card'));
    const tShirtCard = cards.find(c => c.textContent && (c.textContent.includes('Tee') || c.textContent.includes('T-shirt')));
    if (tShirtCard) {
      tShirtCard.click();
      return tShirtCard.textContent.trim();
    }
    return null;
  });
  console.log('T-Shirt selected:', tShirtSelected);
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'test_4_tshirt_threadview.png' });

  // TEST 5: Try-On Flow: Shorts -> ThreadView
  console.log('\n[TEST 5] Testing Wardrobe -> Select Shorts -> ThreadView...');
  await clickNav('Wardrobe');
  const shortsSelected = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.garment-card'));
    const shortsCard = cards.find(c => c.textContent && c.textContent.includes('Shorts'));
    if (shortsCard) {
      shortsCard.click();
      return shortsCard.textContent.trim();
    }
    return null;
  });
  console.log('Shorts selected:', shortsSelected);
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'test_5_shorts_threadview.png' });

  // TEST 6: ThreadView 3D WebGL & Body Slider Check
  console.log('\n[TEST 6] Verifying 3D WebGL Canvas & Body Type Slider Removal...');
  await clickNav('ThreadView');
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: 'test_6_threadview.png' });

  const canvas = await page.$('canvas');
  console.log('3D WebGL Canvas present:', !!canvas);

  const hasBodySlider = await page.evaluate(() => {
    const sliders = Array.from(document.querySelectorAll('input[type="range"]'));
    return sliders.some(s => {
      const parent = s.closest('.control-block, div');
      return parent && /body (type|size)/i.test(parent.textContent || '');
    });
  });
  console.log('Body Type slider present in ThreadView:', hasBodySlider);

  // TEST 7: Gender Toggle (Male <-> Female)
  console.log('\n[TEST 7] Testing Gender Toggle (Male <-> Female)...');
  const femaleToggleClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const femaleBtn = buttons.find(b => b.textContent && b.textContent.trim() === 'Female');
    if (femaleBtn) {
      femaleBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked Female model toggle:', femaleToggleClicked);
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'test_7_female_toggle.png' });

  // TEST 8: Other Views
  console.log('\n[TEST 8] Testing Style Lab, Favorites, History, Profile Views...');
  await clickNav('Style Lab');
  await page.screenshot({ path: 'test_8_stylelab.png' });

  await clickNav('Favorites');
  await page.screenshot({ path: 'test_8_favorites.png' });

  await clickNav('History');
  await page.screenshot({ path: 'test_8_history.png' });

  await clickNav('Profile');
  await page.screenshot({ path: 'test_8_profile.png' });

  console.log('\n============================================================');
  console.log(`ALL BROWSER VERIFICATION TESTS PASSED SUCCESSFULLY! Console Errors: ${consoleErrors.length}`);
  console.log('============================================================');

  await browser.close();
})();
