import { fotoDelSito, testo, urlSicuro } from './testo';
import { fileTraccia, pulisciProfilo } from './traccia';

// Modello a blocchi delle pagine delle uscite (spec pagine-uscite) e delle pagine del sito (spec pagine-sito,
// change pagine-modificabili). Un solo tipo Blocco: le pagine del sito ammettono in più i blocchi di TIPI_SITO.

/** Blocchi ammessi nelle pagine delle uscite. */
export const TIPI_BLOCCO = [
  'titolo',
  'testo',
  'foto',
  'galleria',
  'pulsante',
  'separatore',
  'dati',
  'riquadro',
  'grafica',
  'affiancati',
  'punti',
  'traccia',
] as const;
/** Blocchi ammessi solo nelle pagine del sito. */
export const TIPI_SITO_SOLO = [
  'intestazione',
  'fascia',
  'persone',
  'domande',
  'convenzioni',
  'contatti',
  'invito',
  'automatico',
  'adesione',
  'donazione',
] as const;
export const TIPI_SITO = [...TIPI_BLOCCO.filter((t) => t !== 'dati' && t !== 'traccia'), ...TIPI_SITO_SOLO] as const;

export const ICONE_OK = [
  '',
  'scarpone',
  'zaino',
  'acqua',
  'attenzione',
  'orologio',
  'sole',
  'pioggia',
  'neve',
  'montagna',
  'info',
  'cibo',
  'bussola',
  'sentiero',
  'auto',
  'luogo',
  'calendario',
  'foto',
  'persone',
  'idea',
  'cuore',
  'stella',
] as const;
/** Icone in più per i canali dei contatti. */
export const ICONE_SITO = [...ICONE_OK, 'megafono', 'chat', 'posta', 'telefono', 'documento', 'persona'] as const;
export const STILI_OK = ['info', 'attenzione', 'consiglio'] as const;
export const GRAFICHE_OK = ['montagne', 'sentiero', 'bosco', 'segnavia'] as const;
export const AUTOMATICI_OK = ['prossima', 'successive', 'ultima', 'numeri'] as const;

type Allinea = '' | 'centro' | 'destra';
export type Link = { testo: string; url: string };
export type Punto = { icona: string; titolo: string; testo: string };
export type Persona = { nome: string; ruolo: string; foto: string };
export type Domanda = { d: string; r: string };
export type SchedaConvenzione = {
  nome: string;
  tipo: string;
  offerta: string;
  come: string;
  indirizzo: string;
  tel: string;
  link: Link[];
};
export type Canale = { icona: string; titolo: string; testo: string; url: string };
export type Riquadro = { titolo: string; testo: string };

export type Blocco = (
  | { tipo: 'titolo'; testo: string; icona: string; allinea: Allinea }
  | { tipo: 'riquadro'; testo: string; icona: string; stile: string }
  | { tipo: 'grafica'; nome: string }
  | { tipo: 'testo'; testo: string; allinea: Allinea; dim: '' | 'grande' | 'piccolo' }
  | { tipo: 'foto'; url: string; didascalia: string }
  | { tipo: 'galleria'; foto: { url: string; didascalia: string }[] }
  | { tipo: 'pulsante'; testo: string; url: string }
  | { tipo: 'dati'; durata: string; quota_max: string; quota_min: string }
  | { tipo: 'separatore' }
  | { tipo: 'affiancati'; titolo: string; testo: string; foto: string; didascalia: string; lato: '' | 'destra' }
  | { tipo: 'punti'; punti: Punto[] }
  | {
      // traccia GPX caricata dal direttivo, con i numeri e il profilo calcolati al caricamento (change traccia-gpx)
      tipo: 'traccia';
      file: string;
      nome_file: string;
      km: number | null;
      salita: number | null;
      discesa: number | null;
      quota_max: number | null;
      quota_min: number | null;
      profilo: [number, number][];
    }
  | {
      tipo: 'intestazione';
      titolo: string;
      testo: string;
      foto: string;
      fuoco: string;
      pulsanti: Link[];
      grande: boolean;
      cartello: boolean;
    }
  | { tipo: 'fascia'; foto: string; fuoco: string; testo: string }
  | { tipo: 'persone'; titolo: string; persone: Persona[]; nota: string }
  | { tipo: 'domande'; domande: Domanda[] }
  | { tipo: 'convenzioni'; schede: SchedaConvenzione[] }
  | { tipo: 'contatti'; email: string; telefono: string; pec: string; nota: string; canali: Canale[] }
  | { tipo: 'invito'; titolo: string; testo: string; pulsante: string; url: string }
  | { tipo: 'automatico'; cosa: (typeof AUTOMATICI_OK)[number]; titolo: string }
  | { tipo: 'adesione'; riquadri: Riquadro[] }
  // intestatario e IBAN vengono dal codice, non dall'editor (change sostienici-donazioni)
  | { tipo: 'donazione'; causale: string; nota: string }
) & { nome?: string };

export type TipoBlocco = Blocco['tipo'];
type Grezzo = Record<string, unknown>;

