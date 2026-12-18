import { z } from 'zod';
import {
  arrivoZ,
  avvisoZ,
  azioneAicsZ,
  badgeSpecialeZ,
  documentoZ,
  emailPersonaZ,
  eventoZ,
  iscrittoDirettivoZ,
  modificaSocioZ,
  nuovoSocioZ,
  obiettiviZ,
  presenzeUscitaZ,
  riconoscimentoZ,
  scartaDoppioniZ,
  schedaSocioZ,
  statoPropostaZ,
  statoUscitaZ,
  storicoPresenzeZ,
  differenzeWrappedZ,
} from '../../shared/schemi';
import {
  A,
  dataIt,
  del,
  ErroreRotta,
  ID,
  id,
  nessuno,
  patch,
  post,
  put,
  r,
  s,
  slug,
  SLUG,
  type Annulla,
  type Area,
  type Chiamata,
  type Lettore,
  type Livello,
  type Rotta,
  type Strumento,
} from './tipi';

// Scritture del catalogo del connettore (change connettore-mcp-direttivo, design decisione 4).
// - scrittura: parte subito e si annulla per 10 minuti (`annulla`), oppure dice perché non si può (`annulla.no`);
// - importante: prima un'anteprima (`riepilogo`) con un codice, poi l'azione con lo stesso codice;
// - irreversibile: solo con la conferma nel sito (PR 3: per ora nel catalogo, non attive).
// Ogni strumento chiama la stessa rotta del pannello, quindi controlli, registro, email e fogli restano quelli.

// ----- letture di supporto (per riepiloghi, annulla e campi da non perdere) -----

interface RigaEvento {
  id: number;
  titolo: string;
  tipo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  ore: number | null;
  descrizione: string | null;
  posti: number | null;
  aperto_non_soci: number;
  prezzo: number | null;
  scadenza: string | null;
  lista_attesa: string | null;
  conferma_subentro: number;
  stato: string;
  bozza: number;
  iscritti: number;
  in_attesa: number;
  contatto_giorno: string | null;
}

interface RigaIscritto {
  id: number;
  nome: string;
  in_attesa: number;
  assente: number;
  nota_direttivo: string | null;
  disdetto: string | null;
  partenza: number;
  passaggio_id: number | null;
}

interface RigaSocio {
  id: number;
  nome: string;
  cognome: string;
  tessera: string | null;
  quota_anno: number | null;
  socio: number;
  volontario: number;
  email: string;
  email_altre: string[];
  tessera_preparata: number;
  tessera_consegnata: number;
  nota: string | null;
  ritrovo_abituale: string | null;
  passaggio_abituale: number | null;
}

async function evento(l: Lettore, idEvento: number): Promise<RigaEvento> {
  const e = (await l<RigaEvento[]>(`${A}/eventi-tutti`)).find((x) => x.id === idEvento);
  if (!e) throw new ErroreRotta('Evento non trovato: cercalo con eventi_elenco.', 404);
  return e;
}

const nomeEvento = (e: Pick<RigaEvento, 'titolo' | 'data'>) => `"${e.titolo}" del ${dataIt(e.data)}`;

async function iscritto(l: Lettore, idEvento: number, idIscrizione: number): Promise<RigaIscritto> {
  const i = (await l<RigaIscritto[]>(`${A}/eventi/${idEvento}/iscritti`)).find((x) => x.id === idIscrizione);
  if (!i)
    throw new ErroreRotta('Iscrizione non trovata in questo evento: guarda evento_dettaglio vista iscritti.', 404);
  return i;
}

async function socio(l: Lettore, idSocio: number): Promise<RigaSocio> {
  const u = (await l<RigaSocio[]>(`${A}/soci`)).find((x) => x.id === idSocio);
  if (!u) throw new ErroreRotta('Socio non trovato: cercalo con soci_elenco.', 404);
  return u;
}

const nomeSocio = (u: Pick<RigaSocio, 'nome' | 'cognome'>) => `${u.nome} ${u.cognome}`.trim();

/** Avviso sulle email che partono, nella forma delle anteprime. */
const email = (n: number, chi: string) =>
  n > 0 ? `Riceveranno un'email ${n} ${n === 1 ? 'persona' : 'persone'} (${chi}).` : 'Nessuna email in partenza.';

/** Campi che cambiano tra due oggetti, come "campo: prima → dopo". */
function differenze(prima: Record<string, unknown>, dopo: Record<string, unknown>, nomi: Record<string, string>) {
  const v = (x: unknown) => (x === null || x === undefined || x === '' ? '(vuoto)' : String(x));
  return Object.keys(dopo)
    .filter((k) => k in nomi && v(prima[k]) !== v(dopo[k]))
    .map((k) => `- ${nomi[k]}: ${v(prima[k])} → ${v(dopo[k])}`);
}

/** Lo stesso oggetto senza alcune chiavi (quelle che vanno nel percorso della rotta, non nel corpo). */
function senza<T extends object, K extends keyof T>(o: T, ...chiavi: K[]): Omit<T, K> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !chiavi.includes(k as K))) as Omit<T, K>;
}

/** Solo i campi di `dopo` diversi da `prima`: le rotte del pannello lasciano invariato ciò che non arriva. */
function cambiati<T extends Record<string, unknown>>(prima: T, dopo: T): Partial<T> {
  const out: Partial<T> = {};
  for (const k of Object.keys(dopo) as (keyof T)[])
    if (JSON.stringify(prima[k] ?? null) !== JSON.stringify(dopo[k] ?? null)) out[k] = dopo[k];
  return out;
}

/**
 * Annulla per le creazioni: l'elenco delle cose simili prima e dopo; annullare cancella quelle nuove. Se nel frattempo
 * qualcuno le ha toccate, l'elenco non coincide più e l'annullamento si ferma.
 */
function creazione<A, R extends { id?: number | string }>(
  elenco: (a: A, l: Lettore) => Promise<R[]>,
  cancella: (riga: R) => Chiamata,
): Annulla<A> {
  return {
    leggi: elenco,
    inversa: (prima, dopo) => {
      const vecchi = new Set((prima as R[]).map((x) => x.id));
      return (dopo as R[]).filter((x) => !vecchi.has(x.id)).map(cancella);
    },
  };
}

// ----- schemi degli argomenti -----

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const data = z.string().regex(DATA, 'data nel formato AAAA-MM-GG');

const campiEvento = {
  titolo: z.string().min(1).max(150),
  tipo: z.enum(['escursione', 'evento']),
  data: data.describe('giorno, AAAA-MM-GG'),
  ora: z.string().max(5).describe('ora del ritrovo, per esempio 08:30'),
  ritrovo: z.string().max(200).describe('luogo del ritrovo'),
  difficolta: z.string().max(20).describe('per esempio T, E, EE, Medio-Difficile'),
  km: z.number().positive().max(200),
  dislivello: z.number().int().min(0).max(10000).describe('metri di dislivello positivo'),
  ore: z.number().positive().max(48).describe('ore di cammino'),
  descrizione: z.string().max(3000),
  posti: z.number().int().positive().nullable().describe('posti disponibili, null = nessun limite'),
  aperto_non_soci: z.boolean().describe('si possono iscrivere anche gli ospiti'),
  prezzo: z.number().min(0).nullable().describe('euro, null = gratis'),
  scadenza: data.nullable().describe('ultimo giorno per iscriversi, null = fino al giorno prima'),
  lista_attesa: z.enum(['no', 'soci', 'tutti']),
  conferma_subentro: z.boolean().describe("chi subentra dalla lista d'attesa deve confermare"),
  contatto_giorno: z.string().max(120).describe("chi chiamare il giorno dell'uscita"),
  iscrizioni_dal: z
    .string()
    .max(16)
    .describe('apertura delle iscrizioni in ora italiana, AAAA-MM-GGTHH:MM; vuoto = già aperte'),
};

