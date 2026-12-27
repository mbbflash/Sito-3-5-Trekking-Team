// Una persona, più email e ruoli combinabili (change persone-email-ruoli, spec gestione-direttivo e autenticazione).
// Una riga di `utenti` è una persona: `utenti.email` è la principale, `email_utenti` contiene le altre.

import { esitoUnione } from '../shared/unione';
import { chiudiAccessi } from './lib/accessi';
import { promuoviDaCoda } from './lista-attesa';

/** Id della persona che ha questa email (principale o secondaria), oppure null. */
export async function utentePerEmail(db: D1Database, email: string): Promise<number | null> {
  const e = email.trim().toLowerCase();
  if (!e) return null;
  const r = await db
    .prepare('SELECT id FROM utenti WHERE lower(email) = ?1 UNION SELECT utente_id FROM email_utenti WHERE email = ?1')
    .bind(e)
    .first<{ id: number }>();
  return r?.id ?? null;
}

/** true se nessuna persona usa questa email, né come principale né come secondaria. */
export async function emailLibera(db: D1Database, email: string): Promise<boolean> {
  return (await utentePerEmail(db, email)) === null;
}

/** Email secondarie di una persona, in ordine alfabetico. */
export async function emailAltre(db: D1Database, id: number): Promise<string[]> {
  const { results } = await db
    .prepare('SELECT email FROM email_utenti WHERE utente_id = ? ORDER BY email')
    .bind(id)
    .all<{ email: string }>();
  return results.map((r) => r.email);
}

/** Tutte le email di tutte le persone: email (minuscola) -> id. Per la sincronizzazione con il foglio. */
export async function mappaEmail(db: D1Database): Promise<Map<string, number>> {
  const { results } = await db.prepare('SELECT id, email FROM utenti').all<{ id: number; email: string }>();
  const m = new Map(results.map((u) => [u.email.toLowerCase(), u.id]));
  const { results: altre } = await db
    .prepare('SELECT email, utente_id FROM email_utenti')
    .all<{ email: string; utente_id: number }>();
  for (const a of altre) if (!m.has(a.email)) m.set(a.email, a.utente_id);
  return m;
}

/** Email tolte dal pannello: email (minuscola) -> persona che l'aveva (change foglio-soci-email-tolte). */
export async function emailTolte(db: D1Database): Promise<Map<string, number>> {
  const { results } = await db.prepare('SELECT email, utente_id FROM email_tolte').all<{
    email: string;
    utente_id: number;
  }>();
  return new Map(results.map((r) => [r.email, r.utente_id]));
}

/** Il direttivo rimette a mano un'email, a chiunque: da qui in poi vale come tutte le altre. */
export const dimenticaTolta = (db: D1Database, email: string): D1PreparedStatement =>
  db.prepare('DELETE FROM email_tolte WHERE email = ?').bind(email.trim().toLowerCase());

/** Inverso di `mappaEmail`: id -> tutte le email della persona. */
export function emailPerPersona(m: Map<string, number>): Map<number, Set<string>> {
  const out = new Map<number, Set<string>>();
  for (const [e, id] of m) {
    const s = out.get(id) ?? new Set<string>();
    s.add(e);
    out.set(id, s);
  }
  return out;
}

interface RigaUnione {
  id: number;
  email: string;
  telefono: string | null;
  ruolo: string;
  socio: number;
  quota_anno: number | null;
  tessera: string;
  attivo: number;
  disattivato_da: string | null;
  hash: string;
  salt: string;
  ha_password: number;
  cambio_password: number;
  google_auto: number;
  ultimo_accesso: string | null;
  ultimo_metodo: string | null;
  creato: string;
  nascondi_compagni: number;
  avatar: string | null;
  auto_abituale: number;
  posti_abituali: number | null;
  zona_partenza: string | null;
  emergenza_nome: string | null;
  emergenza_telefono: string | null;
  scadenza: string | null;
  numero_tessera: string | null;
  ritrovo_abituale: string | null;
  passaggio_abituale: number | null;
  email_promemoria: number;
  email_novita: number;
}

