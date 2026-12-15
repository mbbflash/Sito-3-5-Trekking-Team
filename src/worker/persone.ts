// Una persona, più email e ruoli combinabili (change persone-email-ruoli, spec gestione-direttivo e autenticazione).
// Una riga di `utenti` è una persona: `utenti.email` è la principale, `email_utenti` contiene le altre.

import { promuoviDaCoda } from './lista-attesa';

/** Id della persona che ha questa email (principale o secondaria), oppure null. */
export async function utentePerEmail(db: D1Database, email: string): Promise<number | null> {
  const e = email.trim().toLowerCase();
  if (!e) return null;
  try {
    const r = await db
      .prepare(
        'SELECT id FROM utenti WHERE lower(email) = ?1 UNION SELECT utente_id FROM email_utenti WHERE email = ?1',
      )
      .bind(e)
      .first<{ id: number }>();
    return r?.id ?? null;
  } catch {
    // tabella email_utenti non ancora creata (SQL della change non eseguito): vale solo l'email principale,
    // così il login non si rompe mai per la migrazione
    const r = await db.prepare('SELECT id FROM utenti WHERE lower(email) = ?').bind(e).first<{ id: number }>();
    return r?.id ?? null;
  }
}

/** true se nessuna persona usa questa email, né come principale né come secondaria. */
export async function emailLibera(db: D1Database, email: string): Promise<boolean> {
  return (await utentePerEmail(db, email)) === null;
}

/** Email secondarie di una persona, in ordine alfabetico. */
export async function emailAltre(db: D1Database, id: number): Promise<string[]> {
  try {
    const { results } = await db
      .prepare('SELECT email FROM email_utenti WHERE utente_id = ? ORDER BY email')
      .bind(id)
      .all<{ email: string }>();
    return results.map((r) => r.email);
  } catch {
    return [];
  }
}

/** Tutte le email di tutte le persone: email (minuscola) -> id. Per la sincronizzazione con il foglio. */
export async function mappaEmail(db: D1Database): Promise<Map<string, number>> {
  const { results } = await db.prepare('SELECT id, email FROM utenti').all<{ id: number; email: string }>();
  const m = new Map(results.map((u) => [u.email.toLowerCase(), u.id]));
  try {
    const { results: altre } = await db
      .prepare('SELECT email, utente_id FROM email_utenti')
      .all<{ email: string; utente_id: number }>();
    for (const a of altre) if (!m.has(a.email)) m.set(a.email, a.utente_id);
  } catch {
    // tabella non ancora creata: valgono solo le email principali
  }
  return m;
}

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
  hash: string;
  salt: string;
  ha_password: number;
  cambio_password: number;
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
}

/** Quanto vale la password di una riga: 2 scelta dalla persona, 1 temporanea, 0 nessuna. */
const forzaPassword = (u: RigaUnione) => (u.ha_password ? (u.cambio_password ? 1 : 2) : 0);

/**
 * Unisce la riga `altro` nella riga `id` (design "Unione di due persone"), in un solo batch D1 (transazione):
 * email, Google, iscrizioni, proposte, inviti, modifiche per il foglio, sessioni, volontari, organizzatori del quiz
 * e ruoli passano a `id`, poi `altro` viene cancellata. Restituisce false se una delle due righe non esiste.
 */
export async function unisci(db: D1Database, id: number, altro: number): Promise<boolean> {
  const sel =
    'SELECT id, email, telefono, ruolo, socio, quota_anno, tessera, attivo, hash, salt, ha_password, cambio_password, ultimo_accesso, ultimo_metodo, creato, nascondi_compagni, avatar, auto_abituale, posti_abituali, zona_partenza, emergenza_nome, emergenza_telefono FROM utenti WHERE id = ?';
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

  const quotaAltro = (a.quota_anno ?? 0) > (p.quota_anno ?? 0);
  const pw = forzaPassword(a) > forzaPassword(p) ? a : p;
  const recente = (a.ultimo_accesso ?? '') > (p.ultimo_accesso ?? '') ? a : p;
  const auto = p.auto_abituale || p.posti_abituali !== null ? p : a;
  const emergenza = p.emergenza_telefono ? p : a;
  const istr = [
    // 1. email: la principale e le secondarie dell'altra riga diventano secondarie di questa
    db.prepare('INSERT OR IGNORE INTO email_utenti (email, utente_id) VALUES (?, ?)').bind(a.email.toLowerCase(), id),
    db.prepare('UPDATE email_utenti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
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
    // 4. il resto dello storico e le sessioni aperte (stessa persona: resta collegata)
    db.prepare('UPDATE proposte SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE inviti SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE modifiche_foglio SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE richieste_dati SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
    db.prepare('UPDATE sessioni SET utente_id = ? WHERE utente_id = ?').bind(id, altro),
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
        `UPDATE utenti SET ruolo = ?, socio = ?, quota_anno = ?, tessera = ?, telefono = ?, attivo = ?,
           hash = ?, salt = ?, ha_password = ?, cambio_password = ?, ultimo_accesso = ?, ultimo_metodo = ?, creato = ?,
           nascondi_compagni = ?, avatar = ?, auto_abituale = ?, posti_abituali = ?, zona_partenza = ?,
           emergenza_nome = ?, emergenza_telefono = ?
         WHERE id = ?`,
      )
      .bind(
        p.ruolo === 'direttivo' || a.ruolo === 'direttivo' ? 'direttivo' : 'socio',
        p.socio || a.socio ? 1 : 0,
        quotaAltro ? a.quota_anno : p.quota_anno,
        quotaAltro ? a.tessera : p.tessera,
        p.telefono || a.telefono,
        p.attivo || a.attivo ? 1 : 0,
        pw.hash,
        pw.salt,
        pw.ha_password,
        pw.cambio_password,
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
        id,
      ),
    // 7. la riga vuota sparisce (quello che resta di suo va via in cascata)
    db.prepare('DELETE FROM utenti WHERE id = ?').bind(altro),
  ];
  await db.batch(istr);
  for (const d of doppie) await promuoviDaCoda(db, d.evento_id);
  return true;
}
