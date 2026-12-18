import { z } from 'zod';

// Catalogo unico del connettore per assistenti AI (change connettore-mcp-direttivo, design decisione 2).
// Ogni rotta del pannello del direttivo (/api/admin/*) sta qui: o dentro uno strumento, con il suo livello, o tra le
// escluse con il motivo. Il test tests/unit/connettore-catalogo.test.ts confronta questo elenco con le rotte vere
// dell'app: una rotta nuova del pannello senza una riga qui fa fallire `npm run check`.
//
// Come aggiungere una rotta nuova del pannello:
// 1. se è una lettura, aggiungila a uno strumento della sua area (o a uno nuovo) con `richiesta`;
// 2. se è una scrittura, mettila in uno strumento con il livello giusto (vedi `Livello`);
// 3. se non deve passare dal connettore, mettila in `ESCLUSE` con il motivo.
// La documentazione che l'assistente legge (guide.ts) si costruisce da questo stesso elenco.

/**
 * - lettura: libera, senza effetti;
 * - scrittura: subito, con "Annulla" per 10 minuti;
 * - importante: anteprima in chat e codice da ripassare per eseguirla;
 * - irreversibile: solo con il link di conferma aperto nel sito dalla persona.
 */
export type Livello = 'lettura' | 'scrittura' | 'importante' | 'irreversibile';

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface Rotta {
  metodo: Metodo;
  /** il percorso come lo registra Hono, regole dei parametri comprese */
  percorso: string;
}

export type Area = 'eventi' | 'soci' | 'sito' | 'statistiche' | 'strumenti';

export interface Chiamata {
  metodo: Metodo;
  percorso: string;
  corpo?: unknown;
}

export interface Strumento<S extends z.ZodObject = z.ZodObject> {
  nome: string;
  area: Area;
  livello: Livello;
  titolo: string;
  descrizione: string;
  input: S;
  /** rotte del pannello che lo strumento copre */
  rotte: Rotta[];
  /**
   * La chiamata alla rotta per questi argomenti. Assente: lo strumento è nel catalogo (livello e copertura) ma non
   * è ancora attivo; arriva con la PR del suo livello.
   */
  richiesta?: (a: z.infer<S>) => Chiamata;
  /** trasforma la risposta della rotta prima del filtro dei contatti */
  dopo?: (dati: unknown, a: z.infer<S>) => unknown;
  /** lo strumento restituisce di proposito email e telefoni (solo "contatti") */
  contatti?: boolean;
}

export interface Esclusa extends Rotta {
  motivo: string;
}

const ID = ':id{[0-9]+}';
const SLUG = ':slug{[a-z0-9-]{1,40}}';
const A = '/api/admin';

const r = (metodo: Metodo, percorso: string): Rotta => ({ metodo, percorso: A + percorso });
const get = (p: string) => r('GET', p);
const post = (p: string) => r('POST', p);
const put = (p: string) => r('PUT', p);
const del = (p: string) => r('DELETE', p);

/** Aiuta TypeScript a legare `richiesta` e `dopo` allo schema dell'input di ciascuno strumento. */
function s<S extends z.ZodObject>(x: Strumento<S>): Strumento {
  return x as unknown as Strumento;
}

const id = z.number().int().positive();
const slug = z.string().regex(/^[a-z0-9-]{1,40}$/);
const nessuno = z.object({});
const q = (parametri: Record<string, string | number | boolean | undefined>): string => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(parametri))
    if (v !== undefined && v !== false) u.set(k, String(v === true ? 1 : v));
  const t = u.toString();
  return t ? `?${t}` : '';
};

// ---------------------------------------------------------------------------------------------------------------
// Letture
// ---------------------------------------------------------------------------------------------------------------

const VISTE_EVENTO = {
  iscritti: '/iscritti',
  presenze: '/presenze',
  bozza: '/bozza',
  avvisi: '/avvisi',
  avvisi_email: '/avvisi-email',
  comunicazioni: '/comunicazioni',
  versioni: '/versioni',
} as const;

const VISTE_SOCIO = { curriculum: '/curriculum', riconoscimenti: '/riconoscimenti' } as const;

