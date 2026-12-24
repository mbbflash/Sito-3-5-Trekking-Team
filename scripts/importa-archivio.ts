// Import dell'archivio escursioni e delle foto del vecchio sito (change import-vecchio-sito).
//   node scripts/importa-archivio.ts --local    prova sul database e sul bucket locali (npm run dev)
//   node scripts/importa-archivio.ts --remote   produzione: tre-quinti-db e tre-quinti-foto
// In produzione lo lancia il workflow manuale "Importa vecchio sito" (Matteo non usa il terminale).
// Ripetibile: le foto vengono riscritte con lo stesso nome, le uscite già presenti (stessa data e titolo) saltate.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { nomeFoto, riduci, sqlVoce, type VoceArchivio } from '../src/shared/archivio.ts';

const DB = 'tre-quinti-db';
const BUCKET = 'tre-quinti-foto';
const CARTELLA = 'import/vecchio-sito/foto';

const dove: string | null = process.argv.includes('--remote')
  ? '--remote'
  : process.argv.includes('--local')
    ? '--local'
    : null;
if (!dove) {
  console.error('Specifica --local oppure --remote.');
  process.exit(1);
}
const DOVE: string = dove;
// il bucket di produzione ha la giurisdizione europea (change archivio-in-ue)
const ZONA = DOVE === '--remote' ? ['--jurisdiction', 'eu'] : [];

function wrangler(...argomenti: string[]): void {
  const r = spawnSync('npx', ['wrangler', ...argomenti], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr);
    throw new Error(`wrangler ${argomenti.slice(0, 3).join(' ')} non riuscito`);
  }
}

const tipoFile = (est: string): string => (est === 'png' ? 'image/png' : 'image/jpeg');

function carica(file: string, nome: string): void {
  const est = extname(file).slice(1).toLowerCase();
  wrangler(
    'r2',
    'object',
    'put',
    `${BUCKET}/foto/${nome}`,
    '--file',
    file,
    '--content-type',
    tipoFile(est),
    ...ZONA,
    DOVE,
  );
}

const archivio = JSON.parse(readFileSync('import/vecchio-sito/archivio.json', 'utf8')) as VoceArchivio[];
const file = readdirSync(CARTELLA).filter((f) => /\.(jpe?g|png)$/i.test(f));
const usati = new Set<string>();
const sql: string[] = [];

// 1. foto delle uscite e pagina di ogni uscita
for (const v of archivio) {
  const f = file.find((x) => x.replace(/\.[^.]+$/, '') === v.foto);
  if (!f) throw new Error(`Manca la foto ${v.foto}`);
  const nome = nomeFoto(v, extname(f).slice(1));
  carica(join(CARTELLA, f), nome);
  usati.add(f);
  sql.push(sqlVoce(v, nome));
  console.log(`uscita ${v.data} ${v.titolo} -> /foto/${nome}`);
}

// 2. tutte le altre immagini delle pagine (home, associazione, direttivo, convenzioni...), senza doppioni
const visti = new Set<string>();
let altre = 0;
for (const f of file.filter((x) => !usati.has(x)).sort()) {
  const impronta = createHash('sha256')
    .update(readFileSync(join(CARTELLA, f)))
    .digest('hex');
  if (visti.has(impronta)) continue;
  visti.add(impronta);
  const nome = `vs-pagina-${riduci(f.replace(/\.[^.]+$/, ''))}.${extname(f).slice(1).toLowerCase().replace('jpeg', 'jpg')}`;
  carica(join(CARTELLA, f), nome);
  altre++;
  console.log(`foto di pagina ${f} -> /foto/${nome}`);
}

// 3. uscite nel database, in una sola esecuzione
const cartella = mkdtempSync(join(tmpdir(), 'archivio-'));
const percorso = join(cartella, 'archivio.sql');
writeFileSync(percorso, sql.join('\n') + '\n');
wrangler('d1', 'execute', DB, DOVE, '--yes', `--file=${percorso}`);

console.log(
  `Fatto: ${archivio.length} uscite (quelle già presenti saltate), ${archivio.length + altre} foto in ${BUCKET}.`,
);
