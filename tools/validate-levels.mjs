import { loadLevels, validateLevel } from './level-validator.mjs';

let bad = 0;
const ids = new Set();
for (const { file, level } of loadLevels()) {
  const errs = validateLevel(level, file);
  if (ids.has(level.id)) errs.push(`id ${level.id} duplicado`);
  ids.add(level.id);
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${file}`);
  errs.forEach((e) => console.log(`     - ${e}`));
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
