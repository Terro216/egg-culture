import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory = await mkdtemp(join(tmpdir(), 'egg-social-privacy-'));
process.env.KLADKA_DATA_DIR = join(directory, 'book');
process.env.EGG_ROAD_DATA_DIR = join(directory, 'road');
const { kladkaStore } = await import('../src/shared/utils/kladkaStore.ts');
const { roadRecordStore } = await import('../src/server/roadRecords.ts');
const { GET } = await import('../src/pages/api/social-og.ts');
const book = kladkaStore();
const context = params => ({ url: new URL(`/api/social-og?${new URLSearchParams(params)}`, 'https://egg.example'), cookies: { get: () => ({ value: '1' }) } });
test.after(async () => { roadRecordStore().close(); await rm(directory, { recursive: true, force: true }); });

test('image access is rechecked after publication is withdrawn, regardless of cookies', async () => {
  const post = await book.createPost({ name: 'Fixture Adept', text: 'A public fixture', ipHash: 'test' }, null, false);
  const params = { section: 'kladka', id: post.id, lang: 'ru' };
  const first = await GET(context(params));
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('Cache-Control'), 'private, no-store');
  const file = join(directory, 'book/posts.json');
  const data = JSON.parse(await readFile(file, 'utf8'));
  data.posts.find(entry => entry.id === post.id).visibility = 'adepts';
  await writeFile(file, JSON.stringify(data));
  assert.equal((await GET(context(params))).status, 404);
  const locked = await book.createPost({ name: 'Secret name', text: 'Secret text', ipHash: 'locked', visibility: 'adepts' }, null, false);
  const response = await GET(context({ ...params, id: locked.id }));
  assert.equal(response.status, 404);
  assert.ok(!(await response.text()).includes('Secret'));
});

test('a public profile image disappears as soon as its owner closes the profile', async () => {
  const store = roadRecordStore();
  store.register('fixture-guest', 'SharingFixture', 'test-password', 'test-recovery', 'a'.repeat(64));
  const player = store.credentials('SharingFixture').player;
  const profile = store.ownProfile(player);
  const params = { section: 'adepts', id: profile.id, lang: 'en' };
  assert.equal((await GET(context(params))).status, 200);
  store.updateProfile(player, false, 0);
  const response = await GET(context(params));
  assert.equal(response.status, 404);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
});

test('unknown sections and private or missing profiles cannot produce personalized images', async () => {
  for (const params of [{ section: '__proto__' }, { section: 'home', lang: 'fr' }, { section: 'adepts', id: 'missing' }, { section: 'kladka', id: '../../private' }]) {
    const response = await GET(context(params));
    assert.equal(response.status, 404);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
  }
});
