// Foglio "Tre Quinti Wrapped" scritto dal sito (change wrapped-dal-sito, spec statistiche-uscite).
// Il database è l'unica fonte delle presenze: statistiche, curriculum e assistente le leggono da qui. A ogni
// "Presenze a posto" il sito aggiunge nel foglio le righe dei soci presenti che mancano, senza mai cancellare o
// riscrivere righe; il controllo del foglio mostra al direttivo quello che qualcuno ha cambiato a mano.
// Nei log e nel registro solo numeri e titoli delle uscite, mai nomi di soci.

import { salvaImpostazione } from './lib/impostazioni';
import { statoNelNome, type FoglioStatistiche, type Presenza } from '../shared/statistiche';
import { oggiRoma } from '../shared/testo';
import type { DifferenzaWrapped, DifferenzeWrapped } from '../shared/tipi';
import { comeTesto, tokenGoogle } from './foglio';
import { funzioneAccesa } from './funzioni';
import { voceRegistro } from './registro';
import { leggiStatistiche, PREFISSO_SCHEDA, svuotaCacheStatistiche } from './statistiche';
import { chiaveNome, eventoPer, raggruppa, type RigaStorico } from './storico-presenze';
import { uscitaFatta } from './uscite-fatte';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';
/** Intestazione delle schede DatiEscursioniAAAA, come quelle fatte a mano. */
export const INTESTAZIONE_WRAPPED = ['Socio', '', 'Data', 'NomeEscursione', 'Ore', 'Km', 'Dislivello'];
/** Giorni in cui il giro orario riprova una scrittura non riuscita. */
const GIORNI_RIPROVA = 60;
/** Uscite scritte nel foglio con una sola applicazione delle differenze. */
const MAX_USCITE_SCRITTE = 4;
/** Chiave in `impostazioni` del numero di differenze trovate dal giro notturno. */
export const CHIAVE_DIFFERENZE = 'wrapped_differenze';

const tra = (s: string) => `'${s.replace(/'/g, "''")}'`;
const config = (env: Env) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.FOGLIO_STATISTICHE_ID?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, id: env.FOGLIO_STATISTICHE_ID.trim() }
    : null;

/** Funzione accesa e foglio configurato: solo allora il sito scrive e controlla il Wrapped. */
export async function wrappedAttivo(env: Env): Promise<boolean> {
  return !!config(env) && (await funzioneAccesa(env.DB, 'wrapped'));
}

// ---------- presenze del sito ----------

interface RigaPresenzaDb {
  evento_id: number;
  data: string;
  titolo: string;
  ore: number | null;
  km: number | null;
  dislivello: number | null;
  utente_id: number;
  nome: string;
  cognome: string;
}

/** Presenze dei soci alle escursioni fatte (ospiti esclusi), dal database. */
async function righePresenze(db: D1Database): Promise<RigaPresenzaDb[]> {
  const { results } = await db
    .prepare(
      `SELECT e.id AS evento_id, e.data, e.titolo, e.ore, e.km, e.dislivello, u.id AS utente_id, u.nome, u.cognome
       FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id JOIN utenti u ON u.id = i.utente_id
       WHERE e.tipo = 'escursione' AND ${uscitaFatta()}
       ORDER BY e.data, e.id, u.cognome, u.nome`,
    )
    .all<RigaPresenzaDb>();
  return results;
}

const nomeSocio = (r: { nome: string; cognome: string }) => `${r.nome} ${r.cognome}`.trim();

/** Le presenze del sito nella forma delle righe del foglio: le usano statistiche, curriculum e assistente. */
export async function presenzeSito(db: D1Database): Promise<Presenza[]> {
  return (await righePresenze(db)).map((r) => ({
    anno: Number(r.data.slice(0, 4)),
    socio: nomeSocio(r),
    data: r.data,
    nome: r.titolo,
    ore: r.ore ?? 0,
    km: r.km ?? 0,
    disl: r.dislivello ?? 0,
  }));
}

