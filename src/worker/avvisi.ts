// Avvisi email agli iscritti delle uscite (change avvisi-email-iscritti, spec iscrizioni-uscite "Email a chi subentra
// dalla lista d'attesa", "Email per uscite annullate, rimandate o cambiate" e "Invio degli avvisi entro i limiti").
//
// La coda (tabella avvisi_email) tiene solo il riferimento all'iscrizione: destinatario e testo si leggono al momento
// dell'invio, così l'email dice sempre come stanno le cose adesso e nessun indirizzo viene copiato. Gli avvisi
// partono subito dopo la richiesta che li crea (middleware in index.ts) e i restanti al giro orario.

import { AsyncLocalStorage } from 'node:async_hooks';
import { oggiRoma } from '../shared/testo';
import type { RiepilogoAvvisi, RigaEvento } from '../shared/tipi';
import { FUNZIONE_CALENDARIO, FUNZIONE_CONFERME, FUNZIONE_PROMEMORIA, linkCancella } from './conferme';
import { funzioneAccesa, leggiFunzioni } from './funzioni';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import {
  emailAvviso,
  emailComunicazione,
  emailConfigurata,
  emailVerificaOspite,
  inviaEmail,
  type Allegato,
  type EsitoInvio,
  type TipoAvviso,
} from './lib/email';
import { chiaveFirma } from './lib/firma';
import { ics } from './lib/ics';
import { contaInvio } from './lib/sessione';
import { LIMITE_24H, MAX_TENTATIVI, inviatiUltime24h, margineEstranei } from './inviti';
import { POSIZIONE_SQL, oraRomaInUtc, promuoviDaCoda, sqlUtc } from './lista-attesa';

export type { TipoAvviso };
/**
 * Email per ogni invio subito dopo una richiesta. La stessa richiesta può aggiornare anche il foglio dell'uscita e i
 * Fogli della vecchia app: 15 email più il token lasciano margine nelle 50 sottorichieste del piano gratuito. Il giro
 * orario non usa questo numero: manda quante email permettono le sottorichieste rimaste (emailNelGiro).
 */
export const PER_INVIO = 15;
/** Pausa tra due email: l'API Gmail accetta circa 2 invii al secondo per utente. */
const PAUSA_MS = 600;
const GIORNI_CONSERVAZIONE = 30;
const TIPI_STATO = ['annullata', 'rimandata', 'in_programma'] as const;
/** Ora italiana da cui parte il promemoria del giorno prima (change email-conferme-iscrizioni). */
export const ORA_PROMEMORIA = 17;

// Segnale della singola richiesta: qualcuno ha appena accodato avvisi. Sta nel suo contesto e non in una variabile del
// modulo, che le richieste servite insieme si dividerebbero (change rifiniture-backend). Fuori da una richiesta, per
// esempio nel giro orario, non fa nulla: lì l'invio è un passo del giro.
const richiesta = new AsyncLocalStorage<{ daSpedire: boolean }>();
/** Segnala che c'è qualcosa da spedire subito dopo la richiesta (anche per le conferme di conferme.ts). */
export function segnalaInvio(): void {
  const r = richiesta.getStore();
  if (r) r.daSpedire = true;
}
/** Esegue il lavoro di una richiesta e dice se intanto ha accodato avvisi da spedire. */
export async function accodaAvvisi(lavoro: () => Promise<void>): Promise<boolean> {
  const r = { daSpedire: false };
  await richiesta.run(r, lavoro);
  return r.daSpedire;
}

/**
 * Conferme al giorno per ogni socio che si iscrive, modifica o cancella: oltre, l'azione riesce ma senza email, così chi
 * ripete la stessa cosa non consuma il limite di tutti (change limiti-moduli-pubblici).
 */
