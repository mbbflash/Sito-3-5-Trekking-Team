// Scarica testi e foto dal vecchio sito su Google Sites (trequintitrekking.it) in import/vecchio-sito/.
// Uso una tantum: node scripts/scarica-vecchio-sito.mjs  (gira in GitHub Actions, workflow "Scarica vecchio sito").
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://www.trequintitrekking.it';
const PAGINE = [
  'home-page',
  'associazione',
  'associazione/storia',
  'associazione/comitato-direttivo',
  'convenzioni',
  'contatti',
  'faq',
  'cena-fine-anno',
  'archivio-escursioni',
];
const OUT = 'import/vecchio-sito';
const LARGHEZZA = 1600;

const decodifica = (s) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/\s+/g, ' ')
    .trim();

async function scaricaImmagine(url, file) {
  const r = await fetch(url.replace(/=[^/]*$/, '') + `=w${LARGHEZZA}`);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const tipo = r.headers.get('content-type') || '';
  const est = tipo.includes('png') ? 'png' : tipo.includes('webp') ? 'webp' : 'jpg';
  await writeFile(`${file}.${est}`, Buffer.from(await r.arrayBuffer()));
  return `${file.split('/').pop()}.${est}`;
}

await mkdir(`${OUT}/foto`, { recursive: true });
const indice = { scaricato: new Date().toISOString(), pagine: {}, archivio: [] };

for (const p of PAGINE) {
  const html = await (await fetch(`${BASE}/${p}`)).text();
  const corpo = html.slice(html.indexOf('<body'));
  // token in ordine di documento: immagini del sito e paragrafi
  const token = [
    ...corpo.matchAll(
      /<img[^>]+src="(https:\/\/[^"]*googleusercontent\.com\/sitesv[^"]+)"[^>]*>|<(p|h1|h2|h3)\b[^>]*>([\s\S]*?)<\/\2>/g,
    ),
  ];
  const nome = p.replace(/\//g, '_');
  const testi = [];
  const immagini = [];
  let ultimaImg = null;
  let n = 0;
  for (const t of token) {
    if (t[1]) {
      const src = t[1].replace(/&amp;/g, '&');
      if (immagini.some((i) => i.src === src)) {
        ultimaImg = immagini.find((i) => i.src === src);
        continue;
      }
      n++;
      const file = await scaricaImmagine(src, `${OUT}/foto/${nome}-${String(n).padStart(2, '0')}`);
      ultimaImg = { src, file };
      immagini.push(ultimaImg);
    } else {
      const testo = decodifica(t[4]);
      if (!testo) continue;
      testi.push(testo);
      if (
        p === 'archivio-escursioni' &&
        /^\d{1,2}(-\d{1,2})?\/\d{1,2}\/\d{2,4}/.test(testo) &&
        /[a-zA-Z]/.test(testo)
      ) {
        indice.archivio.push({ testo, foto: ultimaImg ? ultimaImg.file : null });
      }
    }
  }
  indice.pagine[p] = { testi, foto: immagini.map((i) => i.file) };
  console.log(`${p}: ${immagini.length} foto, ${testi.length} testi`);
}

await writeFile(`${OUT}/indice.json`, JSON.stringify(indice, null, 2) + '\n');
console.log(`archivio: ${indice.archivio.length} escursioni`);