/** Statistiche del direttivo dal database: sempre disponibili, anche senza il foglio. */
export async function statisticheSito(db: D1Database): Promise<FoglioStatistiche> {
  const righe = await presenzeSito(db);
  return { configurato: true, righe, anni: [...new Set(righe.map((r) => r.anno))].sort((a, b) => a - b) };
}

// ---------- scrittura ----------

interface Uscita {
  id: number;
  titolo: string;
  data: string;
  tipo: string;
  stato: string;
  bozza: number;
  ore: number | null;
  km: number | null;
  dislivello: number | null;
  presenze_da: number | null;
}

/** Grafia già usata nel foglio per la stessa persona, altrimenti il nome del socio. */
function grafia(nome: string, perChiave: Map<string, string>): string {
  return perChiave.get(chiaveNome(nome)) ?? nome;
}

/** Schede del foglio e righe lette adesso (senza cache): prima di scrivere si guarda sempre il foglio vero. */
async function foglioFresco(env: Env, f: typeof fetch): Promise<Presenza[]> {
  const s = await leggiStatistiche(env, true, f);
  if (s.messaggio) throw new Error(s.messaggio);
  return s.righe;
}

/** Aggiunge la scheda dell'anno con l'intestazione delle altre, se manca. */
async function assicuraScheda(
  cfg: NonNullable<ReturnType<typeof config>>,
  scheda: string,
  h: Record<string, string>,
  f: typeof fetch,
): Promise<void> {
  const meta = await f(`${API}/${cfg.id}?fields=sheets.properties.title`, { headers: h });
  if (!meta.ok) throw new Error(`foglio non raggiungibile (${meta.status})`);
  const titoli = ((await meta.json<{ sheets?: { properties: { title: string } }[] }>()).sheets ?? []).map(
    (s) => s.properties.title,
  );
  if (titoli.includes(scheda)) return;
  const add = await f(`${API}/${cfg.id}:batchUpdate`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: scheda } } }] }),
  });
  if (!add.ok) throw new Error(`scheda ${scheda} non creata (${add.status})`);
  const intervallo = `${tra(scheda)}!A1:G1`;
  const w = await f(`${API}/${cfg.id}/values/${encodeURIComponent(intervallo)}?valueInputOption=RAW`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({ range: intervallo, values: [INTESTAZIONE_WRAPPED] }),
  });
  if (!w.ok) throw new Error(`intestazione di ${scheda} non scritta (${w.status})`);
}

