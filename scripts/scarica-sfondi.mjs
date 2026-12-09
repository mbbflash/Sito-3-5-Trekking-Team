// Scarica le immagini di sfondo (fasce e intestazioni) del vecchio sito su Google Sites in import/vecchio-sito/sfondi/.
// Lo script delle foto prende solo i tag <img>; qui si cercano gli url in background-image e negli stili inline.
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://www.trequintitrekking.it';
const PAGINE = ['home-page', 'associazione', 'associazione/storia', 'associazione/comitato-direttivo', 'convenzioni', 'contatti', 'faq', 'cena-fine-anno', 'archivio-escursioni'];
const OUT = 'import/vecchio-sito/sfondi';
await mkdir(OUT, { recursive: true });
const visti = new Map();
const indice = {};
for (const p of PAGINE) {
  const html = (await (await fetch(`${BASE}/${p}`)).text()).replace(/&quot;|&#39;/g, '"').replace(/&amp;/g, '&');
  const url = [...html.matchAll(/background-image:\s*url\(\s*"?(https:\/\/[^")\s]*googleusercontent\.com\/[^")\s]+)"?\s*\)/g)].map((m) => m[1]);
  const nome = p.replace(/\//g, '_');
  indice[p] = [];
  let n = 0;
  for (const u of url) {
    const chiave = u.replace(/=[^/]*$/, '');
    if (visti.has(chiave)) { indice[p].push(visti.get(chiave)); continue; }
    const r = await fetch(`${chiave}=w2400`);
    if (!r.ok) { console.log(`errore ${r.status} ${chiave}`); continue; }
    const tipo = r.headers.get('content-type') || '';
    const est = tipo.includes('png') ? 'png' : tipo.includes('webp') ? 'webp' : 'jpg';
    const file = `${nome}-${String(++n).padStart(2, '0')}.${est}`;
    await writeFile(`${OUT}/${file}`, Buffer.from(await r.arrayBuffer()));
    visti.set(chiave, file);
    indice[p].push(file);
  }
  console.log(`${p}: ${indice[p].length} sfondi`);
}
await writeFile(`${OUT}/indice.json`, JSON.stringify(indice, null, 2) + '\n');
