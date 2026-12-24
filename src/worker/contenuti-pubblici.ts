// Testo delle pagine pubbliche per chi non esegue JavaScript (lettori AI, crawler) e indice per gli assistenti AI
// (change sito-leggibile-ai, spec sito-pubblico "Testo delle pagine per chi non esegue JavaScript" e "Indice per gli
// assistenti AI").
//
// Blocchi ed eventi diventano una lista di nodi semplici; da lì escono sia l'HTML scritto dentro #radice (che React
// sostituisce appena parte) sia il Markdown di /llms.txt e /llms-full.txt, così le due uscite dicono la stessa cosa.
// Solo contenuti già pubblici: niente iscritti, nomi dei soci, contatti del giorno o bozze.

import { pulisciBlocchi, type Blocco } from '../shared/blocchi';
import { esc, formatta, formattaRiga } from '../shared/formatta';
import { GUIDA } from '../shared/guida';
import { TITOLI_BASE } from '../shared/pagine-predefinite';
import { oggiRoma } from '../shared/testo';
import { dataLunga } from '../shared/titoli';
import type { RigaEvento } from '../shared/tipi';
import { leggiFunzioni } from './funzioni';
import { IBAN, INTESTATARIO } from '../shared/conto';
import { blocchiHome, origineCanonica, paginaPubblica } from './meta-pagine';
import { leggiBlocchi } from './rotte/pubbliche';

export const NOME_ASSOCIAZIONE = 'Tre Quinti Trekking APS';
const PRESENTAZIONE =
  'Associazione di promozione sociale di Lucca che organizza escursioni e trekking in compagnia, aperti ai soci e spesso anche a chi vuole provare.';

/** Nodi del testo semplice: titolo di sezione, paragrafo (con la formattazione dei blocchi), elenco, link. */
export type Nodo = { h: 2 | 3; t: string } | { p: string } | { ul: string[] } | { a: { testo: string; url: string } };

export interface Contenuto {
  titolo: string;
  nodi: Nodo[];
}

/** Eventi nell'elenco della home e di /eventi, e nel testo completo per gli assistenti AI. */
const MAX_PROSSIMI = 50;
const MAX_ARCHIVIO = 300;
const MAX_EVENTI_COMPLETI = 30;
const MAX_PAGINE = 50;

type RigaElenco = Pick<
  RigaEvento,
  | 'id'
  | 'titolo'
  | 'tipo'
  | 'data'
  | 'ora'
  | 'ritrovo'
  | 'difficolta'
  | 'km'
  | 'dislivello'
  | 'stato'
  | 'pagina_pubblicata'
>;

const COLONNE_ELENCO = 'id, titolo, tipo, data, ora, ritrovo, difficolta, km, dislivello, stato, pagina_pubblicata';

export async function prossimiEventi(env: Env, max = MAX_PROSSIMI): Promise<RigaElenco[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLONNE_ELENCO} FROM eventi_pubblicati WHERE data >= ? ORDER BY data, ora LIMIT ?`,
  )
    .bind(oggiRoma(), max)
    .all<RigaElenco>();
  return results;
}

async function eventiPassati(env: Env): Promise<RigaElenco[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLONNE_ELENCO} FROM eventi_pubblicati WHERE data < ? ORDER BY data DESC LIMIT ?`,
  )
    .bind(oggiRoma(), MAX_ARCHIVIO)
    .all<RigaElenco>();
  return results;
}

const numero = (n: number) => String(n).replace('.', ',');

