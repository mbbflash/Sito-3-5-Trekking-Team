// Registro presenze delle uscite (change registro-presenze, spec gestione-direttivo "Presenze e nota del direttivo
// sugli iscritti", "Barra del registro presenze", "Promemoria delle presenze al direttivo" e "Presenze da segnare").
//
// Di base tutti gli iscritti validi sono presenti: il direttivo spegne solo chi non c'era (iscrizioni.assente).
// "Presenze a posto" salva chi ha controllato e quando; la mattina dopo l'uscita, se nessuno l'ha fatto, parte un
// promemoria email ai membri del direttivo, senza nomi di soci, una volta sola per uscita.

import { presenzeUscitaZ } from '../shared/schemi';
import { oggiRoma } from '../shared/testo';
import type { PresenzeOggi, StatoPresenze } from '../shared/tipi';
import { idDa, leggi, type App } from './app';
import { funzioneAccesa } from './funzioni';
import { LIMITE_24H, PER_GIRO, inviatiUltime24h } from './inviti';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { emailConfigurata, inviaEmail } from './lib/email';
import { giornoUscita, impagina } from './lib/email-layout';
import { errore, json } from './lib/risposte';
import { conDiretta } from './presenze-diretta';
import { voceRegistro } from './registro';
import { dopoPresenzeAPosto, wrappedAttivo } from './wrapped';
import { ELENCO_ADMIN } from './rotte/direttivo';

const ID = ':id{[0-9]+}';
/** Giorni in cui un'uscita non controllata resta nella card "Presenze da segnare". */
export const GIORNI_DA_SEGNARE = 14;
/** Il promemoria parte da quest'ora italiana del giorno dopo l'uscita. */
export const ORA_PROMEMORIA = 9;
/** Uscite fino a tre giorni fa: se il giro di una mattina salta, il promemoria parte comunque. */
const GIORNI_PROMEMORIA = 3;
const PAUSA_MS = 600;

/** Iscritti validi: non in coda e non disdetti. */
const VALIDI = `(SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL)`;

/** Uscite pubblicate, normali, con iscritti e presenze non ancora a posto, da `dal` (compreso) a prima di `fino`. */
const DA_CONTROLLARE = `e.bozza = 0 AND e.stato = '' AND e.presenze_controllate IS NULL AND e.data < ? AND e.data >= ?
  AND ${VALIDI} > 0`;

/** "2026-12-20" meno `giorni` giorni. */
function giorniPrima(data: string, giorni: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - giorni);
  return d.toISOString().slice(0, 10);
}

/** Ora italiana (0-23) di un istante. */
export function oraRoma(quando = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(quando),
  );
}

async function statoPresenze(env: Env, id: number): Promise<StatoPresenze | null> {
  const db = env.DB;
  const r = await db
    .prepare(
      `SELECT e.data, e.tipo, e.stato, e.ore, e.presenze_controllate AS controllate,
              (SELECT TRIM(u.nome || ' ' || u.cognome) FROM utenti u WHERE u.id = e.presenze_da) AS da,
              ${VALIDI} AS validi,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL
                 AND i.assente = 0) AS presenti
       FROM eventi e WHERE e.id = ?`,
    )
    .bind(id)
    .first<{
      data: string;
      tipo: string;
      stato: string;
      ore: number | null;
      controllate: string | null;
      da: string | null;
      validi: number;
      presenti: number;
    }>();
  if (!r) return null;
  return {
    attivo: r.data <= oggiRoma(),
    controllate: r.controllate,
    da: r.da,
    validi: r.validi,
    presenti: r.presenti,
    // escursioni normali col foglio Wrapped collegato (change wrapped-dal-sito)
    wrapped: r.tipo === 'escursione' && !r.stato && (await wrappedAttivo(env)),
    ore: r.ore,
  };
}