const altriCampiEvento = senza(campiEvento, 'titolo', 'data');

/** Tutti i campi facoltativi: l'assistente manda solo quelli da cambiare. */
function opzionali<T extends Record<string, z.ZodType>>(o: T): { [K in keyof T]: z.ZodOptional<T[K]> } {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.optional()])) as {
    [K in keyof T]: z.ZodOptional<T[K]>;
  };
}

const NOMI_EVENTO: Record<string, string> = {
  titolo: 'titolo',
  tipo: 'tipo',
  data: 'data',
  ora: 'ora',
  ritrovo: 'ritrovo',
  difficolta: 'difficoltà',
  km: 'km',
  dislivello: 'dislivello',
  ore: 'ore di cammino',
  descrizione: 'descrizione',
  posti: 'posti',
  aperto_non_soci: 'aperto agli ospiti',
  prezzo: 'prezzo',
  scadenza: 'chiusura iscrizioni',
  lista_attesa: "lista d'attesa",
  conferma_subentro: 'conferma del subentro',
  contatto_giorno: 'contatto del giorno',
};

/** I campi che POST /eventi riscrive sempre: per una modifica vanno ripresi dall'evento così com'è. */
const SEMPRE = [
  'titolo',
  'tipo',
  'data',
  'ora',
  'ritrovo',
  'difficolta',
  'km',
  'dislivello',
  'ore',
  'descrizione',
  'posti',
  'aperto_non_soci',
  'prezzo',
  'scadenza',
  'lista_attesa',
  'conferma_subentro',
] as const;

const blocchi = z
  .array(z.record(z.string(), z.unknown()))
  .max(200)
  .describe('blocchi della pagina, nello stesso formato restituito dalla lettura della bozza');

const iscrizione = { evento_id: id.describe("id dell'evento"), iscrizione_id: id.describe("id dell'iscrizione") };

// ----- strumenti attivi: scritture e importanti -----

