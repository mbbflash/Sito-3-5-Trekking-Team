// Generatore PDF minimo per le ricevute (change ricevute-direttivo, design punto 1): PDF 1.4 scritto a mano con pagine
// A4, testo con caratteri TrueType incorporati (font semplici WinAnsi), rettangoli con angoli arrotondati, linee e
// immagini JPEG copiate così come sono (DCTDecode). Niente librerie: si copiano byte e si scrive testo, così una
// ricevuta resta nei pochi millisecondi di CPU del piano gratuito.
//
// Le misure dell'interfaccia sono in millimetri con l'origine in alto a sinistra; il PDF lavora in punti dal basso.

import { CARATTERI, IMMAGINI } from './risorse';

export type Carattere = keyof typeof CARATTERI;
export type NomeImmagine = keyof typeof IMMAGINI | 'firma';
/** Colore RGB 0-255. */
export type Colore = readonly [number, number, number];

export const A4 = { larghezza: 210, altezza: 297 } as const;
const PT = 72 / 25.4;
const ALTEZZA_PT = A4.altezza * PT;

const ORDINE: Carattere[] = ['testo', 'testoForte', 'titoli', 'titoliForte'];
const NOME_RISORSA: Record<Carattere, string> = { testo: 'F1', testoForte: 'F2', titoli: 'F3', titoliForte: 'F4' };

/** Unicode dei codici WinAnsi 128-159 (gli altri coincidono con Latin-1). */
const WIN_ANSI_128 = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0, 0,
  0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178,
];
const DA_UNICODE = new Map<number, number>(
  WIN_ANSI_128.flatMap((u, i) => (u ? [[u, 128 + i] as [number, number]] : [])),
);

/** Lettere che non sono una base più un segno: l'alternativa più vicina. */
const SIMILI: Record<string, string> = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ħ: 'h', Ħ: 'H', ı: 'i', ŧ: 't', Ŧ: 'T' };
/** La lettera senza il segno che WinAnsi non ha ("ș" diventa "s"), così un nome straniero resta leggibile. */
const lettera = (ch: string): number => {
  const u = (SIMILI[ch] ?? ch.normalize('NFD')).charCodeAt(0);
  return u > 32 && u < 127 ? u : 63;
};

/** Codici WinAnsi di un testo; una lettera che la codifica non ha perde il segno, il resto diventa "?". */
export function winAnsi(s: string): number[] {
  const codici: number[] = [];
  for (const ch of s.normalize('NFC')) {
    const u = ch.codePointAt(0) ?? 63;
    if ((u >= 32 && u < 127) || (u >= 160 && u <= 255)) codici.push(u);
    else codici.push(DA_UNICODE.get(u) ?? lettera(ch));
  }
  return codici;
}

/** Larghezza di un testo in millimetri, con la spaziatura tra le lettere `spazio` in punti. */
export function misura(s: string, carattere: Carattere, dimensione: number, spazio = 0): number {
  const l = CARATTERI[carattere].larghezze;
  let somma = 0;
  const codici = winAnsi(s);
  for (const c of codici) somma += l[c - 32] ?? 0;
  return ((somma / 1000) * dimensione + spazio * codici.length) / PT;
}

const cache = new Map<string, Uint8Array>();
function decodifica(chiave: string, base64: string): Uint8Array {
  let b = cache.get(chiave);
  if (!b) {
    const bin = atob(base64);
    b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    cache.set(chiave, b);
  }
  return b;
}

/** Larghezza, altezza e componenti di un JPEG, dal primo marcatore SOF; null se non è un JPEG utilizzabile. */
export function infoJpeg(b: Uint8Array): { larghezza: number; altezza: number; componenti: 1 | 3 } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) return null;
    const m = b[o + 1] ?? 0;
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) {
      o += 2;
      continue;
    }
    const lung = ((b[o + 2] ?? 0) << 8) | (b[o + 3] ?? 0);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const altezza = ((b[o + 5] ?? 0) << 8) | (b[o + 6] ?? 0);
      const larghezza = ((b[o + 7] ?? 0) << 8) | (b[o + 8] ?? 0);
      const componenti = b[o + 9];
      // solo baseline e progressivo (SOF0-SOF2), in scala di grigi o RGB
      if (m > 0xc2 || (componenti !== 1 && componenti !== 3) || !larghezza || !altezza) return null;
      return { larghezza, altezza, componenti };
    }
    o += 2 + lung;
  }
  return null;
}

