// Ricevute di erogazione liberale e di quota emesse dal direttivo (change ricevute-direttivo, spec ricevute).
// Regole comuni a Worker e pannello: tipi, numero stampato, mezzi di pagamento, importi in cifre e in lettere, date.
// I testi fiscali stanno in ricevute-testi.ts.

import { codiceFiscaleNumericoValido, codiceFiscaleValido, normalizzaCodiceFiscale } from './codice-fiscale';
import { testo } from './testo';
import type { Tessera } from './tipi';

export type TipoRicevuta = 'donazione' | 'quota';
export type MezzoPagamento = 'bonifico' | 'carta' | 'assegno' | 'contanti';

export const TIPI_RICEVUTA_DOC: readonly TipoRicevuta[] = ['donazione', 'quota'];
export const MEZZI: readonly MezzoPagamento[] = ['bonifico', 'carta', 'assegno', 'contanti'];

/** Lettera della serie: D le erogazioni liberali, A le quote (come nelle vecchie ricevute). */
export const SERIE: Record<TipoRicevuta, 'D' | 'A'> = { donazione: 'D', quota: 'A' };

export const NOME_TIPO: Record<TipoRicevuta, string> = { donazione: 'Erogazione liberale', quota: 'Quota associativa' };

/** Nome del mezzo come si legge nel riquadro della ricevuta. */
export const NOME_MEZZO: Record<MezzoPagamento, string> = {
  bonifico: 'Bonifico bancario',
  carta: 'Carta di pagamento',
  assegno: 'Assegno',
  contanti: 'Contanti',
};

/** Mezzo dentro una frase: "ricevuto tramite bonifico bancario", "in contanti". */
export const MEZZO_IN_FRASE: Record<MezzoPagamento, string> = {
  bonifico: 'tramite bonifico bancario',
  carta: 'con carta di pagamento',
  assegno: 'con assegno',
  contanti: 'in contanti',
};

/** Solo i pagamenti tracciabili danno diritto alle agevolazioni dell'art. 83 D.Lgs. 117/2017. */
export const tracciabile = (m: MezzoPagamento): boolean => m !== 'contanti';

export const eTipoRicevuta = (v: unknown): v is TipoRicevuta => v === 'donazione' || v === 'quota';
export const eMezzo = (v: unknown): v is MezzoPagamento => MEZZI.includes(v as MezzoPagamento);

/** Limiti degli input, uguali nel modulo e nel Worker. */
export const LIMITI_RICEVUTA = {
  nome: 60,
  cognome: 60,
  indirizzo: 150,
  tessera: 20,
  motivo: 200,
  presidente: 80,
  altriSoci: 9,
  /** importo in centesimi */
  minimo: 1,
  massimo: 10_000_000,
  /** dimensione massima dell'immagine della firma */
  firma: 1024 * 1024,
} as const;

/** Dati dell'ente stampati su ogni ricevuta. */
export const ENTE = {
  nome: 'Tre Quinti Trekking APS',
  qualifica: 'Associazione di promozione sociale · Ente del Terzo settore',
  sede: 'Viale Castruccio Castracani 341, 55100 Lucca',
  luogo: 'Lucca',
  codiceFiscale: '92073950468',
  runts: 'Iscritta al RUNTS, sezione APS, repertorio n. 131120',
  sito: 'trequintitrekking.it',
} as const;

/** Un socio in più su una quota pagata per più persone. */
export interface AltroSocio {
  nome: string;
  tessera: string;
}

/** Tutto quello che serve per stampare una ricevuta: viene dalla riga salvata o dal modulo (anteprima). */
export interface DatiRicevuta {
  tipo: TipoRicevuta;
  /** null nell'anteprima: il numero si assegna solo all'emissione */
  numero: number | null;
  /** AAAA-MM-GG, data di emissione (Roma) */
  emessa: string;
  /** AAAA-MM-GG */
  versamento: string;
  importo_cent: number;
  mezzo: MezzoPagamento;
  nome: string;
  cognome: string;
  codice_fiscale: string | null;
  indirizzo: string | null;
  numero_tessera: string | null;
  tessera: Tessera | null;
  anno_sociale: string | null;
  altri_soci: AltroSocio[];
  /** AAAA-MM-GG, data della delibera delle quote stampata sulla ricevuta di quota */
  delibera: string | null;
  presidente: string;
  annullata: boolean;
}

