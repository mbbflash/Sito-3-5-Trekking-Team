// Impaginazione delle ricevute (change ricevute-direttivo, spec ricevute "Aspetto del PDF"): la stessa delle anteprime
// scelte con Matteo. In alto la fascia con la foto del crinale e il logo bianco, sotto, su fondo bianco, titolo in
// bordeaux con numero e data scuri: tutto il testo sta su fondo chiaro e resta leggibile in una stampa in bianco e nero.

import { ENTE, nomeFileRicevuta, type DatiRicevuta } from '../../shared/ricevute-doc';
import { modelloRicevuta, type ModelloRicevuta, type Paragrafo } from '../../shared/ricevute-testi';
import { A4, Documento, misura, type Carattere, type Colore, type Pagina } from './pdf';

const BORDEAUX: Colore = [0x73, 0x0b, 0x2d];
const TESTO: Colore = [0x33, 0x29, 0x2c];
const GRIGIO: Colore = [0x6b, 0x5f, 0x63];
const BORDO: Colore = [0xe3, 0xdc, 0xdc];
const ROSA: Colore = [0xf6, 0xe7, 0xec];
const FISCO: Colore = [0xef, 0xeb, 0xe9];
const LINEA: Colore = [0x9c, 0x8a, 0x90];

const MARGINE = 18;
const LARGHEZZA = A4.larghezza - 2 * MARGINE;
const MM = 25.4 / 72;

/** Stile di un'etichetta: maiuscolo, spaziato, bordeaux. */
const ETICHETTA = { carattere: 'titoli' as Carattere, dimensione: 8, colore: BORDEAUX, spazio: 0.48 };

interface Pezzo {
  t: string;
  carattere: Carattere;
}
type Riga = Pezzo[];

/** Va a capo per stare in `larghezza` mm, rispettando il grassetto dei pezzi. */
function righe(par: Paragrafo, larghezza: number, dimensione: number, normale: Carattere, forte: Carattere): Riga[] {
  const parole: Pezzo[] = [];
  for (const s of par) {
    const carattere = s.b ? forte : normale;
    // ogni parola tiene lo spazio che la precede, così i pezzi si attaccano come nel testo
    for (const m of s.t.matchAll(/\s*\S+/g)) parole.push({ t: m[0], carattere });
    if (/\s$/.test(s.t)) parole.push({ t: ' ', carattere });
  }
  const risultato: Riga[] = [];
  let riga: Riga = [];
  let occupato = 0;
  for (const p of parole) {
    const w = misura(p.t, p.carattere, dimensione);
    if (riga.length && occupato + w > larghezza && p.t.trim()) {
      risultato.push(riga);
      const pulita = { t: p.t.trimStart(), carattere: p.carattere };
      riga = [pulita];
      occupato = misura(pulita.t, p.carattere, dimensione);
    } else {
      riga.push(p);
      occupato += w;
    }
  }
  if (riga.length) risultato.push(riga);
  return risultato;
}

const larghezzaRiga = (r: Riga, dimensione: number) => r.reduce((s, p) => s + misura(p.t, p.carattere, dimensione), 0);

interface StileBlocco {
  dimensione: number;
  colore: Colore;
  normale?: Carattere;
  forte?: Carattere;
  /** interlinea come multiplo della dimensione */
  interlinea?: number;
  allinea?: 'sinistra' | 'centro';
}

/** Scrive un paragrafo dall'alto `y` e restituisce la y sotto l'ultima riga. */
function paragrafo(
  pg: Pagina | null,
  par: Paragrafo,
  x: number,
  y: number,
  larghezza: number,
  st: StileBlocco,
): number {
  const normale = st.normale ?? 'testo';
  const forte = st.forte ?? 'testoForte';
  const alto = st.dimensione * (st.interlinea ?? 1.45) * MM;
  let cy = y;
  for (const r of righe(par, larghezza, st.dimensione, normale, forte)) {
    const base = cy + alto / 2 + st.dimensione * MM * 0.35;
    let cx = st.allinea === 'centro' ? x + (larghezza - larghezzaRiga(r, st.dimensione)) / 2 : x;
    // pezzi vicini con lo stesso carattere in un solo comando: file più piccolo e testo che si copia meglio
    const uniti: Riga = [];
    for (const p of r) {
      const ultimo = uniti[uniti.length - 1];
      if (ultimo?.carattere === p.carattere) ultimo.t += p.t;
      else uniti.push({ ...p });
    }
    for (const p of uniti) {
      pg?.testo(cx, base, p.t, { carattere: p.carattere, dimensione: st.dimensione, colore: st.colore });
      cx += misura(p.t, p.carattere, st.dimensione);
    }
    cy += alto;
  }
  return cy;
}

const semplice = (t: string, b = false): Paragrafo => [{ t, b }];

function etichetta(pg: Pagina | null, t: string, x: number, y: number): number {
  const alto = 8 * 1.45 * MM;
  pg?.testo(x, y + alto / 2 + 8 * MM * 0.35, t.toUpperCase(), ETICHETTA);
  return y + alto;
}

