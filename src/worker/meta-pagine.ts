// Titolo, descrizione, anteprima dei link e dati strutturati di ogni pagina del sito (change lancio-seo, spec
// sito-pubblico "Anteprima dei link e titolo di ogni pagina", "Dati strutturati" e "Pagine che non esistono").
// Il frontend è una pagina sola: senza questo, motori di ricerca, Telegram e WhatsApp vedrebbero per ogni indirizzo
// lo stesso index.html. Il Worker legge dal database solo quello che serve e riscrive l'intestazione con HTMLRewriter.

import type { Blocco } from '../shared/blocchi';
import { oraValida } from '../shared/orari-evento';
import { GUIDA, eStagioneGuida, slugGuida, versioneDellaGuida } from '../shared/guida';
import { TITOLI_BASE, eBase } from '../shared/pagine-predefinite';
import { oggiRoma } from '../shared/testo';
import type { RigaEvento } from '../shared/tipi';
import { NOME_SITO, TITOLO_HOME, dataLunga, titoloEvento, titoloPagina } from '../shared/titoli';
import { funzioneAccesa } from './funzioni';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { impostazioniGuida, pubblicataDi, type RigaPagina } from './rotte/pagine';
import { leggiBlocchi } from './rotte/pubbliche';

const DESCRIZIONE_SITO =
  'Tre Quinti Trekking APS: escursioni e trekking in compagnia. Calendario degli eventi, iscrizioni, archivio delle escursioni e area soci.';
const FOTO_SITO = '/img/home.jpg';

export interface MetaPagina {
  titolo: string;
  descrizione: string;
  /** percorso o indirizzo completo della foto per l'anteprima del link */
  foto: string;
  tipo: 'website' | 'article';
  stato: 200 | 404;
  noindex: boolean;
  /** dati strutturati schema.org, già pronti da mettere nella pagina */
  dati?: Record<string, unknown>;
}

/** Origine per gli indirizzi completi: il dominio principale per il sito vero, l'indirizzo della richiesta altrove. */
export function origineCanonica(indirizzo: string): string {
  const u = new URL(indirizzo);
  return u.hostname === 'trequintitrekking.it' || u.hostname.endsWith('.trequintitrekking.it')
    ? DOMINIO_PRINCIPALE
    : u.origin;
}

