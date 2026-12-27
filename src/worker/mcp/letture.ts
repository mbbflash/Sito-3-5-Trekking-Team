import { z } from 'zod';
import { normalizza } from '../soci-foglio';
import { A, ErroreRotta, get, ID, id, post, q, s, slug, SLUG, type Strumento } from './tipi';

// Letture del catalogo del connettore (change connettore-mcp-direttivo): rotte GET del pannello e anteprime senza
// effetti. Livello "lettura": rispondono subito, senza passaggi in più, tranne "contatti" che si conferma nel sito.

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

export const LETTURE: Strumento[] = [
  s({
    nome: 'eventi_elenco',
    area: 'eventi',
    livello: 'lettura',
    titolo: 'Elenco degli eventi',
    descrizione: 'Eventi e uscite del pannello, bozze comprese: da oggi in poi, oppure anche quelli passati.',
    input: z.object({
      passate: z.boolean().optional().describe('anche gli eventi già passati'),
    }),
    rotte: [get('/eventi')],
    richiesta: (a) => ({
      metodo: 'GET',
      percorso: `${A}/eventi${q({ passate: a.passate })}`,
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
      'usa lo strumento "contatti". Per trovare una persona usa "cerca".',
    input: z.object({ cerca: z.string().max(80).optional().describe('nome o cognome, anche solo una parte') }),
    rotte: [get('/soci')],
    richiesta: () => ({ metodo: 'GET', percorso: `${A}/soci` }),
    dopo: (dati, a) => {
      const parole = normalizza(a.cerca ?? '').split(' ');
      return Array.isArray(dati)
        ? (dati as { nome: string; cognome: string }[]).filter((x) => {
            const chi = normalizza(`${x.nome} ${x.cognome}`);
            return parole.every((p) => chi.includes(p));
          })
        : dati;
    },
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
      "la persona te li chiede: è l'unico strumento che restituisce contatti. La prima chiamata dà un link al sito: i " +
      'contatti arrivano, una volta sola, richiamando con gli stessi argomenti dopo che la persona ha confermato lì.',
    input: z.object({ socio_id: id.optional(), evento_id: id.optional() }),
    rotte: [get('/soci'), get(`/eventi/${ID}/iscritti`)],
    contatti: true,
    confermaSito: true,
    riepilogo: async (a, l) => {
      if (a.evento_id) {
        const e = (await l<{ id: number; titolo: string; data: string }[]>(`${A}/eventi?passate=1`)).find(
          (x) => x.id === a.evento_id,
        );
        const n = (await l<unknown[]>(`${A}/eventi/${a.evento_id}/iscritti`)).length;
        const quale = e ? `"${e.titolo}" del ${e.data.split('-').reverse().join('/')}` : `l'evento ${a.evento_id}`;
        return `Email e telefono di ${n === 1 ? 'una persona iscritta' : `${n} persone iscritte`} a ${quale}.`;
      }
      if (!a.socio_id) throw new ErroreRotta('Indica socio_id oppure evento_id.', 400);
      const p = (await l<{ id: number; nome: string; cognome: string }[]>(`${A}/soci`)).find(
        (x) => x.id === a.socio_id,
      );
      if (!p) throw new ErroreRotta('Socio non trovato: cercalo con soci_elenco.', 404);
      return `Email e telefono di ${p.nome} ${p.cognome}.`;
    },
    soloNelSito: async () =>
      'Se confermi, questi dati arrivano all’assistente e quindi anche al servizio che lo fa funzionare.',
    richiesta: (a) =>
      a.evento_id
        ? { metodo: 'GET', percorso: `${A}/eventi/${a.evento_id}/iscritti` }
        : { metodo: 'GET', percorso: `${A}/soci` },
    dopo: (dati, a) => {
      if (!Array.isArray(dati)) return dati;
      // degli iscritti escono solo i dati nominati nel riepilogo, non contatto di emergenza e zona di partenza
      if (a.evento_id)
        return (dati as Record<string, unknown>[]).map((x) => ({
          id: x.id,
          nome: x.nome,
          email: x.email,
          telefono: x.telefono,
          in_attesa: x.in_attesa,
        }));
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
  // change ricevute-direttivo: solo l'elenco, senza codice fiscale né indirizzo; emissione, PDF e firma dal pannello
  s({
    nome: 'ricevute_elenco',
    area: 'soci',
    livello: 'lettura',
    titolo: 'Ricevute di donazione e di quota',
    descrizione:
      'Le ricevute emesse in un anno (di default quello in corso): numero, tipo, nome, importo in centesimi, data, ' +
      'mezzo di pagamento e se è annullata. Codice fiscale e indirizzo non ci sono; emettere, annullare e scaricare ' +
      'il PDF si fa dal pannello. Risponde 404 se la funzione "Ricevute" è spenta.',
    input: z.object({ anno: z.number().int().min(2000).max(2100).optional().describe('anno di emissione') }),
    rotte: [get('/ricevute')],
    richiesta: (a) => ({ metodo: 'GET', percorso: `${A}/ricevute${q({ anno: a.anno })}` }),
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
      'Pagine degli eventi con una pagina, guida delle uscite, liste dello zaino, PayPal, stagioni del tema, foto ' +
      'caricate ma non usate, proposte dei soci, documenti, avvisi, interruttori delle funzioni del sito.',
    input: z.object({
      vista: z.enum([
        'pagine',
        'guida',
        'zaino',
        'paypal',
        'stagioni',
        'foto_non_usate',
        'proposte',
        'documenti',
        'avvisi',
        'funzioni',
      ]),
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
    // documenti, avvisi e funzioni si leggono dalle stesse rotte dell'area soci
    richiesta: (a) => ({
      metodo: 'GET',
      percorso:
        a.vista === 'documenti' || a.vista === 'avvisi'
          ? `/api/${a.vista}`
          : a.vista === 'funzioni'
            ? '/api/impostazioni'
            : `${A}/${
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
      'Cosa verrebbe importato, senza importare nulla: lo storico delle presenze da un foglio Google già collegato al sito (link).',
    input: z.object({ link: z.string().url().max(500) }),
    rotte: [post('/storico-presenze/anteprima')],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/storico-presenze/anteprima`, corpo: { link: a.link } }),
  }),
];
