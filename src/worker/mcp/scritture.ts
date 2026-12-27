import { z } from 'zod';
import { RICORRENZE } from '../../shared/stagioni';
import {
  arrivoZ,
  avvisoZ,
  azioneAicsZ,
  comunicazioneZ,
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
  unisciZ,
  differenzeWrappedZ,
} from '../../shared/schemi';
import { motivoDisattivato } from '../../shared/unione';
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
  type Chiamata,
  type Lettore,
  type Strumento,
} from './tipi';

// Scritture del catalogo del connettore (change connettore-mcp-direttivo, design decisione 4).
// - scrittura: parte subito e si annulla per 10 minuti (`annulla`), oppure dice perché non si può (`annulla.no`);
// - importante: prima un'anteprima (`riepilogo`) con un codice, poi l'azione con lo stesso codice; se dà un accesso,
//   muove soldi o manda email agli iscritti, conferma nel sito (`confermaSito`, change connettore-conferme-nel-sito);
// - irreversibile: l'assistente prepara, la persona conferma nel sito (`riepilogo`, `oggetto`; conferme.ts).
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
  ruolo: string;
  attivo: number;
  disattivato_da: string | null;
  cambio_password: number;
  google_email: string | null;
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
  const e = (await l<RigaEvento[]>(`${A}/eventi?passate=1`)).find((x) => x.id === idEvento);
  if (!e) throw new ErroreRotta('Evento non trovato: cercalo con eventi_elenco.', 404);
  return e;
}

/** Versione della pagina di un evento, da rimandare a chi la cambia. */
const versioneEvento = async (idEvento: number, l: Lettore): Promise<string> =>
  (await l<{ versione: string }>(`${A}/eventi/${idEvento}/bozza`)).versione;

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

/** Gli accessi di chi è nel direttivo non passano mai dal connettore (spec "Azioni escluse dal connettore"). */
function maiDirettivo(...persone: RigaSocio[]): void {
  const d = persone.find((u) => u.ruolo === 'direttivo');
  if (d) throw new ErroreRotta(`${nomeSocio(d)} ha il ruolo Direttivo: questa azione si fa solo dal pannello.`, 403);
}

/** Ruoli e stato di una persona, senza contatti. */
const ruoliEStato = (u: RigaSocio) =>
  `${[u.socio && 'Socio', u.volontario && 'Volontario'].filter(Boolean).join(', ') || 'nessun ruolo'}, ` +
  (motivoDisattivato(u).toLowerCase() || 'attivo');

/** Una modifica dell'evento che manda email agli iscritti o a chi è in lista d'attesa, come fa la rotta del pannello. */
function emailDaModifica(e: RigaEvento, a: Record<string, unknown>): { cambio: boolean; subentri: boolean } {
  const cambia = (k: 'data' | 'ora' | 'ritrovo') => a[k] !== undefined && (a[k] ?? '') !== (e[k] ?? '');
  const piuPosti = a.posti !== undefined && e.posti !== null && (!a.posti || Number(a.posti) > e.posti);
  return {
    cambio: !e.bozza && e.iscritti + e.in_attesa > 0 && (cambia('data') || cambia('ora') || cambia('ritrovo')),
    subentri: !e.bozza && e.in_attesa > 0 && piuPosti,
  };
}

/** modifica_evento manda email a più persone: si conferma nel sito e conta tra gli invii a un gruppo. */
const scriveAgliIscritti = async (a: { id: number } & Record<string, unknown>, l: Lettore): Promise<boolean> => {
  const { cambio, subentri } = emailDaModifica(await evento(l, a.id), a);
  return cambio || subentri;
};

/** Lo stesso per stato_evento. */
const avvisaDelloStato = async (a: { id: number; stato: string }, l: Lettore): Promise<boolean> => {
  const e = await evento(l, a.id);
  return !e.bozza && e.iscritti + e.in_attesa > 0 && (e.stato || 'in_programma') !== a.stato;
};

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

/**
 * Il calendario delle stagioni si legge come elenco di ricorrenze ma la rotta lo salva come oggetto per chiave, con
 * le sole date delle ricorrenze a data fissa (change connettore-piu-stretto: prima lo strumento mandava l'elenco e la
 * rotta lo rifiutava). Il controllo dei valori resta quello della rotta.
 */
