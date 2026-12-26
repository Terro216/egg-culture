import { parentPort } from 'node:worker_threads';
import { renderSocialCard } from '../src/server/socialImage.ts';

parentPort.on('message', ({ key, card }) => {
  try {
    const png = Uint8Array.from(renderSocialCard(card));
    parentPort.postMessage({ key, png }, [png.buffer]);
  } catch { parentPort.postMessage({ key, error: true }); }
});
