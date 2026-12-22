// Importazione una tantum dello storico delle presenze da un foglio Google del direttivo (change storico-presenze,
// spec gestione-direttivo "Importazione dello storico delle presenze"). Le presenze diventano iscrizioni confermate
// agli eventi passati, così contano da sole in "I miei eventi", traguardi, curriculum e statistiche.
// Nei log e nel registro finiscono solo numeri: i nomi del foglio passano solo tra foglio, server e pannello.

import { tokenGoogle } from './foglio';
import { voceRegistro } from './registro';
import { dataFoglio, normalizza } from './soci-foglio';
import { testoNumero } from '../shared/statistiche';
import { oggiRoma } from '../shared/testo';
import type { AnteprimaStorico, EscursioneStorico, EsitoStorico, NomeDaScegliere } from '../shared/tipi';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';

/** Una riga del foglio: una presenza. */
export interface RigaStorico {
  data: string;
  titolo: string;
  km: number | null;
  dislivello: number | null;
  nome: string;
}

/** Id del foglio da un link di Google Fogli (o l'id incollato da solo). */
export function idFoglio(link: string): string | null {
  const t = link.trim();
  const m = /\/spreadsheets\/d\/([\w-]{20,})/.exec(t);
  if (m?.[1]) return m[1];
  return /^[\w-]{20,}$/.test(t) ? t : null;
}

/** Vero se il link è di uno dei fogli scritti nei segreti del sito. */
export function daFoglioCollegato(env: Env, link: string): boolean {
  const id = idFoglio(link);
  return (
    !!id &&
    [
      env.FOGLIO_STATISTICHE_ID,
      env.FOGLIO_DIRETTIVO_ID,
      env.FOGLIO_SOCI_ID,
      env.FOGLIO_SCHEDE_ID,
      env.FOGLIO_ISCRIZIONI_ID,
    ].some((x) => x?.trim() === id)
  );
}

/** Chiave di un nome: minuscole, senza accenti, apostrofi e segni, parole in ordine alfabetico (così vale in
 * qualunque ordine, "Rossi Mario" come "Mario Rossi"). */
export function chiaveNome(s: string): string {
  return normalizza(s)
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
}

const numero = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
  // "12.5" km resta 12,5: il punto vale come separatore delle migliaia solo in "1.200" (change import-storico-preciso)
  const t = testoNumero(v);
  const n = Number(t);
  return t && Number.isFinite(n) && n >= 0 ? n : null;
};

const testoCella = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

/** Righe valide delle schede che hanno le colonne Socio, Data e NomeEscursione; le altre schede si ignorano. */
export function leggiSchede(schede: unknown[][][]): { righe: RigaStorico[]; scartate: number } {
  const righe: RigaStorico[] = [];
  let scartate = 0;
  for (const valori of schede) {
    const intest = (valori[0] ?? []).map((x) => normalizza(testoCella(x)).replace(/\s+/g, ''));
    const col = (...nomi: string[]) => intest.findIndex((h) => nomi.includes(h));
    const cSocio = col('socio', 'nome', 'nomecognome', 'escursionista');
    const cData = col('data');
    const cTitolo = col('nomeescursione', 'escursione', 'titolo');
    if (cSocio < 0 || cData < 0 || cTitolo < 0) continue;
    const cKm = col('km');
    const cDisl = col('dislivello', 'dislivellom');
    for (const r of valori.slice(1)) {
      const nome = testoCella(r[cSocio]).slice(0, 120);
      const titolo = testoCella(r[cTitolo]).slice(0, 200);
      const grezza = r[cData];
      if (!nome && !titolo && (grezza === undefined || grezza === '')) continue;
      const data = typeof grezza === 'number' ? dataFoglio(String(Math.floor(grezza))) : dataFoglio(testoCella(grezza));
      if (!nome || !titolo || !data) {
        scartate++;
        continue;
      }
      righe.push({
        data,
        titolo,
        nome,
        km: cKm < 0 ? null : numero(r[cKm]),
        dislivello: cDisl < 0 ? null : numero(r[cDisl]),
      });
    }
  }
  return { righe, scartate };
}