export function calendarioDaSalvare(lista: Record<string, unknown>[]): Record<string, Record<string, unknown>> {
  const fuori: Record<string, Record<string, unknown>> = {};
  for (const x of lista) {
    if (typeof x.chiave !== 'string') continue;
    const m: Record<string, unknown> = {};
    if ('acceso' in x) m.acceso = x.acceso;
    const fissa = RICORRENZE.find((r) => r.chiave === x.chiave)?.tipo === 'fissa';
    if (fissa && ('dal' in x || 'al' in x)) {
      m.dal = x.dal ?? null;
      m.al = x.al ?? null;
    }
    fuori[x.chiave] = m;
  }
  return fuori;
}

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
        // con la bozza della pagina: se intanto qualcuno l'ha scritta, l'annullamento la cancellerebbe
        Promise.all(
          (await l<RigaEvento[]>(`${A}/eventi?passate=1`))
            .filter((e) => e.titolo === a.titolo && e.data === a.data)
            .map(async (e) => ({ ...e, pagina: await l<unknown>(`${A}/eventi/${e.id}/bozza`) })),
        ),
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
      "pubblicato, iscritti e lista d'attesa ricevono un'email: in quel caso la persona conferma nel sito.",
    input: z.object({ id: id.describe("id dell'evento"), ...opzionali(campiEvento) }),
    rotte: [post('/eventi')],
    corpo: eventoZ,
    confermaSito: scriveAgliIscritti,
    gruppo: scriveAgliIscritti,
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      const nuovi = senza(a, 'id');
      const ora = { ...e, aperto_non_soci: !!e.aperto_non_soci, conferma_subentro: !!e.conferma_subentro };
      const righe = differenze(ora as unknown as Record<string, unknown>, nuovi, NOMI_EVENTO);
      if (a.iscrizioni_dal !== undefined)
        righe.push(`- apertura iscrizioni: ${a.iscrizioni_dal ? a.iscrizioni_dal.replace('T', ' alle ') : 'subito'}`);
      if (!righe.length) return `Nessun campo di ${nomeEvento(e)} cambia.`;
      const { cambio, subentri } = emailDaModifica(e, a);
      return [
        `Modifica di ${nomeEvento(e)}:`,
        ...righe,
        ...(cambio ? [email(e.iscritti + e.in_attesa, "iscritti e lista d'attesa")] : []),
        ...(subentri ? ["Chi è in lista d'attesa prende i posti liberi e riceve un'email."] : []),
        ...(cambio || subentri ? [] : ['Nessuna email in partenza.']),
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
    richiesta: async (a, l) =>
      a.cosa === 'pagina'
        ? {
            metodo: 'POST',
            percorso: `${A}/eventi/${a.id}/pagina/pubblica`,
            corpo: { versione: await versioneEvento(a.id, l), nota: a.nota ?? '' },
          }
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
    richiesta: async (a, l) => ({
      metodo: 'PUT',
      percorso: `${A}/eventi/${a.id}/pagina/bozza`,
      corpo: { versione: await versioneEvento(a.id, l), blocchi: a.blocchi },
    }),
    annulla: {
      leggi: async (a, l) => (await l<{ blocchi: unknown }>(`${A}/eventi/${a.id}/bozza`)).blocchi,
      inversa: async (prima, _dopo, a, l) => [
        {
          metodo: 'PUT',
          percorso: `${A}/eventi/${a.id}/pagina/bozza`,
          corpo: { versione: await versioneEvento(a.id, l), blocchi: prima },
        },
      ],
    },
  }),
  s({
    nome: 'stato_evento',
    area: 'eventi',
    livello: 'importante',
    titolo: 'Rimanda un evento o lo rimette in programma',
    descrizione:
      "Segna un evento come rimandato oppure di nuovo in programma. Iscritti e lista d'attesa ricevono un'email: se ce " +
      'ne sono, la persona conferma nel sito. ' +
      'Per annullare un\'uscita usa "annulla_evento".',
    input: z.object({ id: id.describe("id dell'evento"), stato: z.enum(['rimandata', 'in_programma']) }),
    rotte: [post(`/eventi/${ID}/stato`)],
    corpo: statoUscitaZ,
    confermaSito: avvisaDelloStato,
    gruppo: avvisaDelloStato,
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
      "si usa l'email di primo accesso. Va confermato nel sito, perché chi ha quell'email potrà entrare.",
    input: z.object({
      nome: z.string().min(1).max(80),
      cognome: z.string().min(1).max(80),
      email: z.string().email().max(200),
      telefono: z.string().max(30).optional(),
    }),
    rotte: [post('/soci')],
    corpo: nuovoSocioZ,
    confermaSito: true,
    oggetto: async () => 'un account nuovo',
    riepilogo: async (a) =>
      `Nasce l'account di ${a.nome} ${a.cognome} (${a.email}) con la quota dell'anno in corso, e la sua riga nel ` +
      'foglio soci. Chi ha questa email potrà entrare con Google. Nessuna email in partenza.',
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
      'diventa quella a cui scrive il sito. Va confermato nel sito. Per chi è nel direttivo si fa solo dal pannello.',
    input: z.object({
      id: id.describe('id del socio'),
      azione: z.enum(['aggiungi', 'principale']),
      email: z.string().email(),
    }),
    rotte: [post(`/soci/${ID}/email`), post(`/soci/${ID}/email/principale`)],
    corpo: emailPersonaZ,
    confermaSito: true,
    oggetto: async (a, l) => nomeSocio(await socio(l, a.id)),
    riepilogo: async (a, l) => {
      const u = await socio(l, a.id);
      maiDirettivo(u);
      return a.azione === 'aggiungi'
        ? `${nomeSocio(u)} potrà entrare anche con ${a.email}. Chi ha questa email vedrà i suoi dati.`
        : `Le email del sito per ${nomeSocio(u)} andranno a ${a.email} invece che a quella principale di oggi.`;
    },
    soloNelSito: async (a, l) => {
      const u = await socio(l, a.id);
      return `Email di oggi: ${[u.email, ...u.email_altre].join(', ')}.`;
    },
    // il ruolo si ricontrolla al momento di agire: può essere cambiato dopo il riepilogo
    richiesta: async (a, l) => {
      maiDirettivo(await socio(l, a.id));
      return {
        metodo: 'POST',
        percorso: `${A}/soci/${a.id}/email${a.azione === 'principale' ? '/principale' : ''}`,
        corpo: { email: a.email },
      };
    },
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
        `Nasce il socio ${ric.nome} ${ric.cognome} (l'email è nel pannello, in Richieste), tessera ${ric.tessera || 'partecipante'}, quota ` +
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
      // i contatti escono solo dallo strumento "contatti"
      if (['email', 'telefono'].includes(m.campo))
        return (
          `Per ${m.nome} ${m.cognome} la modifica del campo ${m.campo} viene ${a.azione === 'approva' ? 'approvata' : 'rifiutata'}. ` +
          'Il valore vecchio e quello nuovo sono nel pannello, in Foglio soci.'
        );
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
  s({
    nome: 'segna_sollecito',
    area: 'soci',
    livello: 'scrittura',
    titolo: 'Segna un sollecito della quota',
    descrizione:
      'Segna nel registro che un socio è stato sollecitato per la quota (WhatsApp, Telegram, email o a voce), oppure ' +
      'che è partita una email di gruppo ai soci indicati. Il sito non manda messaggi: li manda la persona.',
    input: z.object({
      id: id.optional().describe('id del socio sollecitato'),
      canale: z.enum(['whatsapp', 'telegram', 'email', 'voce']).optional(),
      gruppo: z.array(id).min(1).max(500).optional().describe('id dei soci a cui è partita una email di gruppo'),
    }),
    rotte: [post(`/soci/${ID}/solleciti`), post('/solleciti/gruppo')],
    richiesta: (a) => {
      if (a.gruppo) return { metodo: 'POST', percorso: `${A}/solleciti/gruppo`, corpo: { ids: a.gruppo } };
      if (!a.id || !a.canale) throw new ErroreRotta('Servono id e canale del sollecito, oppure gruppo.', 400);
      return { metodo: 'POST', percorso: `${A}/soci/${a.id}/solleciti`, corpo: { canale: a.canale } };
    },
    annulla: { no: 'i solleciti restano nel registro come storia' },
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
        v.tipo === 'pagina'
          ? (await l<{ versione: number }>(`${A}/pagine-sito/${v.rif}/bozza`)).versione
          : await versioneEvento(Number(v.rif), l);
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
      'Con "stagioni" salva il calendario delle decorazioni: lo stesso elenco della lettura impostazioni vista ' +
      'stagioni, con acceso e, per le ricorrenze a data fissa, dal e al (MM-GG); con "quiz" mostra o nasconde il ' +
      'pulsante del quiz.',
    input: z.object({
      cosa: z.enum(['stagioni', 'quiz']),
      calendario: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
      acceso: z.boolean().optional(),
    }),
    rotte: [put('/impostazioni/stagioni'), put('/impostazioni/quiz')],
    richiesta: (a) =>
      a.cosa === 'stagioni'
        ? {
            metodo: 'PUT',
            percorso: `${A}/impostazioni/stagioni`,
            corpo: { calendario: calendarioDaSalvare(a.calendario ?? []) },
          }
        : { metodo: 'PUT', percorso: `${A}/impostazioni/quiz`, corpo: { acceso: !!a.acceso } },
    annulla: {
      leggi: async (a, l) =>
        a.cosa === 'stagioni'
          ? (await l<{ calendario: unknown }>(`${A}/impostazioni/stagioni`)).calendario
          : (await l<{ quizPulsante: boolean }>('/api/impostazioni')).quizPulsante,
      inversa: (prima, _dopo, a) => [
        a.cosa === 'stagioni'
          ? {
              metodo: 'PUT',
              percorso: `${A}/impostazioni/stagioni`,
              corpo: { calendario: calendarioDaSalvare(prima as Record<string, unknown>[]) },
            }
          : { metodo: 'PUT', percorso: `${A}/impostazioni/quiz`, corpo: { acceso: prima } },
      ],
    },
  }),
  s({
    nome: 'paypal',
    area: 'sito',
    livello: 'importante',
    titolo: 'Nome paypal.me per le quote',
    descrizione:
      'Il nome paypal.me che i soci usano per pagare la quota; vuoto = toglie PayPal dai rinnovi. Va confermato nel sito.',
    input: z.object({ nome: z.string().max(200) }),
    rotte: [put('/impostazioni/paypal')],
    confermaSito: true,
    oggetto: async () => 'il conto su cui i soci pagano la quota',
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
      // per un badge nuovo anche a quanti è stato dato: annullare lo toglierebbe a tutti
      leggi: async (a, l) =>
        (
          await l<{ badge: { id: number; nome: string; descrizione: string; icona: string; assegnati: number }[] }>(
            `${A}/gioco`,
          )
        ).badge.map(({ id: i, nome, descrizione, icona, assegnati }) => ({
          id: i,
          nome,
          descrizione,
          icona,
          ...(a.id ? {} : { assegnati }),
        })),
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
    titolo: 'Importa lo storico delle presenze',
    descrizione:
      'Prima guarda cosa entra con anteprima_importazioni. Servono il link del foglio, che deve essere ' +
      'uno di quelli già collegati al sito, e, per i nomi ' +
      'con più soci possibili, le scelte (nome -> id del socio, null per saltarlo).',
    input: z.object({
      link: z.string().url().max(500),
      scelte: z.record(z.string().max(120), id.nullable()).optional(),
    }),
    rotte: [post('/storico-presenze/importa')],
    corpo: storicoPresenzeZ,
    riepilogo: async (a) =>
      `Le presenze del foglio ${a.link} entrano nello storico del sito${a.scelte ? `, con ${Object.keys(a.scelte).length} scelte sui nomi` : ''}.`,
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/storico-presenze/importa`,
      corpo: { link: a.link, scelte: a.scelte ?? {} },
    }),
  }),
];

// ----- irreversibili: preparate dall'assistente, eseguite solo dopo "Conferma" nel sito -----
// Il riepilogo è quello che la persona rilegge nella pagina di conferma; `oggetto` dice su quale uscita o socio, per
// l'email di avviso agli altri del direttivo (mai contatti né testi delle comunicazioni).

/** Una riga di un elenco del pannello, cercata per id; se manca, lo stesso errore del pannello. */
async function trova<T extends { id: number }>(l: Lettore, percorso: string, idCercato: number, cosa: string) {
  const x = (await l<T[]>(percorso)).find((r) => r.id === idCercato);
  if (!x) throw new ErroreRotta(`${cosa} non trovato.`, 404);
  return x;
}

const persone = (n: number) => `${n} ${n === 1 ? 'persona' : 'persone'}`;

const IRREVERSIBILI: Strumento[] = [
  s({
    nome: 'scarta_bozza_evento',
    area: 'eventi',
    livello: 'irreversibile',
    titolo: "Scarta la bozza della pagina dell'evento",
    descrizione:
      'Butta via le modifiche non pubblicate della pagina di un evento e torna alla versione pubblicata. Va confermata nel sito.',
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [post(`/eventi/${ID}/pagina/scarta`)],
    oggetto: async (a, l) => nomeEvento(await evento(l, a.id)),
    riepilogo: async (a, l) =>
      `Scarta la bozza della pagina di ${nomeEvento(await evento(l, a.id))}: torna la versione pubblicata e le ` +
      'modifiche non pubblicate si perdono.',
    richiesta: async (a, l) => ({
      metodo: 'POST',
      percorso: `${A}/eventi/${a.id}/pagina/scarta`,
      corpo: { versione: await versioneEvento(a.id, l) },
    }),
  }),
  s({
    nome: 'annulla_evento',
    area: 'eventi',
    livello: 'irreversibile',
    titolo: "Annulla un'uscita",
    descrizione:
      "Segna un evento come annullato: iscritti e lista d'attesa ricevono un'email. Va confermato nel sito. Per " +
      'rimandarlo usa "stato_evento".',
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [post(`/eventi/${ID}/stato`)],
    corpo: statoUscitaZ,
    gruppo: true,
    oggetto: async (a, l) => nomeEvento(await evento(l, a.id)),
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      if (e.stato === 'annullata') return `${nomeEvento(e)} è già annullato: non cambia nulla.`;
      return `Annulla ${nomeEvento(e)}. ${email(e.iscritti + e.in_attesa, "iscritti e lista d'attesa")}`;
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi/${a.id}/stato`, corpo: { stato: 'annullata' } }),
  }),
  s({
    nome: 'elimina_evento',
    area: 'eventi',
    livello: 'irreversibile',
    titolo: 'Elimina un evento',
    descrizione:
      'Cancella un evento con le sue iscrizioni e la sua storia. Va confermato nel sito. Per non farlo vedere basta ' +
      '"nascondi_pagina_evento"; per un\'uscita che salta usa "annulla_evento".',
    input: z.object({ id: id.describe("id dell'evento") }),
    rotte: [del(`/eventi/${ID}`)],
    oggetto: async (a, l) => nomeEvento(await evento(l, a.id)),
    riepilogo: async (a, l) => {
      const e = await evento(l, a.id);
      const n = e.iscritti + e.in_attesa;
      return (
        `Elimina ${nomeEvento(e)}${n ? ` con ${n} ${n === 1 ? 'iscrizione' : 'iscrizioni'}` : ''}. ` +
        'Pagina, iscrizioni e presenze non si recuperano. Nessuna email in partenza.'
      );
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/eventi/${a.id}` }),
  }),
  s({
    nome: 'partiamo',
    area: 'eventi',
    livello: 'irreversibile',
    titolo: 'Partiamo: chi non è arrivato risulta assente',
    descrizione:
      "Il giorno dell'uscita chiude gli arrivi al ritrovo: gli arrivati risultano presenti, gli altri assenti. Dopo, " +
      'le correzioni si fanno dal registro delle presenze. Va confermato nel sito.',
    input: z.object({ evento_id: id.describe("id dell'evento di oggi") }),
    rotte: [post(`/eventi/${ID}/partiamo`)],
    oggetto: async (a, l) => nomeEvento(await evento(l, a.evento_id)),
    riepilogo: async (a, l) =>
      `Partiamo per ${nomeEvento(await evento(l, a.evento_id))}: chi è segnato come arrivato risulta presente, ` +
      'tutti gli altri iscritti risultano assenti. Dopo, gli arrivi non si cambiano più dal telefono.',
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/eventi/${a.evento_id}/partiamo`, corpo: {} }),
  }),
  s({
    nome: 'invia_comunicazione',
    area: 'eventi',
    livello: 'irreversibile',
    titolo: 'Invia una comunicazione agli iscritti',
    descrizione:
      "Manda un'email a chi partecipa a un evento, con oggetto e testo scritti qui. Va confermata nel sito, dove la " +
      'persona rilegge il testo. Prima di prepararla fai vedere alla persona oggetto e testo.',
    input: z.object({
      evento_id: id.describe("id dell'evento"),
      oggetto: z.string().min(1).max(150),
      testo: z.string().min(1).max(5000).describe('testo semplice, senza HTML'),
    }),
    rotte: [post(`/eventi/${ID}/comunicazioni`), post(`/eventi/${ID}/comunicazioni/continua`)],
    corpo: comunicazioneZ,
    gruppo: true,
    oggetto: async (a, l) => nomeEvento(await evento(l, a.evento_id)),
    riepilogo: async (a, l) => {
      const e = await evento(l, a.evento_id);
      const stato = await l<{ attiva: boolean; destinatari: unknown[] }>(`${A}/eventi/${a.evento_id}/comunicazioni`);
      if (!stato.attiva) throw new ErroreRotta("L'invio dal sito delle comunicazioni è spento.", 403);
      if (!stato.destinatari.length) throw new ErroreRotta("Nessun partecipante con un'email a cui scrivere.", 400);
      return (
        `Email a ${persone(stato.destinatari.length)} che partecipano a ${nomeEvento(e)}.\n\n` +
        `Oggetto: ${a.oggetto}\n\n${a.testo}`
      );
    },
    richiesta: (a) => ({
      metodo: 'POST',
      percorso: `${A}/eventi/${a.evento_id}/comunicazioni`,
      corpo: { oggetto: a.oggetto, testo: a.testo },
    }),
    continua: (a) => `${A}/eventi/${a.evento_id}/comunicazioni/continua`,
  }),
  s({
    nome: 'togli_email_socio',
    area: 'soci',
    livello: 'irreversibile',
    titolo: "Toglie un'email da un socio",
    descrizione:
      "Toglie una delle email secondarie di una persona: con quell'indirizzo non potrà più entrare. La principale si " +
      'toglie dopo averne scelta un\'altra con "email_socio". Va confermato nel sito.',
    input: z.object({ id: id.describe('id del socio'), email: z.string().email().max(200) }),
    rotte: [del(`/soci/${ID}/email`)],
    corpo: emailPersonaZ,
    oggetto: async (a, l) => nomeSocio(await socio(l, a.id)),
    riepilogo: async (a, l) => {
      const u = await socio(l, a.id);
      const email = a.email.toLowerCase();
      if (!u.email_altre.map((x) => x.toLowerCase()).includes(email))
        throw new ErroreRotta(
          "Email non trovata tra le secondarie: la principale si toglie dopo averne scelta un'altra.",
          404,
        );
      return (
        `Toglie l'email ${email} da ${nomeSocio(u)}: con quell'indirizzo non potrà più entrare nel sito. I suoi ` +
        'dispositivi escono e gli inviti già spediti non valgono più.' +
        (u.cambio_password
          ? " Smette di valere anche la password temporanea: poi mandagli l'email di primo accesso."
          : '')
      );
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/soci/${a.id}/email`, corpo: { email: a.email } }),
  }),
  s({
    nome: 'unisci_soci',
    area: 'soci',
    livello: 'irreversibile',
    titolo: 'Unisce due persone',
    descrizione:
      'Unisce due righe della stessa persona: "id" resta, "altro" sparisce e le sue email, iscrizioni, presenze e ' +
      'quote passano a "id". Va confermato nel sito. Se una delle due è del direttivo si fa solo dal pannello.',
    input: z.object({
      id: id.describe('id della riga che resta'),
      altro: id.describe('id della riga da unire dentro la prima'),
    }),
    rotte: [post(`/soci/${ID}/unisci`)],
    corpo: unisciZ,
    oggetto: async (a, l) => nomeSocio(await socio(l, a.id)),
    riepilogo: async (a, l) => {
      if (a.id === a.altro) throw new ErroreRotta('Scegli due righe diverse.', 400);
      const [resta, va] = await Promise.all([socio(l, a.id), socio(l, a.altro)]);
      maiDirettivo(resta, va);
      const riga = (u: RigaSocio) =>
        `${nomeSocio(u)} (id ${u.id}, tessera ${u.tessera ?? 'nessuna'}; ${ruoliEStato(u)})`;
      return (
        `Unisce la riga di ${riga(va)} dentro quella di ${riga(resta)}. Email, account Google, ruoli, iscrizioni, ` +
        'presenze e quote passano alla seconda; la prima sparisce e non si separa più. Chi entra con una qualsiasi ' +
        'delle email vedrà i dati di tutte e due.' +
        (resta.attivo !== va.attivo ? ' Una delle due è disattivata: la riga unita sarà attiva.' : '')
      );
    },
    soloNelSito: async (a, l) => {
      const accessi = (u: RigaSocio) =>
        `${nomeSocio(u)} (id ${u.id}): ${[...new Set([u.email, ...u.email_altre, ...(u.google_email ? [u.google_email] : [])])].join(', ')}`;
      const [resta, va] = await Promise.all([socio(l, a.id), socio(l, a.altro)]);
      return `Email che entreranno nella riga unita, controlla che siano della stessa persona:\n- ${accessi(resta)}\n- ${accessi(va)}`;
    },
    // il ruolo si ricontrolla al momento di agire: può essere cambiato dopo il riepilogo
    richiesta: async (a, l) => {
      maiDirettivo(...(await Promise.all([socio(l, a.id), socio(l, a.altro)])));
      return { metodo: 'POST', percorso: `${A}/soci/${a.id}/unisci`, corpo: { altro: a.altro } };
    },
  }),
  s({
    nome: 'invito_primo_accesso',
    area: 'soci',
    livello: 'irreversibile',
    titolo: "Manda l'email di primo accesso a un socio",
    descrizione:
      "Manda a un socio mai entrato l'email con il link per scegliere la password o entrare con Google. Va " +
      'confermata nel sito.',
    input: z.object({ id: id.describe('id del socio') }),
    rotte: [post(`/soci/${ID}/invito`)],
    oggetto: async (a, l) => nomeSocio(await socio(l, a.id)),
    riepilogo: async (a, l) =>
      `Manda a ${nomeSocio(await socio(l, a.id))} l'email di primo accesso, con un link valido 7 giorni.`,
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/soci/${a.id}/invito` }),
  }),
  s({
    nome: 'invito_primo_accesso_a_tutti',
    area: 'soci',
    livello: 'irreversibile',
    titolo: "Manda l'email di primo accesso a tutti i mai entrati",
    descrizione:
      "Manda l'email di primo accesso a tutti i soci in regola che non sono mai entrati. Le email partono un po' alla " +
      'volta, entro il limite giornaliero. Va confermato nel sito.',
    input: nessuno,
    rotte: [post('/inviti/tutti')],
    gruppo: true,
    oggetto: async () => 'soci in regola mai entrati',
    riepilogo: async (_a, l) => {
      const t = await l<{ quanti: number; oggi: number; configurato: boolean }>(`${A}/inviti/tutti`);
      if (!t.configurato) throw new ErroreRotta("Invio email non configurato: manca l'account Gmail del sito.", 503);
      if (!t.quanti) throw new ErroreRotta('Nessun socio in regola mai entrato: non c’è nessuno da invitare.', 400);
      return (
        `Manda l'email di primo accesso a ${persone(t.quanti)} (soci in regola mai entrati).` +
        (t.oggi < t.quanti ? ` Oggi ne partono ${t.oggi}, le altre nei giorni seguenti.` : '')
      );
    },
    richiesta: () => ({ metodo: 'POST', percorso: `${A}/inviti/tutti` }),
  }),
  s({
    nome: 'togli_riconoscimento',
    area: 'soci',
    livello: 'irreversibile',
    titolo: 'Toglie un riconoscimento',
    descrizione:
      'Toglie a un socio un badge speciale o dei punti dati dal direttivo. Gli id si leggono con socio_dettaglio. ' +
      'Va confermato nel sito.',
    input: z.object({ socio_id: id.describe('id del socio'), id: id.describe('id del riconoscimento') }),
    rotte: [del(`/riconoscimenti/${ID}`)],
    oggetto: async (a, l) => nomeSocio(await socio(l, a.socio_id)),
    riepilogo: async (a, l) => {
      const u = await socio(l, a.socio_id);
      const r = await trova<{ id: number; nome: string | null; punti: number | null }>(
        l,
        `${A}/soci/${a.socio_id}/riconoscimenti`,
        a.id,
        'Riconoscimento',
      );
      return `Toglie a ${nomeSocio(u)} ${r.punti ? `${r.punti} punti` : `il badge "${r.nome ?? ''}"`}.`;
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/riconoscimenti/${a.id}` }),
  }),
  s({
    nome: 'rifiuta_adesione',
    area: 'soci',
    livello: 'irreversibile',
    titolo: "Rifiuta una richiesta d'adesione",
    descrizione: "Segna come rifiutata una richiesta d'adesione arrivata dal modulo del sito. Va confermato nel sito.",
    input: z.object({ id: id.describe('id della richiesta') }),
    rotte: [post(`/richieste/${ID}/:azione{approva|rifiuta}`)],
    oggetto: async (a, l) => {
      const r = await trova<{ id: number; nome: string; cognome: string }>(l, `${A}/richieste`, a.id, 'Richiesta');
      return `richiesta d'adesione di ${r.nome} ${r.cognome}`;
    },
    nellEmail: (a) => `richiesta d'adesione n. ${a.id}`,
    riepilogo: async (a, l) => {
      const r = await trova<{ id: number; nome: string; cognome: string; stato: string; creato: string }>(
        l,
        `${A}/richieste`,
        a.id,
        'Richiesta',
      );
      if (r.stato !== 'nuova') throw new ErroreRotta(`Questa richiesta è già ${r.stato}.`, 409);
      return `Rifiuta la richiesta d'adesione di ${r.nome} ${r.cognome} arrivata il ${dataIt(r.creato)}. Nessuna email in partenza.`;
    },
    richiesta: (a) => ({ metodo: 'POST', percorso: `${A}/richieste/${a.id}/rifiuta` }),
  }),
  s({
    nome: 'azzera_non_doppioni',
    area: 'soci',
    livello: 'irreversibile',
    titolo: 'Toglie tutti i segni "non è un doppione"',
    descrizione:
      'Cancella tutte le coppie segnate come "non è un doppione": l\'avviso dei possibili doppioni torna a mostrarle. ' +
      'Va confermato nel sito.',
    input: nessuno,
    rotte: [del('/doppioni-scartati')],
    oggetto: async () => 'possibili doppioni',
    riepilogo: async (_a, l) => {
      const n = (await l<unknown[]>(`${A}/doppioni-scartati`)).length;
      if (!n) throw new ErroreRotta('Non c’è nessuna coppia segnata come "non è un doppione".', 400);
      return `Toglie il segno "non è un doppione" da ${n} ${n === 1 ? 'coppia' : 'coppie'}: tornano tra i possibili doppioni.`;
    },
    richiesta: () => ({ metodo: 'DELETE', percorso: `${A}/doppioni-scartati` }),
  }),
  s({
    nome: 'scarta_bozza_pagina',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Scarta la bozza di una pagina',
    descrizione:
      'Butta via le modifiche non pubblicate di una pagina del sito e torna alla versione pubblicata. Va confermato nel sito.',
    input: z.object({ slug: slug.describe('indirizzo della pagina, per esempio "associazione"') }),
    rotte: [post(`/pagine-sito/${SLUG}/scarta`)],
    oggetto: async (a) => `pagina "${a.slug}"`,
    riepilogo: async (a) =>
      `Scarta la bozza della pagina "${a.slug}": torna la versione pubblicata e le modifiche non pubblicate si perdono.`,
    richiesta: async (a, l) => {
      const { versione } = await l<{ versione: number }>(`${A}/pagine-sito/${a.slug}/bozza`);
      return { metodo: 'POST', percorso: `${A}/pagine-sito/${a.slug}/scarta`, corpo: { versione } };
    },
  }),
  s({
    nome: 'elimina_pagina_sito',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Elimina una pagina del sito',
    descrizione:
      'Cancella una pagina aggiunta al sito, con le sue versioni. Le pagine di base non si eliminano. Va confermato nel sito.',
    input: z.object({ slug: slug.describe('indirizzo della pagina') }),
    rotte: [del(`/pagine-sito/${SLUG}`)],
    oggetto: async (a) => `pagina "${a.slug}"`,
    riepilogo: async (a, l) => {
      const p = (await l<{ slug: string; titolo: string }[]>(`${A}/pagine-sito`)).find((x) => x.slug === a.slug);
      if (!p) throw new ErroreRotta('Pagina non trovata.', 404);
      return `Elimina la pagina "${p.titolo}" (/${p.slug}) con tutte le sue versioni: non si recupera.`;
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/pagine-sito/${a.slug}` }),
  }),
  s({
    nome: 'togli_avviso',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Toglie un avviso',
    descrizione: "Toglie un avviso dalla bacheca dell'area soci. Va confermato nel sito.",
    input: z.object({ id: id.describe("id dell'avviso") }),
    rotte: [del(`/avvisi/${ID}`)],
    oggetto: async (a, l) =>
      `avviso "${(await trova<{ id: number; titolo: string }>(l, '/api/avvisi', a.id, 'Avviso')).titolo}"`,
    riepilogo: async (a, l) =>
      `Toglie l'avviso "${(await trova<{ id: number; titolo: string }>(l, '/api/avvisi', a.id, 'Avviso')).titolo}" dalla bacheca dei soci.`,
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/avvisi/${a.id}` }),
  }),
  s({
    nome: 'togli_documento',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Toglie un documento',
    descrizione: "Toglie un documento dall'elenco dell'area soci. Va confermato nel sito.",
    input: z.object({ id: id.describe('id del documento') }),
    rotte: [del(`/documenti/${ID}`)],
    oggetto: async (a, l) =>
      `documento "${(await trova<{ id: number; titolo: string }>(l, '/api/documenti', a.id, 'Documento')).titolo}"`,
    riepilogo: async (a, l) =>
      `Toglie il documento "${(await trova<{ id: number; titolo: string }>(l, '/api/documenti', a.id, 'Documento')).titolo}" dall'area soci.`,
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/documenti/${a.id}` }),
  }),
  s({
    nome: 'elimina_proposta',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Elimina una proposta',
    descrizione: 'Cancella una proposta di un socio con i suoi voti. Va confermato nel sito.',
    input: z.object({ id: id.describe('id della proposta') }),
    rotte: [del(`/proposte/${ID}`)],
    oggetto: async (a, l) =>
      `proposta "${(await trova<{ id: number; titolo: string }>(l, `${A}/proposte`, a.id, 'Proposta')).titolo}"`,
    nellEmail: (a) => `proposta n. ${a.id}`,
    riepilogo: async (a, l) => {
      const p = await trova<{ id: number; titolo: string; voti: number }>(l, `${A}/proposte`, a.id, 'Proposta');
      return `Elimina la proposta "${p.titolo}"${p.voti ? ` con ${p.voti} voti` : ''}: non si recupera.`;
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/proposte/${a.id}` }),
  }),
  s({
    nome: 'elimina_foto',
    area: 'sito',
    livello: 'irreversibile',
    titolo: 'Elimina una foto non usata',
    descrizione:
      'Cancella dall\'archivio una foto caricata ma non usata da nessuna pagina (vista "foto_non_usate" di ' +
      '"impostazioni"). Va confermato nel sito.',
    input: z.object({ nome: z.string().regex(/^[\w.-]{1,120}$/, 'nome del file come in foto_non_usate') }),
    rotte: [del('/foto/:nome')],
    oggetto: async (a) => `foto ${a.nome}`,
    riepilogo: async (a) => `Elimina dall'archivio la foto non usata ${a.nome}: non si recupera.`,
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/foto/${encodeURIComponent(a.nome)}` }),
  }),
  s({
    nome: 'elimina_badge_speciale',
    area: 'statistiche',
    livello: 'irreversibile',
    titolo: 'Elimina un badge speciale',
    descrizione: 'Cancella un badge speciale: sparisce anche dai soci che lo avevano ricevuto. Va confermato nel sito.',
    input: z.object({ id: id.describe('id del badge') }),
    rotte: [del(`/badge-speciali/${ID}`)],
    oggetto: async (a, l) => `badge "${(await badge(l, a.id)).nome}"`,
    riepilogo: async (a, l) => {
      const b = await badge(l, a.id);
      return (
        `Elimina il badge speciale "${b.nome}" (id ${b.id}). ` +
        (b.assegnati ? `Sparisce anche a ${persone(b.assegnati)} che lo avevano ricevuto.` : 'Non lo ha nessuno.')
      );
    },
    richiesta: (a) => ({ metodo: 'DELETE', percorso: `${A}/badge-speciali/${a.id}` }),
  }),
];

async function badge(l: Lettore, idBadge: number) {
  const b = (await l<{ badge: { id: number; nome: string; assegnati: number }[] }>(`${A}/gioco`)).badge.find(
    (x) => x.id === idBadge,
  );
  if (!b) throw new ErroreRotta('Badge non trovato.', 404);
  return b;
}

export const SCRITTURE: Strumento[] = [
  ...EVENTI,
  ...SOCI,
  ...SITO,
  ...STATISTICHE,
  ...STRUMENTI_DIRETTIVO,
  ...IRREVERSIBILI,
];