export const CONFERME_SOCIO_GIORNO = 20;
export const confermaPerSocio = (env: Env, utenteId: number): Promise<boolean> =>
  contaInvio(env, `conferme-socio|${utenteId}`, CONFERME_SOCIO_GIORNO, 24 * 3600_000);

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
  if (n) segnalaInvio();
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
  tipo: 'annullata' | 'rimandata' | 'in_programma' | 'cambio',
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
       WHERE i.evento_id = ?1 AND i.disdetto IS NULL AND i.da_verificare = 0 ${soloAvvisati}
         AND NOT EXISTS (SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = i.id AND a.tipo = ?2 AND a.stato = 'in_coda')`,
    )
    .bind(eventoId, tipo)
    .run();
  const nuovi = r.meta.changes ?? 0;
  if (nuovi) segnalaInvio();
  // chi aveva già un avviso uguale in coda lo riceve comunque: conta anche lui
  const tot = await db
    .prepare("SELECT COUNT(*) AS n FROM avvisi_email WHERE evento_id = ? AND tipo = ? AND stato = 'in_coda'")
    .bind(eventoId, tipo)
    .first<{ n: number }>();
  return tot?.n ?? nuovi;
}

/**
 * Conferma di iscrizione o di modifica per chi ha appena agito (change email-conferme-iscrizioni). Una modifica non
 * si accoda se c'è già una conferma o una modifica in coda per la stessa iscrizione: l'email partirà con i dati nuovi.
 */
export async function accodaConfermaIscrizione(
  db: D1Database,
  iscrizioneId: number,
  tipo: 'iscrizione' | 'modifica',
): Promise<boolean> {
  if (!iscrizioneId || !(await funzioneAccesa(db, FUNZIONE_CONFERME))) return false;
  const gia = tipo === 'modifica' ? "a.tipo IN ('iscrizione', 'modifica')" : "a.tipo = 'iscrizione'";
  const r = await db
    .prepare(
      `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo)
       SELECT i.id, i.evento_id, ?2 FROM iscrizioni i
       WHERE i.id = ?1 AND NOT EXISTS (SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = i.id AND ${gia} AND a.stato = 'in_coda')`,
    )
    .bind(iscrizioneId, tipo)
    .run();
  const n = r.meta.changes ?? 0;
  if (n) segnalaInvio();
  return n > 0;
}

/** Tempo dell'ospite per confermare il posto, dall'email spedita (change ospite-conferma-posto). */
const ORE_VERIFICA = 48;
/** Oltre questi giorni con l'email ancora in coda il posto si libera lo stesso (change limiti-moduli-pubblici). */
const GIORNI_IN_CODA = 4;
/** Email con il link di conferma per la stessa iscrizione in 24 ore: la prima e una copia per chi l'ha persa. */
const MAX_VERIFICHE_24H = 2;

/** L'ospite può confermare il posto dall'email? Servono l'invio configurato, le conferme accese e la firma del link. */
export async function verificaOspitiAttiva(env: Env): Promise<boolean> {
  return emailConfigurata(env) && !!chiaveFirma(env) && (await funzioneAccesa(env.DB, FUNZIONE_CONFERME));
}

/** Chi prova a iscriversi di nuovo riceve un'altra copia dell'email, al massimo una ogni 24 ore. */
export async function ripetiConfermaOspite(db: D1Database, iscrizioneId: number): Promise<void> {
  const r = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM avvisi_email
       WHERE iscrizione_id = ? AND tipo = 'iscrizione' AND creato > datetime('now', '-1 day')`,
    )
    .bind(iscrizioneId)
    .first<{ n: number }>();
  if ((r?.n ?? 0) < MAX_VERIFICHE_24H) await accodaConfermaIscrizione(db, iscrizioneId, 'iscrizione');
}

/**
 * Giro orario: libera i posti degli ospiti che non hanno confermato in tempo e fa subentrare chi è in coda. Mai a meno
 * di due giorni dall'uscita, quando decide il direttivo, e mai se in questo momento le email non possono partire.
 * Un'email ferma in coda da giorni, perché gli ospiti hanno finito il loro tetto, non tiene il posto per sempre.
 */