/** Ricevuta come la mostra l'elenco del pannello: niente codice fiscale né indirizzo. */
export interface RicevutaElenco {
  id: number;
  tipo: TipoRicevuta;
  numero: string;
  nome: string;
  cognome: string;
  importo_cent: number;
  emessa: string;
  mezzo: MezzoPagamento;
  emessa_da_nome: string | null;
  annullata: string | null;
  annullata_da_nome: string | null;
  motivo: string | null;
}

/** Numero stampato: "01/27-D". */
export function numeroRicevuta(numero: number, anno: number, tipo: TipoRicevuta): string {
  return `${String(numero).padStart(2, '0')}/${String(anno % 100).padStart(2, '0')}-${SERIE[tipo]}`;
}

/** Nome del file da scaricare: "Ricevuta 01-27-D.pdf" (niente barre nei nomi dei file). */
export const nomeFileRicevuta = (numero: string): string => `Ricevuta ${numero.replace(/\//g, '-')}.pdf`;

/** Importo con il separatore delle migliaia: "€ 1.250,00". */
export function euro(cent: number): string {
  const intero = Math.floor(cent / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `€ ${intero},${String(cent % 100).padStart(2, '0')}`;
}

/** Importo scritto nel modulo ("50", "50,5", "1.250,00", "12.5") in centesimi, oppure null. */
export function centesimi(v: string): number | null {
  let s = v.replace(/[€\s]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [intero = '0', dec = ''] = s.split('.');
  return Number(intero) * 100 + Number(dec.padEnd(2, '0'));
}

const UNITA = [
  'zero',
  'uno',
  'due',
  'tre',
  'quattro',
  'cinque',
  'sei',
  'sette',
  'otto',
  'nove',
  'dieci',
  'undici',
  'dodici',
  'tredici',
  'quattordici',
  'quindici',
  'sedici',
  'diciassette',
  'diciotto',
  'diciannove',
];
const DECINE = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];

/** Da 1 a 999 in lettere. */
function centinaia(n: number): string {
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let s = c === 0 ? '' : c === 1 ? 'cento' : UNITA[c] + 'cento';
  if (resto === 0) return s;
  let r: string;
  if (resto < 20) r = UNITA[resto] ?? '';
  else {
    const d = DECINE[Math.floor(resto / 10)] ?? '';
    const u = resto % 10;
    // venti + uno = ventuno, venti + otto = ventotto
    r = u === 0 ? d : (u === 1 || u === 8 ? d.slice(0, -1) : d) + UNITA[u];
  }
  // cento + ottanta = centottanta
  if (s && r.startsWith('ott') && resto >= 80 && resto < 90) s = s.slice(0, -1);
  return s + r;
}

/** Numero intero in lettere italiane, senza spazi: 2021 = "duemilaventuno". */
export function numeroInLettere(n: number): string {
  if (n === 0) return 'zero';
  const milioni = Math.floor(n / 1_000_000);
  const migliaia = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  let s = '';
  if (milioni) s += milioni === 1 ? 'unmilione' : centinaia(milioni) + 'milioni';
  if (migliaia) s += migliaia === 1 ? 'mille' : centinaia(migliaia).replace(/uno$/, 'un') + 'mila';
  if (resto) s += centinaia(resto);
  // "tre" in fondo a un numero composto si accenta: ventitré, centotré, milletré
  return s !== 'tre' && s.endsWith('tre') ? s.slice(0, -3) + 'tré' : s;
}

/** Importo in lettere come nelle ricevute: 5050 = "cinquanta/50 euro". */
export function importoInLettere(cent: number): string {
  return `${numeroInLettere(Math.floor(cent / 100))}/${String(cent % 100).padStart(2, '0')} euro`;
}

const MESI = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];

/** "2027-01-15" diventa "15/01/2027". */
export const dataBreve = (d: string): string => d.split('-').reverse().join('/');

/** "2027-01-22" diventa "22 gennaio 2027". */
export function dataLunga(d: string): string {
  const [a, m, g] = d.split('-').map(Number) as [number, number, number];
  return `${g} ${MESI[m - 1] ?? ''} ${a}`;
}

/** Data valida AAAA-MM-GG. */
export function dataValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T12:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '2000-01-01';
}

/** Oggi a Roma, AAAA-MM-GG. */
export const oggiRoma = (adesso = new Date()): string =>
  adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

/** Anno sociale proposto per un pagamento: la tessera vale dodici mesi, quindi "2026/27" per tutto il 2026. */
export function annoSociale(data: string): string {
  const a = Number(data.slice(0, 4));
  return `${a}/${String((a + 1) % 100).padStart(2, '0')}`;
}