/** Rotte del direttivo: da registrare dopo il controllo del ruolo su /api/admin/*. */
export function rottePresenze(app: App): void {
  app.get(`/api/admin/eventi/${ID}/presenze`, async (c) => {
    const s = await statoPresenze(c.env, idDa(c));
    return s ? json(s) : errore('Uscita non trovata.', 404);
  });

  app.post(`/api/admin/eventi/${ID}/presenze`, async (c) => {
    const id = idDa(c);
    const e = await c.env.DB.prepare('SELECT titolo, data FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ titolo: string; data: string }>();
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.data > oggiRoma()) return errore("Le presenze si segnano dal giorno dell'uscita.");
    const b = await leggi(c, presenzeUscitaZ);
    if (!b.tutti_presenti && !b.a_posto) return errore('Niente da fare.');
    const io = c.var.io.id;
    const uscita = `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`;
    const db = c.env.DB;
    await db.batch([
      // ore di cammino scritte nella barra, per il foglio Wrapped (change wrapped-dal-sito)
      ...(b.a_posto && b.ore ? [db.prepare('UPDATE eventi SET ore = ? WHERE id = ?').bind(b.ore, id)] : []),
      ...(b.tutti_presenti
        ? [
            db.prepare('UPDATE iscrizioni SET assente = 0 WHERE evento_id = ? AND assente = 1').bind(id),
            voceRegistro(db, io, 'presenze', uscita, 'tutti presenti'),
          ]
        : []),
      ...(b.a_posto
        ? [
            db
              .prepare("UPDATE eventi SET presenze_controllate = datetime('now'), presenze_da = ? WHERE id = ?")
              .bind(io, id),
            voceRegistro(db, io, 'presenze', uscita, 'presenze a posto'),
          ]
        : []),
    ]);
    // dopo "Presenze a posto" le presenze vanno nel foglio Wrapped, se collegato (change wrapped-dal-sito)
    const foglio = b.a_posto ? await dopoPresenzeAPosto(c.env, id, io) : null;
    const s = await statoPresenze(c.env, id);
    return json(s && { ...s, foglio });
  });

  // card "Presenze al ritrovo" in Bacheca, anche senza rete (change uscita-senza-rete): il telefono del direttivo tiene
  // questa risposta solo per il giorno, quindi escono solo id dell'iscrizione, nome e presenza, mai contatti o note
  app.get('/api/admin/presenze-oggi', async (c) => {
    const nessuna = json([] as PresenzeOggi[], 200, { 'cache-control': 'no-store' });
    if (!(await funzioneAccesa(c.env.DB, 'uscita_offline'))) return nessuna;
    const db = c.env.DB;
    const { results: uscite } = await db
      .prepare(
        `SELECT e.id, e.titolo, e.ora, e.ritrovo FROM eventi e
         WHERE e.data = ? AND e.bozza = 0 AND e.stato = '' AND ${VALIDI} > 0 ORDER BY e.ora, e.id`,
      )
      .bind(oggiRoma())
      .all<Omit<PresenzeOggi, 'iscritti'>>();
    if (!uscite.length) return nessuna;
    const { results: righe } = await db
      .prepare(
        `SELECT i.id, i.evento_id, TRIM(COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite, '')) AS nome, i.assente
         FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
         WHERE i.evento_id IN (${uscite.map(() => '?').join(',')}) AND i.in_attesa = 0 AND i.disdetto IS NULL
         ORDER BY nome COLLATE NOCASE, i.id`,
      )
      .bind(...uscite.map((u) => u.id))
      .all<{ id: number; evento_id: number; nome: string; assente: number }>();
    const elenco: PresenzeOggi[] = uscite.map((u) => ({
      ...u,
      iscritti: righe
        .filter((r) => r.evento_id === u.id)
        .map((r) => ({ id: r.id, nome: r.nome || 'Iscritto senza nome', presente: !r.assente })),
    }));
    // arrivi in diretta del giorno, se accesa (change presenze-in-diretta)
    return json(await conDiretta(c.env, elenco), 200, { 'cache-control': 'no-store' });
  });

  // card "Presenze da segnare" della scheda Uscite: anche le uscite di oggi, da segnare al punto di ritrovo (il
  // promemoria email invece parte dal giorno dopo, change presenze-al-ritrovo); vuota con la funzione spenta
  app.get('/api/admin/presenze-da-segnare', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'promemoria_presenze'))) return json([]);
    const oggi = oggiRoma();
    const { results } = await c.env.DB.prepare(`${ELENCO_ADMIN} WHERE ${DA_CONTROLLARE} ORDER BY e.data DESC, e.id`)
      .bind(giorniPrima(oggi, -1), giorniPrima(oggi, GIORNI_DA_SEGNARE))
      .all();
    return json(results);
  });
}

export interface UscitaDaControllare {
  id: number;
  titolo: string;
  data: string;
  iscritti: number;
}