export async function scadiOspiti(env: Env): Promise<number> {
  if (!(await verificaOspitiAttiva(env))) return 0;
  const { results } = await env.DB.prepare(
    `DELETE FROM iscrizioni WHERE utente_id IS NULL AND da_verificare = 1 AND disdetto IS NULL
       AND (verifica_entro < datetime('now')
         OR (verifica_entro IS NULL AND creato < datetime('now', ?2) AND EXISTS (
              SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = iscrizioni.id AND a.tipo = 'iscrizione' AND a.stato = 'in_coda')))
       AND evento_id IN (SELECT id FROM eventi WHERE data > date(?1, '+2 days'))
     RETURNING evento_id`,
  )
    .bind(oggiRoma(), `-${GIORNI_IN_CODA} days`)
    .all<{ evento_id: number }>();
  for (const evento of new Set(results.map((r) => r.evento_id))) await promuoviDaCoda(env.DB, evento);
  return results.length;
}

/** Domani (AAAA-MM-GG) rispetto a oggi in ora italiana. */
function domaniRoma(adesso: Date): string {
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const d = new Date(`${oggi}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Promemoria della sera prima (spec iscrizioni-uscite "Promemoria la sera prima"): dal giro orario delle 17 a Roma,
 * uno per ogni iscritto (non in coda, non disdetto) delle uscite pubblicate e in programma di domani che non l'ha
 * ancora avuto. Restituisce quanti ne ha accodati.
 */
export async function accodaPromemoria(env: Env, adesso = new Date()): Promise<number> {
  const domani = domaniRoma(adesso);
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  if (adesso < oraRomaInUtc(oggi, ORA_PROMEMORIA)) return 0;
  if (!(await funzioneAccesa(env.DB, FUNZIONE_PROMEMORIA))) return 0;
  const r = await env.DB.prepare(
    `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo)
     SELECT i.id, i.evento_id, 'promemoria' FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
     WHERE e.data = ? AND e.stato = '' AND i.in_attesa = 0 AND i.disdetto IS NULL AND i.da_verificare = 0
       AND NOT EXISTS (SELECT 1 FROM avvisi_email a WHERE a.iscrizione_id = i.id AND a.tipo = 'promemoria')
       -- il socio può spegnere il promemoria dal Profilo (change area-soci-nuove-funzioni); gli ospiti lo ricevono
       AND NOT EXISTS (SELECT 1 FROM utenti u WHERE u.id = i.utente_id AND (u.email_promemoria = 0 OR u.attivo = 0))`,
  )
    .bind(domani)
    .run();
  return r.meta.changes ?? 0;
}

interface RigaInvio {
  id: number;
  tipo: TipoAvviso | 'comunicazione';
  /** oggetto e testo scritti dal direttivo, solo per il tipo 'comunicazione' (change comunicazioni-dal-sito) */
  com_oggetto: string | null;
  com_testo: string | null;
  tentativi: number;
  iscrizione_id: number;
  email: string | null;
  nome: string | null;
  socio: number;
  /** 0 = socio disattivato dopo l'iscrizione; gli ospiti valgono sempre 1 */
  attivo: number;
  in_attesa: number;
  posizione: number | null;
  disdetto: string | null;
  conferma_entro: string | null;
  /** ospite che non ha ancora confermato l'email, e fino a quando può farlo (change ospite-conferma-posto) */
  da_verificare: number;
  verifica_entro: string | null;
  auto: number;
  posti_auto: number | null;
  note: string | null;
  partenza: number;
  evento_id: number;
  titolo: string;
  tipo_uscita: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  descrizione: string | null;
  stato_uscita: string;
  bozza: number;
}

/** File .ics della sola uscita, con lo stesso UID del calendario pubblico (non si duplica). */
function allegatoCalendario(r: RigaInvio, sito: string): Allegato {
  const ev = {
    id: r.evento_id,
    titolo: r.titolo,
    tipo: r.tipo_uscita,
    data: r.data,
    ora: r.ora,
    ritrovo: r.ritrovo,
    difficolta: r.difficolta,
    km: r.km,
    dislivello: r.dislivello,
    descrizione: r.descrizione,
    stato: r.stato_uscita,
  } as unknown as RigaEvento;
  return { nome: `uscita-${r.data}.ics`, tipo: 'text/calendar', contenuto: ics([ev], sito) };
}

/** Vale ancora la pena mandarlo? Uscita passata o in bozza, iscrizione disdetta, stato cambiato: no. */
function ancoraValido(r: RigaInvio, oggi: string): boolean {
  // a un indirizzo non ancora confermato va solo l'email con il pulsante per confermarlo
  if (r.da_verificare && r.tipo !== 'iscrizione') return false;
  // a un socio disattivato niente messaggi del direttivo né promemoria (change iscrizioni-e-presenze-ferme)
  if (!r.attivo && (r.tipo === 'comunicazione' || r.tipo === 'promemoria')) return false;
  // comunicazione del direttivo: a chi ha ancora il posto, anche dopo la data (per esempio le foto dell'uscita)
  if (r.tipo === 'comunicazione') return !!r.email && !!r.com_testo && !r.bozza && !r.disdetto && !r.in_attesa;
  if (!r.email || r.bozza || r.data < oggi || r.disdetto) return false;
  // subentro e cambio di orario o ritrovo: solo se l'uscita è ancora in programma (change coda-email-ordinata)
  if (r.tipo === 'subentro') return !r.in_attesa && r.stato_uscita === '';
  if (r.tipo === 'cambio') return r.stato_uscita === '';
  if (r.tipo === 'annullata' || r.tipo === 'rimandata') return r.stato_uscita === r.tipo;
  if (r.tipo === 'in_programma') return r.stato_uscita === '';
  // conferme e promemoria: solo per uscite in programma; il promemoria non va a chi è ancora in coda
  if (r.tipo === 'iscrizione' || r.tipo === 'modifica') return r.stato_uscita === '';
  if (r.tipo === 'promemoria') return r.stato_uscita === '' && !r.in_attesa;
  return true;
}

/** Avviso composto dal sito (subentro, stato, cambio, conferme, promemoria) per una riga della coda. */
async function inviaAvviso(env: Env, r: RigaInvio & { tipo: TipoAvviso }, conCalendario: boolean): Promise<EsitoInvio> {
  const linkDisdetta = r.socio ? null : await linkCancella(env, r.iscrizione_id, r.email ?? '', r.data);
  if (r.da_verificare) {
    // le 48 ore partono dalla prima email spedita: una seconda copia non le allunga
    const entro = r.verifica_entro ?? sqlUtc(new Date(Date.now() + ORE_VERIFICA * 3600_000));
    const esito = await inviaEmail(env, {
      a: r.email ?? '',
      daEstraneo: true,
      ...emailVerificaOspite({
        titolo: r.titolo,
        data: r.data,
        ora: r.ora,
        ritrovo: r.ritrovo,
        inAttesa: !!r.in_attesa,
        entro,
        linkConferma: linkDisdetta?.replace('/disdici?', '/conferma-posto?') ?? null,
        linkCancella: linkDisdetta,
      }),
    });
    if (esito.ok && linkDisdetta)
      await env.DB.prepare(
        'UPDATE iscrizioni SET verifica_entro = COALESCE(verifica_entro, ?) WHERE id = ? AND da_verificare = 1',
      )
        .bind(entro, r.iscrizione_id)
        .run();
    return esito;
  }
  const calendario = conCalendario && !r.in_attesa && (r.tipo === 'iscrizione' || r.tipo === 'subentro');
  return inviaEmail(env, {
    a: r.email ?? '',
    daEstraneo: !r.socio && r.tipo === 'iscrizione',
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
      eventoId: r.evento_id,
      posizione: r.posizione,
      escursione: r.tipo_uscita === 'escursione',
      partenza: !!r.partenza,
      auto: !!r.auto,
      postiAuto: r.posti_auto ?? 0,
      note: r.note,
      difficolta: r.difficolta,
      km: r.km,
      dislivello: r.dislivello,
      linkCancella: linkDisdetta,
      conCalendario: calendario,
    }),
    ...(calendario ? { allegati: [allegatoCalendario(r, DOMINIO_PRINCIPALE)] } : {}),
  });
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Email di un'iscrizione fatta senza account: conta nel tetto degli estranei (change limiti-moduli-pubblici). */
const ESTRANEO_SQL = "(i.utente_id IS NULL AND a.tipo = 'iscrizione')";

/** Conferme e promemoria in coda con l'interruttore spento nel frattempo: saltati, come quelli non più validi. */
async function saltaSpenti(env: Env): Promise<number> {
  const accese = await leggiFunzioni(env.DB);
  const tipi = [
    ...(accese[FUNZIONE_CONFERME] ? [] : ['iscrizione', 'modifica']),
    ...(accese[FUNZIONE_PROMEMORIA] ? [] : ['promemoria']),
  ];
  if (!tipi.length) return 0;
  const r = await env.DB.prepare(
    `UPDATE avvisi_email SET stato = 'saltato' WHERE stato = 'in_coda' AND tipo IN (SELECT value FROM json_each(?))`,
  )
    .bind(JSON.stringify(tipi))
    .run();
  return r.meta.changes ?? 0;
}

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
  esito.saltati = await saltaSpenti(env);
  const margine = Math.min(opz.max ?? PER_INVIO, LIMITE_24H - (await inviatiUltime24h(env)));
  if (margine <= 0) return esito;
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.tipo, a.tentativi, i.id AS iscrizione_id, COALESCE(u.email, i.email_ospite) AS email,
            COALESCE(u.nome, i.nome_ospite) AS nome, i.utente_id IS NOT NULL AS socio,
            COALESCE(u.attivo, 1) AS attivo, i.in_attesa,
            ${POSIZIONE_SQL} AS posizione, i.disdetto, i.conferma_entro, i.da_verificare,
            i.verifica_entro, i.auto, i.posti_auto, i.note, i.partenza,
            e.id AS evento_id, e.titolo, e.tipo AS tipo_uscita, e.data, e.ora, e.ritrovo, e.difficolta, e.km,
            e.dislivello, e.descrizione, e.stato AS stato_uscita, e.bozza, c.oggetto AS com_oggetto,
            c.testo AS com_testo
     FROM avvisi_email a JOIN iscrizioni i ON i.id = a.iscrizione_id JOIN eventi e ON e.id = a.evento_id
     LEFT JOIN utenti u ON u.id = i.utente_id LEFT JOIN comunicazioni c ON c.id = a.comunicazione_id
     WHERE a.stato = 'in_coda'
       AND (NOT ${ESTRANEO_SQL} OR a.id IN (SELECT a.id FROM avvisi_email a JOIN iscrizioni i ON i.id = a.iscrizione_id
                                            WHERE a.stato = 'in_coda' AND ${ESTRANEO_SQL} ORDER BY a.id LIMIT ?2))
     ORDER BY a.id LIMIT ?1`,
  )
    .bind(margine, await margineEstranei(env))
    .all<RigaInvio>();
  const oggi = oggiRoma();
  const conCalendario = results.some((r) => r.tipo === 'iscrizione' || r.tipo === 'subentro')
    ? await funzioneAccesa(env.DB, FUNZIONE_CALENDARIO)
    : false;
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
    // il file per il calendario va a chi ha il posto: conferma d'iscrizione e subentro
    const invio =
      r.tipo === 'comunicazione'
        ? await inviaEmail(env, { a: r.email ?? '', ...emailComunicazione(r.com_oggetto ?? '', r.com_testo ?? '') })
        : await inviaAvviso(env, { ...r, tipo: r.tipo }, conCalendario);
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
