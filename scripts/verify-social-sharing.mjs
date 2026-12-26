// Use a built, isolated loopback preview and synthetic data only.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { SOCIAL_SECTIONS } from '../src/shared/social.ts';
import { dailySeed } from '../src/features/EggUntangle/engine.ts';

const origin = new URL(process.env.SOCIAL_PREVIEW ?? 'http://127.0.0.1:4461');
assert.equal(origin.hostname, '127.0.0.1');
const out = process.env.SOCIAL_EVIDENCE ?? '/tmp/egg-social-evidence';
const fixture = JSON.parse(await readFile(process.env.SOCIAL_FIXTURE, 'utf8'));
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive: true });
const report = { pages: [], images: [], privatePages: [], offline: [], interactions: [] }, images = new Set(), pageErrors = [];
const fonts = await Promise.all([
  ['Lora', 'Lora-Regular.ttf', 400], ['Playfair Display', 'PlayfairDisplay-SemiBold.ttf', 600],
].map(async ([family, file, weight]) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${(await readFile(new URL(`../src/shared/assets/fonts/${file}`, import.meta.url))).toString('base64')})}`));
async function context(options = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...options });
  await ctx.route('**/*', route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  ctx.on('page', page => page.on('pageerror', error => pageErrors.push(error.message)));
  return ctx;
}
try {
  const sitemap = await (await fetch(new URL('/sitemap.xml', origin))).text();
  const routes = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]).pathname));
  for (const lang of ['ru', 'en']) {
    for (const section of Object.keys(SOCIAL_SECTIONS).filter(s => s !== 'adepts')) routes.add(`/${lang}/${section === 'home' ? '' : `${section}/`}`);
    for (const suffix of [
      'egg-type?result=farm', 'prophecy/?day=2026-11-10', 'prophecy/?day=2026-02-30',
      'play/?road=EGG3-R-5-ABC', 'play/?road=EGG3-E-2-ABC', 'play/?road=EGG3-T-8-2',
      'untangle/?nest=NEST2-8-ABC', 'untangle/?nest=KNOT4-8-ABC', 'untangle/?rules=swap',
      `untangle/?nest=${dailySeed('2026-11-10', 'swap')}&day=2026-11-10`,
      `adepts/${fixture.publicProfile}/`, `kladka/${fixture.publicPost}/`, `kladka/${fixture.photoPost}/`,
    ]) routes.add(`/${lang}/${suffix}`);
  }
  const crawler = await context({ javaScriptEnabled: false, userAgent: 'TelegramBot (like TwitterBot)' });
  const page = await crawler.newPage();
  for (const path of routes) {
    const response = await page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, path);
    const meta = await page.locator('meta[property],meta[name^="twitter:"]').evaluateAll(nodes => Object.fromEntries(nodes.map(n => [n.getAttribute('property') ?? n.getAttribute('name'), n.content])));
    assert.ok(meta['og:title'] && meta['og:description'] && meta['og:image'], path);
    assert.equal(meta['twitter:card'], 'summary_large_image', path);
    assert.equal(meta['twitter:title'], meta['og:title'], path);
    assert.equal(meta['twitter:description'], meta['og:description'], path);
    assert.equal(meta['twitter:image'], meta['og:image'], path);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), meta['og:url'], path);
    const image = new URL(meta['og:image']);
    assert.equal(image.origin, new URL(meta['og:url']).origin);
    for (const key of ['road', 'nest', 'rules']) {
      const value = new URL(path, origin).searchParams.get(key);
      if (value && !(key === 'rules' && new URL(path, origin).searchParams.has('nest'))) assert.equal(new URL(meta['og:url']).searchParams.get(key), value, path);
    }
    if (!images.has(image.href)) {
      images.add(image.href);
      const response = await crawler.request.get(new URL(image.pathname + image.search, origin).href);
      assert.equal(response.status(), 200, image.href);
      assert.match(response.headers()['content-type'], /^image\//);
      const bytes = await response.body();
      assert.ok(bytes.length > 1000);
      if (image.pathname === '/api/social-og' || image.pathname === '/api/persona-og') {
        assert.equal(bytes.readUInt32BE(16), 1200);
        assert.equal(bytes.readUInt32BE(20), 630);
        const file = `card-${report.images.length}.png`;
        await writeFile(`${out}/${file}`, bytes);
        report.images.push({ file, source: image.pathname + image.search, title: meta['og:title'], bytes: bytes.length });
      } else report.images.push({ source: image.pathname + image.search, bytes: bytes.length });
    }
    if (path.includes('/prophecy/?day=2026-11-10')) assert.ok((await page.locator('.prophecy-text').textContent()).trim() === meta['og:description']);
    report.pages.push(path);
  }
  for (const lang of ['ru', 'en']) for (const path of [
    `/${lang}/adepts/${fixture.privateProfile}/`, `/${lang}/kladka/${fixture.privatePost}/`, `/${lang}/kladka/${fixture.pendingPost}/`,
  ]) {
    const response = await page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 404, path);
    assert.ok(!(await page.content()).includes('SOCIAL_PRIVATE_SENTINEL'));
    report.privatePages.push(path);
  }
  await crawler.close();

  for (const [lang, width, height, route, name] of [
    ['ru', 1440, 1000, 'prophecy/?day=2026-11-10', 'desktop'],
    ['en', 390, 844, `kladka/${fixture.photoPost}/`, 'mobile'],
  ]) {
    const ctx = await context({ viewport: { width, height } });
    const page = await ctx.newPage();
    await page.goto(new URL(`/${lang}/${route}`, origin).href);
    await page.addStyleTag({ content: fonts.join('\n') });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    if (lang === 'ru') {
      await page.getByRole('link', { name: 'Ссылка на это пророчество' }).click();
      assert.equal(new URL(page.url()).searchParams.get('day'), '2026-11-10');
    }
    await page.goto(new URL(`/${lang}/kladka/`, origin).href);
    assert.equal(await page.locator(`a[href="/${lang}/kladka/${fixture.publicPost}/"]`).count(), 1);
    assert.equal(await page.locator(`a[href="/${lang}/kladka/${fixture.privatePost}/"]`).count(), 0);
    report.interactions.push({ lang, width, permalink: true });
    await ctx.close();
  }

  // A real service worker install and offline navigation, without game instrumentation.
  for (const lang of ['ru', 'en']) {
    const ctx = await context({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await page.goto(new URL(`/${lang}/play/`, origin).href);
    await page.locator('.egg-road canvas').waitFor({ state: 'visible', timeout: 60000 });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cached = await page.evaluate(async () => {
      const names = await caches.keys();
      return (await Promise.all(names.map(async name => (await (await caches.open(name)).keys()).map(r => new URL(r.url).pathname)))).flat();
    });
    assert.ok(cached.includes(`/${lang}/play/offline/`));
    assert.ok(!cached.some(path => path.startsWith('/api/')));
    await ctx.setOffline(true);
    await page.goto(new URL(`/${lang}/play/?road=EGG3-R-5-ABC`, origin).href, { waitUntil: 'domcontentloaded' });
    await page.locator('.egg-road canvas').waitFor({ state: 'visible', timeout: 60000 });
    await page.locator('.egg-road-primary:not([disabled])').waitFor({ state: 'visible', timeout: 60000 });
    report.offline.push({ lang, assets: cached.length, seededRoadBoot: true, privateDataCached: false });
    await ctx.close();
  }
  assert.deepEqual(pageErrors, []);
  await writeFile(`${out}/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ pages: report.pages.length, images: report.images.length, privatePages: report.privatePages.length, offline: report.offline, interactions: report.interactions }, null, 2));
} finally { await browser.close(); }
