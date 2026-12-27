import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { DatiRicevuta } from '../../src/shared/ricevute-doc';
import { pdfRicevuta } from '../../src/worker/pdf/impagina';
import { infoJpeg, misura, winAnsi } from '../../src/worker/pdf/pdf';
import { CARATTERI, IMMAGINI } from '../../src/worker/pdf/risorse';

// Change ricevute-direttivo: generatore PDF a mano. Dati finti, nessun socio vero.

const base: DatiRicevuta = {
  tipo: 'donazione',
  numero: 1,
  emessa: '2027-01-22',
  versamento: '2027-01-15',
  importo_cent: 5000,
  mezzo: 'bonifico',
  nome: 'Mario',
  cognome: 'Rossi',
  codice_fiscale: 'RSSMRA80A01H501U',
  indirizzo: 'Via Roma 1, 55100 Lucca (LU)',
  numero_tessera: null,
  tessera: null,
  anno_sociale: null,
  altri_soci: [],
  delibera: null,
  presidente: 'Presidente di Prova',
  annullata: false,
};

const latino = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');

/** Da WinAnsi a Unicode, solo per i caratteri che i test cercano. */
const DA_WIN: Record<number, string> = { 0x80: '€', 0x92: '’', 0x95: '•', 0x96: '–' };

/** Testo del PDF: le stringhe esadecimali dei comandi Tj, in ordine. */
function testoPdf(b: Uint8Array): string {
  return [...latino(b).matchAll(/<([0-9a-f]+)> Tj/g)]
    .map((m) =>
      (m[1]?.match(/../g) ?? [])
        .map((h) => {
          const c = parseInt(h, 16);
          return DA_WIN[c] ?? String.fromCharCode(c);
        })
        .join(''),
    )
    .join(' ')
    .replace(/\s+/g, ' ');
}

async function sha256(b: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', b);
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
}

describe('risorse del PDF', () => {
  it('il modulo generato corrisponde ai file di src/worker/pdf/risorse/', async () => {
    for (const [k, c] of Object.entries(CARATTERI)) {
      expect(c.impronta, `rigenerare con node scripts/caratteri-pdf.mjs (${k})`).toBe(env.TEST_RISORSE_PDF[k]);
      const bin = atob(c.compresso);
      const compresso = Uint8Array.from(bin, (x) => x.charCodeAt(0));
      const chiaro = new Uint8Array(
        await new Response(
          new Blob([compresso]).stream().pipeThrough(new DecompressionStream('deflate')),
        ).arrayBuffer(),
      );
      expect(chiaro.length).toBe(c.lunghezza);
      expect(await sha256(chiaro)).toBe(c.impronta);
    }
    expect(IMMAGINI.fascia.impronta).toBe(env.TEST_RISORSE_PDF.fascia);
  });

  it('WinAnsi e misure', () => {
    expect(winAnsi('€’àè')).toEqual([0x80, 0x92, 0xe0, 0xe8]);
    expect(winAnsi('✓')).toEqual([63]);
    // nomi stranieri: la lettera resta, senza il segno che la codifica non ha
    const testo = (s: string) => String.fromCharCode(...winAnsi(s));
    expect(testo('Ștefan Łukasz Ćirić Đorđe Žižka')).toBe('Stefan Lukasz Ciric Dorde \x8ei\x9eka');
    expect(misura('AA', 'testo', 10)).toBeCloseTo(2 * misura('A', 'testo', 10));
  });

  it('riconosce i JPEG utilizzabili', () => {
    const fascia = Uint8Array.from(atob(IMMAGINI.fascia.file), (x) => x.charCodeAt(0));
    expect(infoJpeg(fascia)).toEqual({
      larghezza: IMMAGINI.fascia.larghezza,
      altezza: IMMAGINI.fascia.altezza,
      componenti: 3,
    });
    expect(infoJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });
});

describe('PDF delle ricevute', () => {
  it('struttura valida: intestazione, oggetti nelle posizioni della xref, trailer', () => {
    const b = pdfRicevuta(base, null);
    const s = latino(b);
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
    const inizioXref = Number(/startxref\n(\d+)/.exec(s)?.[1]);
    expect(s.slice(inizioXref, inizioXref + 4)).toBe('xref');
    const voci = [...s.slice(inizioXref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(voci.length).toBeGreaterThan(10);
    voci.forEach((o, i) => expect(s.slice(o, o + 12)).toMatch(new RegExp(`^${i + 1} 0 obj`)));
    expect(s).toContain('/MediaBox [0 0 595.276 841.89]');
    expect(s).toContain('/FontFile2');
    expect(s).toContain('/DCTDecode');
  });

  it('stesso PDF a ogni nuovo download', () => {
    expect(pdfRicevuta(base, null)).toEqual(pdfRicevuta(base, null));
  });

  it('donazione con bonifico: testi della spec', () => {
    const t = testoPdf(pdfRicevuta(base, null));
    for (const x of [
      'Ricevuta per erogazione liberale',
      'N. 01/27-D',
      '92073950468',
      '131120',
      '€ 50,00',
      'cinquanta/00 euro',
      '15/01/2027',
      'Bonifico bancario',
      'senza alcuna controprestazione',
      '30%',
      'art. 82, comma 5',
    ])
      expect(t).toContain(x);
    expect(t).not.toContain('35%');
    expect(t).not.toContain('148');
    expect(t).not.toContain('ANTEPRIMA');
  });

  it('contanti, quota, anteprima e annullata', () => {
    const contanti = testoPdf(pdfRicevuta({ ...base, mezzo: 'contanti', codice_fiscale: null }, null));
    expect(contanti).toContain('non dà diritto alle detrazioni');
    expect(contanti).not.toContain('30%');
    const quota = testoPdf(
      pdfRicevuta(
        {
          ...base,
          tipo: 'quota',
          importo_cent: 1500,
          tessera: 'partecipante',
          anno_sociale: '2026/27',
          numero_tessera: '123',
        },
        null,
      ),
    );
    expect(quota).toContain('Ricevuta quota associativa');
    expect(quota).toContain('quindici/00 euro');
    expect(quota).toContain('socio partecipante');
    expect(quota).toContain('art. 79, comma 6');
    expect(testoPdf(pdfRicevuta({ ...base, numero: null }, null, true))).toContain('ANTEPRIMA');
    expect(testoPdf(pdfRicevuta({ ...base, annullata: true }, null))).toContain('ANNULLATA');
  });

  it('firma: immagine solo se c’è', () => {
    const fascia = Uint8Array.from(atob(IMMAGINI.fascia.file), (x) => x.charCodeAt(0));
    const con = latino(pdfRicevuta(base, { bytes: fascia, larghezza: 2000, altezza: 381 }));
    expect(con).toContain('/Im2 Do');
    const senza = latino(pdfRicevuta(base, null));
    expect(senza).not.toContain('/Im2');
    expect(testoPdf(pdfRicevuta(base, null))).toContain('Presidente di Prova');
  });
});