/** Link dei blocchi del sito: https, email, telefono, percorsi del sito o ancore della pagina. */
export const linkSicuro = (u: unknown): u is string =>
  typeof u === 'string' &&
  u.length < 600 &&
  (urlSicuro(u) ||
    /^mailto:[^\s"'<>:]+@[^\s"'<>]+$/.test(u) ||
    /^tel:\+?[0-9]{3,20}$/.test(u) ||
    /^\/(?!\/)[a-z0-9\-/]*(\?[a-z0-9=&-]*)?(#[a-z0-9-]+)?$/i.test(u) ||
    /^#[a-z0-9-]+$/i.test(u));

/** Foto delle pagine del sito: caricate dal direttivo (/foto/) o già nel sito (/img/). */
export const fotoPagina = (u: unknown): u is string =>
  fotoDelSito(u) || (typeof u === 'string' && /^\/img\/([a-z0-9-]+\/)?[a-z0-9-]+\.(jpg|png|webp)$/.test(u));

/** Punto di fuoco di una foto ritagliata, come "72% 40%". */
const fuoco = (v: unknown): string =>
  typeof v === 'string' && /^(100|[1-9]?[0-9])% (100|[1-9]?[0-9])%$/.test(v) ? v : '';

const tra = <T extends string>(v: unknown, ammessi: readonly T[], altrimenti: T): T =>
  (ammessi as readonly unknown[]).includes(v) ? (v as T) : altrimenti;
const allinea = (v: unknown): Allinea => tra(v, ['centro', 'destra'] as const, '');
const lista = (v: unknown, max: number): Grezzo[] =>
  (Array.isArray(v) ? (v as unknown[]) : [])
    .filter((x): x is Grezzo => !!x && typeof x === 'object' && !Array.isArray(x))
    .slice(0, max);
const si = (v: unknown): boolean => v === true;
const numero = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v * 100) / 100 : null;
const link = (v: unknown, sito: boolean): string => ((sito ? linkSicuro(v) : urlSicuro(v)) ? (v as string) : '');
const links = (v: unknown, max: number, sito: boolean): Link[] =>
  lista(v, max).map((l) => ({ testo: testo(l.testo, 40), url: link(l.url, sito) }));

function pulisciUno(b: Grezzo, sito: boolean): Blocco {
  const foto = (v: unknown): string => ((sito ? fotoPagina(v) : fotoDelSito(v)) ? (v as string) : '');
  const icone = sito ? ICONE_SITO : ICONE_OK;
  switch (b.tipo) {
    case 'titolo':
      return {
        tipo: 'titolo',
        testo: testo(b.testo, 150),
        icona: tra(b.icona, ICONE_OK, ''),
        allinea: allinea(b.allinea),
      };
    case 'riquadro':
      return {
        tipo: 'riquadro',
        testo: testo(b.testo, 3000),
        icona: tra(b.icona, ICONE_OK, 'info'),
        stile: tra(b.stile, STILI_OK, 'info'),
      };
    case 'grafica':
      return { tipo: 'grafica', nome: tra(b.nome, GRAFICHE_OK, 'montagne') };
    case 'testo':
      return {
        tipo: 'testo',
        testo: testo(b.testo, 6000),
        allinea: allinea(b.allinea),
        dim: tra(b.dim, ['grande', 'piccolo'] as const, ''),
      };
    case 'foto':
      return { tipo: 'foto', url: foto(b.url), didascalia: testo(b.didascalia, 200) };
    case 'galleria':
      return {
        tipo: 'galleria',
        foto: lista(b.foto, 1000)
          .filter((f) => foto(f.url))
          .slice(0, 40)
          .map((f) => ({ url: f.url as string, didascalia: testo(f.didascalia, 200) })),
      };
    case 'pulsante':
      return { tipo: 'pulsante', testo: testo(b.testo, 60) || 'Apri', url: link(b.url, sito) };
    case 'traccia':
      return {
        tipo: 'traccia',
        file: fileTraccia(b.file) ? b.file : '',
        nome_file: testo(b.nome_file, 80),
        km: numero(b.km, 0, 2000),
        salita: numero(b.salita, 0, 50000),
        discesa: numero(b.discesa, 0, 50000),
        quota_max: numero(b.quota_max, -500, 9000),
        quota_min: numero(b.quota_min, -500, 9000),
        profilo: pulisciProfilo(b.profilo),
      };
    case 'dati':
      return {
        tipo: 'dati',
        durata: testo(b.durata, 30),
        quota_max: testo(b.quota_max, 20),
        quota_min: testo(b.quota_min, 20),
      };
    case 'affiancati':
      return {
        tipo: 'affiancati',
        titolo: testo(b.titolo, 150),
        testo: testo(b.testo, 3000),
        foto: foto(b.foto),
        didascalia: testo(b.didascalia, 200),
        lato: tra(b.lato, ['destra'] as const, ''),
      };
    case 'punti':
      return {
        tipo: 'punti',
        punti: lista(b.punti, 4).map((p) => ({
          icona: tra(p.icona, ICONE_OK, ''),
          titolo: testo(p.titolo, 80),
          testo: testo(p.testo, 600),
        })),
      };
    case 'intestazione':
      return {
        tipo: 'intestazione',
        titolo: testo(b.titolo, 120),
        testo: testo(b.testo, 400),
        foto: foto(b.foto),
        fuoco: fuoco(b.fuoco),
        pulsanti: links(b.pulsanti, 2, true),
        grande: si(b.grande),
        cartello: si(b.cartello),
      };
    case 'fascia':
      return { tipo: 'fascia', foto: foto(b.foto), fuoco: fuoco(b.fuoco), testo: testo(b.testo, 200) };
    case 'persone':
      return {
        tipo: 'persone',
        titolo: testo(b.titolo, 100),
        persone: lista(b.persone, 20).map((p) => ({
          nome: testo(p.nome, 80),
          ruolo: testo(p.ruolo, 120),
          foto: foto(p.foto),
        })),
        nota: testo(b.nota, 300),
      };
    case 'domande':
      return {
        tipo: 'domande',
        domande: lista(b.domande, 40).map((x) => ({ d: testo(x.d, 200), r: testo(x.r, 2000) })),
      };
    case 'convenzioni':
      return {
        tipo: 'convenzioni',
        schede: lista(b.schede, 30).map((s) => ({
          nome: testo(s.nome, 80),
          tipo: testo(s.tipo, 120),
          offerta: testo(s.offerta, 300),
          come: testo(s.come, 300),
          indirizzo: testo(s.indirizzo, 200),
          tel: testo(s.tel, 30).replace(/[^0-9+ ]/g, ''),
          link: links(s.link, 4, true),
        })),
      };
    case 'contatti':
      return {
        tipo: 'contatti',
        email: testo(b.email, 100).replace(/[^\w.@+-]/g, ''),
        telefono: testo(b.telefono, 30).replace(/[^0-9+ ]/g, ''),
        pec: testo(b.pec, 100).replace(/[^\w.@+-]/g, ''),
        nota: testo(b.nota, 300),
        canali: lista(b.canali, 8).map((x) => ({
          icona: tra(x.icona, icone, 'info'),
          titolo: testo(x.titolo, 60),
          testo: testo(x.testo, 150),
          url: link(x.url, true),
        })),
      };
    case 'invito':
      return {
        tipo: 'invito',
        titolo: testo(b.titolo, 100),
        testo: testo(b.testo, 300),
        pulsante: testo(b.pulsante, 40),
        url: link(b.url, true),
      };
    case 'automatico':
      return { tipo: 'automatico', cosa: tra(b.cosa, AUTOMATICI_OK, 'prossima'), titolo: testo(b.titolo, 100) };
    case 'adesione':
      return {
        tipo: 'adesione',
        riquadri: lista(b.riquadri, 3).map((r) => ({ titolo: testo(r.titolo, 80), testo: testo(r.testo, 1500) })),
      };
    case 'donazione':
      return { tipo: 'donazione', causale: testo(b.causale, 120), nota: testo(b.nota, 300) };
    default:
      return { tipo: 'separatore' };
  }
}

export const MASSIMO_BLOCCHI = 80;

/**
 * Tiene al massimo 80 blocchi dei tipi ammessi, con campi limitati e URL sicure. `sito` = pagina del sito
 * (blocchi in più, link a pagine del sito e foto di /img/), altrimenti pagina di un'uscita.
 */
export function pulisciBlocchi(arr: unknown, sito = false): Blocco[] {
  if (!Array.isArray(arr)) return [];
  const ammessi: readonly unknown[] = sito ? TIPI_SITO : TIPI_BLOCCO;
  return (arr as unknown[])
    .slice(0, MASSIMO_BLOCCHI)
    .filter((b): b is Grezzo => !!b && typeof b === 'object' && ammessi.includes((b as Grezzo).tipo))
    .map((b) => {
      const r = pulisciUno(b, sito);
      if (b.nome && b.tipo !== 'grafica') r.nome = testo(b.nome, 60);
      return r;
    });
}

/**
 * Regole della pagina intera (pagine del sito): al massimo un'intestazione, sempre in cima; il modulo di adesione
 * solo nella pagina Associazione, dove c'è sempre e una volta sola.
 */
export function pulisciPagina(slug: string, arr: unknown): Blocco[] {
  const tutti = pulisciBlocchi(arr, true);
  const testa = tutti.find((b) => b.tipo === 'intestazione');
  let resto = tutti.filter((b) => b.tipo !== 'intestazione');
  if (slug === 'associazione') {
    const modulo = resto.find((b) => b.tipo === 'adesione');
    resto = resto.filter((b) => b.tipo !== 'adesione' || b === modulo);
    if (!modulo) resto.unshift({ tipo: 'adesione', riquadri: [] });
  } else resto = resto.filter((b) => b.tipo !== 'adesione');
  return testa ? [testa, ...resto] : resto;
}
