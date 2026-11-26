const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const executablePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ headless: 'new', executablePath });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  const pageInfo = await page.evaluate(() => {
    const allButtons = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
    return {
      buttons: allButtons.map(b => ({ tag: b.tagName, text: b.textContent?.trim(), class: b.className })),
      bodyText: document.body.innerText.slice(0, 300)
    };
  });

  console.log('Body snippet:', pageInfo.bodyText);
  console.log('Buttons found:', pageInfo.buttons);

  await browser.close();
})();