/** Quanto vale la password di una riga: 2 scelta dalla persona, 1 temporanea, 0 nessuna. */
const forzaPassword = (u: RigaUnione) => (u.ha_password ? (u.cambio_password ? 1 : 2) : 0);

/**
 * Colonne che dicono chi ha fatto una cosa o a chi si riferisce, e che la cancellazione di una persona svuota
 * (`ON DELETE SET NULL`): nell'unione passano alla riga che resta. Un test controlla che ci siano tutte quelle di
 * schema.sql; `gradimenti.utente_id` ha la sua regola in `unisci`.
 */
export const COLONNE_FIRMATE = [
  ['utenti', 'passaggio_abituale'],
  ['email_tolte', 'tolta_da'],
  ['richieste', 'aics_da'],
  ['richieste', 'amico_di'],
  ['eventi', 'in_modifica_da'],
  ['eventi', 'presenze_da'],
  ['iscrizioni', 'amico_di'],
  ['wrapped_ignorate', 'autore_id'],
  ['schede_soci', 'aggiornato_da'],
  ['solleciti', 'autore_id'],
  ['registro_direttivo', 'autore_id'],
  ['richieste_dati', 'gestita_da'],
  ['doppioni_scartati', 'autore_id'],
  ['pagine', 'modificata_da'],
  ['pagine', 'pubblicata_da'],
  ['versioni_pagine', 'autore_id'],
  ['comunicazioni', 'autore_id'],
  ['rinnovi', 'deciso_da'],
  ['badge_speciali', 'creato_da'],
  ['riconoscimenti', 'creato_da'],
  ['registro_connettore', 'utente_id'],
  ['ricevute', 'utente_id'],
  ['ricevute', 'emessa_da'],
  ['ricevute', 'annullata_da'],
] as const;

/** Quelle dove la persona compare davvero: quasi sempre nessuna, così l'unione non fa scritture inutili. */
async function colonneFirmate(db: D1Database, uid: number) {
  const r = await db
    .prepare(
      `SELECT ${COLONNE_FIRMATE.map(([t, k], i) => `EXISTS (SELECT 1 FROM ${t} WHERE ${k} = ?1) AS c${i}`).join(', ')}`,
    )
    .bind(uid)
    .first<Record<string, number>>();
  return COLONNE_FIRMATE.filter((_, i) => r?.[`c${i}`]);
}

/**
 * Unisce la riga `altro` nella riga `id` (design "Unione di due persone"), in un solo batch D1 (transazione):
 * email, Google, iscrizioni, proposte, inviti, modifiche per il foglio, volontari, organizzatori del quiz, diario,
 * voti alle idee, scheda, solleciti, rinnovi, auto, voti di gradimento, riconoscimenti e ruoli passano a `id`; le
 * sessioni aperte di `altro` si chiudono (si rientra con i permessi della riga unita, change accessi-robusti); poi
 * `altro` viene cancellata. Dove entrambe le righe hanno la stessa voce (diario della stessa uscita, voto alla stessa
 * idea, scheda del direttivo, gradimento) resta quella di `id` e l'altra si perde con la riga cancellata. `extra` va nello stesso batch (la voce del registro). Restituisce false se una delle due
 * righe non esiste.
 */
