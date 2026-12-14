// Avvisi email agli iscritti delle uscite (change avvisi-email-iscritti, spec iscrizioni-uscite "Email a chi subentra
// dalla lista d'attesa", "Email per uscite annullate, rimandate o cambiate" e "Invio degli avvisi entro i limiti").
//
// La coda (tabella avvisi_email) tiene solo il riferimento all'iscrizione: destinatario e testo si leggono al momento
// dell'invio, così l'email dice sempre come stanno le cose adesso e nessun indirizzo viene copiato. Gli avvisi
// partono subito dopo la richiesta che li crea (middleware in index.ts) e i restanti al giro orario.

import { oggiRoma } from '../shared/testo';
import type { RiepilogoAvvisi } from '../shared/tipi';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { emailAvviso, emailConfigurata, inviaEmail, type TipoAvviso } from './lib/email';
import { LIMITE_24H, MAX_TENTATIVI, inviatiUltime24h } from './inviti';

export type { TipoAvviso };
/**
 * Email per ogni invio subito dopo una richiesta. La stessa richiesta può aggiornare anche il foglio dell'uscita e i
 * Fogli della vecchia app: 15 email più il token lasciano margine nelle 50 sottorichieste del piano gratuito.
 */
export const PER_INVIO = 15;
/** Pausa tra due email: l'API Gmail accetta circa 2 invii al secondo per utente. */
const PAUSA_MS = 600;
const GIORNI_CONSERVAZIONE = 30;
const TIPI_STATO = ['annullata', 'rimandata', 'in_programma'] as const;

// Segnale nell'isolate: qualcuno ha appena accodato avvisi. Il middleware lo legge a risposta pronta e lancia
// l'invio; se va perso (per esempio un altro isolate), ci pensa il giro orario.
let daSpedire = false;
/** Vero se dall'ultima chiamata sono stati accodati avvisi; azzera il segnale. */
export function avvisiDaSpedire(): boolean {
  const v = daSpedire;
  daSpedire = false;
  return v;
}

/** Accoda l'avviso di subentro per le iscrizioni appena passate dalla lista d'attesa agli iscritti. */
export async function accodaSubentri(db: D1Database, iscrizioni: number[]): Promise<number> {
  if (!iscrizioni.length) return 0;
  const r = await db
    .prepare(
      `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo)
       SELECT i.id, i.evento_id, 'subentro' FROM iscrizioni i
       WHERE i.id IN (SELECT value FROM json_each(?))
         AND NOT EXISTS (SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = i.id AND a.tipo = 'subentro' AND a.stato = 'in_coda')`,
    )
    .bind(JSON.stringify(iscrizioni))
    .run();
  const n = r.meta.changes ?? 0;
  if (n) daSpedire = true;
  return n;
}

/**
 * Accoda un avviso per gli iscritti di un'uscita futura e pubblicata: iscritti non disdetti e lista d'attesa.
 * Per un cambio di stato toglie prima gli avvisi di stato ancora in coda; "di nuovo in programma" va solo a chi
 * ha già ricevuto l'annullamento o il rinvio. Restituisce quante persone riceveranno l'email.
 */
export async function accodaUscita(
  db: D1Database,
  eventoId: number,
  tipo: Exclude<TipoAvviso, 'subentro'>,
): Promise<number> {
  const ev = await db
    .prepare('SELECT id FROM eventi_pubblicati WHERE id = ? AND data >= ?')
    .bind(eventoId, oggiRoma())
    .first();
  if (!ev) return 0;
  const stato = (TIPI_STATO as readonly string[]).includes(tipo);
  if (stato)
    await db
      .prepare(
        `DELETE FROM avvisi_email WHERE evento_id = ? AND stato = 'in_coda'
         AND tipo IN ('annullata', 'rimandata', 'in_programma')`,
      )
      .bind(eventoId)
      .run();
  const soloAvvisati =
    tipo === 'in_programma'
      ? `AND EXISTS (SELECT 1 FROM avvisi_email p WHERE p.iscrizione_id = i.id AND p.stato = 'inviato'
                     AND p.tipo IN ('annullata', 'rimandata'))`
      : '';
  const r = await db
    .prepare(
      `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo)
       SELECT i.id, i.evento_id, ?2 FROM iscrizioni i
       WHERE i.evento_id = ?1 AND i.disdetto IS NULL ${soloAvvisati}
         AND NOT EXISTS (SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = i.id AND a.tipo = ?2 AND a.stato = 'in_coda')`,
    )
    .bind(eventoId, tipo)
    .run();
  const nuovi = r.meta.changes ?? 0;
  if (nuovi) daSpedire = true;
  // chi aveva già un avviso uguale in coda lo riceve comunque: conta anche lui
  const tot = await db
    .prepare("SELECT COUNT(*) AS n FROM avvisi_email WHERE evento_id = ? AND tipo = ? AND stato = 'in_coda'")
    .bind(eventoId, tipo)
    .first<{ n: number }>();
  return tot?.n ?? nuovi;
}

interface RigaInvio {
  id: number;
  tipo: TipoAvviso;
  tentativi: number;
  email: string | null;
  nome: string | null;
  socio: number;
  in_attesa: number;
  disdetto: string | null;
  conferma_entro: string | null;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  stato_uscita: string;
  bozza: number;
}