const EVENTI: Strumento[] = [
  s({
    nome: 'crea_evento',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Crea un evento in bozza',
    descrizione:
      'Crea un evento o un\'uscita in bozza: i soci non lo vedono finché non lo pubblichi con "pubblica_evento". ' +
      'Servono titolo e data; il resto si può aggiungere dopo con "modifica_evento".',
    input: z.object({ titolo: campiEvento.titolo, data: campiEvento.data, ...opzionali(altriCampiEvento) }),
    rotte: [post('/eventi')],
    corpo: eventoZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi`, corpo: { ...a, bozza: 1 } }),
    annulla: creazione(
      async (a: { titolo: string; data: string }, l) =>
        (await l<RigaEvento[]>(`${A}/eventi-tutti`)).filter((e) => e.titolo === a.titolo && e.data === a.data),
      (e) => ({ metodo: 'DELETE', percorso: `${A}/eventi/${e.id}` }),
    ),
  }),
  s({
    nome: 'modifica_evento',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Modifica i dati di un evento',
    descrizione:
      'Cambia solo i campi indicati, gli altri restano come sono. Se cambiano data, ora o ritrovo di un evento ' +
      "pubblicato, iscritti e lista d'attesa ricevono un'email: l'anteprima dice quante persone.",
    input: z.object({ id: id.describe("id dell'evento"), ...opzionali(campiEvento) }),
    rotte: [post('/eventi')],
    corpo: eventoZ,
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      const nuovi = senza(a, 'id');
      const ora = { ...e, aperto_non_soci: !!e.aperto_non_soci, conferma_subentro: !!e.conferma_subentro };
      const righe = differenze(ora as unknown as Record<string, unknown>, nuovi, NOMI_EVENTO);
      if (a.iscrizioni_dal !== undefined)
        righe.push(`- apertura iscrizioni: ${a.iscrizioni_dal ? a.iscrizioni_dal.replace('T', ' alle ') : 'subito'}`);
      if (!righe.length) return `Nessun campo di ${nomeEvento(e)} cambia.`;
      const avviso =
        !e.bozza &&
        ((a.data !== undefined && a.data !== e.data) ||
          (a.ora !== undefined && a.ora !== (e.ora ?? '')) ||
          (a.ritrovo !== undefined && a.ritrovo !== (e.ritrovo ?? '')));
      return [
        `Modifica di ${nomeEvento(e)}:`,
        ...righe,
        avviso ? email(e.iscritti + e.in_attesa, "iscritti e lista d'attesa") : 'Nessuna email in partenza.',
      ].join('\n');
    },
    richiesta: async (a, l) => {
      const e = await evento(l, a.id);
      const base = Object.fromEntries(SEMPRE.map((k) => [k, e[k]]));
      return { metodo: 'POST', percorso: `${A}/eventi`, corpo: { ...base, ...a, id: a.id } };
    },
  }),
  s({
    nome: 'pubblica_evento',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Pubblica un evento o la sua pagina',
    descrizione:
      'Con "evento" una bozza diventa visibile nel calendario dei soci. Con "pagina" la bozza della pagina ' +
      "dell'evento diventa quella che vedono tutti (si salva anche una versione nello storico).",
    input: z.object({
      id: id.describe("id dell'evento"),
      cosa: z.enum(['evento', 'pagina']),
      nota: z.string().max(200).optional().describe('nota per lo storico delle versioni (solo pagina)'),
    }),
    rotte: [post(`/eventi/${ID}/pubblica`), post(`/eventi/${ID}/pagina/pubblica`)],
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      if (a.cosa === 'pagina')
        return `La bozza della pagina di ${nomeEvento(e)} diventa la pagina visibile a tutti. Nessuna email in partenza.`;
      if (!e.bozza) return `${nomeEvento(e)} è già pubblicato: non cambia nulla.`;
      return `${nomeEvento(e)} esce dalla bozza e compare nel calendario dei soci. Nessuna email in partenza.`;
    },
    richiesta: (a) =>
      a.cosa === 'pagina'
        ? { metodo: 'POST', percorso: `${A}/eventi/${a.id}/pagina/pubblica`, corpo: { nota: a.nota ?? '' } }
        : { metodo: 'POST', percorso: `${A}/eventi/${a.id}/pubblica` },
  }),
  s({
    nome: 'nascondi_pagina_evento',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Nasconde la pagina di un evento',
    descrizione: "La pagina dell'evento non si vede più; l'evento resta nel calendario.",
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [post(`/eventi/${ID}/pagina/nascondi`)],
    riepilogo: async (a, l) =>
      `La pagina di ${nomeEvento(await evento(l, a.id))} non sarà più visibile; l'evento resta nel calendario.`,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi/${a.id}/pagina/nascondi` }),
  }),
  s({
    nome: 'modifica_bozza_evento',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Modifica la bozza della pagina di un evento',
    descrizione:
      'Salva i blocchi della bozza della pagina (leggili prima con evento_dettaglio vista bozza). La pagina ' +
      'visibile non cambia finché non la pubblichi con pubblica_evento cosa "pagina".',
    input: z.object({ id: id.describe("id dell'evento"), blocchi }),
    rotte: [put(`/eventi/${ID}/pagina/bozza`)],
    richiesta: (a) => ({ metodo: 'PUT', percorso: `${A}/eventi/${a.id}/pagina/bozza`, corpo: { blocchi: a.blocchi } }),
    annulla: {
      leggi: async (a, l) => (await l<{ blocchi: unknown }>(`${A}/eventi/${a.id}/bozza`)).blocchi,
      inversa: (prima, _dopo, a) => [
        { metodo: 'PUT', percorso: `${A}/eventi/${a.id}/pagina/bozza`, corpo: { blocchi: prima } },
      ],
    },
  }),
  s({
    nome: 'stato_evento',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Rimanda un evento o lo rimette in programma',
    descrizione:
      "Segna un evento come rimandato oppure di nuovo in programma. Iscritti e lista d'attesa ricevono un'email. " +
      'Per annullare un\'uscita usa "annulla_evento".',
    input: z.object({ id: id.describe("id dell'evento"), stato: z.enum(['rimandata', 'in_programma']) }),
    rotte: [post(`/eventi/${ID}/stato`)],
    corpo: statoUscitaZ,
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      const nuovo = a.stato === 'rimandata' ? 'rimandato' : 'di nuovo in programma';
      if ((e.stato || 'in_programma') === a.stato) return `${nomeEvento(e)} è già ${nuovo}: non cambia nulla.`;
      return `${nomeEvento(e)} diventa ${nuovo}. ${email(e.iscritti + e.in_attesa, "iscritti e lista d'attesa")}`;
    },
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/eventi/${a.id}/stato`,
      corpo: { stato: a.stato === 'rimandata' ? 'rimandata' : '' },
    }),
  }),
  s({
    nome: 'copia_evento_sul_foglio',
    area: 'eventi',
    livello: 'scrittura',
    titolo: "Ricopia gli iscritti sul foglio dell'evento",
    descrizione: 'Crea o aggiorna il foglio Google con gli iscritti di un evento pubblicato.',
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [post(`/eventi/${ID}/foglio`)],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi/${a.id}/foglio` }),
    annulla: { no: 'il foglio si rifà sempre dai dati del sito: non c’è nulla da rimettere' },
  }),
  s({
    nome: 'aggiorna_iscritto',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Presenza, nota e auto di un iscritto',
    descrizione:
      "Segna un iscritto presente o assente (dal giorno dell'uscita), scrive la nota del direttivo, dice se va " +
      'direttamente alla partenza o con chi viaggia. Manda solo i campi da cambiare.',
    input: z.object({
      ...iscrizione,
      presente: z.boolean().optional(),
      nota_direttivo: z.string().max(500).optional().describe('vuota = cancella la nota'),
      partenza: z.boolean().optional().describe('va direttamente alla partenza'),
      passaggio_id: z.number().int().min(0).optional().describe("iscrizione dell'autista, 0 = nessuno"),
    }),
    rotte: [post(`/iscrizioni/${ID}/direttivo`)],
    corpo: iscrittoDirettivoZ,
    richiesta: (a) => {
      const corpo = senza(a, 'evento_id', 'iscrizione_id');
      return { metodo: 'POST', percorso: `${A}/iscrizioni/${a.iscrizione_id}/direttivo`, corpo };
    },
    annulla: {
      leggi: async (a, l) => {
        const i = await iscritto(l, a.evento_id, a.iscrizione_id);
        return {
          presente: !i.assente,
          nota_direttivo: i.nota_direttivo ?? '',
          partenza: !!i.partenza,
          passaggio_id: i.passaggio_id ?? 0,
        };
      },
      inversa: (prima, dopo, a) => [
        {
          metodo: 'POST',
          percorso: `${A}/iscrizioni/${a.iscrizione_id}/direttivo`,
          corpo: cambiati(dopo as Record<string, unknown>, prima as Record<string, unknown>),
        },
      ],
    },
  }),
  s({
    nome: 'disdici_iscritto',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Segna la disdetta di un iscritto',
    descrizione:
      "Segna che un iscritto non viene più (o toglie la disdetta). Il suo posto passa al primo della lista d'attesa.",
    input: z.object({ ...iscrizione, disdetto: z.boolean().describe('false = toglie la disdetta') }),
    rotte: [post(`/iscrizioni/${ID}/direttivo`)],
    corpo: iscrittoDirettivoZ,
    riepilogo: async (a, l) => {
      const e = await evento(l, a.evento_id);
      const i = await iscritto(l, a.evento_id, a.iscrizione_id);
      if (!!i.disdetto === a.disdetto) return `Per ${i.nome} non cambia nulla.`;
      if (!a.disdetto) return `${i.nome} torna tra gli iscritti di ${nomeEvento(e)}.`;
      const coda = !i.in_attesa && e.in_attesa > 0;
      return (
        `${i.nome} risulta disdetto per ${nomeEvento(e)}.` +
        (coda ? " Il primo della lista d'attesa prende il posto e riceve un'email." : '')
      );
    },
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/iscrizioni/${a.iscrizione_id}/direttivo`,
      corpo: { disdetto: a.disdetto },
    }),
  }),
  s({
    nome: 'togli_iscritto',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Toglie un iscritto da un evento',
    descrizione: "Cancella l'iscrizione. Il posto passa al primo della lista d'attesa.",
    input: z.object(iscrizione),
    rotte: [r('DELETE', `/iscrizioni/${ID}`)],
    riepilogo: async (a, l) => {
      const e = await evento(l, a.evento_id);
      const i = await iscritto(l, a.evento_id, a.iscrizione_id);
      const coda = !i.in_attesa && e.in_attesa > 0;
      return (
        `L'iscrizione di ${i.nome} a ${nomeEvento(e)} viene cancellata, nota compresa.` +
        (coda ? " Il primo della lista d'attesa prende il posto e riceve un'email." : '')
      );
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/iscrizioni/${a.iscrizione_id}` }),
  }),
  s({
    nome: 'conferma_iscrizione',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Conferma il posto di chi è subentrato',
    descrizione: "Conferma il posto al posto di un socio subentrato dalla lista d'attesa.",
    input: z.object(iscrizione),
    rotte: [post(`/iscrizioni/${ID}/conferma`)],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/iscrizioni/${a.iscrizione_id}/conferma` }),
    annulla: { no: 'la scadenza della conferma, una volta tolta, non si può rimettere' },
  }),
  s({
    nome: 'tutti_presenti',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Segna tutti presenti',
    descrizione: "Segna presenti tutti gli iscritti di un'uscita (dal giorno dell'uscita).",
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [post(`/eventi/${ID}/presenze`)],
    corpo: presenzeUscitaZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi/${a.id}/presenze`, corpo: { tutti_presenti: true } }),
    annulla: {
      leggi: async (a, l) =>
        (await l<RigaIscritto[]>(`${A}/eventi/${a.id}/iscritti`))
          .filter((i) => i.assente)
          .map((i) => i.id)
          .sort((x, y) => x - y),
      inversa: (prima) =>
        (prima as number[]).map((i) => ({
          metodo: 'POST' as const,
          percorso: `${A}/iscrizioni/${i}/direttivo`,
          corpo: { presente: false },
        })),
    },
  }),
  s({
    nome: 'presenze_a_posto',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Presenze a posto',
    descrizione:
      "Chiude il registro presenze di un'uscita: le presenze diventano definitive e vanno nel foglio Wrapped, se " +
      "collegato. Se l'uscita non ha le ore di cammino, indicale.",
    input: z.object({ id: id.describe("id dell'evento"), ore: z.number().positive().max(48).optional() }),
    rotte: [post(`/eventi/${ID}/presenze`)],
    corpo: presenzeUscitaZ,
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      return (
        `Le presenze di ${nomeEvento(e)} vengono segnate come controllate e scritte nel foglio Wrapped, se ` +
        `collegato.${a.ore ? ` Ore di cammino: ${a.ore}.` : ''}`
      );
    },
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/eventi/${a.id}/presenze`,
      corpo: { a_posto: true, ...(a.ore ? { ore: a.ore } : {}) },
    }),
  }),
  s({
    nome: 'segna_arrivo',
    area: 'eventi',
    livello: 'scrittura',
    titolo: 'Segna un arrivo al ritrovo',
    descrizione: "Segna che un iscritto è arrivato al ritrovo (o toglie l'arrivo). Vale solo il giorno dell'uscita.",
    input: z.object({ ...iscrizione, arrivato: z.boolean() }),
    rotte: [post(`/eventi/${ID}/arrivi`)],
    corpo: arrivoZ,
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/eventi/${a.evento_id}/arrivi`,
      corpo: { iscrizione: a.iscrizione_id, arrivato: a.arrivato, quando: Date.now() },
    }),
    annulla: { no: 'si corregge con un altro segna_arrivo con "arrivato" opposto' },
  }),
];

const SOCI: Strumento[] = [
  s({
    nome: 'nuovo_socio',
    area: 'soci',
    livello: 'importante',
    titolo: 'Crea un socio',
    descrizione:
      'Aggiunge una persona iscritta di persona. La password iniziale non passa dal connettore: per farla entrare ' +
      "si usa l'email di primo accesso.",
    input: z.object({
      nome: z.string().min(1).max(80),
      cognome: z.string().min(1).max(80),
      email: z.string().email().max(200),
      telefono: z.string().max(30).optional(),
    }),
    rotte: [post('/soci')],
    corpo: nuovoSocioZ,
    riepilogo: async (a) =>
      `Nasce l'account di ${a.nome} ${a.cognome} (${a.email}) con la quota dell'anno in corso, e la sua riga nel ` +
      'foglio soci. Nessuna email in partenza.',
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/soci`, corpo: a }),
  }),
  s({
    nome: 'modifica_socio',
    area: 'soci',
    livello: 'importante',
    titolo: 'Tessera, quota e ruoli di un socio',
    descrizione:
      'Tipo di tessera, anno della quota pagata, ruoli Socio e Volontario. Il ruolo Direttivo e la disattivazione ' +
      'si cambiano solo dal sito.',
    input: z.object({
      id: id.describe('id del socio'),
      tessera: z.enum(['partecipante', 'sostenitore']).optional(),
      quota_anno: z.number().int().min(2000).max(2100).nullable().optional().describe('null = nessuna quota'),
      socio: z.boolean().optional(),
      volontario: z.boolean().optional(),
    }),
    rotte: [post(`/soci/${ID}`)],
    corpo: modificaSocioZ,
    riepilogo: async (a, l) => {
      const u = await socio(l, a.id);
      const nuovi = senza(a, 'id');
      const righe = differenze(
        { ...u, socio: !!u.socio, volontario: !!u.volontario } as unknown as Record<string, unknown>,
        nuovi,
        { tessera: 'tessera', quota_anno: 'quota pagata', socio: 'ruolo Socio', volontario: 'ruolo Volontario' },
      );
      return righe.length
        ? [`Modifica di ${nomeSocio(u)}:`, ...righe].join('\n')
        : `Per ${nomeSocio(u)} non cambia nulla.`;
    },
    richiesta: (a) => {
      const { id: idSocio, ...corpo } = a;
      return { metodo: 'POST', percorso: `${A}/soci/${idSocio}`, corpo };
    },
  }),
  s({
    nome: 'email_socio',
    area: 'soci',
    livello: 'importante',
    titolo: "Aggiunge un'email a un socio o cambia la principale",
    descrizione:
      'Con "aggiungi" la persona potrà entrare anche con questa email. Con "principale" una sua email secondaria ' +
      'diventa quella a cui scrive il sito.',
    input: z.object({
      id: id.describe('id del socio'),
      azione: z.enum(['aggiungi', 'principale']),
      email: z.string().email(),
    }),
    rotte: [post(`/soci/${ID}/email`), post(`/soci/${ID}/email/principale`)],
    corpo: emailPersonaZ,
    riepilogo: async (a, l) => {
      const u = await socio(l, a.id);
      return a.azione === 'aggiungi'
        ? `${nomeSocio(u)} potrà entrare anche con ${a.email}.`
        : `Le email del sito per ${nomeSocio(u)} andranno a ${a.email} invece che a ${u.email}.`;
    },
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/soci/${a.id}/email${a.azione === 'principale' ? '/principale' : ''}`,
      corpo: { email: a.email },
    }),
  }),
  s({
    nome: 'scheda_socio',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Tessera cartacea, nota e abitudini di un socio',
    descrizione:
      'Tessera preparata o consegnata, nota interna del direttivo, ritrovo abituale, con chi viaggia di solito. ' +
      'Manda solo i campi da cambiare.',
    input: z.object({
      id: id.describe('id del socio'),
      tessera_preparata: z.boolean().optional(),
      tessera_consegnata: z.boolean().optional(),
      nota: z.string().max(1000).optional().describe('vuota = cancella la nota'),
      ritrovo_abituale: z.string().max(80).optional(),
      passaggio_abituale: z.number().int().min(0).optional().describe('id del socio con cui viaggia, 0 = nessuno'),
    }),
    rotte: [post(`/soci/${ID}/scheda`)],
    corpo: schedaSocioZ,
    richiesta: (a) => {
      const { id: idSocio, ...corpo } = a;
      return { metodo: 'POST', percorso: `${A}/soci/${idSocio}/scheda`, corpo };
    },
    annulla: {
      leggi: async (a, l) => {
        const u = await socio(l, a.id);
        return {
          tessera_preparata: !!u.tessera_preparata,
          tessera_consegnata: !!u.tessera_consegnata,
          nota: u.nota ?? '',
          ritrovo_abituale: u.ritrovo_abituale ?? '',
          passaggio_abituale: u.passaggio_abituale ?? 0,
        };
      },
      inversa: (prima, _dopo, a) => [{ metodo: 'POST', percorso: `${A}/soci/${a.id}/scheda`, corpo: prima }],
    },
  }),
  s({
    nome: 'riconoscimento',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Dà un badge speciale o dei punti a un socio',
    descrizione:
      'Un badge speciale (id da statistiche vista gioco) oppure da 1 a 500 punti, con il motivo che il socio vedrà.',
    input: z.object({
      id: id.describe('id del socio'),
      badge: id.optional().describe('id del badge speciale'),
      punti: z.number().int().min(1).max(500).optional(),
      motivo: z.string().min(1).max(200),
    }),
    rotte: [post(`/soci/${ID}/riconoscimenti`)],
    corpo: riconoscimentoZ,
    richiesta: (a) => {
      const { id: idSocio, ...corpo } = a;
      return { metodo: 'POST', percorso: `${A}/soci/${idSocio}/riconoscimenti`, corpo };
    },
    annulla: creazione(
      (a: { id: number }, l) => l<{ id: number }[]>(`${A}/soci/${a.id}/riconoscimenti`),
      (x) => ({ metodo: 'DELETE', percorso: `${A}/riconoscimenti/${x.id}` }),
    ),
  }),
  s({
    nome: 'approva_adesione',
    area: 'soci',
    livello: 'importante',
    titolo: "Approva una richiesta d'adesione",
    descrizione:
      'Crea il socio dalla richiesta arrivata dal modulo del sito; il sito scrive la riga nel Libro Soci. La password ' +
      "iniziale non passa dal connettore: chi ha chiesto con Google entra con Google, gli altri con l'email di primo accesso.",
    input: z.object({ id: id.describe('id della richiesta') }),
    rotte: [post(`/richieste/${ID}/:azione{approva|rifiuta}`)],
    riepilogo: async (a, l) => {
      const ric = (
        await l<{ id: number; nome: string; cognome: string; email: string; tessera: string | null; stato: string }[]>(
          `${A}/richieste`,
        )
      ).find((x) => x.id === a.id);
      if (!ric) throw new ErroreRotta('Richiesta non trovata: guarda adesioni_e_rinnovi.', 404);
      if (ric.stato !== 'nuova') return `La richiesta di ${ric.nome} ${ric.cognome} è già ${ric.stato}.`;
      return (
        `Nasce il socio ${ric.nome} ${ric.cognome} (${ric.email}), tessera ${ric.tessera || 'partecipante'}, quota ` +
        "dell'anno in corso. Il sito scrive la riga nel foglio soci con il numero di tessera."
      );
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/richieste/${a.id}/approva` }),
  }),
  s({
    nome: 'adesione_su_aics',
    area: 'soci',
    livello: 'scrittura',
    titolo: "Segna l'iscrizione sul portale AICS",
    descrizione:
      'Per le richieste partecipante approvate: "copiato" quando hai copiato i dati, "fatto" quando il socio è ' +
      'inserito su AICS, "annulla" per togliere il segno. Il sito non parla con AICS.',
    input: z.object({ id: id.describe('id della richiesta'), azione: z.enum(['copiato', 'fatto', 'annulla']) }),
    rotte: [post(`/richieste/${ID}/aics`)],
    corpo: azioneAicsZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/richieste/${a.id}/aics`, corpo: { azione: a.azione } }),
    annulla: {
      leggi: async (a, l) =>
        !!(await l<{ id: number; aics: string | null }[]>(`${A}/richieste`)).find((x) => x.id === a.id)?.aics,
      inversa: (prima, dopo, a) =>
        prima === dopo
          ? []
          : [
              {
                metodo: 'POST',
                percorso: `${A}/richieste/${a.id}/aics`,
                corpo: { azione: prima ? 'fatto' : 'annulla' },
              },
            ],
    },
  }),
  s({
    nome: 'copia_adesione_sul_foglio',
    area: 'soci',
    livello: 'scrittura',
    titolo: "Ricopia un'adesione nel foglio soci",
    descrizione: "Riprova a scrivere nel foglio soci la riga di un'adesione approvata.",
    input: z.object({ id: id.describe('id della richiesta') }),
    rotte: [post('/richieste/:id/foglio')],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/richieste/${a.id}/foglio` }),
    annulla: { no: 'la riga nel foglio si corregge dal foglio stesso' },
  }),
  s({
    nome: 'registra_rinnovo',
    area: 'soci',
    livello: 'importante',
    titolo: 'Registra o scarta un rinnovo della quota',
    descrizione: 'Decide un rinnovo arrivato dal sito: "registrato" se il pagamento c\'è, "scartato" se no.',
    input: z.object({ id: id.describe('id del rinnovo'), stato: z.enum(['registrato', 'scartato']) }),
    rotte: [post(`/rinnovi/${ID}`)],
    riepilogo: async (a, l) => {
      const ri = (
        await l<{ id: number; nome?: string; cognome?: string; anno?: number; stato: string }[]>(`${A}/rinnovi`)
      ).find((x) => x.id === a.id);
      if (!ri) throw new ErroreRotta('Rinnovo non trovato: guarda adesioni_e_rinnovi.', 404);
      const chi = `${ri.nome ?? ''} ${ri.cognome ?? ''}`.trim() || 'il socio';
      return a.stato === 'registrato'
        ? `Il rinnovo di ${chi} viene registrato come pagato. La decisione non si può cambiare dal sito.`
        : `Il rinnovo di ${chi} viene scartato. La decisione non si può cambiare dal sito.`;
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/rinnovi/${a.id}`, corpo: { stato: a.stato } }),
  }),
  s({
    nome: 'richiesta_dati_gestita',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Segna come gestita una richiesta sui dati',
    descrizione: 'Una richiesta di un socio sui suoi dati (copia, correzione, cancellazione) è stata gestita.',
    input: z.object({ id: id.describe('id della richiesta sui dati') }),
    rotte: [post(`/richieste-dati/${ID}/gestita`)],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/richieste-dati/${a.id}/gestita` }),
    annulla: { no: 'resta nel registro chi l’ha gestita e quando' },
  }),
  s({
    nome: 'modifica_dal_foglio',
    area: 'soci',
    livello: 'importante',
    titolo: 'Approva o rifiuta una modifica arrivata dal foglio soci',
    descrizione: 'Le modifiche in attesa sono in foglio_soci. Approvata, il sito usa subito il valore nuovo.',
    input: z.object({ id: id.describe('id della modifica'), azione: z.enum(['approva', 'rifiuta']) }),
    rotte: [post(`/modifiche-foglio/${ID}/:azione{approva|rifiuta}`)],
    riepilogo: async (a, l) => {
      const m = (
        await l<{
          modifiche: {
            id: number;
            campo: string;
            valore: string | null;
            precedente: string | null;
            nome: string;
            cognome: string;
          }[];
        }>(`${A}/foglio-soci`)
      ).modifiche.find((x) => x.id === a.id);
      if (!m) throw new ErroreRotta('Modifica non trovata o già decisa.', 404);
      return a.azione === 'approva'
        ? `Per ${m.nome} ${m.cognome} il campo ${m.campo} passa da ${m.precedente ?? '(vuoto)'} a ${m.valore ?? '(vuoto)'}.`
        : `La modifica di ${m.campo} per ${m.nome} ${m.cognome} viene rifiutata; resta ${m.precedente ?? '(vuoto)'}.`;
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/modifiche-foglio/${a.id}/${a.azione}` }),
  }),
  s({
    nome: 'sincronizza_foglio_soci',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Sincronizza ora il foglio soci',
    descrizione:
      'Legge subito il foglio soci invece di aspettare il giro orario. Se il foglio toglierebbe troppi soci in una ' +
      'volta il sito si ferma: in quel caso si decide dal pannello.',
    input: nessuno,
    rotte: [post('/foglio-soci/sincronizza')],
    richiesta: () => ({ metodo: 'POST', percorso: `${A}/foglio-soci/sincronizza`, corpo: { forza: false } }),
    annulla: { no: 'il sito si allinea al foglio: si corregge il foglio e si sincronizza di nuovo' },
  }),
  s({
    nome: 'non_doppione',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Segna due o più soci come "non è un doppione"',
    descrizione: "L'avviso dei possibili doppioni non li propone più insieme.",
    input: z.object({ ids: z.array(id).min(2).max(20).describe('id dei soci') }),
    rotte: [post('/doppioni-scartati')],
    corpo: scartaDoppioniZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/doppioni-scartati`, corpo: { ids: a.ids } }),
    annulla: { no: 'dal sito si possono solo azzerare tutti insieme' },
  }),
];

