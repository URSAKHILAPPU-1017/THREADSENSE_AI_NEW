const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const executablePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ headless: 'new', executablePath });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });

  const htmlSnippet = await page.evaluate(() => {
    return {
      title: document.title,
      bodyClasses: document.body.className,
      navCount: document.querySelectorAll('.nav-item').length,
      buttons: Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(Boolean)
    };
  });

  console.log('HTML snippet info:', htmlSnippet);
  await browser.close();
})();