/** Schede del foglio con i valori non formattati (date come numeri del foglio). */
async function leggiFoglio(env: Env, id: string, f: typeof fetch): Promise<unknown[][][]> {
  if (!env.GOOGLE_SA_EMAIL || !env.GOOGLE_SA_KEY) throw new Error('mancano i secret dell’account di servizio');
  const token = await tokenGoogle({ email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY }, f);
  const h = { authorization: `Bearer ${token}` };
  const meta = await f(`${API}/${encodeURIComponent(id)}?fields=sheets.properties.title`, { headers: h });
  if (!meta.ok)
    throw new Error(
      meta.status === 403 || meta.status === 404
        ? 'foglio non trovato o non condiviso con l’account di servizio del sito'
        : `Google Sheets ${meta.status}`,
    );
  const titoli = ((await meta.json()) as { sheets?: { properties?: { title?: string } }[] }).sheets
    ?.map((s) => s.properties?.title ?? '')
    .filter(Boolean)
    .slice(0, 30);
  if (!titoli?.length) return [];
  const q = titoli.map((t) => `ranges=${encodeURIComponent(`'${t.replace(/'/g, "''")}'!A1:J3000`)}`).join('&');
  const r = await f(
    `${API}/${encodeURIComponent(id)}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`,
    { headers: h },
  );
  if (!r.ok) throw new Error(`Google Sheets ${r.status}`);
  return (((await r.json()) as { valueRanges?: { values?: unknown[][] }[] }).valueRanges ?? []).map(
    (v) => v.values ?? [],
  );
}

interface EventoDb {
  id: number;
  titolo: string;
  tipo: string;
  data: string;
}
interface SocioDb {
  id: number;
  nome: string;
  cognome: string;
  attivo: number;
  numero_tessera: string | null;
}

/** Parole troppo comuni nei titoli per dire che due escursioni sono la stessa. */
const GENERICHE = new Set([
  'monte',
  'monti',
  'anello',
  'giro',
  'sentiero',
  'sentieri',
  'della',
  'delle',
  'dello',
  'degli',
  'dei',
  'del',
  'alta',
  'via',
  'day',
  'giorno',
  'escursione',
  'trekking',
  'cima',
  'passo',
  'lago',
  'valle',
  'tra',
  'per',
  'con',
]);
const parole = (s: string) =>
  new Set(
    chiaveNome(s)
      .split(' ')
      .filter((x) => x.length > 2 && !GENERICHE.has(x)),
  );
const comuni = (a: string, b: string) => {
  const pb = parole(b);
  return [...parole(a)].filter((x) => pb.has(x)).length;
};

/** Titoli simili: più di metà delle parole significative del titolo più lungo in comune (change
 * import-storico-preciso: una sola parola in comune, come "Pania", non basta per unire due giorni). */
const simili = (a: string, b: string) => {
  const n = Math.max(parole(a).size, parole(b).size);
  return n > 0 && comuni(a, b) * 2 > n;
};

