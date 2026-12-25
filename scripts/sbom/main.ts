// SBOM del sito in formato CycloneDX (change sbom-release): l'elenco dei componenti di una versione, dal lockfile.
// Uso: npm run sbom -- [versione] [file]. Senza argomenti scrive sbom.cdx.json per il commit attuale.
// Il workflow "Pubblica in produzione" lo allega alla release. Serve npm 11; non installa nulla e non usa la rete.

import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Sbom, completa, pacchettiImportati } from './regole.ts';

const REPO = 'https://github.com/mbbflash/Sito-3-5-Trekking-Team';
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const [versione = `0.0.0-${commit.slice(0, 7)}`, uscita = 'sbom.cdx.json'] = process.argv.slice(2);

const pacchetto = JSON.parse(readFileSync('package.json', 'utf8')) as {
  name: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

// `npm sbom` vuole una versione in package.json, che da noi non c'è: si lavora su una copia (e il nome diventa
// quello della cartella, quindi lo rimette completa())
const cartella = mkdtempSync(join(tmpdir(), 'tq-sbom-'));
let grezzo: Sbom;
try {
  writeFileSync(join(cartella, 'package.json'), JSON.stringify({ ...pacchetto, version: '0.0.0' }));
  copyFileSync('package-lock.json', join(cartella, 'package-lock.json'));
  const testo = execFileSync(
    'npm',
    ['sbom', '--package-lock-only', '--sbom-format=cyclonedx', '--sbom-type=application'],
    { cwd: cartella, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  grezzo = JSON.parse(testo) as Sbom;
} finally {
  rmSync(cartella, { recursive: true, force: true });
}

// Strumenti di sviluppo per npm, ma importati dal codice del sito: finiscono online (service worker, fogli di stile)
const importati = new Set(
  readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.d.ts'))
    .flatMap((f) => pacchettiImportati(readFileSync(join('src', f), 'utf8'))),
);
const nelSito = [
  ...Object.keys(pacchetto.dependencies),
  ...Object.keys(pacchetto.devDependencies).filter((nome) => importati.has(nome)),
];

const sbom = completa(grezzo, { nome: pacchetto.name, versione, sorgente: `${REPO}/tree/${commit}`, nelSito });
writeFileSync(uscita, JSON.stringify(sbom, null, 2) + '\n');
const online = sbom.components.filter((c) => c.scope === 'required').length;
console.log(`SBOM scritto in ${uscita}: ${sbom.components.length} componenti, ${online} nel sito.`);
