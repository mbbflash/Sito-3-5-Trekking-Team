// Controllo del peso del primo caricamento del frontend React (change migrazione-stack, task 3.8).
// Somma, compressi con gzip, i file JS e CSS che index.html carica subito (script, fogli di stile e
// modulepreload). Le parti caricate a parte, come l'editor del direttivo, non contano. Si lancia dopo `vite build`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMITE_KB = 170; // era 200 (change primo-caricamento-170): un aumento si vede subito in CI
const cartella = 'dist/client';
const html = readFileSync(join(cartella, 'index.html'), 'utf8');
const file = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
if (!file.length) {
  console.error('Nessun file JS o CSS trovato in dist/client/index.html: eseguire prima `npm run build`.');
  process.exit(1);
}
let totale = 0;
for (const f of new Set(file)) {
  const kb = gzipSync(readFileSync(join(cartella, f))).length / 1024;
  totale += kb;
  console.log(`${f.padEnd(40)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`Totale primo caricamento: ${totale.toFixed(1)} KB gzip (limite ${LIMITE_KB} KB)`);
if (totale > LIMITE_KB) {
  console.error(
    `Il primo caricamento supera ${LIMITE_KB} KB gzip: spostare in un caricamento a parte le parti non necessarie subito.`,
  );
  process.exit(1);
}