/** Righe in fondo alla scheda: Socio | =UPPER(A) | Data | NomeEscursione | Ore | Km | Dislivello. */
async function scriviRighe(
  env: Env,
  u: Pick<Uscita, 'data' | 'titolo' | 'ore' | 'km' | 'dislivello'>,
  nomi: string[],
  f: typeof fetch,
): Promise<void> {
  const cfg = config(env);
  if (!cfg) throw new Error('foglio Wrapped non configurato');
  const token = await tokenGoogle(cfg, f);
  const h = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const scheda = `${PREFISSO_SCHEDA}${u.data.slice(0, 4)}`;
  await assicuraScheda(cfg, scheda, h, f);
  const data = `${u.data.slice(8, 10)}/${u.data.slice(5, 7)}/${u.data.slice(0, 4)}`;
  // nome e titolo come testo (l'apostrofo non si vede): un "=..." o un "+..." scritto nel modulo non diventa una
  // formula; la data e i numeri restano interpretati da Fogli. La colonna B si riferisce alla propria riga, che si
  // conosce solo dopo l'aggiunta (change scritture-fogli-sicure)
  const valori = nomi.map((n) => [
    comeTesto(n),
    '=UPPER(INDIRECT("A"&ROW()))',
    data,
    comeTesto(u.titolo),
    u.ore ?? '',
    u.km ?? '',
    u.dislivello ?? '',
  ]);
  // append invece di "leggi l'ultima riga e scrivi lì": due scritture vicine non si sovrascrivono
  const intervallo = `${tra(scheda)}!A:G`;
  const w = await f(
    `${API}/${cfg.id}/values/${encodeURIComponent(intervallo)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    { method: 'POST', headers: h, body: JSON.stringify({ majorDimension: 'ROWS', values: valori }) },
  );
  if (!w.ok) throw new Error(`scrittura nel foglio non riuscita (${w.status})`);
  await svuotaCacheStatistiche();
}

export type EsitoFoglio = { scritte: number } | { rimandato: true; motivo: string };

/**
 * Scrive nel foglio i soci presenti all'uscita che non hanno già una riga con la stessa data (tutti, oppure solo
 * `soloUtenti`). Segna `wrapped_scritto` quando riesce. Lancia un errore se Google non risponde.
 */
export async function scriviPresenzeWrapped(
  env: Env,
  eventoId: number,
  opz: { autoreId?: number | null; soloUtenti?: number[]; f?: typeof fetch } = {},
): Promise<{ scritte: number }> {
  const f = opz.f ?? fetch;
  const db = env.DB;
  const u = await db
    .prepare('SELECT id, titolo, data, tipo, stato, bozza, ore, km, dislivello, presenze_da FROM eventi WHERE id = ?')
    .bind(eventoId)
    .first<Uscita>();
  if (!u || u.tipo !== 'escursione' || u.stato || u.bozza || u.data > oggiRoma()) return { scritte: 0 };
  const { results: presenti } = await db
    .prepare(
      `SELECT u.id, u.nome, u.cognome FROM iscrizioni i JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id = ? AND i.in_attesa = 0 AND i.disdetto IS NULL AND i.assente = 0
       ORDER BY u.cognome, u.nome`,
    )
    .bind(eventoId)
    .all<{ id: number; nome: string; cognome: string }>();
  const scelti = opz.soloUtenti ? presenti.filter((p) => opz.soloUtenti?.includes(p.id)) : presenti;
  const righe = await foglioFresco(env, f);
  const perChiave = new Map<string, string>();
  for (const r of righe) if (!perChiave.has(chiaveNome(r.socio))) perChiave.set(chiaveNome(r.socio), r.socio);
  // chi ha già una riga con la data dell'uscita non si riscrive (anche se scritta a mano o con un'altra grafia)
  const gia = new Set(righe.filter((r) => r.data === u.data).map((r) => chiaveNome(r.socio)));
  const nomi = [
    ...new Set(scelti.filter((p) => !gia.has(chiaveNome(nomeSocio(p)))).map((p) => grafia(nomeSocio(p), perChiave))),
  ];
  if (nomi.length) await scriviRighe(env, u, nomi, f);
  const autore = opz.autoreId ?? u.presenze_da;
  await db.batch([
    ...(opz.soloUtenti
      ? []
      : [db.prepare("UPDATE eventi SET wrapped_scritto = datetime('now') WHERE id = ?").bind(eventoId)]),
    ...(nomi.length && autore
      ? [
          voceRegistro(
            db,
            autore,
            'foglio_statistiche',
            `${u.titolo} ${u.data.slice(8, 10)}/${u.data.slice(5, 7)}`,
            `${nomi.length} righe scritte nel foglio Wrapped`,
          ),
        ]
      : []),
  ]);
  return { scritte: nomi.length };
}

/** Dopo "Presenze a posto": scrive subito se può, altrimenti lascia il lavoro al giro orario. */
export async function dopoPresenzeAPosto(
  env: Env,
  eventoId: number,
  autoreId: number,
  f: typeof fetch = fetch,
): Promise<EsitoFoglio | null> {
  if (!(await wrappedAttivo(env))) return null;
  await env.DB.prepare('UPDATE eventi SET wrapped_scritto = NULL WHERE id = ?').bind(eventoId).run();
  try {
    return await scriviPresenzeWrapped(env, eventoId, { autoreId, f });
  } catch (e) {
    console.error('Foglio Wrapped non scritto, riprova il giro orario', e instanceof Error ? e.message : 'errore');
    return { rimandato: true, motivo: e instanceof Error ? e.message : 'errore sconosciuto' };
  }
}

/**
 * Giro orario: riprova un'escursione con le presenze a posto non ancora finita nel foglio. Una per giro, perché il
 * giro ha poche sottorichieste a disposizione (piano gratuito) e una scrittura ne usa fino a 9 (di più se nella stessa
 * scrittura ci sono più uscite).
 */
export async function riprovaWrapped(env: Env, f: typeof fetch = fetch): Promise<number> {
  if (!(await wrappedAttivo(env))) return 0;
  const r = await env.DB.prepare(
    `SELECT id FROM eventi WHERE tipo = 'escursione' AND stato = '' AND bozza = 0 AND presenze_controllate IS NOT NULL
       AND wrapped_scritto IS NULL AND data >= date('now', ?) AND data <= date('now')
     ORDER BY data LIMIT 1`,
  )
    .bind(`-${GIORNI_RIPROVA} days`)
    .first<{ id: number }>();
  if (!r) return 0;
  await scriviPresenzeWrapped(env, r.id, { f });
  return 1;
}

// ---------- controllo del foglio ----------

interface EventoControllo {
  id: number;
  titolo: string;
  tipo: string;
  data: string;
  ore: number | null;
  km: number | null;
  dislivello: number | null;
  presenze_controllate: string | null;
}

const vicini = (a: number, b: number) => Math.abs(a - b) < 0.05;
const arrotonda = (n: number) => Math.round(n * 100) / 100;

/** Confronto tra foglio (righe già lette) e database. Funzione pura sul database: la usano rotte, giro e test. */
export async function confronta(db: D1Database, foglio: Presenza[], anni: number[]): Promise<DifferenzaWrapped[]> {
  const oggi = oggiRoma();
  const inAnni = (d: string) => anni.includes(Number(d.slice(0, 4)));
  const [{ results: eventi }, presenze, { results: soci }, { results: ignorate }] = await Promise.all([
    db
      .prepare(
        `SELECT id, titolo, tipo, data, ore, km, dislivello, presenze_controllate FROM eventi_pubblicati
         WHERE tipo = 'escursione' AND stato = '' AND data < ? ORDER BY data, id`,
      )
      .bind(oggi)
      .all<EventoControllo>(),
    righePresenze(db),
    db
      .prepare('SELECT id, nome, cognome FROM utenti WHERE socio = 1')
      .all<{ id: number; nome: string; cognome: string }>(),
    db.prepare('SELECT chiave FROM wrapped_ignorate').all<{ chiave: string }>(),
  ]);
  const via = new Set(ignorate.map((x) => x.chiave));
  const perNome = new Map<string, { id: number; nome: string }[]>();
  for (const s of soci) {
    const k = chiaveNome(nomeSocio(s));
    perNome.set(k, [...(perNome.get(k) ?? []), { id: s.id, nome: nomeSocio(s) }]);
  }
  const presentiDi = new Map<number, RigaPresenzaDb[]>();
  for (const p of presenze) presentiDi.set(p.evento_id, [...(presentiDi.get(p.evento_id) ?? []), p]);

  // righe del foglio valide, con le uscite di più giorni unite come nell'importazione dello storico
  const righe: (RigaStorico & { ore: number })[] = foglio
    .filter((r) => r.data && r.data < oggi && r.socio && r.nome && !statoNelNome(r.nome))
    .map((r) => ({
      data: r.data,
      titolo: r.nome,
      nome: r.socio,
      km: r.km || null,
      dislivello: r.disl || null,
      ore: r.ore,
    }));
  const gruppi = raggruppa(righe);
  const out: DifferenzaWrapped[] = [];
  const abbinati = new Set<number>();
  for (const g of gruppi) {
    const { evento } = eventoPer(eventi, g);
    const e = evento ? eventi.find((x) => x.id === evento.id) : undefined;
    if (e) abbinati.add(e.id);
    const titolo = e?.titolo ?? g.titolo;
    // ore del foglio: prima riga di ogni giorno, sommate sui giorni
    const ore = arrotonda(
      g.giorni.reduce(
        (t, d) => t + ((g.righe as (RigaStorico & { ore: number })[]).find((r) => r.data === d)?.ore ?? 0),
        0,
      ),
    );
    const sulSito = new Set((e ? (presentiDi.get(e.id) ?? []) : []).map((p) => chiaveNome(nomeSocio(p))));
    const visti = new Set<string>();
    for (const r of g.righe) {
      const k = chiaveNome(r.nome);
      if (!k || visti.has(k) || sulSito.has(k)) continue;
      visti.add(k);
      const chiave = `foglio|${g.data}|${k}`;
      if (via.has(chiave)) continue;
      out.push({
        chiave,
        tipo: 'solo_foglio',
        data: g.data,
        titolo,
        evento_id: e?.id ?? null,
        nome: r.nome,
        candidati: perNome.get(k) ?? [],
        ...(e
          ? {}
          : {
              numeri: {
                ore: ore || null,
                km: g.km === null ? null : arrotonda(g.km),
                dislivello: g.dislivello === null ? null : Math.round(g.dislivello),
              },
            }),
      });
    }
    if (e) {
      // presenze del sito che nel foglio mancano: solo per le uscite con le presenze già a posto
      if (e.presenze_controllate)
        for (const p of presentiDi.get(e.id) ?? []) {
          const k = chiaveNome(nomeSocio(p));
          const chiave = `sito|${e.id}|${p.utente_id}`;
          if (visti.has(k) || g.righe.some((r) => chiaveNome(r.nome) === k) || via.has(chiave)) continue;
          out.push({
            chiave,
            tipo: 'solo_sito',
            data: e.data,
            titolo,
            evento_id: e.id,
            nome: nomeSocio(p),
            utente_id: p.utente_id,
          });
        }
      for (const [campo, delFoglio, delSito] of [
        ['ore', ore, e.ore],
        ['km', g.km === null ? 0 : arrotonda(g.km), e.km],
        ['dislivello', g.dislivello === null ? 0 : Math.round(g.dislivello), e.dislivello],
      ] as const) {
        if (!delFoglio || (delSito !== null && vicini(delFoglio, delSito))) continue;
        const chiave = `numeri|${g.data}|${campo}|${delFoglio}`;
        if (via.has(chiave)) continue;
        out.push({
          chiave,
          tipo: 'numeri',
          data: g.data,
          titolo,
          evento_id: e.id,
          campo,
          foglio: delFoglio,
          sito: delSito,
        });
      }
    }
  }
  // uscite a posto sul sito, negli anni del foglio, di cui il foglio non ha nessuna riga
  for (const e of eventi) {
    if (abbinati.has(e.id) || !e.presenze_controllate || !inAnni(e.data)) continue;
    for (const p of presentiDi.get(e.id) ?? []) {
      const chiave = `sito|${e.id}|${p.utente_id}`;
      if (via.has(chiave)) continue;
      out.push({
        chiave,
        tipo: 'solo_sito',
        data: e.data,
        titolo: e.titolo,
        evento_id: e.id,
        nome: nomeSocio(p),
        utente_id: p.utente_id,
      });
    }
  }
  return out.sort(
    (a, b) => a.data.localeCompare(b.data) || a.tipo.localeCompare(b.tipo) || a.chiave.localeCompare(b.chiave),
  );
}

/** Differenze tra foglio Wrapped e sito; il foglio dalla cache di 15 minuti, a meno di `forza`. */
export async function differenzeWrapped(env: Env, forza = false): Promise<DifferenzeWrapped> {
  if (!(await funzioneAccesa(env.DB, 'wrapped'))) return { attivo: false, differenze: [] };
  if (!config(env))
    return {
      attivo: false,
      differenze: [],
      messaggio:
        'Imposta il secret FOGLIO_STATISTICHE_ID con l’ID del foglio "Tre Quinti Wrapped" e condividi il foglio in modifica con l’account di servizio.',
    };
  const s = await leggiStatistiche(env, forza);
  if (s.messaggio) return { attivo: true, differenze: [], messaggio: s.messaggio };
  return { attivo: true, differenze: await confronta(env.DB, s.righe, s.anni) };
}

/** Giro notturno: ricalcola le differenze e ne salva il numero per la card della scheda Uscite. */
export async function contaDifferenzeWrapped(env: Env): Promise<number | null> {
  if (!(await wrappedAttivo(env))) return null;
  const d = await differenzeWrapped(env, true);
  if (d.messaggio) return null;
  await salvaNumeroDifferenze(env.DB, d.differenze.length);
  return d.differenze.length;
}

/** Numero di differenze dell'ultimo controllo, letto dalla card della scheda Uscite senza toccare il foglio. */
export async function salvaNumeroDifferenze(db: D1Database, n: number): Promise<void> {
  await salvaImpostazione(db, CHIAVE_DIFFERENZE, String(n)).run();
}

/** Differenze ignorate tenute 24 mesi, come il registro del direttivo. */
export async function pulisciIgnorate(db: D1Database): Promise<void> {
  await db.prepare("DELETE FROM wrapped_ignorate WHERE creato < datetime('now', '-24 months')").run();
}

// ---------- differenze applicate ----------

export type AzioneDifferenza = 'porta_sul_sito' | 'scrivi_nel_foglio' | 'segna_assente' | 'aggiorna_evento' | 'ignora';

const AZIONI: Record<DifferenzaWrapped['tipo'], AzioneDifferenza[]> = {
  solo_foglio: ['porta_sul_sito', 'ignora'],
  solo_sito: ['scrivi_nel_foglio', 'segna_assente', 'ignora'],
  numeri: ['aggiorna_evento', 'ignora'],
};

/**
 * Applica le scelte del direttivo sulle differenze di adesso (foglio riletto). Torna i numeri per il registro.
 * Prima si raccolgono tutte, poi una scrittura per tipo, tutte insieme: o valgono tutte o nessuna, e 500 scelte non sono
 * 500 comandi al database (change rifiniture-backend).
 */
export async function applicaDifferenze(
  env: Env,
  scelte: { chiave: string; azione: AzioneDifferenza; socio?: number | null }[],
  autoreId: number,
  f: typeof fetch = fetch,
): Promise<{ applicate: number; ignorate: number; saltate: number }> {
  const d = await differenzeWrapped(env, true);
  if (!d.attivo || d.messaggio) throw new Error(d.messaggio ?? 'Il foglio Wrapped non è collegato al sito.');
  const db = env.DB;
  const perChiave = new Map(d.differenze.map((x) => [x.chiave, x]));
  const { results: soci } = await db.prepare('SELECT id FROM utenti WHERE socio = 1').all<{ id: number }>();
  const sociOk = new Set(soci.map((s) => s.id));
  let applicate = 0;
  let saltate = 0;
  const ignorate = new Set<string>();
  // due escursioni nuove nello stesso giorno restano due eventi: la chiave è data e nome
  const nuoviEventi = new Map<string, Pick<DifferenzaWrapped, 'titolo' | 'data' | 'numeri'>>();
  const presenze: { evento: number | null; titolo: string; data: string; socio: number }[] = [];
  const assenti: { evento: number; socio: number }[] = [];
  const numeri = { ore: [], km: [], dislivello: [] } as Record<
    NonNullable<DifferenzaWrapped['campo']>,
    { evento: number; valore: number | null }[]
  >;
  const daScrivere = new Map<number, number[]>();
  for (const s of scelte.slice(0, 500)) {
    const x = perChiave.get(s.chiave);
    if (!x || !AZIONI[x.tipo].includes(s.azione)) {
      saltate++;
      continue;
    }
    if (s.azione === 'ignora') {
      ignorate.add(x.chiave);
      continue;
    }
    if (x.tipo === 'solo_foglio') {
      const socio = s.socio ?? (x.candidati?.length === 1 ? x.candidati[0]?.id : undefined);
      if (!socio || !sociOk.has(socio)) {
        saltate++;
        continue;
      }
      if (!x.evento_id && !nuoviEventi.has(`${x.data}|${x.titolo}`)) nuoviEventi.set(`${x.data}|${x.titolo}`, x);
      presenze.push({ evento: x.evento_id ?? null, titolo: x.titolo, data: x.data, socio });
      applicate++;
    } else if (x.tipo === 'solo_sito' && x.evento_id && x.utente_id) {
      if (s.azione === 'segna_assente') {
        assenti.push({ evento: x.evento_id, socio: x.utente_id });
        applicate++;
      } else daScrivere.set(x.evento_id, [...(daScrivere.get(x.evento_id) ?? []), x.utente_id]);
    } else if (x.tipo === 'numeri' && x.evento_id && x.campo) {
      numeri[x.campo].push({ evento: x.evento_id, valore: x.foglio ?? null });
      applicate++;
    }
  }
  const comandi: D1PreparedStatement[] = [];
  if (ignorate.size)
    comandi.push(
      db
        .prepare('INSERT OR IGNORE INTO wrapped_ignorate (chiave, autore_id) SELECT value, ?2 FROM json_each(?1)')
        .bind(JSON.stringify([...ignorate]), autoreId),
    );
  // escursioni che sul sito non ci sono: si creano passate e già a posto, come nell'importazione dello storico
  if (nuoviEventi.size)
    comandi.push(
      db
        .prepare(
          `INSERT INTO eventi (titolo, tipo, data, ore, km, dislivello, auto_salvate, presenze_controllate, presenze_da,
             promemoria_presenze, wrapped_scritto)
           SELECT value->>'titolo', 'escursione', value->>'data', value->>'$.numeri.ore', value->>'$.numeri.km', value->>'$.numeri.dislivello',
                  datetime('now'), datetime('now'), ?2, datetime('now'), datetime('now') FROM json_each(?1)`,
        )
        .bind(JSON.stringify([...nuoviEventi.values()]), autoreId),
    );
  // l'evento appena creato è l'ultimo con quella data e quel nome
  if (presenze.length)
    comandi.push(
      db
        .prepare(
          `INSERT INTO iscrizioni (evento_id, utente_id, confermato, creato)
           SELECT COALESCE(value->>'evento', (SELECT MAX(e.id) FROM eventi e
                                              WHERE e.data = value->>'data' AND e.titolo = value->>'titolo')),
                  value->>'socio', 1, value->>'data' || ' 08:00:00' FROM json_each(?) WHERE true
           ON CONFLICT(evento_id, utente_id) DO UPDATE SET assente = 0, in_attesa = 0, disdetto = NULL`,
        )
        .bind(JSON.stringify(presenze)),
    );
  if (assenti.length)
    comandi.push(
      db
        .prepare(
          `UPDATE iscrizioni SET assente = 1
           WHERE (evento_id, utente_id) IN (SELECT value->>'evento', value->>'socio' FROM json_each(?))`,
        )
        .bind(JSON.stringify(assenti)),
    );
  for (const campo of ['ore', 'km', 'dislivello'] as const)
    if (numeri[campo].length)
      comandi.push(
        db
          .prepare(
            `UPDATE eventi SET ${campo} = j.value->>'valore' FROM json_each(?) AS j WHERE eventi.id = j.value->>'evento'`,
          )
          .bind(JSON.stringify(numeri[campo])),
      );
  if (comandi.length) await db.batch(comandi);
  // al massimo 4 uscite per volta: ogni scrittura usa fino a 9 sottorichieste (piano gratuito, 50 per richiesta)
  for (const [i, [evento, utenti]] of [...daScrivere].entries()) {
    if (i >= MAX_USCITE_SCRITTE) {
      saltate += utenti.length;
      continue;
    }
    try {
      applicate += (await scriviPresenzeWrapped(env, evento, { autoreId, soloUtenti: utenti, f })).scritte;
    } catch (e) {
      // Google non risponde: quello già salvato sul sito resta e va detto; questa e le prossime sono da rifare
      if (!applicate && !ignorate.size) throw e;
      saltate += utenti.length;
    }
  }
  if (applicate || ignorate.size)
    await voceRegistro(
      db,
      autoreId,
      'foglio_statistiche',
      'Differenze del foglio Wrapped',
      `${applicate} applicate, ${ignorate.size} ignorate`,
    ).run();
  return { applicate, ignorate: ignorate.size, saltate };
}
