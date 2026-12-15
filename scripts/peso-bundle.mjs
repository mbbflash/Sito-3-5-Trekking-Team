// Controllo del peso del primo caricamento del frontend React (change migrazione-stack, task 3.8; soglie della change
// peso-sorvegliato). Somma, compressi con gzip, i file JS e CSS che index.html carica subito (script, fogli di stile e
// modulepreload). Le parti caricate a parte, come l'editor del direttivo, non contano. Si lancia dopo `vite build`.
// - sopra SOGLIA_KB: avviso (in CI un commento nella PR); la regola in AGENTS.md chiede una change di alleggerimento;
// - sopra LIMITE_KB: errore, la PR non passa e la pubblicazione in produzione si ferma.
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const SOGLIA_KB = 180;
const LIMITE_KB = 200;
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
const peso = totale.toFixed(1);
const stato = totale > LIMITE_KB ? 'oltre-limite' : totale > SOGLIA_KB ? 'attenzione' : 'ok';
console.log(`Totale primo caricamento: ${peso} KB gzip (attenzione sopra ${SOGLIA_KB} KB, limite ${LIMITE_KB} KB)`);

// In GitHub Actions: peso e stato per i passi successivi e una riga nel riepilogo della run.
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `peso=${peso}\nstato=${stato}\n`);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `Primo caricamento: **${peso} KB gzip** (attenzione sopra ${SOGLIA_KB} KB, limite ${LIMITE_KB} KB)\n`,
  );

if (stato === 'oltre-limite') {
  console.error(
    `Il primo caricamento supera ${LIMITE_KB} KB gzip: spostare in un caricamento a parte le parti non necessarie subito.`,
  );
  process.exit(1);
}
if (stato === 'attenzione') {
  const msg = `Il primo caricamento supera ${SOGLIA_KB} KB gzip: aprire una change di alleggerimento (AGENTS.md, "Peso del sito").`;
  console.log(process.env.GITHUB_ACTIONS ? `::warning title=Peso del sito::${msg}` : msg);
}