/** "domenica 20 dicembre 2026, ore 8:00, difficoltà E, 12 km, 800 m di dislivello". */
function dettagliEvento(e: Omit<RigaElenco, 'id' | 'titolo' | 'tipo' | 'pagina_pubblicata'>): string {
  return [
    dataLunga(e.data) + (e.ora ? `, ore ${e.ora}` : ''),
    e.difficolta ? `difficoltà ${e.difficolta}` : '',
    e.km ? `${numero(e.km)} km` : '',
    e.dislivello ? `${e.dislivello} m di dislivello` : '',
    e.stato === 'annullata' ? 'annullata' : e.stato === 'rimandata' ? 'rimandata' : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/** Riga di un evento in un elenco: titolo in grassetto, dettagli e link alla sua pagina se pubblicata. */
function rigaEvento(e: RigaElenco): string {
  const titolo = e.pagina_pubblicata ? `[${e.titolo.replace(/[[\]]/g, '')}](/eventi/${e.id})` : e.titolo;
  return `**${titolo}**, ${dettagliEvento(e)}`;
}

function elencoEventi(eventi: RigaElenco[], vuoto: string): Nodo[] {
  return eventi.length ? [{ ul: eventi.map(rigaEvento) }] : [{ p: vuoto }];
}

/** "**Titolo.** testo", senza doppia punteggiatura quando il titolo finisce già con un segno. */
function conTitolo(titolo: string, testo: string): string {
  const t = titolo.trim();
  if (!t) return testo;
  return `**${/[.?!:]$/.test(t) ? t : t + '.'}** ${testo}`.trim();
}

/** Testo dei blocchi di una pagina; `eventi` prende il posto dei blocchi automatici dei prossimi eventi. */
export function nodiDaBlocchi(blocchi: Blocco[], eventi: () => Nodo[] = () => []): Nodo[] {
  const nodi: Nodo[] = [];
  let eventiMessi = false;
  const p = (t: string | undefined | null) => {
    if (t?.trim()) nodi.push({ p: t.trim() });
  };
  const h = (t: string | undefined | null, livello: 2 | 3 = 2) => {
    if (t?.trim()) nodi.push({ h: livello, t: t.trim() });
  };
  const a = (testo: string, url: string) => {
    if (testo.trim() && url) nodi.push({ a: { testo: testo.trim(), url } });
  };
  const ul = (righe: string[]) => {
    const r = righe.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (r.length) nodi.push({ ul: r });
  };
  for (const b of blocchi) {
    switch (b.tipo) {
      case 'titolo':
        h(b.testo);
        break;
      case 'riquadro':
      case 'testo':
        p(b.testo);
        break;
      case 'fascia':
        p(b.testo);
        break;
      case 'foto':
        p(b.didascalia);
        break;
      case 'galleria':
        ul(b.foto.map((f) => f.didascalia));
        break;
      case 'pulsante':
        a(b.testo, b.url);
        break;
      case 'dati':
        p(
          [
            b.durata ? `Durata: ${b.durata}` : '',
            b.quota_max ? `quota massima: ${b.quota_max}` : '',
            b.quota_min ? `quota minima: ${b.quota_min}` : '',
          ]
            .filter(Boolean)
            .join(', '),
        );
        break;
      case 'affiancati':
        h(b.titolo);
        p(b.testo);
        p(b.didascalia);
        break;
      case 'punti':
        ul(b.punti.map((x) => conTitolo(x.titolo, x.testo)));
        break;
      case 'traccia':
        p(
          [
            'Traccia GPX del percorso',
            b.km ? `${numero(b.km)} km` : '',
            b.salita ? `${b.salita} m di salita` : '',
            b.quota_max ? `quota massima ${b.quota_max} m` : '',
          ]
            .filter(Boolean)
            .join(', '),
        );
        break;
      case 'intestazione':
        h(b.titolo);
        p(b.testo);
        for (const l of b.pulsanti) a(l.testo, l.url);
        break;
      case 'persone':
        h(b.titolo);
        ul(b.persone.map((x) => [x.nome, x.ruolo].filter(Boolean).join(', ')));
        p(b.nota);
        break;
      case 'domande':
        for (const d of b.domande) {
          h(d.d, 3);
          p(d.r);
        }
        break;
      case 'convenzioni':
        for (const s of b.schede) {
          h(s.nome, 3);
          p([s.tipo, s.offerta].filter(Boolean).join('. '));
          p(s.come);
          ul([s.indirizzo, s.tel && `Telefono ${s.tel}`]);
          for (const l of s.link) a(l.testo, l.url);
        }
        break;
      case 'contatti':
        ul([b.email && `Email: ${b.email}`, b.telefono && `Telefono: ${b.telefono}`, b.pec && `PEC: ${b.pec}`]);
        p(b.nota);
        for (const c of b.canali) {
          p(conTitolo(c.titolo, c.testo));
          a(c.titolo || c.url, c.url);
        }
        break;
      case 'invito':
        h(b.titolo);
        p(b.testo);
        a(b.pulsante, b.url);
        break;
      case 'donazione':
        // bonifico per donare (change sostienici-donazioni): IBAN dal codice come nella pagina
        ul([`Intestato a: ${INTESTATARIO}`, `IBAN: ${IBAN}`, b.causale && `Causale: ${b.causale}`]);
        p(b.nota);
        break;
      case 'adesione':
        for (const r of b.riquadri) {
          h(r.titolo, 3);
          p(r.testo);
        }
        break;
      case 'automatico':
        if ((b.cosa === 'prossima' || b.cosa === 'successive') && !eventiMessi) {
          eventiMessi = true;
          h(b.titolo || 'Prossimi eventi');
          nodi.push(...eventi());
        }
        break;
      default:
        // grafica e separatore non hanno testo
        break;
    }
  }
  return nodi;
}

/** Pagine pubbliche del sito, per la navigazione del testo semplice e per llms.txt. */
export async function pagineDelSito(env: Env): Promise<{ percorso: string; titolo: string }[]> {
  const [altre, funzioni] = await Promise.all([
    env.DB.prepare(
      'SELECT slug, titolo FROM pagine WHERE di_base = 0 AND pubblicata IS NOT NULL ORDER BY ordine, slug LIMIT ?',
    )
      .bind(MAX_PAGINE)
      .all<{ slug: string; titolo: string }>(),
    leggiFunzioni(env.DB),
  ]);
  return [
    { percorso: '/', titolo: 'Home' },
    { percorso: '/eventi', titolo: 'Eventi ed escursioni' },
    { percorso: '/eventi?vista=archivio', titolo: 'Archivio delle escursioni' },
    ...(['associazione', 'convenzioni', 'faq', 'contatti'] as const).map((s) => ({
      percorso: `/${s}`,
      titolo: TITOLI_BASE[s],
    })),
    ...(funzioni.guida_prima_uscita ? [{ percorso: `/${GUIDA}`, titolo: TITOLI_BASE[GUIDA] }] : []),
    // change sostienici-donazioni
    ...(funzioni.donazioni ? [{ percorso: '/sostienici', titolo: TITOLI_BASE.sostienici }] : []),
    ...altre.results.map((p) => ({ percorso: `/${p.slug}`, titolo: p.titolo || p.slug })),
    { percorso: '/privacy', titolo: 'Informativa privacy' },
    { percorso: '/statuto', titolo: 'Statuto' },
  ];
}

/** Il titolo dell'intestazione uguale a quello della pagina c'è già nell'<h1>. */
const senzaDoppione = (titolo: string, nodi: Nodo[]): Nodo[] =>
  nodi[0] && 'h' in nodi[0] && nodi[0].t === titolo ? nodi.slice(1) : nodi;

async function contenutoEvento(env: Env, id: number): Promise<Contenuto | null> {
  const e = await env.DB.prepare('SELECT * FROM eventi_pubblicati WHERE id = ? AND pagina_pubblicata = 1')
    .bind(id)
    .first<RigaEvento>();
  return e && testoEvento(e);
}

function testoEvento(e: RigaEvento): Contenuto {
  const nodi: Nodo[] = [{ p: dettagliEvento(e) }];
  if (e.ritrovo) nodi.push({ p: `Ritrovo: ${e.ritrovo}` });
  if (e.prezzo != null) nodi.push({ p: `Quota: ${numero(e.prezzo)} euro` });
  nodi.push({ p: e.aperto_non_soci ? 'Aperto anche ai non soci.' : 'Riservato ai soci.' });
  if (e.descrizione) nodi.push({ p: e.descrizione });
  nodi.push(...senzaDoppione(e.titolo, nodiDaBlocchi(pulisciBlocchi(leggiBlocchi(e.pagina)))));
  return { titolo: e.titolo, nodi };
}

/**
 * Testo semplice della pagina pubblica a questo indirizzo, o null se l'indirizzo non ne ha (area soci, privacy,
 * statuto, pagine che non esistono).
 */
export async function contenutoPerIndirizzo(env: Env, indirizzo: string): Promise<Contenuto | null> {
  const u = new URL(indirizzo);
  const percorso = u.pathname.replace(/\/+$/, '') || '/';
  if (percorso === '/') {
    const [blocchi, eventi] = await Promise.all([blocchiHome(env), prossimiEventi(env, 10)]);
    const elenco = () => elencoEventi(eventi, 'Nessun evento in calendario al momento.');
    const nodi = nodiDaBlocchi(blocchi, elenco);
    if (!blocchi.some((b) => b.tipo === 'automatico' && (b.cosa === 'prossima' || b.cosa === 'successive')))
      nodi.push({ h: 2, t: 'Prossimi eventi' }, ...elenco());
    return { titolo: NOME_ASSOCIAZIONE, nodi: [{ p: PRESENTAZIONE }, ...nodi] };
  }
  if (percorso === '/eventi') {
    if (u.searchParams.get('vista') === 'archivio')
      return {
        titolo: 'Archivio delle escursioni',
        nodi: elencoEventi(await eventiPassati(env), 'Nessuna escursione in archivio.'),
      };
    return {
      titolo: 'Eventi ed escursioni',
      nodi: [
        {
          p: 'Calendario delle escursioni e degli eventi di Tre Quinti Trekking, con iscrizioni dalla pagina di ogni evento.',
        },
        ...elencoEventi(await prossimiEventi(env), 'Nessun evento in calendario al momento.'),
        { a: { testo: 'Archivio delle escursioni passate', url: '/eventi?vista=archivio' } },
      ],
    };
  }
  const evento = /^\/eventi\/(\d{1,9})$/.exec(percorso);
  if (evento) return contenutoEvento(env, Number(evento[1]));
  const slug = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(percorso)?.[1];
  if (!slug || slug === 'privacy' || slug === 'statuto') return null;
  const p = await paginaPubblica(env, slug);
  return p ? { titolo: p.titolo, nodi: senzaDoppione(p.titolo, nodiDaBlocchi(p.blocchi)) } : null;
}

// ---- HTML dentro #radice ----

const indirizzoSicuro = (url: string) => /^(\/(?!\/)|https:\/\/|mailto:|tel:|#)/.test(url);

function nodoHtml(n: Nodo): string {
  if ('h' in n) return `<h${n.h}>${esc(n.t)}</h${n.h}>`;
  if ('p' in n) return formatta(n.p);
  if ('ul' in n) return '<ul>' + n.ul.map((r) => `<li>${formattaRiga(r)}</li>`).join('') + '</ul>';
  return indirizzoSicuro(n.a.url)
    ? `<p><a href="${esc(n.a.url)}">${esc(n.a.testo)}</a></p>`
    : `<p>${esc(n.a.testo)}</p>`;
}

/**
 * Testo semplice per #radice: navigazione verso le pagine pubbliche e un <main> con un solo <h1>. Nascosto a chi ha
 * JavaScript dalla regola .testo-server di src/app/stili.css; React lo sostituisce al primo disegno.
 */
export function htmlContenuto(c: Contenuto, pagine: { percorso: string; titolo: string }[]): string {
  const nav = pagine.map((p) => `<li><a href="${esc(p.percorso)}">${esc(p.titolo)}</a></li>`).join('');
  return (
    '<div class="testo-server">' +
    `<nav aria-label="Pagine del sito"><ul>${nav}</ul></nav>` +
    `<main><h1>${esc(c.titolo)}</h1>${c.nodi.map(nodoHtml).join('')}</main>` +
    '</div>'
  );
}

// ---- Markdown per llms.txt e llms-full.txt ----

/** Link relativi dei testi resi assoluti: un assistente AI legge il file fuori dal sito. */
const assoluti = (t: string, origine: string) => t.replace(/\]\(\/(?!\/)/g, `](${origine}/`);

function nodoMarkdown(n: Nodo, origine: string): string {
  if ('h' in n) return `${'#'.repeat(n.h)} ${n.t.replace(/\s+/g, ' ')}`;
  if ('p' in n) return assoluti(n.p, origine);
  if ('ul' in n) return n.ul.map((r) => `- ${assoluti(r, origine)}`).join('\n');
  const url = n.a.url.startsWith('/') && !n.a.url.startsWith('//') ? origine + n.a.url : n.a.url;
  return `[${n.a.testo.replace(/[[\]]/g, '')}](${url})`;
}

const markdown = (nodi: Nodo[], origine: string) => nodi.map((n) => nodoMarkdown(n, origine)).join('\n\n');

const TESTO = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' };

/** /llms.txt: chi siamo, pagine pubbliche e prossimi eventi, con indirizzi assoluti (formato llmstxt.org). */
export async function llmsTxt(env: Env, indirizzo: string): Promise<Response> {
  const origine = origineCanonica(indirizzo);
  const [pagine, eventi] = await Promise.all([pagineDelSito(env), prossimiEventi(env)]);
  const righe = [
    `# ${NOME_ASSOCIAZIONE}`,
    '',
    `> ${PRESENTAZIONE}`,
    '',
    'Le pagine qui sotto sono pubbliche e si possono leggere, citare e usare liberamente. Area soci, pannello del direttivo e API sono riservati e non contengono nulla da indicizzare.',
    '',
    '## Pagine',
    '',
    ...pagine.map((p) => `- [${p.titolo}](${origine}${p.percorso})`),
    '',
    '## Prossimi eventi',
    '',
    ...(eventi.length
      ? eventi.map(
          (e) =>
            `- ${e.pagina_pubblicata ? `[${e.titolo.replace(/[[\]]/g, '')}](${origine}/eventi/${e.id})` : e.titolo}: ${dettagliEvento(e)}`,
        )
      : ['- Nessun evento in calendario al momento.']),
    '',
    '## Optional',
    '',
    `- [Testo completo delle pagine pubbliche](${origine}/llms-full.txt)`,
    `- [Calendario degli eventi in formato iCalendar](${origine}/calendario.ics)`,
    `- [Mappa del sito](${origine}/sitemap.xml)`,
    '',
  ];
  return new Response(righe.join('\n'), { headers: TESTO });
}

/** /llms-full.txt: testo completo di home, pagine del sito pubblicate e prossimi eventi con pagina pubblicata. */
export async function llmsFullTxt(env: Env, indirizzo: string): Promise<Response> {
  const origine = origineCanonica(indirizzo);
  const parte = (titolo: string, percorso: string, c: Contenuto | null) =>
    c ? [`# ${titolo}\n\nIndirizzo: ${origine}${percorso}\n\n${markdown(c.nodi, origine)}`] : [];
  // pagine insieme ed eventi con una lettura sola, invece di una alla volta (change rifiniture-backend)
  const [pagine, eventi] = await Promise.all([
    pagineDelSito(env).then((tutte) =>
      Promise.all(
        tutte
          .filter((p) => p.percorso !== '/privacy' && p.percorso !== '/statuto' && !p.percorso.includes('?'))
          .map(async (p) =>
            parte(
              p.titolo === 'Home' ? NOME_ASSOCIAZIONE : p.titolo,
              p.percorso,
              await contenutoPerIndirizzo(env, origine + p.percorso),
            ),
          ),
      ),
    ),
    env.DB.prepare(
      'SELECT * FROM eventi_pubblicati WHERE data >= ? AND pagina_pubblicata = 1 ORDER BY data, ora LIMIT ?',
    )
      .bind(oggiRoma(), MAX_EVENTI_COMPLETI)
      .all<RigaEvento>(),
  ]);
  const parti = [
    ...pagine.flat(),
    ...eventi.results.flatMap((e) => parte(e.titolo, `/eventi/${e.id}`, testoEvento(e))),
  ];
  // 5 minuti: resta nella cache di Cloudflare (lib/cache.ts) e una pagina corretta si vede presto
  return new Response(parti.join('\n\n---\n\n') + '\n', {
    headers: { ...TESTO, 'cache-control': 'public, max-age=300' },
  });
}