const num = (n: number): string => (Math.round(n * 1000) / 1000).toString();
const colore = (c: Colore, op: 'rg' | 'RG'): string => `${c.map((x) => num(x / 255)).join(' ')} ${op}`;
const hex = (codici: number[]): string => '<' + codici.map((c) => c.toString(16).padStart(2, '0')).join('') + '>';
/** Stringa di testo per il dizionario Info: UTF-16BE con il segno iniziale. */
const testoInfo = (s: string): string =>
  '<FEFF' + [...s].map((c) => (c.codePointAt(0) ?? 63).toString(16).padStart(4, '0')).join('') + '>';

export interface OpzioniTesto {
  carattere: Carattere;
  dimensione: number;
  colore: Colore;
  /** spaziatura tra le lettere in punti */
  spazio?: number;
  /** rotazione in gradi, attorno al punto (x, y) */
  rotazione?: number;
  /** trasparenza del timbro */
  velato?: boolean;
}

export interface OpzioniRett {
  riempi?: Colore;
  bordo?: Colore;
  /** spessore del bordo in mm */
  spessore?: number;
  /** raggio degli angoli in mm: uno per tutti o [alto sx, alto dx, basso dx, basso sx] */
  raggio?: number | [number, number, number, number];
}

export class Pagina {
  readonly comandi: string[] = [];
  readonly immagini = new Set<NomeImmagine>();
  velo = false;