const SITO: Strumento[] = [
  s({
    nome: 'nuova_pagina_sito',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Crea una pagina del sito',
    descrizione:
      'Nasce in bozza, con titolo e indirizzo (minuscole, numeri e trattini). Si riempie con modifica_pagina_sito.',
    input: z.object({ titolo: z.string().min(1).max(80), slug, nel_menu: z.boolean().optional() }),
    rotte: [post('/pagine-sito')],
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/pagine-sito`, corpo: a }),
    annulla: creazione(
      async (a: { slug: string }, l) =>
        (await l<{ slug: string; versione: number; stato: string }[]>(`${A}/pagine-sito`))
          .filter((p) => p.slug === a.slug)
          .map((p) => ({ ...p, id: p.slug })),
      (p) => ({ metodo: 'DELETE', percorso: `${A}/pagine-sito/${p.id}` }),
    ),
  }),
  s({
    nome: 'modifica_pagina_sito',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Modifica la bozza, il titolo o la voce nel menu di una pagina',
    descrizione:
      'Con "blocchi" salva la bozza (leggila prima con pagine_sito vista bozza); con titolo e nel_menu cambia ' +
      'titolo e menu delle pagine nuove. La pagina visibile cambia solo con pubblica_pagina_sito.',
    input: z.object({
      slug,
      blocchi: blocchi.optional(),
      titolo: z.string().min(1).max(80).optional(),
      nel_menu: z.boolean().optional(),
    }),
    rotte: [patch(`/pagine-sito/${SLUG}`), put(`/pagine-sito/${SLUG}/bozza`)],
    richiesta: async (a, l) => {
      if (a.blocchi === undefined)
        return {
          metodo: 'PATCH',
          percorso: `${A}/pagine-sito/${a.slug}`,
          corpo: { titolo: a.titolo, nel_menu: a.nel_menu },
        };
      if (a.titolo !== undefined || a.nel_menu !== undefined)
        throw new ErroreRotta('Una cosa alla volta: prima i blocchi, poi titolo e menu.', 400);
      const p = await l<{ versione: number }>(`${A}/pagine-sito/${a.slug}/bozza`);
      return {
        metodo: 'PUT',
        percorso: `${A}/pagine-sito/${a.slug}/bozza`,
        corpo: { versione: p.versione, blocchi: a.blocchi },
      };
    },
    annulla: {
      leggi: async (a, l) => {
        const p = await l<{ titolo: string; nel_menu: boolean; blocchi: unknown }>(`${A}/pagine-sito/${a.slug}/bozza`);
        return { titolo: p.titolo, nel_menu: p.nel_menu, blocchi: p.blocchi };
      },
      inversa: async (prima, _dopo, a, l) => {
        const p = prima as { titolo: string; nel_menu: boolean; blocchi: unknown };
        if (a.blocchi === undefined)
          return [
            {
              metodo: 'PATCH',
              percorso: `${A}/pagine-sito/${a.slug}`,
              corpo: { titolo: p.titolo, nel_menu: p.nel_menu },
            },
          ];
        const { versione } = await l<{ versione: number }>(`${A}/pagine-sito/${a.slug}/bozza`);
        return [
          { metodo: 'PUT', percorso: `${A}/pagine-sito/${a.slug}/bozza`, corpo: { versione, blocchi: p.blocchi } },
        ];
      },
    },
  }),
  s({
    nome: 'pubblica_pagina_sito',
    area: 'sito',
    livello: 'importante',
    titolo: "Pubblica una pagina del sito o la riporta all'originale",
    descrizione:
      'Con "pubblica" la bozza diventa la pagina visibile (con una versione nello storico). Con "originale" una ' +
      'pagina di base torna al testo di partenza del sito.',
    input: z.object({ slug, azione: z.enum(['pubblica', 'originale']), nota: z.string().max(200).optional() }),
    rotte: [post(`/pagine-sito/${SLUG}/pubblica`), post(`/pagine-sito/${SLUG}/originale`)],
    riepilogo: async (a, l) => {
      const p = await l<{ titolo: string; modifiche: boolean }>(`${A}/pagine-sito/${a.slug}/bozza`);
      if (a.azione === 'originale')
        return `La pagina "${p.titolo}" torna al contenuto originale del sito; quello attuale resta nello storico.`;
      return p.modifiche
        ? `La bozza della pagina "${p.titolo}" diventa la pagina visibile a tutti.`
        : `La pagina "${p.titolo}" non ha modifiche da pubblicare.`;
    },
    richiesta: async (a, l) => {
      const { versione } = await l<{ versione: number }>(`${A}/pagine-sito/${a.slug}/bozza`);
      return {
        metodo: 'POST',
        percorso: `${A}/pagine-sito/${a.slug}/${a.azione}`,
        corpo: { versione, nota: a.nota ?? '' },
      };
    },
  }),
  s({
    nome: 'ripristina_versione',
    area: 'sito',
    livello: 'importante',
    titolo: 'Ripristina una versione salvata di una pagina',
    descrizione: 'La versione scelta (id da pagine_sito vista versioni) torna come bozza della sua pagina.',
    input: z.object({ id: id.describe('id della versione') }),
    rotte: [post(`/versioni/${ID}/ripristina`)],
    riepilogo: async (a, l) => {
      const v = await l<{ titolo?: string; tipo?: string; rif?: string; creata?: string }>(`${A}/versioni/${a.id}`);
      return `La versione${v.creata ? ` del ${dataIt(v.creata)}` : ''} di "${v.titolo ?? 'pagina'}" torna come bozza: la pagina visibile cambia solo quando la pubblichi.`;
    },
    richiesta: async (a, l) => {
      const v = await l<{ tipo?: string; rif?: string }>(`${A}/versioni/${a.id}`);
      const versione =
        v.tipo === 'pagina' && v.rif ? (await l<{ versione: number }>(`${A}/pagine-sito/${v.rif}/bozza`)).versione : 0;
      return { metodo: 'POST', percorso: `${A}/versioni/${a.id}/ripristina`, corpo: { versione } };
    },
  }),
  s({
    nome: 'menu',
    area: 'sito',
    livello: 'importante',
    titolo: "Cambia l'ordine delle pagine nel menu",
    descrizione:
      "Ordine delle pagine nuove nel menu, dopo le voci fisse: elenco degli indirizzi (slug) nell'ordine voluto.",
    input: z.object({ ordine: z.array(slug).min(1).max(100) }),
    rotte: [put('/menu')],
    riepilogo: async (a) => `Il menu mostrerà le pagine in quest'ordine: ${a.ordine.join(', ')}.`,
    richiesta: (a) => ({ metodo: 'PUT', percorso: `${A}/menu`, corpo: { ordine: a.ordine } }),
  }),
  s({
    nome: 'guida_e_zaino',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Guida delle uscite e liste dello zaino',
    descrizione:
      'Salva le impostazioni della guida per la prima uscita oppure le liste dello zaino per stagione, nello stesso ' +
      'formato della lettura impostazioni (vista guida o zaino).',
    input: z.object({
      cosa: z.enum(['guida', 'zaino']),
      valore: z.record(z.string(), z.unknown()).describe('guida: { modo, fissa, stagioni }; zaino: { liste }'),
    }),
    rotte: [put('/guida'), put('/zaino')],
    richiesta: (a) => ({ metodo: 'PUT', percorso: `${A}/${a.cosa}`, corpo: a.valore }),
    annulla: {
      leggi: async (a, l) =>
        a.cosa === 'guida'
          ? (await l<{ impostazioni: unknown }>(`${A}/guida`)).impostazioni
          : { liste: (await l<{ liste: unknown }>(`${A}/zaino`)).liste },
      inversa: (prima, _dopo, a) => [{ metodo: 'PUT', percorso: `${A}/${a.cosa}`, corpo: prima }],
    },
  }),
  s({
    nome: 'funzioni_del_sito',
    area: 'sito',
    livello: 'importante',
    titolo: 'Accende o spegne una funzione del sito',
    descrizione:
      'Gli interruttori di "Funzioni del sito" (chiavi da impostazioni vista funzioni). L\'interruttore del ' +
      'connettore stesso si cambia solo dal sito.',
    input: z.object({ chiave: z.string().min(1).max(40), acceso: z.boolean() }),
    rotte: [put('/impostazioni/funzioni')],
    riepilogo: async (a) =>
      `La funzione "${a.chiave}" viene ${a.acceso ? 'accesa' : 'spenta'} per tutto il sito, da subito.`,
    richiesta: (a) => {
      if (a.chiave === 'connettore_mcp')
        throw new ErroreRotta("L'interruttore del connettore si cambia solo dal sito.", 403);
      return { metodo: 'PUT', percorso: `${A}/impostazioni/funzioni`, corpo: { chiave: a.chiave, acceso: a.acceso } };
    },
  }),
  s({
    nome: 'impostazioni_varie',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Calendario delle stagioni del tema e pulsante del quiz',
    descrizione:
      'Con "stagioni" salva il calendario delle decorazioni (stesso formato della lettura impostazioni vista ' +
      'stagioni); con "quiz" mostra o nasconde il pulsante del quiz.',
    input: z.object({
      cosa: z.enum(['stagioni', 'quiz']),
      calendario: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
      acceso: z.boolean().optional(),
    }),
    rotte: [put('/impostazioni/stagioni'), put('/impostazioni/quiz')],
    richiesta: (a) =>
      a.cosa === 'stagioni'
        ? { metodo: 'PUT', percorso: `${A}/impostazioni/stagioni`, corpo: { calendario: a.calendario ?? [] } }
        : { metodo: 'PUT', percorso: `${A}/impostazioni/quiz`, corpo: { acceso: !!a.acceso } },
    annulla: {
      leggi: async (a, l) =>
        a.cosa === 'stagioni'
          ? (await l<{ calendario: unknown }>(`${A}/impostazioni/stagioni`)).calendario
          : (await l<{ quizPulsante: boolean }>('/api/impostazioni')).quizPulsante,
      inversa: (prima, _dopo, a) => [
        a.cosa === 'stagioni'
          ? { metodo: 'PUT', percorso: `${A}/impostazioni/stagioni`, corpo: { calendario: prima } }
          : { metodo: 'PUT', percorso: `${A}/impostazioni/quiz`, corpo: { acceso: prima } },
      ],
    },
  }),
  s({
    nome: 'paypal',
    area: 'sito',
    livello: 'importante',
    titolo: 'Nome paypal.me per le quote',
    descrizione: 'Il nome paypal.me che i soci usano per pagare la quota; vuoto = toglie PayPal dai rinnovi.',
    input: z.object({ nome: z.string().max(200) }),
    rotte: [put('/impostazioni/paypal')],
    riepilogo: async (a, l) => {
      const ora = await l<{ nome: string | null }>(`${A}/impostazioni/paypal`);
      return a.nome
        ? `I soci pagheranno la quota su paypal.me/${a.nome} (ora: ${ora.nome ? `paypal.me/${ora.nome}` : 'nessuno'}).`
        : 'PayPal sparisce dai rinnovi della quota.';
    },
    richiesta: (a) => ({ metodo: 'PUT', percorso: `${A}/impostazioni/paypal`, corpo: { nome: a.nome } }),
  }),
  s({
    nome: 'avviso',
    area: 'sito',
    livello: 'importante',
    titolo: 'Pubblica un avviso per i soci',
    descrizione: "L'avviso compare subito nell'area soci.",
    input: z.object({ titolo: z.string().min(1).max(200), testo: z.string().min(1).max(4000) }),
    rotte: [post('/avvisi')],
    corpo: avvisoZ,
    riepilogo: async (a) =>
      `Compare subito nell'area soci l'avviso "${a.titolo}". Nessuna email in partenza. Per toglierlo serve la conferma nel sito.`,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/avvisi`, corpo: a }),
  }),
  s({
    nome: 'documento',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Aggiunge un documento (link)',
    descrizione: "Un link https nella pagina dei documenti dell'area soci, con la sua categoria.",
    input: z.object({
      titolo: z.string().min(1).max(200),
      url: z.string().url().startsWith('https://').max(500),
      categoria: z.string().max(60).optional(),
    }),
    rotte: [post('/documenti')],
    corpo: documentoZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/documenti`, corpo: a }),
    annulla: creazione(
      async (a: { titolo: string; url: string }, l) =>
        (await l<{ id: number; titolo: string; url: string }[]>('/api/documenti')).filter(
          (d) => d.titolo === a.titolo && d.url === a.url,
        ),
      (d) => ({ metodo: 'DELETE', percorso: `${A}/documenti/${d.id}` }),
    ),
  }),
  s({
    nome: 'stato_proposta',
    area: 'sito',
    livello: 'scrittura',
    titolo: 'Cambia lo stato di una proposta dei soci',
    descrizione: 'Nuova, pubblicata (i soci la vedono e la votano), chiusa o realizzata.',
    input: z.object({
      id: id.describe('id della proposta'),
      stato: z.enum(['nuova', 'pubblicata', 'chiusa', 'realizzata']),
    }),
    rotte: [post(`/proposte/${ID}/stato`)],
    corpo: statoPropostaZ,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/proposte/${a.id}/stato`, corpo: { stato: a.stato } }),
    annulla: {
      leggi: async (a, l) =>
        (await l<{ id: number; stato: string }[]>(`${A}/proposte`)).find((p) => p.id === a.id)?.stato,
      inversa: (prima, _dopo, a) => [
        { metodo: 'POST', percorso: `${A}/proposte/${a.id}/stato`, corpo: { stato: prima } },
      ],
    },
  }),
];

const STATISTICHE: Strumento[] = [
  s({
    nome: 'obiettivi_del_gioco',
    area: 'statistiche',
    livello: 'scrittura',
    titolo: "Obiettivi del gruppo per l'anno",
    descrizione: "Metri di dislivello dell'anno e presenze di ogni mese (12 numeri, null = nessun obiettivo).",
    input: z.object({
      anno: z.number().int().min(2020).max(2100),
      obiettivo: z.number().int().min(0).nullable(),
      mesi: z.array(z.number().int().min(0).nullable()).length(12),
    }),
    rotte: [put('/gioco/obiettivi')],
    corpo: obiettiviZ,
    richiesta: (a) => ({ metodo: 'PUT', percorso: `${A}/gioco/obiettivi`, corpo: a }),
    annulla: {
      leggi: async (a, l) => {
        const g = await l<{ obiettivo: number | null; mesi: (number | null)[] }>(`${A}/gioco?anno=${a.anno}`);
        return { anno: a.anno, obiettivo: g.obiettivo, mesi: g.mesi };
      },
      inversa: (prima) => [{ metodo: 'PUT', percorso: `${A}/gioco/obiettivi`, corpo: prima }],
    },
  }),
  s({
    nome: 'badge_speciale',
    area: 'statistiche',
    livello: 'scrittura',
    titolo: 'Crea o modifica un badge speciale',
    descrizione: 'Senza id crea un badge nuovo; con id cambia nome, descrizione o icona di uno esistente.',
    input: z.object({
      id: id.optional().describe('id del badge da modificare'),
      nome: z.string().min(1).max(40),
      descrizione: z.string().max(200),
      icona: z.string().max(30).describe('nome di una delle icone dei badge'),
    }),
    rotte: [post('/badge-speciali'), put(`/badge-speciali/${ID}`)],
    corpo: badgeSpecialeZ,
    richiesta: (a) => {
      const { id: idBadge, ...corpo } = a;
      return idBadge
        ? { metodo: 'PUT', percorso: `${A}/badge-speciali/${idBadge}`, corpo }
        : { metodo: 'POST', percorso: `${A}/badge-speciali`, corpo };
    },
    annulla: {
      leggi: async (_a, l) =>
        (
          await l<{ badge: { id: number; nome: string; descrizione: string; icona: string }[] }>(`${A}/gioco`)
        ).badge.map(({ id: i, nome, descrizione, icona }) => ({ id: i, nome, descrizione, icona })),
      inversa: (prima, dopo, a) => {
        type B = { id: number; nome: string; descrizione: string; icona: string };
        const vecchi = prima as B[];
        if (!a.id) {
          const noti = new Set(vecchi.map((b) => b.id));
          return (dopo as B[])
            .filter((b) => !noti.has(b.id))
            .map((b) => ({ metodo: 'DELETE' as const, percorso: `${A}/badge-speciali/${b.id}` }));
        }
        const b = vecchi.find((x) => x.id === a.id);
        return b
          ? [
              {
                metodo: 'PUT',
                percorso: `${A}/badge-speciali/${b.id}`,
                corpo: { nome: b.nome, descrizione: b.descrizione, icona: b.icona },
              },
            ]
          : [];
      },
    },
  }),
  s({
    nome: 'scrivi_wrapped',
    area: 'statistiche',
    livello: 'importante',
    titolo: 'Sistema le differenze con il foglio Wrapped',
    descrizione:
      'Per ogni differenza trovata da statistiche vista wrapped_differenze sceglie cosa fare: portarla sul sito, ' +
      "scriverla nel foglio, segnare assente, aggiornare l'evento o ignorarla.",
    input: z.object({
      scelte: z
        .array(
          z.object({
            chiave: z.string().max(300),
            azione: z.enum(['porta_sul_sito', 'scrivi_nel_foglio', 'segna_assente', 'aggiorna_evento', 'ignora']),
            socio: id.nullable().optional(),
          }),
        )
        .min(1)
        .max(500),
    }),
    rotte: [post('/wrapped/differenze')],
    corpo: differenzeWrappedZ,
    riepilogo: async (a) => {
      const conta = new Map<string, number>();
      for (const x of a.scelte) conta.set(x.azione, (conta.get(x.azione) ?? 0) + 1);
      return `Differenze del foglio Wrapped da sistemare: ${[...conta].map(([k, n]) => `${n} ${k.replaceAll('_', ' ')}`).join(', ')}. Il sito e il foglio cambiano insieme.`;
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/wrapped/differenze`, corpo: { scelte: a.scelte } }),
  }),
];

