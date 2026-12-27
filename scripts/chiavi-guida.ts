// Le tabelle dei secret nella guida e le spiegazioni del pannello devono dire le stesse cose (change spiegazione-chiavi).
// Sta in `npm run lint` e non tra i test perché gira anche nelle PR che cambiano solo documenti.
import { readFileSync } from 'node:fs';
import { CHE_SCADONO, IMPOSTAZIONI, SENZA_SCADENZA } from '../src/app/chiavi-sito.ts';

const GUIDA = 'docs/contributi-e-segreti.md';
const guida = readFileSync(GUIDA, 'utf8');

/** Il testo di una cella senza formattazione e senza i rimandi tra parentesi ad altri documenti. */
const testo = (cella: string): string =>
  cella
    .replace(/ \(\[[^\]]*\]\([^)]*\)\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`/g, '')
    .trim();

/** Le righe della tabella sotto un titolo, una stringa per riga; dell'ultima colonna, se è un link, conta l'indirizzo. */
function tabella(titolo: string): string[] {
  const parte = guida.split(`### ${titolo}\n`)[1]?.split('\n### ')[0] ?? '';
  return parte
    .split('\n')
    .filter((r) => r.startsWith('| `'))
    .map((r) =>
      r
        .slice(1, -1)
        .split(' | ')
        .map((c) => /^\[[^\]]*\]\((#[^)]*)\)$/.exec(c.trim())?.[1] ?? testo(c))
        .join(' | '),
    );
}

const spiegate = (voci: typeof CHE_SCADONO) =>
  voci.map((k) => [k.nomi.join(', '), k.serve, k.dove, k.senza, k.rinnovo].join(' | '));

const diversi: string[] = [];
for (const [titolo, pannello] of [
  ['Chiavi che scadono', spiegate(CHE_SCADONO)],
  ['Chiavi senza scadenza', spiegate(SENZA_SCADENZA)],
  ['Impostazioni salvate come secret', IMPOSTAZIONI.map((k) => `${k.nomi.join(', ')} | ${k.contiene}`)],
] as const) {
  const scritte = tabella(titolo);
  for (const r of scritte) if (!pannello.includes(r)) diversi.push(`Solo nella guida, "${titolo}":\n  ${r}`);
  for (const r of pannello) if (!scritte.includes(r)) diversi.push(`Solo nel pannello, "${titolo}":\n  ${r}`);
}
if (diversi.length) {
  console.error([`${GUIDA} e src/app/chiavi-sito.ts non coincidono, vanno cambiati insieme.`, ...diversi].join('\n'));
  process.exit(1);
}
console.log('Guida e pannello spiegano le chiavi con le stesse parole.');