/** Colonna "Ente" o "Donatore"/"Socio": restituisce la y finale. */
function colonna(
  pg: Pagina | null,
  titolo: string,
  nome: string,
  righe: { t: string; piccolo?: boolean }[],
  x: number,
  y: number,
  l: number,
): number {
  let cy = etichetta(pg, titolo, x, y);
  cy = paragrafo(pg, semplice(nome, true), x, cy + 1, l, { dimensione: 11.5, colore: TESTO });
  for (const r of righe)
    cy = paragrafo(pg, semplice(r.t), x, cy, l, {
      dimensione: r.piccolo ? 9 : 10.5,
      colore: r.piccolo ? GRIGIO : TESTO,
    });
  return cy;
}

/** Riquadro con importo, data e mezzo: restituisce la y finale. */
function riquadro(pg: Pagina | null, m: ModelloRicevuta, y: number): number {
  const larghezze = [LARGHEZZA * (1.25 / 3.25), LARGHEZZA / 3.25, LARGHEZZA / 3.25];
  const contenuto = (p: Pagina | null): number => {
    let x = MARGINE;
    let fondo = 0;
    m.riquadro.forEach((c, i) => {
      const l = larghezze[i] ?? 0;
      let cy = etichetta(p, c.etichetta, x + 5, y + 4);
      cy =
        i === 0
          ? paragrafo(p, semplice(c.valore), x + 5, cy + 0.5, l - 10, {
              dimensione: 22,
              colore: BORDEAUX,
              normale: 'titoliForte',
              interlinea: 1.15,
            })
          : paragrafo(p, semplice(c.valore, true), x + 5, cy + 0.5, l - 10, { dimensione: 11, colore: TESTO });
      if (c.nota) cy = paragrafo(p, semplice(c.nota), x + 5, cy, l - 10, { dimensione: 9, colore: GRIGIO });
      fondo = Math.max(fondo, cy + 4);
      x += l;
    });
    return fondo;
  };
  const fondo = contenuto(null);
  const alto = fondo - y;
  if (pg) {
    const l0 = larghezze[0] ?? 0;
    pg.rett(MARGINE, y, l0, alto, { riempi: ROSA, raggio: [3, 0, 0, 3] });
    pg.rett(MARGINE, y, LARGHEZZA, alto, { bordo: BORDO, spessore: 0.4, raggio: 3 });
    pg.linea(MARGINE + l0, y, MARGINE + l0, y + alto, BORDO, 0.4);
    pg.linea(MARGINE + l0 + (larghezze[1] ?? 0), y, MARGINE + l0 + (larghezze[1] ?? 0), y + alto, BORDO, 0.4);
    contenuto(pg);
  }
  return fondo;
}

/** Riquadro grigio con le note fiscali: restituisce la y finale. */
function fisco(pg: Pagina | null, m: ModelloRicevuta, y: number): number {
  const scrivi = (p: Pagina | null): number => {
    let cy = y + 4;
    if (m.fisco.etichetta) cy = etichetta(p, m.fisco.etichetta, MARGINE + 5, cy);
    m.fisco.blocchi.forEach((b, i) => {
      if (i > 0 || m.fisco.etichetta) cy += b.punto ? 1 : 1.5;
      const st = { dimensione: 9, colore: TESTO };
      if (b.punto) {
        p?.testo(MARGINE + 6, cy + 9 * 1.45 * MM * 0.5 + 9 * MM * 0.35, '•', { carattere: 'testo', ...st });
        cy = paragrafo(p, b.testo, MARGINE + 9.5, cy, LARGHEZZA - 14.5, st);
      } else cy = paragrafo(p, b.testo, MARGINE + 5, cy, LARGHEZZA - 10, st);
    });
    return cy + 4;
  };
  const fondo = scrivi(null);
  if (pg) {
    pg.rett(MARGINE, y, LARGHEZZA, fondo - y, { riempi: FISCO, raggio: 3 });
    scrivi(pg);
  }
  return fondo;
}

/** Blocco della firma a destra: luogo e data, etichetta, firma sopra la riga, nome. */
function firma(
  pg: Pagina,
  m: ModelloRicevuta,
  y: number,
  conFirma: { larghezza: number; altezza: number } | null,
): number {
  const l = 70;
  const x = MARGINE + LARGHEZZA - l;
  let cy = paragrafo(pg, semplice(m.luogoData), x, y, l, { dimensione: 9, colore: GRIGIO, allinea: 'centro' });
  cy += 3;
  const w = misura(m.firma.etichetta.toUpperCase(), 'titoli', 8, 0.48);
  pg.testo(x + (l - w) / 2, cy + 8 * 1.45 * MM * 0.5 + 8 * MM * 0.35, m.firma.etichetta.toUpperCase(), ETICHETTA);
  cy += 8 * 1.45 * MM;
  const riga = cy + 19;
  if (conFirma) {
    // l'immagine ha il fondo bianco: va disegnata prima della riga, che le passa sopra
    let a = 16;
    let lf = (conFirma.larghezza / conFirma.altezza) * a;
    if (lf > l) {
      lf = l;
      a = (conFirma.altezza / conFirma.larghezza) * l;
    }
    pg.immagine('firma', x + (l - lf) / 2, riga + 1.5 - a, lf, a);
  }
  pg.linea(x, riga, x + l, riga, LINEA, 0.3);
  return paragrafo(pg, semplice(m.firma.nome), x, riga + 1.5, l, {
    dimensione: 10.5,
    colore: TESTO,
    allinea: 'centro',
  });
}