export async function unisci(
  db: D1Database,
  id: number,
  altro: number,
  extra: D1PreparedStatement[] = [],
): Promise<boolean> {
  const sel =
    'SELECT id, email, telefono, ruolo, socio, quota_anno, tessera, attivo, disattivato_da, hash, salt, ha_password, cambio_password, google_auto, ultimo_accesso, ultimo_metodo, creato, nascondi_compagni, avatar, auto_abituale, posti_abituali, zona_partenza, emergenza_nome, emergenza_telefono, scadenza, numero_tessera, ritrovo_abituale, passaggio_abituale, email_promemoria, email_novita FROM utenti WHERE id = ?';
  const p = await db.prepare(sel).bind(id).first<RigaUnione>();
  const a = await db.prepare(sel).bind(altro).first<RigaUnione>();
  if (!p || !a) return false;

  // uscite dove entrambe erano iscritte con il posto: una iscrizione sparisce e si libera un posto
  const { results: doppie } = await db
    .prepare(
      `SELECT x.evento_id FROM iscrizioni x JOIN iscrizioni y ON y.evento_id = x.evento_id
       WHERE x.utente_id = ? AND y.utente_id = ? AND x.in_attesa = 0 AND y.in_attesa = 0`,
    )
    .bind(id, altro)
    .all<{ evento_id: number }>();

  const firme = await colonneFirmate(db, altro);

  const quotaAltro = (a.quota_anno ?? 0) > (p.quota_anno ?? 0);
  const pw = forzaPassword(a) > forzaPassword(p) ? a : p;
  const recente = (a.ultimo_accesso ?? '') > (p.ultimo_accesso ?? '') ? a : p;
  const auto = p.auto_abituale || p.posti_abituali !== null ? p : a;
  const emergenza = p.emergenza_telefono ? p : a;
  // la tessera vale fino alla data più avanti, con il suo numero
  const tessera = (a.scadenza ?? '') > (p.scadenza ?? '') ? a : p;
  const passaggio = [p, a].map((u) => u.passaggio_abituale).find((n) => n && n !== id && n !== altro) ?? null;
  const esito = esitoUnione(p, a);
  const istr = [
    // 1. email: la principale e le secondarie dell'altra riga diventano secondarie di questa
    // tranne quelle tolte dal pannello, che restano tolte anche alla riga unita (change foglio-soci-email-tolte)
    db
      .prepare(
        `INSERT OR IGNORE INTO email_utenti (email, utente_id)
         SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM email_tolte WHERE email = ?1)`,
      )
      .bind(a.email.toLowerCase(), id),
    db.prepare('UPDATE email_utenti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE email_tolte SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // 2. account Google
    db.prepare('UPDATE accessi_esterni SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // 3. iscrizioni: una sola per uscita; vince quella con il posto, a parità quella della riga principale
    db
      .prepare(
        `DELETE FROM iscrizioni WHERE utente_id = ? AND in_attesa = 1
         AND evento_id IN (SELECT evento_id FROM iscrizioni WHERE utente_id = ? AND in_attesa = 0)`,
      )
      .bind(id, altro),
    db
      .prepare(
        'DELETE FROM iscrizioni WHERE utente_id = ? AND evento_id IN (SELECT evento_id FROM iscrizioni WHERE utente_id = ?)',
      )
      .bind(altro, id),
    db.prepare('UPDATE iscrizioni SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // 4. il resto dello storico; le sessioni dell'altra riga si chiudono invece di passare a questa, così un'unione
    // sbagliata non regala a nessuno i permessi della riga principale senza un nuovo accesso
    db.prepare('UPDATE proposte SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE inviti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE modifiche_foglio SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE richieste_dati SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(altro),
    // anche quelle della riga che resta, se con l'unione cambia cosa può fare o con quale password entra
    ...(esito.ruolo !== p.ruolo || pw !== p ? chiudiAccessi(db, id, { assistenti: true }) : []),
    // diario, voti alle idee, scheda del direttivo, solleciti e rinnovi (con le ricevute su R2) non si perdono
    // nella cancellazione a cascata; dove la persona ha già la sua riga vince quella della riga principale
    db.prepare('UPDATE OR IGNORE diario SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE OR IGNORE voti_idee SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE OR IGNORE schede_soci SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE solleciti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE rinnovi SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // quello che ha fatto nel direttivo resta a suo nome (change login-robusto); nessuno viaggia di solito con se stesso
    ...firme.map(([tabella, colonna]) =>
      db.prepare(`UPDATE ${tabella} SET ${colonna} = ? WHERE ${colonna} = ?`).bind(id, altro),
    ),
    // 5. volontari (il foglio vince sul sito) e organizzatori del quiz
    db
      .prepare(
        `INSERT INTO volontari (utente_id, origine) SELECT ?, origine FROM volontari WHERE utente_id = ?
         ON CONFLICT(utente_id) DO UPDATE SET origine = CASE WHEN excluded.origine = 'foglio' THEN 'foglio' ELSE volontari.origine END`,
      )
      .bind(id, altro),
    db
      .prepare(
        'INSERT OR IGNORE INTO quiz_organizzatori (utente_id) SELECT ? FROM quiz_organizzatori WHERE utente_id = ?',
      )
      .bind(id, altro),
    // auto salvate delle uscite passate (change area-socio-arricchita): una persona non viaggia con se stessa
    db
      .prepare(
        `DELETE FROM viaggi_auto WHERE (autista_id = ?1 AND passeggero_id = ?2) OR (autista_id = ?2 AND passeggero_id = ?1)`,
      )
      .bind(id, altro),
    db.prepare('UPDATE OR IGNORE viaggi_auto SET passeggero_id = ? WHERE passeggero_id = ?').bind(id, altro),
    db.prepare('UPDATE viaggi_auto SET autista_id = ? WHERE autista_id = ?').bind(id, altro),
    // voti di gradimento (change gradimento-uscite): un doppione resta anonimo quando la riga viene cancellata
    db.prepare('UPDATE OR IGNORE gradimenti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // badge speciali e punti del direttivo (change livelli-badge-sfide): un badge già della persona resta uno solo
    db.prepare('UPDATE OR IGNORE riconoscimenti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    // 6. dati della persona
    db
      .prepare(
        `UPDATE utenti SET ruolo = ?, socio = ?, quota_anno = ?, tessera = ?, telefono = ?, attivo = ?, disattivato_da = ?,
           hash = ?, salt = ?, ha_password = ?, cambio_password = ?, google_auto = ?, ultimo_accesso = ?, ultimo_metodo = ?, creato = ?,
           nascondi_compagni = ?, avatar = ?, auto_abituale = ?, posti_abituali = ?, zona_partenza = ?,
           emergenza_nome = ?, emergenza_telefono = ?, scadenza = ?, numero_tessera = ?, ritrovo_abituale = ?,
           passaggio_abituale = ?, email_promemoria = ?, email_novita = ?
         WHERE id = ?`,
      )
      .bind(
        esito.ruolo,
        p.socio || a.socio ? 1 : 0,
        quotaAltro ? a.quota_anno : p.quota_anno,
        quotaAltro ? a.tessera : p.tessera,
        p.telefono || a.telefono,
        esito.attivo,
        esito.disattivato_da,
        pw.hash,
        pw.salt,
        pw.ha_password,
        pw.cambio_password,
        // se in una delle due Google era stato tolto apposta, non si ricollega da solo
        p.google_auto && a.google_auto ? 1 : 0,
        recente.ultimo_accesso,
        recente.ultimo_metodo,
        a.creato < p.creato ? a.creato : p.creato,
        // se una delle due righe aveva scelto di non comparire tra i compagni di viaggio, la scelta resta
        p.nascondi_compagni || a.nascondi_compagni ? 1 : 0,
        // avatar della riga principale o, se non l'aveva scelto, dell'altra
        p.avatar ?? a.avatar,
        // preferenze per le auto e contatto di emergenza: della riga principale o, se mai indicati, dell'altra
        auto.auto_abituale,
        auto.posti_abituali,
        p.zona_partenza ?? a.zona_partenza,
        emergenza.emergenza_nome,
        emergenza.emergenza_telefono,
        tessera.scadenza,
        tessera.numero_tessera ?? p.numero_tessera ?? a.numero_tessera,
        p.ritrovo_abituale ?? a.ritrovo_abituale,
        passaggio,
        // promemoria: basta un "no" in una delle due righe; riepilogo: basta che l'abbia chiesto in una
        p.email_promemoria && a.email_promemoria ? 1 : 0,
        p.email_novita || a.email_novita ? 1 : 0,
        id,
      ),
    // la persona unita resta attiva se lo era una delle due: niente data di disattivazione (change soglia-foglio-soci)
    db.prepare('UPDATE utenti SET disattivato = NULL WHERE id = ? AND attivo = 1').bind(id),
    // 7. la riga vuota sparisce (quello che resta di suo va via in cascata)
    db.prepare('DELETE FROM utenti WHERE id = ?').bind(altro),
    ...extra,
  ];
  await db.batch(istr);
  for (const d of doppie) await promuoviDaCoda(db, d.evento_id);
  return true;
}