const STRUMENTI_DIRETTIVO: Strumento[] = [
  s({
    nome: 'copia_sui_fogli',
    area: 'strumenti',
    livello: 'scrittura',
    titolo: 'Copia ora sui fogli della vecchia app',
    descrizione: 'Ricopia subito i dati del sito sui fogli Google della vecchia app del direttivo.',
    input: nessuno,
    rotte: [post('/copia-fogli')],
    richiesta: () => ({ metodo: 'POST', percorso: `${A}/copia-fogli` }),
    annulla: { no: 'i fogli si rifanno sempre dai dati del sito' },
  }),
  s({
    nome: 'importa',
    area: 'strumenti',
    livello: 'importante',
    titolo: 'Importa lo storico delle presenze o il registro della vecchia app',
    descrizione:
      'Prima guarda cosa entra con anteprima_importazioni. Per lo storico servono il link del foglio e, per i nomi ' +
      'con più soci possibili, le scelte (nome -> id del socio, null per saltarlo).',
    input: z.object({
      da: z.enum(['storico_presenze', 'vecchia_app']),
      link: z.string().url().max(500).optional(),
      scelte: z.record(z.string().max(120), id.nullable()).optional(),
    }),
    rotte: [post('/storico-presenze/importa'), post('/vecchia-app/importa')],
    corpo: storicoPresenzeZ,
    riepilogo: async (a) =>
      a.da === 'storico_presenze'
        ? `Le presenze del foglio indicato entrano nello storico del sito${a.scelte ? `, con ${Object.keys(a.scelte).length} scelte sui nomi` : ''}.`
        : 'Il registro della vecchia app entra nel registro del sito.',
    richiesta: (a) =>
      a.da === 'storico_presenze'
        ? {
            metodo: 'POST',
            percorso: `${A}/storico-presenze/importa`,
            corpo: { link: a.link ?? '', scelte: a.scelte ?? {} },
          }
        : { metodo: 'POST', percorso: `${A}/vecchia-app/importa`, corpo: {} },
  }),
];

