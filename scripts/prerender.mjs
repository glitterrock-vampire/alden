import { spawn, spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const routes = [
  '/', '/contact', '/about', '/about/who-we-are', '/about/careers', '/core',
  '/farm', '/build', '/spring', '/springs', '/haulage',
  '/studios/photo-studio/services', '/studios/photo-studio/packages',
  '/studios/web-studio/services', '/studios/web-studio/packages',
  '/privacy', '/terms',
];

if (process.env.VERCEL) {
  const deps = spawnSync(
    process.execPath,
    [resolve('node_modules/@playwright/test/cli.js'), 'install-deps', 'chromium'],
    { cwd: resolve('.'), stdio: 'inherit' },
  );
  if (deps.status !== 0) {
    throw new Error('Playwright Chromium system dependency installation failed');
  }
  const install = spawnSync(
    process.execPath,
    [resolve('node_modules/@playwright/test/cli.js'), 'install', 'chromium'],
    { cwd: resolve('.'), stdio: 'inherit' },
  );
  if (install.status !== 0) {
    throw new Error('Playwright Chromium installation failed');
  }
}

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'],
  { cwd: resolve('.'), stdio: 'ignore' },
);

const waitForServer = async () => {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:4173');
      if (response.ok) return;
    } catch {
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 250));
    }
  }
  throw new Error('Vite preview server did not start');
};

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  for (const route of routes) {
    await page.goto(`http://127.0.0.1:4173${route}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#root')?.textContent?.trim());
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    const output = route === '/'
      ? resolve('dist/index.html')
      : resolve('dist', route.slice(1), 'index.html');
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, `<!doctype html>\n${html}\n`);
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