const LETTURE: Strumento[] = [
  s({
    nome: 'eventi_elenco',
    area: 'eventi',
    livello: 'lettura',
    titolo: 'Elenco degli eventi',
    descrizione:
      'Eventi e uscite del pannello, bozze comprese: da oggi in poi, oppure anche quelli passati. Con "tutti" ' +
      "l'elenco breve di tutti gli eventi (id, titolo, data) per trovarne uno.",
    input: z.object({
      passate: z.boolean().optional().describe('anche gli eventi già passati'),
      tutti: z.boolean().optional().describe('elenco breve di tutti gli eventi'),
    }),
    rotte: [get('/eventi'), get('/eventi-tutti')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: a.tutti ? `${A}/eventi-tutti` : `${A}/eventi${q({ passate: a.passate })}`,
    }),
  }),
  s({
    nome: 'evento_dettaglio',
    area: 'eventi',
    livello: 'lettura',
    titolo: 'Dettaglio di un evento',
    descrizione:
      'Una parte di un evento: iscritti (con note, senza contatti), presenze segnate, bozza della pagina, avvisi, ' +
      'avvisi email agli iscritti, comunicazioni inviate, versioni salvate.',
    input: z.object({
      id: id.describe("id dell'evento"),
      vista: z.enum(Object.keys(VISTE_EVENTO) as [keyof typeof VISTE_EVENTO]),
    }),
    rotte: Object.values(VISTE_EVENTO).map((v) => get(`/eventi/${ID}${v}`)),
    richiesta: (a) => ({ metodo: 'GET', percorso: `${A}/eventi/${a.id}${VISTE_EVENTO[a.vista]}` }),
  }),
  s({
    nome: 'presenze_del_giorno',
    area: 'eventi',
    livello: 'lettura',
    titolo: 'Presenze da segnare',
    descrizione:
      'Le uscite di oggi con i loro iscritti (vista "oggi") oppure le uscite con le presenze ancora da segnare ' +
      '(vista "da_segnare").',
    input: z.object({ vista: z.enum(['oggi', 'da_segnare']) }),
    rotte: [get('/presenze-oggi'), get('/presenze-da-segnare')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/${a.vista === 'oggi' ? 'presenze-oggi' : 'presenze-da-segnare'}`,
    }),
  }),
  s({
    nome: 'soci_elenco',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Elenco dei soci',
    descrizione:
      'Tutte le persone con account: nome, ruoli, tessera, quota, accesso. Email e telefoni non ci sono: per quelli ' +
      'usa lo strumento "contatti".',
    input: nessuno,
    rotte: [get('/soci')],
    richiesta: () => ({ metodo: 'GET', percorso: `${A}/soci` }),
  }),
  s({
    nome: 'socio_dettaglio',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Dettaglio di un socio',
    descrizione: 'Il curriculum delle uscite di un socio oppure i suoi riconoscimenti (badge e traguardi).',
    input: z.object({ id: id.describe('id del socio'), vista: z.enum(['curriculum', 'riconoscimenti']) }),
    rotte: Object.values(VISTE_SOCIO).map((v) => get(`/soci/${ID}${v}`)),
    richiesta: (a) => ({ metodo: 'GET', percorso: `${A}/soci/${a.id}${VISTE_SOCIO[a.vista]}` }),
  }),
  s({
    nome: 'contatti',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Contatti di un socio o degli iscritti',
    descrizione:
      'Email e telefono di un socio (socio_id) oppure di tutti gli iscritti a un evento (evento_id). Usalo solo quando ' +
      "la persona te li chiede: è l'unico strumento che restituisce contatti.",
    input: z.object({ socio_id: id.optional(), evento_id: id.optional() }),
    rotte: [get('/soci'), get(`/eventi/${ID}/iscritti`)],
    contatti: true,
    richiesta: (a) =>
      a.evento_id
        ? { metodo: 'GET', percorso: `${A}/eventi/${a.evento_id}/iscritti` }
        : { metodo: 'GET', percorso: `${A}/soci` },
    dopo: (dati, a) => {
      if (a.evento_id || !Array.isArray(dati)) return dati;
      const p = (dati as Record<string, unknown>[]).find((x) => x.id === a.socio_id);
      return p
        ? {
            id: p.id,
            nome: p.nome,
            cognome: p.cognome,
            email: p.email,
            telefono: p.telefono,
            email_altre: p.email_altre,
          }
        : null;
    },
  }),
  s({
    nome: 'adesioni_e_rinnovi',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Adesioni, rinnovi e richieste sui dati',
    descrizione:
      'Le richieste di adesione arrivate dal modulo, i rinnovi della quota da registrare, le richieste dei soci sui ' +
      'propri dati personali.',
    input: z.object({ vista: z.enum(['adesioni', 'rinnovi', 'richieste_dati']) }),
    rotte: [get('/richieste'), get('/rinnovi'), get('/richieste-dati')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/${{ adesioni: 'richieste', rinnovi: 'rinnovi', richieste_dati: 'richieste-dati' }[a.vista]}`,
    }),
  }),
  s({
    nome: 'inviti_primo_accesso',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Inviti al primo accesso',
    descrizione:
      'Riepilogo delle email di primo accesso, oppure l\'elenco dei soci in regola mai entrati (vista "tutti").',
    input: z.object({ vista: z.enum(['riepilogo', 'tutti']) }),
    rotte: [get('/inviti'), get('/inviti/tutti')],
    richiesta: (a) => ({ metodo: 'GET', percorso: `${A}/inviti${a.vista === 'tutti' ? '/tutti' : ''}` }),
  }),
  s({
    nome: 'foglio_soci',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Foglio soci e doppioni',
    descrizione: 'Stato della sincronizzazione con il foglio soci, oppure le coppie segnate come "non è un doppione".',
    input: z.object({ vista: z.enum(['sincronizzazione', 'doppioni_scartati']) }),
    rotte: [get('/foglio-soci'), get('/doppioni-scartati')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/${a.vista === 'sincronizzazione' ? 'foglio-soci' : 'doppioni-scartati'}`,
    }),
  }),
  s({
    nome: 'pagine_sito',
    area: 'sito',
    livello: 'lettura',
    titolo: 'Pagine del sito',
    descrizione:
      'Le pagine modificabili del sito (vista "elenco"), oppure la bozza o le versioni salvate di una pagina (slug).',
    input: z.object({ vista: z.enum(['elenco', 'bozza', 'versioni']), slug: slug.optional() }),
    rotte: [get('/pagine-sito'), get(`/pagine-sito/${SLUG}/bozza`), get(`/pagine-sito/${SLUG}/versioni`)],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: a.vista === 'elenco' || !a.slug ? `${A}/pagine-sito` : `${A}/pagine-sito/${a.slug}/${a.vista}`,
    }),
  }),
  s({
    nome: 'versione',
    area: 'sito',
    livello: 'lettura',
    titolo: 'Una versione salvata',
    descrizione: 'Il contenuto di una versione salvata di un evento o di una pagina (id dalla vista "versioni").',
    input: z.object({ id }),
    rotte: [get(`/versioni/${ID}`)],
    richiesta: (a) => ({ metodo: 'GET', percorso: `${A}/versioni/${a.id}` }),
  }),
  s({
    nome: 'impostazioni',
    area: 'sito',
    livello: 'lettura',
    titolo: 'Impostazioni del sito',
    descrizione:
      'Menu e pagine del sito, guida delle uscite, liste dello zaino, PayPal, stagioni del tema, foto caricate ma ' +
      'non usate, documenti, proposte e avvisi.',
    input: z.object({
      vista: z.enum(['pagine', 'guida', 'zaino', 'paypal', 'stagioni', 'foto_non_usate', 'proposte']),
    }),
    rotte: [
      get('/pagine'),
      get('/guida'),
      get('/zaino'),
      get('/impostazioni/paypal'),
      get('/impostazioni/stagioni'),
      get('/foto-non-usate'),
      get('/proposte'),
    ],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/${
        {
          pagine: 'pagine',
          guida: 'guida',
          zaino: 'zaino',
          paypal: 'impostazioni/paypal',
          stagioni: 'impostazioni/stagioni',
          foto_non_usate: 'foto-non-usate',
          proposte: 'proposte',
        }[a.vista]
      }`,
    }),
  }),
  s({
    nome: 'statistiche',
    area: 'statistiche',
    livello: 'lettura',
    titolo: 'Statistiche',
    descrizione:
      'Numeri del sito (vista "sito"), gradimento anonimo delle uscite, classifica e obiettivi del gioco per anno, ' +
      "differenze con il foglio Wrapped, schede dell'assistente del direttivo.",
    input: z.object({
      vista: z.enum(['sito', 'gradimento', 'gioco', 'wrapped_differenze', 'wrapped_avviso', 'assistente']),
      anno: z.number().int().min(2000).max(2100).optional().describe('solo per "gioco"'),
      aggiorna: z.boolean().optional().describe('rilegge il foglio o ricalcola invece di usare la copia'),
    }),
    rotte: [
      get('/statistiche'),
      get('/gradimento'),
      get('/gioco'),
      get('/wrapped/differenze'),
      get('/wrapped/avviso'),
      get('/assistente'),
    ],
    richiesta: (a) => {
      const base = {
        sito: 'statistiche',
        gradimento: 'gradimento',
        gioco: 'gioco',
        wrapped_differenze: 'wrapped/differenze',
        wrapped_avviso: 'wrapped/avviso',
        assistente: 'assistente',
      }[a.vista];
      const extra =
        a.vista === 'gioco'
          ? q({ anno: a.anno })
          : a.vista === 'wrapped_differenze' || a.vista === 'assistente'
            ? q({ aggiorna: a.aggiorna })
            : '';
      return { metodo: 'GET', percorso: `${A}/${base}${extra}` };
    },
  }),
  s({
    nome: 'consumi_e_copie',
    area: 'strumenti',
    livello: 'lettura',
    titolo: 'Consumi e copie di sicurezza',
    descrizione:
      'Consumi di Cloudflare rispetto ai limiti gratuiti, minuti di GitHub Actions, copie del database, stato della ' +
      'copia sui fogli della vecchia app.',
    input: z.object({ vista: z.enum(['cloudflare', 'github', 'copie_database', 'copia_fogli']) }),
    rotte: [get('/consumi'), get('/consumi-github'), get('/copie-database'), get('/copia-fogli')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/${{ cloudflare: 'consumi', github: 'consumi-github', copie_database: 'copie-database', copia_fogli: 'copia-fogli' }[a.vista]}`,
    }),
  }),
  s({
    nome: 'registro_e_novita',
    area: 'strumenti',
    livello: 'lettura',
    titolo: 'Registro delle modifiche e novità',
    descrizione:
      "Il registro di chi ha fatto cosa nel pannello (50 righe per pagina), oppure le novità dall'ultimo controllo " +
      '(al massimo 7 giorni).',
    input: z.object({
      vista: z.enum(['registro', 'novita']),
      pagina: z.number().int().min(1).max(1000).optional(),
      dal: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/)
        .optional()
        .describe('solo per "novita"'),
    }),
    rotte: [get('/registro'), get('/novita')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: a.vista === 'registro' ? `${A}/registro${q({ pagina: a.pagina })}` : `${A}/novita${q({ dal: a.dal })}`,
    }),
  }),
  s({
    nome: 'anteprima_importazioni',
    area: 'strumenti',
    livello: 'lettura',
    titolo: 'Anteprima delle importazioni',
    descrizione:
      'Cosa verrebbe importato, senza importare nulla: lo storico delle presenze da un foglio Google (link) oppure ' +
      'il registro della vecchia app.',
    input: z.object({ da: z.enum(['storico_presenze', 'vecchia_app']), link: z.string().url().max(500).optional() }),
    rotte: [post('/storico-presenze/anteprima'), post('/vecchia-app/anteprima')],
    richiesta: (a) =>
      a.da === 'storico_presenze'
        ? { metodo: 'POST', percorso: `${A}/storico-presenze/anteprima`, corpo: { link: a.link ?? '' } }
        : { metodo: 'POST', percorso: `${A}/vecchia-app/anteprima`, corpo: {} },
  }),
];

// ---------------------------------------------------------------------------------------------------------------
// Scritture: nel catalogo con il loro livello, attive dalle PR 2 (scrittura, importante) e 3 (irreversibile)
// ---------------------------------------------------------------------------------------------------------------

function w(nome: string, area: Area, livello: Exclude<Livello, 'lettura'>, titolo: string, rotte: Rotta[]): Strumento {
  return { nome, area, livello, titolo, descrizione: titolo, input: nessuno, rotte };
}

const SCRITTURE: Strumento[] = [
  // eventi
  w('crea_evento', 'eventi', 'scrittura', 'Crea un evento in bozza', [post('/eventi')]),
  w('modifica_bozza_evento', 'eventi', 'scrittura', "Modifica la bozza della pagina dell'evento", [
    post(`/eventi/${ID}/pagina`),
    put(`/eventi/${ID}/pagina/bozza`),
  ]),
  w('pubblica_evento', 'eventi', 'importante', "Pubblica l'evento o la sua pagina", [
    post(`/eventi/${ID}/pubblica`),
    post(`/eventi/${ID}/pagina/pubblica`),
  ]),
  w('nascondi_pagina_evento', 'eventi', 'importante', "Nasconde la pagina dell'evento", [
    post(`/eventi/${ID}/pagina/nascondi`),
  ]),
  w('scarta_bozza_evento', 'eventi', 'irreversibile', "Scarta la bozza della pagina dell'evento", [
    post(`/eventi/${ID}/pagina/scarta`),
  ]),
  w('stato_evento', 'eventi', 'importante', 'Apre o chiude le iscrizioni di un evento', [post(`/eventi/${ID}/stato`)]),
  w('annulla_evento', 'eventi', 'irreversibile', "Annulla un'uscita", [post(`/eventi/${ID}/stato`)]),
  w('elimina_evento', 'eventi', 'irreversibile', 'Elimina un evento', [del(`/eventi/${ID}`)]),
  w('copia_evento_sul_foglio', 'eventi', 'scrittura', "Copia gli iscritti sul foglio dell'evento", [
    post(`/eventi/${ID}/foglio`),
  ]),
  w('segna_presenze', 'eventi', 'scrittura', 'Segna le presenze di un evento', [post(`/eventi/${ID}/presenze`)]),
  w('segna_arrivo', 'eventi', 'scrittura', 'Segna un arrivo al ritrovo', [post(`/eventi/${ID}/arrivi`)]),
  w('partiamo', 'eventi', 'irreversibile', 'Partiamo: chi non è arrivato risulta assente', [
    post(`/eventi/${ID}/partiamo`),
  ]),
  w('invia_comunicazione', 'eventi', 'irreversibile', 'Invia una comunicazione agli iscritti', [
    post(`/eventi/${ID}/comunicazioni`),
    post(`/eventi/${ID}/comunicazioni/continua`),
  ]),
  w('conferma_iscrizione', 'eventi', 'scrittura', "Conferma un'iscrizione in attesa", [
    post(`/iscrizioni/${ID}/conferma`),
  ]),
  w('iscrizione_del_direttivo', 'eventi', 'scrittura', 'Segna un iscritto come accompagnatore del direttivo', [
    post(`/iscrizioni/${ID}/direttivo`),
  ]),
  w('togli_iscritto', 'eventi', 'importante', 'Toglie un iscritto da un evento', [del(`/iscrizioni/${ID}`)]),
  // soci
  w('nuovo_socio', 'soci', 'importante', 'Crea un socio (la password iniziale non passa dal connettore)', [
    post('/soci'),
  ]),
  w(
    'modifica_socio',
    'soci',
    'importante',
    'Tessera, quota, ruoli Socio e Volontario (mai Direttivo né disattivazione)',
    [post(`/soci/${ID}`)],
  ),
  w('email_socio', 'soci', 'importante', "Aggiunge un'email o cambia la principale", [
    post(`/soci/${ID}/email`),
    post(`/soci/${ID}/email/principale`),
  ]),
  w('togli_email_socio', 'soci', 'irreversibile', "Toglie un'email da un socio", [del(`/soci/${ID}/email`)]),
  w('scheda_socio', 'soci', 'scrittura', 'Scheda del socio: tessera preparata o consegnata, nota', [
    post(`/soci/${ID}/scheda`),
  ]),
  w('unisci_soci', 'soci', 'irreversibile', 'Unisce due persone', [post(`/soci/${ID}/unisci`)]),
  w('invito_primo_accesso', 'soci', 'irreversibile', "Manda l'email di primo accesso", [
    post(`/soci/${ID}/invito`),
    post('/inviti/tutti'),
  ]),
  w('sollecito_quota', 'soci', 'irreversibile', 'Manda i solleciti della quota', [
    post(`/soci/${ID}/solleciti`),
    post('/solleciti/gruppo'),
  ]),
  w('riconoscimento', 'soci', 'scrittura', 'Dà un riconoscimento a un socio', [post(`/soci/${ID}/riconoscimenti`)]),
  w('togli_riconoscimento', 'soci', 'irreversibile', 'Toglie un riconoscimento', [del(`/riconoscimenti/${ID}`)]),
  w('approva_adesione', 'soci', 'importante', "Approva una richiesta d'adesione", [
    post(`/richieste/${ID}/:azione{approva|rifiuta}`),
  ]),
  w('rifiuta_adesione', 'soci', 'irreversibile', "Rifiuta una richiesta d'adesione", [
    post(`/richieste/${ID}/:azione{approva|rifiuta}`),
  ]),
  w('adesione_su_aics', 'soci', 'scrittura', "Segna l'iscrizione sul portale AICS", [post(`/richieste/${ID}/aics`)]),
  w('copia_adesione_sul_foglio', 'soci', 'scrittura', "Ricopia l'adesione nel foglio soci", [
    post('/richieste/:id/foglio'),
  ]),
  w('registra_rinnovo', 'soci', 'importante', 'Registra il rinnovo della quota', [post(`/rinnovi/${ID}`)]),
  w('richiesta_dati_gestita', 'soci', 'scrittura', 'Segna come gestita una richiesta sui dati', [
    post(`/richieste-dati/${ID}/gestita`),
  ]),
  w('modifica_dal_foglio', 'soci', 'importante', 'Approva o rifiuta una modifica arrivata dal foglio', [
    post(`/modifiche-foglio/${ID}/:azione{approva|rifiuta}`),
  ]),
  w('sincronizza_foglio_soci', 'soci', 'scrittura', 'Sincronizza ora il foglio soci', [
    post('/foglio-soci/sincronizza'),
  ]),
  w('non_doppione', 'soci', 'scrittura', 'Segna o toglie "non è un doppione"', [
    post('/doppioni-scartati'),
    del('/doppioni-scartati'),
  ]),
  // sito
  w('nuova_pagina_sito', 'sito', 'scrittura', 'Crea una pagina del sito', [post('/pagine-sito')]),
  w('modifica_pagina_sito', 'sito', 'scrittura', 'Modifica titolo o bozza di una pagina', [
    r('PATCH', `/pagine-sito/${SLUG}`),
    put(`/pagine-sito/${SLUG}/bozza`),
  ]),
  w('pubblica_pagina_sito', 'sito', 'importante', "Pubblica una pagina o torna all'originale", [
    post(`/pagine-sito/${SLUG}/pubblica`),
    post(`/pagine-sito/${SLUG}/originale`),
  ]),
  w('scarta_bozza_pagina', 'sito', 'irreversibile', 'Scarta la bozza di una pagina', [
    post(`/pagine-sito/${SLUG}/scarta`),
  ]),
  w('elimina_pagina_sito', 'sito', 'irreversibile', 'Elimina una pagina del sito', [del(`/pagine-sito/${SLUG}`)]),
  w('ripristina_versione', 'sito', 'importante', 'Ripristina una versione salvata', [
    post(`/versioni/${ID}/ripristina`),
  ]),
  w('menu', 'sito', 'importante', 'Cambia il menu del sito', [put('/menu')]),
  w('guida_e_zaino', 'sito', 'scrittura', 'Guida delle uscite e liste dello zaino', [put('/guida'), put('/zaino')]),
  w('funzioni_del_sito', 'sito', 'importante', 'Accende o spegne una funzione (mai il connettore)', [
    put('/impostazioni/funzioni'),
  ]),
  w('impostazioni_varie', 'sito', 'scrittura', 'Stagioni del tema e quiz', [
    put('/impostazioni/stagioni'),
    put('/impostazioni/quiz'),
  ]),
  w('paypal', 'sito', 'importante', 'Nome paypal.me per le quote', [put('/impostazioni/paypal')]),
  w('avviso', 'sito', 'importante', 'Pubblica un avviso per i soci', [post('/avvisi')]),
  w('togli_avviso', 'sito', 'irreversibile', 'Toglie un avviso', [del(`/avvisi/${ID}`)]),
  w('documento', 'sito', 'scrittura', 'Aggiunge un documento (link)', [post('/documenti')]),
  w('togli_documento', 'sito', 'irreversibile', 'Toglie un documento', [del(`/documenti/${ID}`)]),
  w('stato_proposta', 'sito', 'scrittura', 'Cambia lo stato di una proposta', [post(`/proposte/${ID}/stato`)]),
  w('elimina_proposta', 'sito', 'irreversibile', 'Elimina una proposta', [del(`/proposte/${ID}`)]),
  w('elimina_foto', 'sito', 'irreversibile', 'Elimina una foto non usata', [del('/foto/:nome')]),
  // statistiche e gioco
  w('obiettivi_del_gioco', 'statistiche', 'scrittura', 'Obiettivi annuali del gioco', [put('/gioco/obiettivi')]),
  w('badge_speciale', 'statistiche', 'scrittura', 'Crea o modifica un badge speciale', [
    post('/badge-speciali'),
    put(`/badge-speciali/${ID}`),
  ]),
  w('elimina_badge_speciale', 'statistiche', 'irreversibile', 'Elimina un badge speciale', [
    del(`/badge-speciali/${ID}`),
  ]),
  w('scrivi_wrapped', 'statistiche', 'importante', 'Scrive le differenze nel foglio Wrapped', [
    post('/wrapped/differenze'),
  ]),
  // strumenti
  w('copia_sui_fogli', 'strumenti', 'scrittura', 'Copia ora sui fogli della vecchia app', [post('/copia-fogli')]),
  w('importa', 'strumenti', 'importante', 'Importa lo storico presenze o il registro della vecchia app', [
    post('/storico-presenze/importa'),
    post('/vecchia-app/importa'),
  ]),
];

export const STRUMENTI: readonly Strumento[] = [...LETTURE, ...SCRITTURE];

/** Rotte del pannello che il connettore non usa mai, con il motivo (spec connettore-mcp "Azioni escluse"). */
export const ESCLUSE: readonly Esclusa[] = [
  { ...post(`/soci/${ID}/reset`), motivo: 'password: solo dal pannello' },
  { ...del(`/soci/${ID}/collegamenti/google`), motivo: 'collegamento Google: solo dal pannello' },
  { ...post('/email-prova'), motivo: "manda un'email a un indirizzo qualsiasi: solo dal pannello" },
  { ...get(`/eventi/${ID}/diretta`), motivo: 'collegamento in diretta (WebSocket) del telefono al ritrovo' },
  { ...get('/richieste/:id/ricevuta'), motivo: 'file della ricevuta: si apre dal pannello' },
  { ...get(`/rinnovi/${ID}/ricevuta`), motivo: 'file della ricevuta: si apre dal pannello' },
  { ...post('/foto'), motivo: 'caricamento di un file: dal pannello' },
  { ...post('/tracce'), motivo: 'caricamento di un file: dal pannello' },
  { ...get('/connettore'), motivo: 'card del connettore stesso: solo dal sito' },
  { ...del('/connettore/collegamenti'), motivo: 'scollegare gli assistenti: solo dal sito' },
];

/** Strumenti che il connettore espone oggi: quelli con `richiesta`. */
export const strumentiAttivi = (): Strumento[] => STRUMENTI.filter((x) => x.richiesta);
