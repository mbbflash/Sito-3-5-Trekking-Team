// Secondo passaggio dell'aggiornamento mensile delle skill (change skill-aggiornate-isolate, docs/skill-agenti.md).
// Uso: node scripts/aggiorna-skill/applica.ts <skill> <pacco.json>
// Gira su una copia pulita di main, senza installare né eseguire nulla: ricontrolla il lavoro preparato da main.ts, che
// ha eseguito anche un programma esterno, e solo se è tutto previsto scrive i file e il testo della PR (TESTO_PR).
// Uscita per il workflow (GITHUB_OUTPUT): titolo=<titolo della PR>.

import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { controllaPacco, type Pacco } from './controlli.ts';
import { testoPr, titoloPr } from './pr.ts';
import { collegamentiNei } from './testo.ts';

const [skill = '', percorsoPacco = ''] = process.argv.slice(2);
const rifiuta = (motivi: string[]): never => {
  console.error(`Aggiornamento di ${skill} rifiutato:\n- ${motivi.slice(0, 20).join('\n- ')}`);
  process.exit(1);
};
if (statSync(percorsoPacco).size > 50 * 1024 * 1024) rifiuta(['pacco troppo grande']);
const pacco = JSON.parse(readFileSync(percorsoPacco, 'utf8')) as Pacco;
const leggi = (p: string): string | null => (existsSync(p) ? readFileSync(p, 'utf8') : null);

const errori = controllaPacco(skill, pacco, leggi);
if (errori.length) rifiuta(errori);
const link = collegamentiNei(
  pacco.file.map((f) => f.percorso),
  (p) => lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
);
if (link.length) rifiuta(link.map((l) => `passa da un collegamento simbolico: ${l}`));

const testo = testoPr(pacco, leggi, new Date());
for (const f of pacco.file) {
  if (f.contenuto === null) rmSync(f.percorso, { force: true });
  else {
    mkdirSync(dirname(f.percorso), { recursive: true });
    writeFileSync(f.percorso, Buffer.from(f.contenuto, 'base64'));
  }
}
writeFileSync(process.env.TESTO_PR ?? join(tmpdir(), 'testo-pr.md'), testo);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `titolo=${titoloPr(pacco)}\n`);
console.log(`${titoloPr(pacco)}: ${pacco.file.length} file controllati e scritti.`);