/** Email del promemoria: titolo, data e numero di iscritti di ogni uscita, mai nomi di soci o ospiti. */
export function emailPromemoriaPresenze(
  nome: string,
  uscite: UscitaDaControllare[],
  sito: string,
): { oggetto: string; testo: string; html: string } {
  const una = uscite.length === 1 ? uscite[0] : undefined;
  const oggetto = una ? `Chi c'era? ${una.titolo}` : `Chi c'era? Presenze da segnare per ${uscite.length} uscite`;
  const primo = nome.trim().split(/\s+/)[0] ?? '';
  const iscritti = (n: number) => `${n} ${n === 1 ? 'iscritto' : 'iscritti'}`;
  const corpo = impagina({
    saluto: primo ? `Ciao ${primo},` : 'Ciao,',
    etichetta: { testo: 'Presenze da segnare', tono: 'info' },
    paragrafi: [
      una
        ? `le presenze di ${una.titolo} non sono ancora state segnate.`
        : 'le presenze di queste uscite non sono ancora state segnate.',
    ],
    dati: una
      ? [
          ['Quando', giornoUscita(una.data)],
          ['Iscritti', String(una.iscritti)],
        ]
      : uscite.map((u) => [u.titolo, `${giornoUscita(u.data)}, ${iscritti(u.iscritti)}`]),
    dopo: [
      'Nel registro tutti gli iscritti risultano presenti: spegni "Presente" solo per chi non è venuto, poi premi "Presenze a posto". Se un altro membro del direttivo l\'ha già fatto, non serve altro.',
    ],
    pulsanti: uscite.map((u) => ({
      testo: una ? 'Segna le presenze' : `Segna le presenze: ${u.titolo}`,
      url: `${sito}/area/direttivo/uscite?presenze=${u.id}`,
    })),
    evidenzia: una ? [una.titolo] : [],
  });
  return { oggetto, ...corpo };
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Giro orario: dalle 9 italiane manda a ogni membro attivo del direttivo una sola email con le uscite di ieri (o dei
 * giorni appena prima) ancora da controllare, poi le segna, così il promemoria non si ripete. Non fa nulla con la
 * funzione spenta, senza email configurata, senza margine nel giro o nelle 24 ore.
 */
export async function inviaPromemoriaPresenze(
  env: Env,
  opz: { max?: number; adesso?: Date; pausaMs?: number } = {},
): Promise<{ uscite: number; inviati: number; errori: number }> {
  const esito = { uscite: 0, inviati: 0, errori: 0 };
  const adesso = opz.adesso ?? new Date();
  if (oraRoma(adesso) < ORA_PROMEMORIA) return esito;
  if (!emailConfigurata(env) || !(await funzioneAccesa(env.DB, 'promemoria_presenze'))) return esito;
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const { results: uscite } = await env.DB.prepare(
    `SELECT e.id, e.titolo, e.data, ${VALIDI} AS iscritti FROM eventi e
     WHERE ${DA_CONTROLLARE} AND e.promemoria_presenze IS NULL ORDER BY e.data, e.id`,
  )
    .bind(oggi, giorniPrima(oggi, GIORNI_PROMEMORIA))
    .all<UscitaDaControllare>();
  if (!uscite.length) return esito;
  const { results: direttivo } = await env.DB.prepare(
    `SELECT email, nome FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1 AND COALESCE(email, '') <> ''`,
  ).all<{ email: string; nome: string | null }>();
  const max = Math.min(opz.max ?? PER_GIRO, LIMITE_24H - (await inviatiUltime24h(env)));
  // si parte solo se c'è posto per tutto il direttivo; se un invio fallisce a metà gli altri restano senza e le uscite
  // restano segnate (si riprova solo quando non è partita nessuna email)
  if (!direttivo.length || direttivo.length > max) return esito;
  // l'uscita si segna prima dell'invio: un altro giro nello stesso momento non manda doppioni
  const segnate = await env.DB.prepare(
    `UPDATE eventi SET promemoria_presenze = datetime('now')
     WHERE id IN (SELECT value FROM json_each(?)) AND promemoria_presenze IS NULL RETURNING id`,
  )
    .bind(JSON.stringify(uscite.map((u) => u.id)))
    .all<{ id: number }>();
  const mie = new Set(segnate.results.map((r) => r.id));
  const daMandare = uscite.filter((u) => mie.has(u.id));
  if (!daMandare.length) return esito;
  esito.uscite = daMandare.length;
  let primo = true;
  for (const d of direttivo) {
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const invio = await inviaEmail(env, {
      a: d.email,
      ...emailPromemoriaPresenze(d.nome ?? '', daMandare, DOMINIO_PRINCIPALE),
    });
    if (invio.ok) esito.inviati++;
    else {
      esito.errori++;
      if (invio.riprova) break;
    }
  }
  // nessuna email partita (servizio giù o configurazione sbagliata): si riprova al giro dopo
  if (!esito.inviati)
    await env.DB.prepare('UPDATE eventi SET promemoria_presenze = NULL WHERE id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(daMandare.map((u) => u.id)))
      .run();
  console.log('Promemoria presenze', JSON.stringify(esito));
  return esito;
}