/** Titolo senza il giorno di un'uscita di più giorni: "Alta Via (Day 2)" diventa "Alta Via". */
export const titoloBase = (t: string): string =>
  t
    .replace(/[([]?\s*(day|giorno|g\.?)\s*\d+\s*[)\]]?/gi, ' ')
    .replace(/[([]?\s*\d+\s*°?\s*giorno\s*[)\]]?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim() || t.trim();

const giornoDopo = (d: string): string => {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};

/** Un'escursione del foglio: uno o più giorni consecutivi con lo stesso titolo (uscite di più giorni unite,
 * scelta del direttivo), km e dislivello sommati sui giorni. */
export interface Gruppo {
  data: string;
  giorni: string[];
  titolo: string;
  km: number | null;
  dislivello: number | null;
  righe: RigaStorico[];
}

const somma = (a: number | null, b: number | null) => (a === null && b === null ? null : (a ?? 0) + (b ?? 0));

/** Escursioni del foglio per data e titolo, con i giorni consecutivi della stessa uscita uniti. */
export function raggruppa(righe: RigaStorico[]): Gruppo[] {
  const perGiorno = new Map<string, Gruppo>();
  for (const r of righe) {
    const k = `${r.data}|${r.titolo}`;
    const g = perGiorno.get(k) ?? {
      data: r.data,
      giorni: [r.data],
      titolo: r.titolo,
      km: null,
      dislivello: null,
      righe: [],
    };
    g.km ??= r.km;
    g.dislivello ??= r.dislivello;
    g.righe.push(r);
    perGiorno.set(k, g);
  }
  const giorni = [...perGiorno.values()].sort(
    (a, b) => a.data.localeCompare(b.data) || a.titolo.localeCompare(b.titolo),
  );
  const uniti: Gruppo[] = [];
  for (const g of giorni) {
    const prima = uniti[uniti.length - 1];
    const ultimo = prima?.giorni[prima.giorni.length - 1];
    if (
      prima &&
      ultimo &&
      giornoDopo(ultimo) === g.data &&
      (chiaveNome(titoloBase(prima.titolo)) === chiaveNome(titoloBase(g.titolo)) || simili(prima.titolo, g.titolo))
    ) {
      prima.giorni.push(g.data);
      prima.km = somma(prima.km, g.km);
      prima.dislivello = somma(prima.dislivello, g.dislivello);
      prima.righe.push(...g.righe);
      continue;
    }
    uniti.push({ ...g, titolo: titoloBase(g.titolo) });
  }
  return uniti;
}

/** Evento passato in uno dei giorni dell'escursione con almeno una parola del titolo in comune (prima le
 * escursioni). Se nello stesso giorno c'è un evento con un titolo diverso non si abbina: lo si segnala. */
export function eventoPer(
  eventi: EventoDb[],
  g: Pick<Gruppo, 'giorni' | 'titolo'>,
): {
  evento: EventoDb | null;
  diverso: string | null;
} {
  const stessi = eventi.filter((e) => g.giorni.includes(e.data));
  if (!stessi.length) return { evento: null, diverso: null };
  const migliore = stessi.toSorted(
    (a, b) =>
      comuni(g.titolo, b.titolo) - comuni(g.titolo, a.titolo) ||
      Number(b.tipo === 'escursione') - Number(a.tipo === 'escursione') ||
      a.data.localeCompare(b.data) ||
      a.id - b.id,
  )[0];
  if (!migliore) return { evento: null, diverso: null };
  const uguale = chiaveNome(titoloBase(migliore.titolo)) === chiaveNome(g.titolo);
  return uguale || comuni(g.titolo, migliore.titolo) > 0
    ? { evento: migliore, diverso: null }
    : { evento: null, diverso: migliore.titolo };
}

interface Piano {
  anteprima: AnteprimaStorico;
  /** escursioni senza evento, da creare */
  nuove: { data: string; titolo: string; km: number | null; dislivello: number | null }[];
  /** presenze da salvare: data dell'escursione (chiave del gruppo) e id del socio */
  presenze: { escursione: string; utente: number }[];
  /** evento abbinato per data dell'escursione */
  eventoDi: Map<string, number>;
  /** persone diverse del foglio non abbinate a nessun socio (saltate o ancora da scegliere) */
  saltati: number;
  /** escursioni con tutti i nomi abbinati: solo lì si sa chi mancava */
  complete: Set<string>;
}

/** Abbinamenti e conti, senza scrivere. `scelte`: per chiave del nome, l'id del socio scelto o null per saltare. */
async function prepara(
  db: D1Database,
  righe: RigaStorico[],
  scartate: number,
  scelte: Map<string, number | null> = new Map(),
): Promise<Piano> {
  const oggi = oggiRoma();
  const [{ results: eventi }, { results: soci }] = await Promise.all([
    db
      .prepare('SELECT id, titolo, tipo, data FROM eventi WHERE bozza = 0 AND data < ? ORDER BY data')
      .bind(oggi)
      .all<EventoDb>(),
    db
      .prepare('SELECT id, nome, cognome, attivo, numero_tessera FROM utenti WHERE socio = 1 ORDER BY cognome, nome')
      .all<SocioDb>(),
  ]);
  const perNome = new Map<string, SocioDb[]>();
  for (const s of soci) {
    const k = chiaveNome(`${s.nome} ${s.cognome}`);
    perNome.set(k, [...(perNome.get(k) ?? []), s]);
  }

  const escursioni: EscursioneStorico[] = [];
  const nomi = new Map<string, NomeDaScegliere>();
  const eventoDi = new Map<string, number>();
  const presenze: Piano['presenze'] = [];
  const nuove: Piano['nuove'] = [];
  let righeValide = 0;
  const senzaSocio = new Set<string>();
  const complete = new Set<string>();
  for (const g of raggruppa(righe).filter((x) => x.data < oggi)) {
    const { evento, diverso } = eventoPer(eventi, g);
    // la chiave è data e titolo del gruppo: due escursioni diverse nello stesso giorno restano distinte
    const ke = `${g.data}|${g.titolo}`;
    if (evento) eventoDi.set(ke, evento.id);
    else nuove.push({ data: g.data, titolo: g.titolo, km: g.km, dislivello: g.dislivello });
    const visti = new Set<number>();
    let abbinati = 0;
    let mancanti = 0;
    for (const r of g.righe) {
      righeValide++;
      const kn = chiaveNome(r.nome);
      const candidati = perNome.get(kn) ?? [];
      let utente: number | null = null;
      if (scelte.has(kn)) utente = scelte.get(kn) ?? null;
      else if (candidati.length === 1 && candidati[0]) utente = candidati[0].id;
      else {
        const n = nomi.get(kn) ?? {
          chiave: kn,
          nome: r.nome,
          righe: 0,
          candidati: candidati.map((s) => ({
            id: s.id,
            nome: `${s.nome} ${s.cognome}`,
            attivo: s.attivo,
            numero_tessera: s.numero_tessera,
          })),
        };
        n.righe++;
        nomi.set(kn, n);
      }
      if (utente === null) {
        senzaSocio.add(kn);
        mancanti++;
        continue;
      }
      // stessa persona in più giorni o due volte nella stessa escursione: una presenza
      if (visti.has(utente)) continue;
      visti.add(utente);
      abbinati++;
      presenze.push({ escursione: ke, utente });
    }
    if (!mancanti) complete.add(ke);
    escursioni.push({
      data: g.data,
      giorni: g.giorni.length,
      titolo: g.titolo,
      km: g.km,
      dislivello: g.dislivello,
      evento: evento ? { id: evento.id, titolo: evento.titolo } : null,
      diverso,
      partecipanti: new Set(g.righe.map((r) => chiaveNome(r.nome))).size,
      abbinati,
    });
  }
  return {
    anteprima: {
      escursioni,
      presenze: righeValide,
      abbinate: presenze.length,
      nuoviEventi: nuove.length,
      daScegliere: [...nomi.values()].sort((a, b) => b.righe - a.righe || a.nome.localeCompare(b.nome)),
      scartate,
    },
    nuove,
    presenze,
    eventoDi,
    saltati: senzaSocio.size,
    complete,
  };
}

/** Anteprima: legge il foglio e prepara gli abbinamenti, senza scrivere nulla. */
export async function anteprimaStorico(env: Env, link: string, f: typeof fetch = fetch): Promise<AnteprimaStorico> {
  const id = idFoglio(link);
  if (!id) throw new Error('il link non è quello di un foglio Google');
  const { righe, scartate } = leggiSchede(await leggiFoglio(env, id, f));
  return (await prepara(env.DB, righe, scartate)).anteprima;
}

/** Importa: rilegge il foglio, applica le scelte del direttivo, crea gli eventi mancanti e salva le presenze. */
export async function importaStorico(
  env: Env,
  link: string,
  scelteGrezze: Record<string, number | null>,
  autoreId: number,
  f: typeof fetch = fetch,
): Promise<EsitoStorico> {
  const id = idFoglio(link);
  if (!id) throw new Error('il link non è quello di un foglio Google');
  const { righe, scartate } = leggiSchede(await leggiFoglio(env, id, f));

  // scelte valide: solo soci esistenti, per chiave del nome
  const idScelti = [...new Set(Object.values(scelteGrezze).filter((v): v is number => Number.isInteger(v)))];
  const { results: validi } = idScelti.length
    ? await env.DB.prepare('SELECT id FROM utenti WHERE socio = 1 AND id IN (SELECT value FROM json_each(?))')
        .bind(JSON.stringify(idScelti))
        .all<{ id: number }>()
    : { results: [] as { id: number }[] };
  const ok = new Set(validi.map((x) => x.id));
  const scelte = new Map<string, number | null>();
  for (const [k, v] of Object.entries(scelteGrezze).slice(0, 2000))
    scelte.set(chiaveNome(k), typeof v === 'number' && ok.has(v) ? v : null);

  let piano = await prepara(env.DB, righe, scartate, scelte);
  const nuoviEventi = piano.nuove.length;
  if (nuoviEventi) {
    await env.DB.prepare(
      `INSERT INTO eventi (titolo, tipo, data, km, dislivello, auto_salvate)
       SELECT value ->> 'titolo', 'escursione', value ->> 'data', value ->> 'km', value ->> 'dislivello', datetime('now')
       FROM json_each(?)`,
    )
      .bind(JSON.stringify(piano.nuove))
      .run();
    // gli eventi appena creati si ritrovano per data, come in un import ripetuto
    piano = await prepara(env.DB, righe, scartate, scelte);
  }
  const daSalvare = piano.presenze
    .map((p) => ({
      e: piano.eventoDi.get(p.escursione),
      u: p.utente,
      c: `${p.escursione.slice(0, 10)} 08:00:00`,
      completa: piano.complete.has(p.escursione),
    }))
    .filter((p): p is { e: number; u: number; c: string; completa: boolean } => p.e !== undefined);
  // km e dislivello del foglio negli eventi abbinati che non li hanno (l'archivio del vecchio sito ne è senza):
  // senza, le presenze importate conterebbero 0 km in "I miei eventi" e nei traguardi. I valori già presenti restano.
  const daCompletare = piano.anteprima.escursioni
    .filter((x) => x.evento && (x.km !== null || x.dislivello !== null))
    .map((x) => ({ id: x.evento?.id, km: x.km, d: x.dislivello === null ? null : Math.round(x.dislivello) }));
  // registro presenze (change registro-presenze): negli eventi toccati che il direttivo non ha ancora controllato
  // contano le presenze del foglio, il socio iscritto sul sito che nel foglio non c'è risulta assente; poi gli eventi
  // risultano controllati, così non finiscono tra le "Presenze da segnare" né nel promemoria. Solo dove il foglio ha
  // tutti i nomi abbinati: con un nome saltato non si sa chi mancava. Gli ospiti non si toccano (change
  // import-storico-preciso).
  const pres = JSON.stringify(daSalvare);
  const toccati = new Set(daSalvare.map((p) => p.e));
  const chiusi = new Set(daSalvare.filter((p) => p.completa).map((p) => p.e));
  // un evento con due escursioni del foglio nello stesso giorno è chiuso solo se lo sono entrambe
  for (const p of daSalvare) if (!p.completa) chiusi.delete(p.e);
  const eventi = JSON.stringify([...chiusi]);
  const [ins, compl] = await env.DB.batch([
    env.DB.prepare(
      // RETURNING e non meta.changes: D1 conta anche le righe scritte dai trigger (change fogli-da-allineare)
      `INSERT OR IGNORE INTO iscrizioni (evento_id, utente_id, confermato, creato)
       SELECT value ->> 'e', value ->> 'u', 1, value ->> 'c' FROM json_each(?) WHERE true
       RETURNING id`,
    ).bind(pres),
    env.DB.prepare(
      `UPDATE eventi SET km = COALESCE(km, (SELECT j.value ->> 'km' FROM json_each(?1) j WHERE j.value ->> 'id' = eventi.id)),
              dislivello = COALESCE(dislivello, (SELECT j.value ->> 'd' FROM json_each(?1) j WHERE j.value ->> 'id' = eventi.id))
       WHERE (km IS NULL OR dislivello IS NULL) AND id IN (SELECT value ->> 'id' FROM json_each(?1))`,
    ).bind(JSON.stringify(daCompletare)),
    env.DB.prepare(
      `UPDATE iscrizioni SET assente = CASE WHEN EXISTS (
           SELECT 1 FROM json_each(?) p WHERE p.value ->> 'e' = iscrizioni.evento_id AND p.value ->> 'u' = iscrizioni.utente_id
         ) THEN 0 ELSE 1 END
       WHERE in_attesa = 0 AND disdetto IS NULL AND utente_id IS NOT NULL
         AND evento_id IN (SELECT e.id FROM eventi e WHERE e.id IN (SELECT value FROM json_each(?))
                           AND e.presenze_controllate IS NULL)`,
    ).bind(pres, eventi),
    env.DB.prepare(
      `UPDATE eventi SET presenze_controllate = COALESCE(presenze_controllate, datetime('now')),
         presenze_da = CASE WHEN presenze_controllate IS NULL THEN ? ELSE presenze_da END,
         promemoria_presenze = COALESCE(promemoria_presenze, datetime('now'))
       WHERE id IN (SELECT value FROM json_each(?))`,
    ).bind(autoreId, eventi),
  ]);
  const salvate = ins?.results.length ?? 0;
  const esito = {
    salvate,
    giaPresenti: daSalvare.length - salvate,
    nuoviEventi,
    saltati: piano.saltati,
    daControllare: toccati.size - chiusi.size,
  };
  const completati = compl?.meta.changes ?? 0;
  await voceRegistro(
    env.DB,
    autoreId,
    'importazione',
    'Storico presenze',
    `${esito.salvate} presenze salvate, ${esito.giaPresenti} già presenti, ${nuoviEventi} eventi nuovi` +
      (completati ? `, ${completati} eventi completati con km e dislivello` : ''),
  ).run();
  return esito;
}