/** Anno sociale scritto a mano: "2026/27" o "2026". */
export const annoSocialeValido = (s: string): boolean => /^\d{4}(\/\d{2})?$/.test(s);

type Esito<T> = { ok: T } | { errore: string; campo?: string };

export interface DatiModulo {
  tipo: TipoRicevuta;
  utente_id: number | null;
  nome: string;
  cognome: string;
  codice_fiscale: string | null;
  indirizzo: string | null;
  numero_tessera: string | null;
  tessera: Tessera | null;
  anno_sociale: string | null;
  altri_soci: AltroSocio[];
  versamento: string;
  importo_cent: number;
  mezzo: MezzoPagamento;
}

/** Controlli del modulo (spec ricevute "Codice fiscale controllato" e limiti di design.md). */
export function controllaModulo(b: Record<string, unknown>, oggi: string): Esito<DatiModulo> {
  if (!eTipoRicevuta(b.tipo)) return { errore: 'Scegli il tipo di ricevuta.', campo: 'tipo' };
  if (!eMezzo(b.mezzo)) return { errore: 'Scegli come è stato pagato.', campo: 'mezzo' };
  const tipo = b.tipo;
  const mezzo = b.mezzo;
  const nome = testo(b.nome, LIMITI_RICEVUTA.nome);
  const cognome = testo(b.cognome, LIMITI_RICEVUTA.cognome);
  const cf = normalizzaCodiceFiscale(testo(b.codice_fiscale, 20));
  const numerico = /^\d{11}$/.test(cf);
  if (!nome) return { errore: 'Scrivi il nome.', campo: 'nome' };
  if (!cognome && !numerico) return { errore: 'Scrivi il cognome.', campo: 'cognome' };
  if (cf && !(numerico ? codiceFiscaleNumericoValido(cf) : codiceFiscaleValido(cf)))
    return { errore: 'Il codice fiscale non è valido', campo: 'codice_fiscale' };
  if (!cf && tipo === 'donazione' && tracciabile(mezzo))
    return {
      errore: 'Per una donazione con bonifico, carta o assegno serve il codice fiscale di chi dona.',
      campo: 'codice_fiscale',
    };
  const importo = typeof b.importo_cent === 'number' ? b.importo_cent : NaN;
  if (!Number.isInteger(importo) || importo < LIMITI_RICEVUTA.minimo || importo > LIMITI_RICEVUTA.massimo)
    return { errore: 'L’importo deve essere tra 0,01 e 100.000 €.', campo: 'importo' };
  const versamento = testo(b.versamento, 10);
  if (!dataValida(versamento)) return { errore: 'Scrivi la data del pagamento.', campo: 'versamento' };
  if (versamento > oggi) return { errore: 'La data del pagamento non può essere nel futuro.', campo: 'versamento' };
  let tessera: Tessera | null = null;
  let annoSociale: string | null = null;
  let altri: AltroSocio[] = [];
  if (tipo === 'quota') {
    if (b.tessera !== 'partecipante' && b.tessera !== 'sostenitore')
      return { errore: 'Scegli il tipo di tessera.', campo: 'tessera' };
    tessera = b.tessera;
    annoSociale = testo(b.anno_sociale, 7);
    if (!annoSocialeValido(annoSociale))
      return { errore: 'Scrivi l’anno sociale, per esempio 2026/27.', campo: 'anno_sociale' };
    const lista = Array.isArray(b.altri_soci) ? (b.altri_soci as unknown[]) : [];
    if (lista.length > LIMITI_RICEVUTA.altriSoci)
      return { errore: 'Al massimo dieci soci per ricevuta.', campo: 'altri_soci' };
    altri = lista
      .map((x) => {
        const o = (x ?? {}) as Record<string, unknown>;
        return { nome: testo(o.nome, 120), tessera: testo(o.tessera, LIMITI_RICEVUTA.tessera) };
      })
      .filter((x) => x.nome);
  }
  const utente = Number(b.utente_id);
  return {
    ok: {
      tipo,
      utente_id: Number.isInteger(utente) && utente > 0 ? utente : null,
      nome,
      cognome,
      codice_fiscale: cf || null,
      indirizzo: testo(b.indirizzo, LIMITI_RICEVUTA.indirizzo) || null,
      numero_tessera: testo(b.numero_tessera, LIMITI_RICEVUTA.tessera) || null,
      tessera,
      anno_sociale: annoSociale,
      altri_soci: altri,
      versamento,
      importo_cent: importo,
      mezzo,
    },
  };
}