  /** Testo con la linea di base in (x, y). */
  testo(x: number, y: number, s: string, o: OpzioniTesto): void {
    if (!s) return;
    const pt = [x * PT, ALTEZZA_PT - y * PT];
    const r = ((o.rotazione ?? 0) * Math.PI) / 180;
    const matrice = [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), pt[0] ?? 0, pt[1] ?? 0].map(num).join(' ');
    if (o.velato) this.velo = true;
    this.comandi.push(
      `${o.velato ? 'q /GS1 gs ' : ''}BT /${NOME_RISORSA[o.carattere]} ${num(o.dimensione)} Tf ${num(o.spazio ?? 0)} Tc ` +
        `${colore(o.colore, 'rg')} ${matrice} Tm ${hex(winAnsi(s))} Tj ET${o.velato ? ' Q' : ''}`,
    );
  }

  /** Rettangolo con angolo in alto a sinistra in (x, y). */
  rett(x: number, y: number, l: number, a: number, o: OpzioniRett): void {
    const [rtl, rtr, rbr, rbl] = (
      typeof o.raggio === 'number' ? [o.raggio, o.raggio, o.raggio, o.raggio] : (o.raggio ?? [0, 0, 0, 0])
    ).map((v) => Math.min(v, l / 2, a / 2) * PT) as [number, number, number, number];
    const x0 = x * PT;
    const y0 = ALTEZZA_PT - (y + a) * PT;
    const x1 = x0 + l * PT;
    const y1 = y0 + a * PT;
    const k = 0.5523;
    const n = num;
    const p = [
      `${n(x0 + rbl)} ${n(y0)} m`,
      `${n(x1 - rbr)} ${n(y0)} l`,
      rbr ? `${n(x1 - rbr + rbr * k)} ${n(y0)} ${n(x1)} ${n(y0 + rbr - rbr * k)} ${n(x1)} ${n(y0 + rbr)} c` : '',
      `${n(x1)} ${n(y1 - rtr)} l`,
      rtr ? `${n(x1)} ${n(y1 - rtr + rtr * k)} ${n(x1 - rtr + rtr * k)} ${n(y1)} ${n(x1 - rtr)} ${n(y1)} c` : '',
      `${n(x0 + rtl)} ${n(y1)} l`,
      rtl ? `${n(x0 + rtl - rtl * k)} ${n(y1)} ${n(x0)} ${n(y1 - rtl + rtl * k)} ${n(x0)} ${n(y1 - rtl)} c` : '',
      `${n(x0)} ${n(y0 + rbl)} l`,
      rbl ? `${n(x0)} ${n(y0 + rbl - rbl * k)} ${n(x0 + rbl - rbl * k)} ${n(y0)} ${n(x0 + rbl)} ${n(y0)} c` : '',
      'h',
    ].filter(Boolean);
    const op = o.riempi && o.bordo ? 'B' : o.riempi ? 'f' : 'S';
    this.comandi.push(
      `q ${o.riempi ? colore(o.riempi, 'rg') + ' ' : ''}${o.bordo ? colore(o.bordo, 'RG') + ` ${n((o.spessore ?? 0.3) * PT)} w ` : ''}${p.join(' ')} ${op} Q`,
    );
  }

  linea(x1: number, y1: number, x2: number, y2: number, c: Colore, spessore: number): void {
    this.comandi.push(
      `q ${colore(c, 'RG')} ${num(spessore * PT)} w ${num(x1 * PT)} ${num(ALTEZZA_PT - y1 * PT)} m ` +
        `${num(x2 * PT)} ${num(ALTEZZA_PT - y2 * PT)} l S Q`,
    );
  }

  /** Immagine con angolo in alto a sinistra in (x, y). */
  immagine(nome: NomeImmagine, x: number, y: number, l: number, a: number): void {
    this.immagini.add(nome);
    this.comandi.push(
      `q ${num(l * PT)} 0 0 ${num(a * PT)} ${num(x * PT)} ${num(ALTEZZA_PT - (y + a) * PT)} cm /${nome === 'firma' ? 'Im2' : 'Im1'} Do Q`,
    );
  }
}

const testoInByte = (s: string): Uint8Array => {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
};

/** Documento PDF: pagine A4, caratteri sempre incorporati, immagini aggiunte solo se usate. */
export class Documento {
  readonly pagine: Pagina[] = [];
  firma: Uint8Array | null = null;

  constructor(
    private readonly titolo: string,
    /** AAAA-MM-GG: data di creazione scritta nel file, la stessa a ogni nuovo download */
    private readonly data: string,
  ) {}

  pagina(): Pagina {
    const p = new Pagina();
    this.pagine.push(p);
    return p;
  }

