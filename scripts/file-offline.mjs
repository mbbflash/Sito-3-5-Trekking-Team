// Controlla i file che il service worker salva sul telefono (change file-statici-diretti). Si lancia dopo `vite build`.
// Una pagina salvata non deve dipendere da un file escluso (SOLO_CON_LA_RETE in vite.config.ts): senza rete non si
// aprirebbe. Contano gli import statici; quelli dinamici sono pagine a parte e possono mancare.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const cartella = 'dist/client';
const sw = readFileSync(join(cartella, 'sw.js'), 'utf8');
const file = readdirSync(join(cartella, 'assets')).map((f) => `assets/${f}`);
const salvati = file.filter((f) => sw.includes(f));
if (!salvati.length) {
  console.error('Nessun file del build in dist/client/sw.js: eseguire prima `npm run build`.');
  process.exit(1);
}
const errori = [];
for (const f of salvati.filter((x) => x.endsWith('.js'))) {
  const testo = readFileSync(join(cartella, f), 'utf8');
  for (const [, nome] of testo.matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+)["'`]/g))
    if (!salvati.includes(`assets/${nome}`)) errori.push(`${f} importa assets/${nome}, che non viene salvato`);
}
const kb = Math.round(salvati.reduce((n, f) => n + statSync(join(cartella, f)).size, 0) / 1024);
console.log(`File salvati per l'uso senza rete: ${salvati.length} su ${file.length}, ${kb} KB`);
if (errori.length) {
  console.error(errori.join('\n'));
  process.exit(1);
}