/** Vale ancora la pena mandarlo? Uscita passata o in bozza, iscrizione disdetta, stato cambiato: no. */
function ancoraValido(r: RigaInvio, oggi: string): boolean {
  if (!r.email || r.bozza || r.data < oggi || r.disdetto) return false;
  if (r.tipo === 'subentro') return !r.in_attesa;
  if (r.tipo === 'annullata' || r.tipo === 'rimandata') return r.stato_uscita === r.tipo;
  if (r.tipo === 'in_programma') return r.stato_uscita === '';
  return true;
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Spedisce gli avvisi in coda, i più vecchi prima, entro `max` e il margine delle 24 ore (condiviso con le email di
 * primo accesso). Come per gli inviti, la riga passa a 'inviato' prima della chiamata a Gmail; se fallisce torna in
 * coda, o in errore dopo MAX_TENTATIVI.
 */
export async function inviaAvvisi(
  env: Env,
  opz: { max?: number; pausaMs?: number } = {},
): Promise<{ inviati: number; saltati: number; errori: number }> {
  const esito = { inviati: 0, saltati: 0, errori: 0 };
  if (!emailConfigurata(env)) return esito;
  const margine = Math.min(opz.max ?? PER_INVIO, LIMITE_24H - (await inviatiUltime24h(env)));
  if (margine <= 0) return esito;
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.tipo, a.tentativi, COALESCE(u.email, i.email_ospite) AS email,
            COALESCE(u.nome, i.nome_ospite) AS nome, i.utente_id IS NOT NULL AS socio, i.in_attesa, i.disdetto,
            i.conferma_entro, e.titolo, e.data, e.ora, e.ritrovo, e.stato AS stato_uscita, e.bozza
     FROM avvisi_email a JOIN iscrizioni i ON i.id = a.iscrizione_id JOIN eventi e ON e.id = a.evento_id
     LEFT JOIN utenti u ON u.id = i.utente_id
     WHERE a.stato = 'in_coda' ORDER BY a.id LIMIT ?`,
  )
    .bind(margine)
    .all<RigaInvio>();
  const oggi = oggiRoma();
  let primo = true;
  for (const r of results) {
    if (!ancoraValido(r, oggi)) {
      await env.DB.prepare("UPDATE avvisi_email SET stato = 'saltato' WHERE id = ? AND stato = 'in_coda'")
        .bind(r.id)
        .run();
      esito.saltati++;
      continue;
    }
    const preso = await env.DB.prepare(
      "UPDATE avvisi_email SET stato = 'inviato', inviato = datetime('now'), errore = NULL WHERE id = ? AND stato = 'in_coda'",
    )
      .bind(r.id)
      .run();
    if ((preso.meta.changes ?? 0) !== 1) continue;
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const invio = await inviaEmail(env, {
      a: r.email ?? '',
      ...emailAvviso({
        tipo: r.tipo,
        nome: r.nome ?? '',
        socio: !!r.socio,
        inAttesa: !!r.in_attesa,
        confermaEntro: r.conferma_entro,
        titolo: r.titolo,
        data: r.data,
        ora: r.ora,
        ritrovo: r.ritrovo,
        sito: DOMINIO_PRINCIPALE,
      }),
    });
    if (invio.ok) {
      esito.inviati++;
      continue;
    }
    esito.errori++;
    const finito = r.tentativi + 1 >= MAX_TENTATIVI;
    await env.DB.prepare(
      'UPDATE avvisi_email SET stato = ?, inviato = NULL, tentativi = tentativi + 1, errore = ? WHERE id = ?',
    )
      .bind(finito ? 'errore' : 'in_coda', invio.codice, r.id)
      .run();
    // limite di frequenza o servizio giù: il resto aspetta il prossimo giro
    if (invio.riprova) break;
  }
  if (esito.inviati || esito.errori) console.log('Avvisi email', JSON.stringify(esito));
  return esito;
}

/** Riepilogo degli avvisi di un'uscita per la finestra degli iscritti del direttivo. */
export async function riepilogoAvvisi(env: Env, eventoId: number): Promise<RiepilogoAvvisi> {
  const r = await env.DB.prepare(
    `SELECT SUM(stato = 'inviato') AS inviati, SUM(stato = 'in_coda') AS in_coda, SUM(stato = 'errore') AS errori
     FROM avvisi_email WHERE evento_id = ?`,
  )
    .bind(eventoId)
    .first<{ inviati: number | null; in_coda: number | null; errori: number | null }>();
  return {
    configurato: emailConfigurata(env),
    inviati: r?.inviati ?? 0,
    in_coda: r?.in_coda ?? 0,
    errori: r?.errori ?? 0,
  };
}

/** Pulizia giornaliera (spec privacy "Avvisi email delle iscrizioni"): via le righe con più di 30 giorni. */
export async function pulisciAvvisi(env: Env): Promise<number> {
  const r = await env.DB.prepare('DELETE FROM avvisi_email WHERE creato < datetime(?, ?)')
    .bind('now', `-${GIORNI_CONSERVAZIONE} days`)
    .run();
  return r.meta.changes ?? 0;
}

/** Avvisi spediti nelle ultime 24 ore, per il limite comune con le email di primo accesso. */
export async function avvisiUltime24h(db: D1Database): Promise<number> {
  const r = await db
    .prepare("SELECT COUNT(*) AS n FROM avvisi_email WHERE inviato IS NOT NULL AND inviato > datetime('now', '-1 day')")
    .first<{ n: number }>();
  return r?.n ?? 0;
}
