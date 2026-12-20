// Risorse del PDF delle ricevute (change ricevute-direttivo, design punto 2). Legge i caratteri TTF e la fascia JPEG di
// src/worker/pdf/risorse/ e scrive src/worker/pdf/risorse.ts: file in base64 più le misure dei caratteri (larghezze
// dei codici WinAnsi 32-255, ascendente, discendente, altezza delle maiuscole), così il Worker non analizza i TTF a ogni
// richiesta e non serve toccare wrangler.jsonc o vite.config.ts.
//
// Uso: `node scripts/caratteri-pdf.mjs` dopo aver cambiato un file di risorse/. Il test tests/unit/pdf.test.ts
// controlla che il modulo generato corrisponda ai file.
//
// I caratteri si salvano già compressi (FlateDecode), così il Worker li copia nel PDF senza lavoro; `impronta` è lo
// SHA-256 del file originale, per il test.
//
// I TTF sono Barlow e Barlow Semi Condensed (SIL OFL 1.1, OFL.txt accanto) presi da github.com/google/fonts e ridotti
// ai soli caratteri WinAnsi con fonttools:
//   pyftsubset <file>.ttf --unicodes-file=<WinAnsi> --layout-features='' --no-hinting --desubroutinize \
//     --name-IDs='*' --name-languages='*' --drop-tables+=GSUB,GPOS,GDEF,DSIG,STAT,gasp,kern
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const CARTELLA = 'src/worker/pdf/risorse';
const USCITA = 'src/worker/pdf/risorse.ts';

/** Nome usato nel codice e file TTF. */
export const CARATTERI = {
  testo: 'Barlow-Regular.ttf',
  testoForte: 'Barlow-SemiBold.ttf',
  titoli: 'BarlowSemiCondensed-SemiBold.ttf',
  titoliForte: 'BarlowSemiCondensed-Bold.ttf',
};
export const IMMAGINI = { fascia: 'fascia.jpg' };

/** Unicode dei codici WinAnsi 128-159 (gli altri coincidono con Latin-1). */
const WIN_ANSI_128 = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0, 0,
  0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178,
];
const unicodeDi = (codice) => (codice >= 128 && codice < 160 ? WIN_ANSI_128[codice - 128] : codice);

function tabelle(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const n = v.getUint16(4);
  const t = {};
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    const tag = String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
    t[tag] = v.getUint32(o + 8);
  }
  return { v, t };
}

/** Glifo di ogni Unicode dalla tabella cmap (3,1) formato 4. */
function cmap(v, inizio) {
  const n = v.getUint16(inizio + 2);
  for (let i = 0; i < n; i++) {
    const piattaforma = v.getUint16(inizio + 4 + i * 8);
    const codifica = v.getUint16(inizio + 6 + i * 8);
    const o = inizio + v.getUint32(inizio + 8 + i * 8);
    if (piattaforma !== 3 || codifica !== 1 || v.getUint16(o) !== 4) continue;
    const segmenti = v.getUint16(o + 6) / 2;
    const fine = o + 14;
    const avvio = fine + segmenti * 2 + 2;
    const delta = avvio + segmenti * 2;
    const scarto = delta + segmenti * 2;
    return (u) => {
      for (let s = 0; s < segmenti; s++) {
        if (u > v.getUint16(fine + s * 2)) continue;
        const a = v.getUint16(avvio + s * 2);
        if (u < a) return 0;
        const d = v.getInt16(delta + s * 2);
        const r = v.getUint16(scarto + s * 2);
        if (r === 0) return (u + d) & 0xffff;
        const g = v.getUint16(scarto + s * 2 + r + (u - a) * 2);
        return g === 0 ? 0 : (g + d) & 0xffff;
      }
      return 0;
    };
  }
  throw new Error('cmap (3,1) formato 4 mancante');
}

