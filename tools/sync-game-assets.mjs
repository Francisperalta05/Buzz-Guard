// Copia las fuentes únicas (levels/, shared/rules.json) a game/assets para que Flutter las empaquete.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dst = join(root, 'game/assets');
rmSync(join(dst, 'levels'), { recursive: true, force: true });
mkdirSync(join(dst, 'levels'), { recursive: true });
mkdirSync(join(dst, 'config'), { recursive: true });
for (const f of readdirSync(join(root, 'levels')).filter((f) => /^nivel_\d+\.json$/.test(f))) cpSync(join(root, 'levels', f), join(dst, 'levels', f));
cpSync(join(root, 'shared/rules.json'), join(dst, 'config/rules.json'));
console.log('assets de Flutter sincronizados');
