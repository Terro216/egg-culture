import assert from 'node:assert/strict';
import test from 'node:test';
import { createSocialRenderer, SocialRendererBusyError } from '../src/server/socialRenderer.ts';
import { sectionCard } from '../src/shared/social.ts';

test('image worker deduplicates requests, bounds admission and keeps producing after a full queue', async () => {
  const renderer = createSocialRenderer(), card = sectionCard('home', 'en');
  try {
    const first = renderer.render(card);
    assert.equal(renderer.render(card), first);
    const admitted = [first, ...Array.from({ length: 7 }, (_, i) => renderer.render({ ...card, title: `Preview fixture ${i}` }))];
    await assert.rejects(renderer.render({ ...card, title: 'Over capacity' }), SocialRendererBusyError);
    const images = await Promise.all(admitted);
    assert.ok(images.every(png => png.readUInt32BE(16) === 1200));
    assert.ok((await renderer.render(card)).length > 10000);
  } finally { await renderer.close(); }
});