// ----- irreversibili: nel catalogo con il loro livello, attive con la PR della conferma nel sito -----

function w(nome: string, area: Area, livello: Exclude<Livello, 'lettura'>, titolo: string, rotte: Rotta[]): Strumento {
  return { nome, area, livello, titolo, descrizione: titolo, input: nessuno, rotte };
}

const IRREVERSIBILI: Strumento[] = [
  w('scarta_bozza_evento', 'eventi', 'irreversibile', "Scarta la bozza della pagina dell'evento", [
    post(`/eventi/${ID}/pagina/scarta`),
  ]),
  w('annulla_evento', 'eventi', 'irreversibile', "Annulla un'uscita", [post(`/eventi/${ID}/stato`)]),
  w('elimina_evento', 'eventi', 'irreversibile', 'Elimina un evento', [del(`/eventi/${ID}`)]),
  w('partiamo', 'eventi', 'irreversibile', 'Partiamo: chi non è arrivato risulta assente', [
    post(`/eventi/${ID}/partiamo`),
  ]),
  w('invia_comunicazione', 'eventi', 'irreversibile', 'Invia una comunicazione agli iscritti', [
    post(`/eventi/${ID}/comunicazioni`),
    post(`/eventi/${ID}/comunicazioni/continua`),
  ]),
  w('togli_email_socio', 'soci', 'irreversibile', "Toglie un'email da un socio", [del(`/soci/${ID}/email`)]),
  w('unisci_soci', 'soci', 'irreversibile', 'Unisce due persone', [post(`/soci/${ID}/unisci`)]),
  w('invito_primo_accesso', 'soci', 'irreversibile', "Manda l'email di primo accesso", [
    post(`/soci/${ID}/invito`),
    post('/inviti/tutti'),
  ]),
  w('sollecito_quota', 'soci', 'irreversibile', 'Manda i solleciti della quota', [
    post(`/soci/${ID}/solleciti`),
    post('/solleciti/gruppo'),
  ]),
  w('togli_riconoscimento', 'soci', 'irreversibile', 'Toglie un riconoscimento', [del(`/riconoscimenti/${ID}`)]),
  w('rifiuta_adesione', 'soci', 'irreversibile', "Rifiuta una richiesta d'adesione", [
    post(`/richieste/${ID}/:azione{approva|rifiuta}`),
  ]),
  w('azzera_non_doppioni', 'soci', 'irreversibile', 'Toglie tutti i segni "non è un doppione"', [
    del('/doppioni-scartati'),
  ]),
  w('scarta_bozza_pagina', 'sito', 'irreversibile', 'Scarta la bozza di una pagina', [
    post(`/pagine-sito/${SLUG}/scarta`),
  ]),
  w('elimina_pagina_sito', 'sito', 'irreversibile', 'Elimina una pagina del sito', [del(`/pagine-sito/${SLUG}`)]),
  w('togli_avviso', 'sito', 'irreversibile', 'Toglie un avviso', [del(`/avvisi/${ID}`)]),
  w('togli_documento', 'sito', 'irreversibile', 'Toglie un documento', [del(`/documenti/${ID}`)]),
  w('elimina_proposta', 'sito', 'irreversibile', 'Elimina una proposta', [del(`/proposte/${ID}`)]),
  w('elimina_foto', 'sito', 'irreversibile', 'Elimina una foto non usata', [del('/foto/:nome')]),
  w('elimina_badge_speciale', 'statistiche', 'irreversibile', 'Elimina un badge speciale', [
    del(`/badge-speciali/${ID}`),
  ]),
];

export const SCRITTURE: Strumento[] = [
  ...EVENTI,
  ...SOCI,
  ...SITO,
  ...STATISTICHE,
  ...STRUMENTI_DIRETTIVO,
  ...IRREVERSIBILI,
];