  /** Byte del file PDF. */
  bytes(): Uint8Array {
    const parti: Uint8Array[] = [];
    let lunghezza = 0;
    const offset: number[] = [];
    const scrivi = (x: string | Uint8Array) => {
      const b = typeof x === 'string' ? testoInByte(x) : x;
      parti.push(b);
      lunghezza += b.length;
    };
    let prossimo = 1;
    const riserva = () => prossimo++;
    const oggetto = (id: number, corpo: string, flusso?: Uint8Array) => {
      offset[id] = lunghezza;
      scrivi(`${id} 0 obj\n${corpo}\n`);
      if (flusso) {
        scrivi('stream\n');
        scrivi(flusso);
        scrivi('\nendstream\n');
      }
      scrivi('endobj\n');
    };

    scrivi('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    const catalogo = riserva();
    const pagine = riserva();
    const info = riserva();

    // caratteri: dizionario, descrittore e file compresso
    const fonts: string[] = [];
    ORDINE.forEach((chiave, i) => {
      const c = CARATTERI[chiave];
      const font = riserva();
      const descr = riserva();
      const file = riserva();
      const nome = `TQTRK${String.fromCharCode(65 + i)}+${c.nome}`;
      const dati = decodifica(chiave, c.compresso);
      oggetto(
        font,
        `<< /Type /Font /Subtype /TrueType /BaseFont /${nome} /FirstChar 32 /LastChar 255 ` +
          `/Widths [${c.larghezze.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${descr} 0 R >>`,
      );
      oggetto(
        descr,
        `<< /Type /FontDescriptor /FontName /${nome} /Flags 32 /FontBBox [${c.riquadro.join(' ')}] /ItalicAngle 0 ` +
          `/Ascent ${c.ascendente} /Descent ${c.discendente} /CapHeight ${c.maiuscole} /StemV 80 /FontFile2 ${file} 0 R >>`,
      );
      oggetto(file, `<< /Length ${dati.length} /Length1 ${c.lunghezza} /Filter /FlateDecode >>`, dati);
      fonts.push(`/${NOME_RISORSA[chiave]} ${font} 0 R`);
    });

    // immagini
    const xobject: string[] = [];
    const usate = new Set(this.pagine.flatMap((p) => [...p.immagini]));
    const aggiungiImmagine = (risorsa: string, b: Uint8Array) => {
      const j = infoJpeg(b);
      if (!j) return;
      const id = riserva();
      oggetto(
        id,
        `<< /Type /XObject /Subtype /Image /Width ${j.larghezza} /Height ${j.altezza} ` +
          `/ColorSpace /${j.componenti === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.length} >>`,
        b,
      );
      xobject.push(`/${risorsa} ${id} 0 R`);
    };
    if (usate.has('fascia')) aggiungiImmagine('Im1', decodifica('fascia', IMMAGINI.fascia.file));
    if (usate.has('firma') && this.firma) aggiungiImmagine('Im2', this.firma);

    const velo = this.pagine.some((p) => p.velo)
      ? ' /ExtGState << /GS1 << /Type /ExtGState /ca 0.16 /CA 0.16 >> >>'
      : '';
    const risorse = `<< /Font << ${fonts.join(' ')} >>${xobject.length ? ` /XObject << ${xobject.join(' ')} >>` : ''}${velo} >>`;

    const figli: number[] = [];
    for (const p of this.pagine) {
      const id = riserva();
      const contenuto = riserva();
      // un'immagine mancante (firma non trovata) non deve rompere il file: si toglie il suo comando
      const comandi = p.comandi.filter((c) => !c.includes('/Im2 Do') || xobject.some((x) => x.startsWith('/Im2')));
      const flusso = testoInByte(comandi.join('\n'));
      oggetto(
        id,
        `<< /Type /Page /Parent ${pagine} 0 R /MediaBox [0 0 ${num(A4.larghezza * PT)} ${num(ALTEZZA_PT)}] ` +
          `/Resources ${risorse} /Contents ${contenuto} 0 R >>`,
      );
      oggetto(contenuto, `<< /Length ${flusso.length} >>`, flusso);
      figli.push(id);
    }
    oggetto(pagine, `<< /Type /Pages /Kids [${figli.map((f) => `${f} 0 R`).join(' ')}] /Count ${figli.length} >>`);
    oggetto(catalogo, `<< /Type /Catalog /Pages ${pagine} 0 R >>`);
    const d = `D:${this.data.replace(/-/g, '')}120000+01'00'`;
    oggetto(
      info,
      `<< /Title ${testoInfo(this.titolo)} /Producer ${testoInfo('3/5 Trekking Team')} /CreationDate (${d}) /ModDate (${d}) >>`,
    );

    const xref = lunghezza;
    let tabella = `xref\n0 ${prossimo}\n0000000000 65535 f \n`;
    for (let i = 1; i < prossimo; i++) tabella += `${String(offset[i] ?? 0).padStart(10, '0')} 00000 n \n`;
    scrivi(tabella);
    scrivi(`trailer\n<< /Size ${prossimo} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

    const tutto = new Uint8Array(lunghezza);
    let o = 0;
    for (const p of parti) {
      tutto.set(p, o);
      o += p.length;
    }
    return tutto;
  }
}
