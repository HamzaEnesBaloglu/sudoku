// Copies the web version of the game (../web) into app/, which is what the desktop shell loads.
// The service worker is left out: it is only used by the installable web version.
import { cpSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'web'), dst = join(root, 'app');
if (!existsSync(join(src, 'index.html'))) throw new Error('web/index.html not found next to desktop/');
rmSync(dst, { recursive: true, force: true });
cpSync(src, dst, { recursive: true, filter: f => basename(f) !== 'sw.js' });
console.log('copied web/ to desktop/app/');
