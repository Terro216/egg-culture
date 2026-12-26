import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { resolve } from 'node:path';
import { SOCIAL_SECTIONS, sectionCard, sectionForPath } from '../src/shared/social.ts';
import { contextualShare, publicKladkaCard } from '../src/server/socialMetadata.ts';
import { prophecyForDay, validProphecyDay } from '../src/features/Prophecy/data.ts';
import { dailySeed } from '../src/features/EggUntangle/engine.ts';
import { socialCardSvg, renderSocialCard } from '../src/server/socialImage.ts';

test('dated prophecies remain stable across days and reject impossible dates', () => {
  for (const bad of ['2026-02-30', '2026-13-01', 'today', '2026-1-1', '<script>', null]) assert.equal(validProphecyDay(bad), false);
  assert.equal(validProphecyDay('2028-02-29'), true);
  const query = new URLSearchParams('day=2026-11-10&utm_source=chat');
  for (const lang of ['ru', 'en']) {
    const first = contextualShare('prophecy', lang, query, new Date('2026-11-10'));
    assert.deepEqual(contextualShare('prophecy', lang, query, new Date('2027-02-01')), first);
    assert.equal(first.card.description, prophecyForDay('2026-11-10', lang));
    assert.equal(first.canonicalPath, `/${lang}/prophecy/?day=2026-11-10`);
    assert.ok(!first.image.includes('utm'));
  }
  assert.equal(contextualShare('prophecy', 'ru', new URLSearchParams('day=bad'), new Date('2026-11-12')).params.day, '2026-11-12');
});

test('game previews preserve only validated identities and truthful daily context', () => {
  const road = contextualShare('play', 'ru', new URLSearchParams('road=egg3-r-5-abc&score=9000&utm_source=chat'));
  assert.equal(road.canonicalPath, '/ru/play/?road=EGG3-R-5-ABC');
  assert.equal(road.card.seed, 'EGG3-R-5-ABC');
  assert.ok(!JSON.stringify(road).includes('9000'));
  for (const bad of ['<script>', 'EGG3-R-1001-1', 'EGG3-T-8-Z', 'x'.repeat(2100)]) {
    assert.equal(contextualShare('play', 'en', new URLSearchParams({ road: bad })).canonicalPath, '/en/play/');
  }
  const day = '2026-11-10', nest = dailySeed(day, 'swap');
  const daily = contextualShare('untangle', 'en', new URLSearchParams({ nest, day, rules: 'drag', token: 'private' }));
  assert.equal(daily.params.day, day);
  assert.match(daily.card.description, /Hardmode/);
  assert.ok(!daily.image.includes('private'));
  assert.equal(contextualShare('untangle', 'ru', new URLSearchParams({ nest, day: '2026-11-11' })).params.day, undefined);
  assert.deepEqual(contextualShare('untangle', 'ru', new URLSearchParams('rules=swap')).params, { rules: 'swap' });
});

test('every section and locale renders a complete card with text inside its frame', () => {
  const font = { fontFiles: ['PlayfairDisplay-SemiBold.ttf', 'Lora-Regular.ttf', 'Lora-Italic.ttf'].map(name => resolve('src/shared/assets/fonts', name)), loadSystemFonts: false };
  for (const lang of ['ru', 'en']) for (const section of Object.keys(SOCIAL_SECTIONS)) {
    const card = sectionCard(section, lang), svg = socialCardSvg(card), text = [...svg.matchAll(/<text\b[^>]*>.*?<\/text>/gs)].map(m => m[0]);
    let previousBottom = 0;
    for (const line of text) {
      const bbox = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${line}</svg>`, { font }).innerBBox();
      assert.ok(bbox && bbox.width > 0, `${section}/${lang}: missing text`);
      assert.ok(bbox.x >= 565 && bbox.x + bbox.width <= 1135, `${section}/${lang}: text outside column`);
      assert.ok(bbox.y >= previousBottom, `${section}/${lang}: overlapping text`);
      assert.ok(bbox.y + bbox.height < 582, `${section}/${lang}: text outside frame`);
      previousBottom = bbox.y + bbox.height;
    }
    const png = renderSocialCard(card);
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  }
});

test('public input is escaped and long names stay bounded; puzzle and road artwork is deterministic', () => {
  const card = { section: 'adepts', lang: 'en', title: 'VeryLongNameWithoutSpaces'.repeat(4), description: '<script>& "quotes" '.repeat(12) };
  const svg = socialCardSvg(card);
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(renderSocialCard(card).length > 10000);
  for (const [section, query] of [['play', 'road=EGG3-R-5-ABC'], ['untangle', 'nest=KNOT4-8-ABC'], ['untangle', 'nest=NEST2-8-ABC']]) {
    const card = contextualShare(section, 'ru', new URLSearchParams(query)).card;
    const first = renderSocialCard(card);
    assert.deepEqual(renderSocialCard(card), first);
    assert.ok(first.length < 1_000_000);
  }
});

test('restricted, pending and rejected entries never become public social content', () => {
  const post = { id: 'a', name: 'Fixture', text: 'Public text', createdAt: '2026-11-10T10:00:00Z', ipHash: 'never-publish-this', status: 'approved', visibility: 'public' };
  assert.equal(publicKladkaCard(null, 'ru'), null);
  assert.equal(publicKladkaCard({ ...post, visibility: 'adepts' }, 'ru'), null);
  for (const status of ['pending', 'rejected']) assert.equal(publicKladkaCard({ ...post, status }, 'en'), null);
  const card = publicKladkaCard(post, 'en');
  assert.ok(!JSON.stringify(card).includes(post.ipHash));
  assert.equal(sectionForPath('/ru/dark-side/fonin/'), 'dark-side/fonin');
  assert.equal(sectionForPath('/en/kladka/a/'), 'kladka');
  assert.equal(sectionCard('__proto__', 'ru'), null);
});