export interface FirmaPdf {
  bytes: Uint8Array;
  larghezza: number;
  altezza: number;
}

/** PDF di una ricevuta. `firma` è l'immagine JPEG del presidente salvata con la ricevuta, se c'è. */
export function pdfRicevuta(d: DatiRicevuta, firmaImg: FirmaPdf | null, anteprima = false): Uint8Array {
  const m = modelloRicevuta(d, anteprima);
  const numero = m.intestazione.split(' · ')[0]?.replace('N. ', '') ?? '';
  const doc = new Documento(nomeFileRicevuta(numero).replace(/\.pdf$/, ''), d.emessa);
  doc.firma = firmaImg?.bytes ?? null;
  const pg = doc.pagina();

  // fascia: foto con il logo (40 mm) e riga bordeaux (2 mm)
  pg.immagine('fascia', 0, 0, A4.larghezza, 40);
  pg.rett(0, 40, A4.larghezza, 2, { riempi: BORDEAUX });

  // titolo su bianco, numero e data a destra (o sotto se non stanno sulla stessa riga)
  const dimTitolo = 21;
  const wTitolo = misura(m.titolo, 'titoliForte', dimTitolo);
  const wNumero = misura(m.intestazione, 'titoli', 11.5);
  const baseTitolo = 49 + dimTitolo * MM * 0.8;
  pg.testo(MARGINE, baseTitolo, m.titolo, { carattere: 'titoliForte', dimensione: dimTitolo, colore: BORDEAUX });
  let y: number;
  if (wTitolo + 8 + wNumero <= LARGHEZZA) {
    pg.testo(MARGINE + LARGHEZZA - wNumero, baseTitolo, m.intestazione, {
      carattere: 'titoli',
      dimensione: 11.5,
      colore: TESTO,
    });
    y = baseTitolo + 3 + 7;
  } else {
    pg.testo(MARGINE, baseTitolo + 7, m.intestazione, { carattere: 'titoli', dimensione: 11.5, colore: TESTO });
    y = baseTitolo + 7 + 2 + 6;
  }

  // ente e persona
  const lc = (LARGHEZZA - 10) / 2;
  const fineEnte = colonna(
    pg,
    'Ente',
    ENTE.nome,
    [{ t: ENTE.qualifica, piccolo: true }, { t: ENTE.sede }, { t: `C.F. ${ENTE.codiceFiscale}` }, { t: ENTE.runts }],
    MARGINE,
    y,
    lc,
  );
  const finePersona = colonna(
    pg,
    m.chi,
    m.persona[0] ?? '',
    m.persona.slice(1).map((t) => ({ t })),
    MARGINE + lc + 10,
    y,
    lc,
  );
  y = Math.max(fineEnte, finePersona) + 6;

  y = riquadro(pg, m, y) + 6;

  m.paragrafi.forEach((p, i) => {
    y = paragrafo(pg, p, MARGINE, y + (i ? 2.5 : 0), LARGHEZZA, { dimensione: 10.5, colore: TESTO });
  });
  y += 6;

  y = fisco(pg, m, y) + 6;

  firma(pg, m, y, firmaImg);

  // piè di pagina
  const piede = A4.altezza - 10;
  pg.linea(MARGINE, piede - 6, MARGINE + LARGHEZZA, piede - 6, BORDO, 0.3);
  pg.testo(MARGINE, piede - 2, m.piede[0], { carattere: 'testo', dimensione: 7.5, colore: GRIGIO });
  const ws = misura(m.piede[1], 'testo', 7.5);
  pg.testo(MARGINE + LARGHEZZA - ws, piede - 2, m.piede[1], { carattere: 'testo', dimensione: 7.5, colore: GRIGIO });

  // timbro di traverso: ANTEPRIMA o ANNULLATA
  if (m.timbro) {
    const dim = 84;
    const w = misura(m.timbro, 'titoliForte', dim, 4);
    const r = (30 * Math.PI) / 180;
    const cx = A4.larghezza / 2;
    const cy = A4.altezza / 2 + 10;
    pg.testo(cx - (Math.cos(r) * w) / 2, cy + (Math.sin(r) * w) / 2, m.timbro, {
      carattere: 'titoliForte',
      dimensione: dim,
      colore: m.timbro === 'ANNULLATA' ? BORDEAUX : GRIGIO,
      spazio: 4,
      rotazione: 30,
      velato: true,
    });
  }
  return doc.bytes();
}
