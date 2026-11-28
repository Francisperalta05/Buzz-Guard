// Genera los SVG originales (assets-src/svg/*.svg) y el módulo playable/src/art/sprites.ts.
// Todo el arte es original, dibujado por código. Uso: node assets-src/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '#20123a'; // contorno oscuro grueso
const sk = `stroke="${OUT}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const SKIN = '#f4b183';

const hammockBack = `
  <path d="M8 34 Q100 130 192 34 Q100 78 8 34 Z" fill="#ff8a3d" ${sk}/>
  <path d="M34 46 Q100 108 166 46" fill="none" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/>
  <path d="M56 56 Q100 96 144 56" fill="none" stroke="#e63946" stroke-width="8" stroke-linecap="round"/>
  <circle cx="8" cy="34" r="7" fill="#8b5a2b" ${sk}/><circle cx="192" cy="34" r="7" fill="#8b5a2b" ${sk}/>`;
const hammockFront = `
  <path d="M16 44 Q100 118 184 44 Q100 94 16 44 Z" fill="#ff6b35" ${sk}/>`;
const body = `
  <ellipse cx="112" cy="64" rx="44" ry="20" fill="#2ec4b6" ${sk} transform="rotate(-4 112 64)"/>
  <ellipse cx="158" cy="58" rx="22" ry="12" fill="#3a5bd9" ${sk}/>
  <circle cx="182" cy="52" r="9" fill="${SKIN}" ${sk}/>
  <ellipse cx="112" cy="66" rx="22" ry="9" fill="${SKIN}" ${sk}/>
  <circle cx="62" cy="56" r="25" fill="${SKIN}" ${sk}/>
  <path d="M38 52 Q42 28 66 30 Q90 32 87 52 Q68 40 38 52 Z" fill="#3b2314" ${sk}/>
  <circle cx="38" cy="58" r="5" fill="${SKIN}" ${sk}/>`;

const eye = (cx, cy, r, pr) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" ${sk.replace('5', '3')}/><circle cx="${cx + 1}" cy="${cy + 1}" r="${pr}" fill="${OUT}"/>`;
const faces = {
  dormido: `
    <path d="M49 56 Q54 62 59 56 M67 56 Q72 62 77 56" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <path d="M57 69 Q63 73 69 69" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="48" cy="66" r="5" fill="#ff9aa2"/><circle cx="78" cy="66" r="5" fill="#ff9aa2"/>`,
  alerta: `
    ${eye(53, 55, 7, 3)}${eye(73, 55, 7, 3)}
    <path d="M45 44 L59 47 M81 44 L67 47" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <path d="M56 70 L70 70" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>`,
  asustado: `
    ${eye(53, 55, 9, 2.5)}${eye(73, 55, 9, 2.5)}
    <path d="M44 40 L58 43 M82 40 L68 43" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="63" cy="72" rx="6" ry="8" fill="${OUT}"/>
    <path d="M92 38 q-6 10 0 14 q6 -4 0 -14 Z" fill="#6ec6ff" ${sk.replace('5', '3')}/>`,
  feliz: `
    <path d="M48 58 Q54 50 60 58 M66 58 Q72 50 78 58" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 66 Q63 82 76 66 Z" fill="#fff" ${sk.replace('5', '3')}/>
    <circle cx="46" cy="66" r="5" fill="#ff9aa2"/><circle cx="80" cy="66" r="5" fill="#ff9aa2"/>
    <path d="M100 18 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#ffd23f" ${sk.replace('5', '2.5')}/>`,
  picado: `
    <path d="M48 52 L58 57 L48 61 M78 52 L68 57 L78 61" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M52 70 q4 -5 8 0 t8 0" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>
    <g fill="#ff5d73" ${sk.replace('5', '3')}><circle cx="45" cy="68" r="6"/><circle cx="80" cy="66" r="6"/><circle cx="64" cy="36" r="6"/><circle cx="118" cy="62" r="7"/><circle cx="150" cy="55" r="6"/></g>
    <g fill="#ffb3bd"><circle cx="44" cy="66" r="2"/><circle cx="79" cy="64" r="2"/><circle cx="63" cy="34" r="2"/><circle cx="117" cy="60" r="2.5"/><circle cx="149" cy="53" r="2"/></g>`,
};
const personaje = (face) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" width="200" height="120">${hammockBack}${body}${face}${hammockFront}</svg>`;

const mosquito = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 64" width="72" height="64">
  <g stroke="${OUT}" stroke-width="3" stroke-linecap="round" fill="none"><path d="M26 44 L18 58 M34 46 L32 60 M42 44 L48 58"/></g>
  <path d="M60 36 L70 46 L56 40 Z" fill="#e8e8e8" ${sk.replace('5', '3')}/>
  <ellipse cx="22" cy="40" rx="12" ry="8" fill="#4a1f73" ${sk.replace('5', '4')}/>
  <ellipse cx="34" cy="37" rx="16" ry="12" fill="#6b34a0" ${sk.replace('5', '4')}/>
  <path d="M28 27 Q31 37 28 47 M36 26 Q39 37 36 48" fill="none" stroke="#b07ee8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="49" cy="31" r="12" fill="#7a3fb3" ${sk.replace('5', '4')}/>
  <circle cx="52" cy="28" r="7" fill="#fff" ${sk.replace('5', '2.5')}/><circle cx="54" cy="29" r="3.4" fill="${OUT}"/><circle cx="55" cy="27.6" r="1.2" fill="#fff"/>
  <path d="M43 20 L57 25" stroke="${OUT}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;
const ala = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 24" width="40" height="24">
  <ellipse cx="22" cy="12" rx="18" ry="9" fill="#bfe9ff" fill-opacity="0.8" ${sk.replace('5', '2.5')}/>
  <path d="M10 12 Q22 8 36 12" fill="none" stroke="#7fb8da" stroke-width="2"/></svg>`;
const criadero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M10 22 Q8 58 32 60 Q56 58 54 22 Z" fill="#c8643a" ${sk}/>
  <ellipse cx="32" cy="22" rx="22" ry="8" fill="#2f9e6e" ${sk}/>
  <ellipse cx="32" cy="22" rx="14" ry="4" fill="#6fe3a1"/>
  <circle cx="24" cy="20" r="3" fill="#bff5d6"/><circle cx="40" cy="23" r="2.5" fill="#bff5d6"/>
  <path d="M14 38 Q32 46 50 38" fill="none" stroke="#e9885a" stroke-width="4" stroke-linecap="round"/></svg>`;

const sprites = {
  personaje_dormido: personaje(faces.dormido), personaje_alerta: personaje(faces.alerta),
  personaje_asustado: personaje(faces.asustado), personaje_feliz: personaje(faces.feliz),
  personaje_picado: personaje(faces.picado), mosquito, mosquito_ala: ala, criadero,
};
const min = (s) => s.replace(/\s*\n\s*/g, ' ').replace(/>\s+</g, '><').trim();

mkdirSync(join(root, 'assets-src/svg'), { recursive: true });
for (const [n, s] of Object.entries(sprites)) writeFileSync(join(root, `assets-src/svg/${n}.svg`), s + '\n');
const ts = `// GENERADO por assets-src/build.mjs. No editar a mano.\nexport const SPRITES: Record<string, string> = ${JSON.stringify(Object.fromEntries(Object.entries(sprites).map(([k, v]) => [k, min(v)])), null, 2)};\n`;
writeFileSync(join(root, 'playable/src/art/sprites.ts'), ts);
console.log(`ok: ${Object.keys(sprites).length} sprites, ${ts.length} bytes`);
