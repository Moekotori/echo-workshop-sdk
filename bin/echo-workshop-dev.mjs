#!/usr/bin/env node
import { startDevelopmentBuild } from '../lib/development-build.mjs';

const session = await startDevelopmentBuild(process.argv[2] ?? '.', {
  onBuild: () => console.log('[ECHO] Build ready. Linked development preview refreshes automatically.'),
  onError: error => console.error('[ECHO]', error.message),
});
const stop = () => { void session.close().then(() => { process.off('SIGINT', stop); process.off('SIGTERM', stop); }); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
await session.ready;