function nomePostScript(v, inizio) {
  const n = v.getUint16(inizio + 2);
  const testi = inizio + v.getUint16(inizio + 4);
  for (let i = 0; i < n; i++) {
    const o = inizio + 6 + i * 12;
    if (v.getUint16(o) !== 3 || v.getUint16(o + 6) !== 6) continue;
    const lung = v.getUint16(o + 8);
    const da = testi + v.getUint16(o + 10);
    let s = '';
    for (let j = 0; j < lung; j += 2) s += String.fromCharCode(v.getUint16(da + j));
    return s;
  }
  throw new Error('nome PostScript mancante');
}

/** Misure in millesimi di em, come le vuole il PDF. */
export function misure(b) {
  const { v, t } = tabelle(b);
  const em = v.getUint16(t.head + 18);
  const k = (x) => Math.round((x * 1000) / em);
  const metriche = v.getUint16(t.hhea + 34);
  const avanzo = (g) => v.getUint16(t.hmtx + Math.min(g, metriche - 1) * 4);
  const glifo = cmap(v, t.cmap);
  const larghezze = [];
  for (let c = 32; c <= 255; c++) {
    const u = unicodeDi(c);
    larghezze.push(u ? k(avanzo(glifo(u))) : 0);
  }
  return {
    nome: nomePostScript(v, t.name),
    larghezze,
    ascendente: k(v.getInt16(t.hhea + 4)),
    discendente: k(v.getInt16(t.hhea + 6)),
    maiuscole: k(v.getInt16(t['OS/2'] + 88)),
    riquadro: [0, 2, 4, 6].map((o) => k(v.getInt16(t.head + 36 + o))),
  };
}

const impronta = (b) => createHash('sha256').update(b).digest('hex');

/** Impronte dei file di risorse/, per il test che controlla il modulo generato. */
export function impronte(cartella = CARTELLA) {
  return Object.fromEntries(
    Object.entries({ ...CARATTERI, ...IMMAGINI }).map(([k, f]) => [k, impronta(readFileSync(join(cartella, f)))]),
  );
}

/** Testo del modulo generato. */
export function modulo(cartella = CARTELLA) {
  const righe = [
    '// FILE GENERATO da scripts/caratteri-pdf.mjs: non modificarlo a mano (change ricevute-direttivo).',
    '// Caratteri Barlow e Barlow Semi Condensed, SIL Open Font License 1.1 (src/worker/pdf/risorse/OFL.txt).',
    '/* eslint-disable */',
    '// prettier-ignore',
    'export const CARATTERI = {',
  ];
  for (const [chiave, file] of Object.entries(CARATTERI)) {
    const b = readFileSync(join(cartella, file));
    const m = misure(b);
    righe.push(
      `  ${chiave}: { nome: '${m.nome}', ascendente: ${m.ascendente}, discendente: ${m.discendente}, maiuscole: ${m.maiuscole}, riquadro: [${m.riquadro.join(', ')}], larghezze: [${m.larghezze.join(', ')}], lunghezza: ${b.length}, impronta: '${impronta(b)}', compresso: '${deflateSync(b, { level: 9 }).toString('base64')}' },`,
    );
  }
  righe.push('} as const;', '', '// prettier-ignore', 'export const IMMAGINI = {');
  for (const [chiave, file] of Object.entries(IMMAGINI)) {
    const b = readFileSync(join(cartella, file));
    // JPEG: larghezza e altezza dal primo marcatore SOF
    let o = 2;
    let w = 0;
    let h = 0;
    while (o < b.length) {
      const m = b[o + 1];
      const lung = b.readUInt16BE(o + 2);
      if (m >= 0xc0 && m <= 0xc3) {
        h = b.readUInt16BE(o + 5);
        w = b.readUInt16BE(o + 7);
        break;
      }
      o += 2 + lung;
    }
    righe.push(
      `  ${chiave}: { larghezza: ${w}, altezza: ${h}, impronta: '${impronta(b)}', file: '${b.toString('base64')}' },`,
    );
  }
  righe.push('} as const;', '');
  return righe.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(USCITA, modulo());
  console.log(`Scritto ${USCITA}`);
}
