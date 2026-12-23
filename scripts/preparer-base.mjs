// Découpe les gros fichiers d'un export D1 : Cloudflare refuse les instructions SQL de plus de 100 Ko.
// Usage : node scripts/preparer-base.mjs export.sql pret.sql
import { readFileSync, writeFileSync } from 'node:fs';

const [entree, sortie] = process.argv.slice(2);
if (!entree || !sortie) throw new Error('Usage : node scripts/preparer-base.mjs export.sql pret.sql');

const MORCEAU = 60000; // caractères hexadécimaux, toujours pair
const FICHIER = /^(INSERT INTO "fichiers" .*VALUES\('([\w-]+)','[^']*',)X'([0-9A-F]*)'\);$/i;

const lignes = readFileSync(entree, 'utf8').split('\n').flatMap((ligne) => {
  const [, debut, id, hexa] = ligne.match(FICHIER) ?? [];
  if (!hexa || hexa.length <= MORCEAU) return ligne;
  const [premier, ...suite] = hexa.match(new RegExp(`.{1,${MORCEAU}}`, 'g'));
  return [`${debut}X'${premier}');`, ...suite.map((m) => `UPDATE fichiers SET data = CAST(data || X'${m}' AS BLOB) WHERE id = '${id}';`)];
});

const tropLongue = lignes.find((l) => Buffer.byteLength(l) > 100000);
if (tropLongue) throw new Error(`Instruction encore trop longue : ${tropLongue.slice(0, 80)}…`);
writeFileSync(sortie, lignes.join('\n'));
console.log(`${sortie} est prêt (${lignes.length} lignes).`);
