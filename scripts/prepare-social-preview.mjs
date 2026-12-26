// Create only synthetic preview data in a new directory under /tmp.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createKladkaStore } from '../src/shared/utils/kladkaStore.ts';
import { createRoadRecordStore } from '../src/server/roadRecords.ts';
const directory = resolve(process.argv[2] ?? '');
if (!directory.startsWith('/tmp/')) throw new Error('A new isolated /tmp directory is required');
await mkdir(directory, { mode: 0o700 });
const book = createKladkaStore(join(directory, 'book')), store = createRoadRecordStore(join(directory, 'road'));
try {
  const publicPost = await book.createPost({ name: 'Preview Adept', text: 'Preview fixture: a morning tasting, a bright yolk and a quiet finish.', style: 'Blanc', ipHash: 'fixture-public' }, null, false);
  const privatePost = await book.createPost({ name: 'SOCIAL_PRIVATE_SENTINEL', text: 'SOCIAL_PRIVATE_SENTINEL', visibility: 'adepts', ipHash: 'fixture-private' }, null, false);
  const pendingPost = await book.createPost({ name: 'SOCIAL_PRIVATE_SENTINEL', text: 'SOCIAL_PRIVATE_SENTINEL', ipHash: 'fixture-pending' }, null, true);
  const photoPost = await book.createPost({ name: 'Preview Adept', text: 'Preview fixture: a photograph from the shell workshop.', image: { ext: 'png', type: 'image/png' }, ipHash: 'fixture-photo' }, await readFile('public/egg-shell-workshop.png'), false);
  const ids = {};
  for (const [key, name, publicProfile] of [['publicProfile', 'PreviewAdept', true], ['privateProfile', 'SOCIAL_PRIVATE_SENTINEL', false]]) {
    store.register(`preview-${key}`, name, 'fixture-only', 'fixture-only', key.repeat(6));
    const player = store.credentials(name).player;
    store.completeInitiation(player);
    ids[key] = store.updateProfile(player, publicProfile, 0).id;
  }
  await writeFile(join(directory, 'fixture.json'), JSON.stringify({ ...ids, publicPost: publicPost.id, photoPost: photoPost.id, privatePost: privatePost.id, pendingPost: pendingPost.id }, null, 2));
  console.log('Synthetic social preview fixture created');
} finally { store.close(); }
