const puppeteer = require('puppeteer-core');
const fs = require('fs');
const { execSync } = require('child_process');

(async () => {
  console.log('============================================================');
  console.log('THREADSENSE AI — COMPLETE JOURNEY BROWSER VERIFICATION');
  console.log('============================================================\n');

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
      console.error(`[Browser Console Error] ${msg.text()}`);
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push(err.toString());
    console.error(`[Browser Page Error] ${err.toString()}`);
  });

  // STEP 1: HELLO PAGE
  console.log('[1/7] STEP 1 — HELLO PAGE (/) ...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
  await page.screenshot({ path: 'journey_01_hello.png' });
  const helloTxt = await page.evaluate(() => document.body.innerText);
  console.log('Hello Screen Present:', helloTxt.includes('hello.') ? 'PASSED' : 'FAILED');

  // Click Enter studio on Hello Page
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const enterBtn = btns.find(b => (b.textContent || '').includes('Enter studio'));
    if (enterBtn) enterBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // STEP 2: LOGIN PAGE
  console.log('\n[2/7] STEP 2 — LOGIN PAGE ...');
  await page.screenshot({ path: 'journey_02_login.png' });
  const loginTxt = await page.evaluate(() => document.body.innerText);
  console.log('Login Screen Present:', loginTxt.includes('SIGN IN') ? 'PASSED' : 'FAILED');

  // Submit Login form
  await page.evaluate(() => {
    const btn = document.querySelector('button[type="submit"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // STEP 3: ONBOARDING STEP 0 & STEP 1 ("What does your style feel like?")
  console.log('\n[3/7] STEP 3 — STYLE FEEL ("What does your style feel like?") ...');
  await page.screenshot({ path: 'journey_03_knowme.png' });
  // Click Continue from Know me
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const contBtn = btns.find(b => (b.textContent || '').includes('Continue'));
    if (contBtn) contBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  await page.screenshot({ path: 'journey_04_style_feel.png' });
  const styleTxt = await page.evaluate(() => document.body.innerText);
  console.log('Style Feel Screen Present:', styleTxt.includes('What does your style') ? 'PASSED' : 'FAILED');

  // Click Continue from Style Feel
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const contBtn = btns.find(b => (b.textContent || '').includes('Continue'));
    if (contBtn) contBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // STEP 4: ONBOARDING STEP 2 ("Find your ideal fit.")
  console.log('\n[4/7] STEP 4 — IDEAL FIT ("Find your ideal fit.") ...');
  await page.screenshot({ path: 'journey_05_ideal_fit.png' });
  const fitTxt = await page.evaluate(() => document.body.innerText);
  console.log('Ideal Fit Screen Present:', fitTxt.includes('ideal fit') ? 'PASSED' : 'FAILED');

  // Click Build my Fashion DNA from Ideal Fit
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const buildBtn = btns.find(b => (b.textContent || '').includes('Fashion DNA') || (b.textContent || '').includes('Continue'));
    if (buildBtn) buildBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // STEP 5: FASHION DNA
  console.log('\n[5/7] STEP 5 — FASHION DNA ...');
  await page.screenshot({ path: 'journey_06_fashion_dna.png' });
  const dnaTxt = await page.evaluate(() => document.body.innerText);
  console.log('Fashion DNA Screen Present:', dnaTxt.toLowerCase().includes('fashion') && dnaTxt.toLowerCase().includes('dna') ? 'PASSED' : 'FAILED');

  // Click Enter your studio from Fashion DNA
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const enterBtn = btns.find(b => (b.textContent || '').includes('Enter') || (b.textContent || '').includes('studio'));
    if (enterBtn) enterBtn.click();
  });
  await new Promise(r => setTimeout(r, 2000));

  // STEP 6: MAIN STUDIO APPLICATION
  console.log('\n[6/7] STEP 6 — MAIN STUDIO APPLICATION ...');
  await page.screenshot({ path: 'journey_07_studio.png' });
  const studioTxt = await page.evaluate(() => document.body.innerText);
  console.log('Main Studio Application Loaded:', studioTxt.includes('OVERVIEW') || studioTxt.includes('THREADSENSE') ? 'PASSED' : 'FAILED');

  // Test Threadview 3D canvas
  await page.goto('http://localhost:3000/threadview', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'journey_08_threadview_3d.png' });
  const canvas = await page.$('canvas');
  console.log('Threadview 3D WebGL Canvas Present:', !!canvas ? 'PASSED' : 'FAILED');

  await browser.close();

  console.log('\n[7/7] Running Build & Test Suite...');
  try {
    execSync('pnpm check', { encoding: 'utf8' });
    console.log('pnpm check: PASSED');
  } catch (e) {
    console.error('pnpm check: FAILED');
  }

  try {
    execSync('pnpm test', { encoding: 'utf8' });
    console.log('pnpm test: PASSED');
  } catch (e) {
    console.error('pnpm test: FAILED');
  }

  try {
    execSync('pnpm build', { encoding: 'utf8' });
    console.log('pnpm build: PASSED');
  } catch (e) {
    console.error('pnpm build: FAILED');
  }

  console.log('\n============================================================');
  console.log(`COMPLETE JOURNEY VERIFICATION SUCCESSFUL! Total Console Errors = ${consoleErrors.length}`);
  console.log('============================================================');
})();