const conNome = titoloPagina;
/** Testo semplice e corto per le descrizioni: niente formattazione, al massimo `max` caratteri. */
export function riassunto(t: string | null | undefined, max = 160): string {
  const s = (t ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[*_#>`[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= max) return s;
  const taglio = s.slice(0, max - 1);
  const spazio = taglio.lastIndexOf(' ');
  return (spazio > max * 0.6 ? taglio.slice(0, spazio) : taglio) + '…';
}

/** Prima foto di una pagina a blocchi: intestazione, fascia, foto o galleria. */
export function primaFoto(blocchi: unknown[]): string | null {
  for (const b of blocchi as Partial<Record<string, unknown>>[]) {
    const f =
      typeof b.foto === 'string'
        ? b.foto
        : typeof b.url === 'string' && b.tipo === 'foto'
          ? b.url
          : Array.isArray(b.foto) && typeof (b.foto[0] as { url?: unknown })?.url === 'string'
            ? (b.foto[0] as { url: string }).url
            : '';
    if (f && /^\/(foto|img)\//.test(f)) return f;
  }
  return null;
}

/** Primo testo di una pagina a blocchi, per la descrizione. */
function primoTesto(blocchi: Blocco[]): string {
  for (const b of blocchi) {
    if (b.tipo === 'intestazione' && b.testo) return b.testo;
    if (b.tipo === 'testo' && b.testo) return b.testo;
  }
  return '';
}

/** Scarto di Europe/Rome in una data, per esempio "+01:00" d'inverno e "+02:00" d'estate. */
export function scartoRoma(data: string): string {
  try {
    const parte = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', timeZoneName: 'longOffset' })
      .formatToParts(new Date(`${data}T12:00:00Z`))
      .find((p) => p.type === 'timeZoneName')?.value;
    const m = /GMT([+-]\d{2}:\d{2})/.exec(parte ?? '');
    if (m?.[1]) return m[1];
  } catch {
    // sotto il fuso di riserva
  }
  return '+01:00';
}

const STATO_EVENTO: Record<string, string> = {
  annullata: 'https://schema.org/EventCancelled',
  rimandata: 'https://schema.org/EventPostponed',
};

type RigaPubblica = RigaEvento & { iscritti: number };

function datiEvento(e: RigaPubblica, origine: string, foto: string, descrizione: string): Record<string, unknown> {
  const ora = oraValida(e.ora);
  const inizio = ora ? `${e.data}T${ora}:00${scartoRoma(e.data)}` : e.data;
  const pieno = e.posti != null && e.iscritti >= e.posti;
  const indirizzo = `${origine}/eventi/${e.id}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.titolo,
    startDate: inizio,
    eventStatus: STATO_EVENTO[e.stato] ?? 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(e.ritrovo ? { location: { '@type': 'Place', name: e.ritrovo, address: e.ritrovo } } : {}),
    image: [new URL(foto, origine).href],
    description: descrizione,
    url: indirizzo,
    organizer: { '@type': 'Organization', name: 'Tre Quinti Trekking APS', url: origine },
    ...(e.prezzo != null
      ? {
          offers: {
            '@type': 'Offer',
            price: e.prezzo,
            priceCurrency: 'EUR',
            availability: pieno ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
            url: indirizzo,
          },
        }
      : {}),
  };
}

const datiAssociazione = (origine: string) => ({
  '@context': 'https://schema.org',
  '@type': 'SportsOrganization',
  name: 'Tre Quinti Trekking APS',
  alternateName: NOME_SITO,
  url: origine,
  logo: `${origine}/img/icona-512.png`,
  sport: 'Escursionismo',
  address: { '@type': 'PostalAddress', addressLocality: 'Lucca', addressRegion: 'LU', addressCountry: 'IT' },
});

const PAGINE_FISSE: Record<string, { titolo: string; descrizione: string }> = {
  privacy: { titolo: 'Informativa privacy', descrizione: 'Come Tre Quinti Trekking APS tratta i dati personali.' },
  statuto: { titolo: 'Statuto', descrizione: 'Lo statuto di Tre Quinti Trekking APS in sintesi.' },
};

/** Indirizzi dell'app che non vanno nei motori di ricerca. */
const PRIVATE = /^\/(area|primo-accesso)(\/|$)/;

/** Pagine senza testo per chi non esegue JavaScript: area soci e link personali delle email. */
export const senzaTesto = (indirizzo: string): boolean => {
  const percorso = new URL(indirizzo).pathname.replace(/\/+$/, '');
  return PRIVATE.test(percorso) || percorso === '/conferma-posto' || percorso === '/disdici';
};

function meta(p: Partial<MetaPagina> & { titolo: string }): MetaPagina {
  return { descrizione: DESCRIZIONE_SITO, foto: FOTO_SITO, tipo: 'website', stato: 200, noindex: false, ...p };
}

/** Intestazione della pagina chiesta: titolo, descrizione, foto, stato HTTP e dati strutturati. */
export async function metaPerIndirizzo(env: Env, indirizzo: string): Promise<MetaPagina> {
  const u = new URL(indirizzo);
  const percorso = u.pathname.replace(/\/+$/, '') || '/';
  const origine = origineCanonica(indirizzo);

  if (percorso === '/') {
    const blocchi = await blocchiHome(env);
    return meta({
      titolo: TITOLO_HOME,
      foto: primaFoto(blocchi) ?? FOTO_SITO,
      dati: datiAssociazione(origine),
    });
  }
  if (PRIVATE.test(percorso)) return meta({ titolo: conNome('Area soci'), noindex: true });
  // link personale delle email per confermare o cancellare l'iscrizione dell'ospite (change ospite-conferma-posto e
  // email-conferme-iscrizioni)
  if (percorso === '/conferma-posto') return meta({ titolo: conNome('Conferma il posto'), noindex: true });
  if (percorso === '/disdici') return meta({ titolo: conNome('Cancella iscrizione'), noindex: true });
  if (percorso === '/eventi')
    return meta({
      titolo: conNome(
        u.searchParams.get('vista') === 'archivio' ? 'Archivio delle escursioni' : 'Eventi ed escursioni',
      ),
      descrizione: 'Calendario delle escursioni e degli eventi di Tre Quinti Trekking, con iscrizioni e archivio.',
    });

  const evento = /^\/eventi\/(\d{1,9})$/.exec(percorso);
  if (evento) {
    const e = await env.DB.prepare(
      `SELECT e.*, (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti
       FROM eventi_pubblicati e WHERE e.id = ? AND e.pagina_pubblicata = 1`,
    )
      .bind(Number(evento[1]))
      .first<RigaPubblica>();
    if (!e) return meta({ titolo: conNome('Pagina non trovata'), stato: 404, noindex: true });
    const blocchi = leggiBlocchi(e.pagina);
    const foto = primaFoto(blocchi) ?? FOTO_SITO;
    const dettagli = [
      dataLunga(e.data) + (e.ora ? `, ore ${e.ora}` : ''),
      e.difficolta ? `difficoltà ${e.difficolta}` : '',
      e.km ? `${String(e.km).replace('.', ',')} km` : '',
      e.dislivello ? `${e.dislivello} m di dislivello` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const descrizione = riassunto(
      `${dettagli}.${e.stato ? ` ${e.stato === 'annullata' ? 'Annullata' : 'Rimandata'}.` : ''} ${e.descrizione ?? ''}`,
    );
    return meta({
      titolo: titoloEvento(e.titolo, e.data),
      descrizione,
      foto,
      tipo: 'article',
      dati: datiEvento(e, origine, foto, descrizione),
    });
  }

  const slug = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(percorso)?.[1];
  if (slug && PAGINE_FISSE[slug]) {
    const f = PAGINE_FISSE[slug];
    return meta({ titolo: conNome(f.titolo), descrizione: f.descrizione });
  }
  if (slug) {
    const p = await paginaPubblica(env, slug);
    if (p) {
      const testo = riassunto(primoTesto(p.blocchi));
      return meta({
        titolo: conNome(p.titolo),
        descrizione: testo || DESCRIZIONE_SITO,
        foto: primaFoto(p.blocchi) ?? FOTO_SITO,
      });
    }
  }
  return meta({ titolo: conNome('Pagina non trovata'), stato: 404, noindex: true });
}

const leggiPagina = (env: Env, slug: string) =>
  env.DB.prepare('SELECT * FROM pagine WHERE slug = ?').bind(slug).first<RigaPagina>();

/**
 * Titolo e blocchi pubblicati di una pagina del sito (non la home), o null se non è visibile ai visitatori. Per la
 * guida della prima uscita vale la versione online oggi, e nulla se il direttivo l'ha spenta (change
 * guida-prima-uscita). Serve ai metadati e al testo per chi non esegue JavaScript (change sito-leggibile-ai).
 */
export async function paginaPubblica(env: Env, slug: string): Promise<{ titolo: string; blocchi: Blocco[] } | null> {
  if (slug === 'home' || eStagioneGuida(slug)) return null;
  const leggi = async () => {
    const vero = slug === GUIDA ? slugGuida(versioneDellaGuida(await impostazioniGuida(env.DB), oggiRoma())) : slug;
    return { vero, r: await leggiPagina(env, vero) };
  };
  // la guida e la pagina Sostienici si vedono solo con il loro interruttore acceso (change sostienici-donazioni)
  const interruttore = slug === GUIDA ? 'guida_prima_uscita' : slug === 'sostienici' ? 'donazioni' : null;
  const [{ vero, r }, accesa] = await Promise.all([
    leggi(),
    interruttore ? funzioneAccesa(env.DB, interruttore) : true,
  ]);
  const blocchi = accesa ? pubblicataDi(vero, r) : null;
  if (!blocchi) return null;
  const titolo = slug === GUIDA ? TITOLI_BASE[GUIDA] : (r?.titolo ?? (eBase(slug) ? TITOLI_BASE[slug] : slug));
  return { titolo, blocchi };
}

/** Blocchi pubblicati della home (o quelli di partenza). */
export async function blocchiHome(env: Env): Promise<Blocco[]> {
  return pubblicataDi('home', await leggiPagina(env, 'home')) ?? [];
}

/** JSON dentro <script>: senza "<" non può chiudere il tag. */
const jsonSicuro = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

/** Riscrive l'intestazione di index.html con i dati della pagina: HTMLRewriter escapa titolo e descrizione, i tag aggiunti passano da attributo(). */
export function conMeta(r: Response, m: MetaPagina, indirizzo: string): Response {
  const origine = origineCanonica(indirizzo);
  const u = new URL(indirizzo);
  const canonico =
    origine +
    (u.pathname.replace(/\/+$/, '') || '/') +
    (u.searchParams.get('vista') === 'archivio' ? '?vista=archivio' : '');
  const foto = new URL(m.foto, origine).href;
  const tag = (attr: 'name' | 'property', k: string, v: string) => `<meta ${attr}="${k}" content="${attributo(v)}">`;
  const aggiunte = [
    `<link rel="canonical" href="${attributo(canonico)}">`,
    tag('property', 'og:site_name', NOME_SITO),
    tag('property', 'og:locale', 'it_IT'),
    tag('property', 'og:type', m.tipo),
    tag('property', 'og:title', m.titolo),
    tag('property', 'og:description', m.descrizione),
    tag('property', 'og:url', canonico),
    tag('property', 'og:image', foto),
    tag('name', 'twitter:card', 'summary_large_image'),
    ...(m.noindex ? [tag('name', 'robots', 'noindex')] : []),
    ...(m.dati ? [`<script type="application/ld+json">${jsonSicuro(m.dati)}</script>`] : []),
  ].join('');
  return new HTMLRewriter()
    .on('head > title', {
      element(e) {
        e.setInnerContent(m.titolo);
      },
    })
    .on('head > meta[name="description"]', {
      element(e) {
        e.setAttribute('content', m.descrizione);
      },
    })
    .on('head', {
      element(e) {
        e.append(aggiunte, { html: true });
      },
    })
    .transform(r);
}

const attributo = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
