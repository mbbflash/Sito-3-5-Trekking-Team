import { cambioPasswordZ, loginZ, setupZ } from '../../shared/schemi';
import { emailValida } from '../../shared/testo';
import type { RigaUtente, RispostaMe, SessioneAperta, Utente } from '../../shared/tipi';
import { idDa, leggi, type App, type Ctx } from '../app';
import { datiProfilo } from '../profilo';
import { chiaveFirma, verifica } from '../lib/firma';
import { googleConfigurato } from '../lib/google';
import { chiaveTurnstile } from '../lib/turnstile';
import { confrontoSicuro, hashPassword } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { utentePerEmail } from '../persone';
import { COOKIE_RECENTE, metodiAccesso } from './google';
import {
  COOKIE,
  cookieCancellato,
  cookieSessione,
  creaSessione,
  hashToken,
  leggiCookie,
  puoProvare,
  registraFallimento,
  sessioneCorrente,
  sessioneValida,
  utenteCorrente,
} from '../lib/sessione';
import { PASSWORD_MINIMA, passwordMinima } from '../../shared/accesso';

// Spec autenticazione: primo avvio, login, logout, utente corrente.

export function rotteAccesso(app: App): void {
  // primo avvio: crea il primo account del direttivo (solo se non esiste nessun utente)
  app.post('/api/setup', async (c) => {
    const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first<{ n: number }>();
    if ((n?.n ?? 0) > 0) return errore('Configurazione già fatta.', 403);
    const b = await leggi(c, setupZ);
    // SETUP_CODE è un secret facoltativo: non compare nei tipi generati se manca in .dev.vars
    const codice = (c.env as Env & { SETUP_CODE?: string }).SETUP_CODE;
    if (codice && b.codice !== codice) return errore('Codice di configurazione errato.', 403);
    // il primo account è del direttivo: password di almeno 14 caratteri (change sessioni-protette)
    if (!emailValida(b.email) || !b.nome || !b.cognome || b.password.length < PASSWORD_MINIMA.direttivo)
      return errore(`Servono nome, cognome, email e una password di almeno ${PASSWORD_MINIMA.direttivo} caratteri.`);
    const { hash, salt } = await hashPassword(b.password);
    await c.env.DB.prepare(
      "INSERT INTO utenti (email, nome, cognome, hash, salt, ruolo, cambio_password) VALUES (?,?,?,?,?,'direttivo',0)",
    )
      .bind(b.email, b.nome, b.cognome, hash, salt)
      .run();
    return json({ ok: true });
  });

  app.get('/api/setup', async (c) => {
    const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first<{ n: number }>();
    return json({ serve: (n?.n ?? 0) === 0 });
  });

  app.post('/api/login', async (c) => {
    const b = await leggi(c, loginZ);
    const chiave = (c.req.header('cf-connecting-ip') || '') + '|' + b.email;
    if (!(await puoProvare(c.env, chiave))) return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
    // l'email può essere la principale o una secondaria della persona (change persone-email-ruoli)
    const uid = await utentePerEmail(c.env.DB, b.email);
    const u = uid
      ? await c.env.DB.prepare('SELECT * FROM utenti WHERE id = ? AND attivo = 1').bind(uid).first<RigaUtente>()
      : null;
    // l'hash si calcola anche se l'utente non esiste, così il tempo di risposta non rivela quali email sono registrate
    const prova = await hashPassword(b.password, u ? u.salt : undefined);
    // un socio solo Google (ha_password = 0) non entra con la password, come per credenziali errate
    if (!u || !u.ha_password || !confrontoSicuro(prova.hash, u.hash)) {
      await registraFallimento(c.env, chiave);
      return errore('Email o password non corretti.', 401);
    }
    const extra = [c.env.DB.prepare('DELETE FROM tentativi_login WHERE chiave = ?').bind(chiave)];
    // chi è nel direttivo con una password più corta del minimo entra, ma deve sceglierne subito una nuova
    // (change sessioni-protette)
    if (b.password.length < passwordMinima(u.ruolo))
      extra.push(c.env.DB.prepare('UPDATE utenti SET cambio_password = 1 WHERE id = ?').bind(u.id));
    const token = await creaSessione(c.env, u.id, 'password', extra, c.req.header('user-agent'));
    return json({ ok: true }, 200, { 'set-cookie': cookieSessione(token) });
  });

  app.post('/api/logout', async (c) => {
    const token = leggiCookie(c.req.raw, COOKIE);
    if (token)
      await c.env.DB.prepare('DELETE FROM sessioni WHERE token = ?')
        .bind(await hashToken(token))
        .run();
    return json({ ok: true }, 200, { 'set-cookie': cookieCancellato });
  });

  app.all('/api/me', async (c) => {
    const sessione = await sessioneCorrente(c.req.raw, c.env);
    const io = sessione?.utente ?? null;
    const risposta: RispostaMe = {
      // avatar e preferenze per le auto: solo per il socio stesso, letti a parte, fuori dalla sessione
      utente: io ? await conProfilo(c.env.DB, io) : null,
      google: googleConfigurato(c.env),
      accesso: io ? await metodiAccesso(c.env, io.id) : null,
      turnstile: chiaveTurnstile(c.env),
      sessione: sessione
        ? { metodo: sessione.metodo === 'google' || sessione.metodo === 'password' ? sessione.metodo : null }
        : null,
    };
    // il cookie si rimanda a ogni apertura dell'app: la scadenza del browser segue quella del server
    const token = leggiCookie(c.req.raw, COOKIE);
    return json(risposta, 200, sessione && token ? { 'set-cookie': cookieSessione(token) } : {});
  });
}

/** Utente di /api/me con avatar, preferenze per le auto (change area-socio-arricchita) e scadenza della tessera. */
async function conProfilo(db: D1Database, io: Utente): Promise<Utente> {
  const [p, t] = await Promise.all([
    datiProfilo(db, io.id),
    // scadenza della tessera per lo stato della quota (change quota-in-regola), fuori dalla query della sessione
    // e "è socio" per la sezione di rinnovo del Profilo (change rinnovo-con-ricevuta)
    db
      .prepare('SELECT scadenza, socio FROM utenti WHERE id = ?')
      .bind(io.id)
      .first<{ scadenza: string | null; socio: number }>(),
  ]);
  return {
    ...io,
    avatar: p.avatar,
    auto_abituale: p.auto_abituale,
    posti_abituali: p.posti_abituali,
    scadenza: t?.scadenza ?? null,
    socio: t?.socio ?? 0,
    password_minima: passwordMinima(io.ruolo),
  };
}

/** Da qui in poi serve una sessione valida; l'utente resta in c.var.io. */
export function richiediLogin(app: App): void {
  app.use('/api/*', async (c, next) => {
    const io = await utenteCorrente(c.req.raw, c.env);
    if (!io) return errore('Accesso richiesto.', 401);
    c.set('io', io);
    await next();
  });

  app.post('/api/password', async (c) => {
    const io = c.var.io;
    const b = await leggi(c, cambioPasswordZ);
    const u = await c.env.DB.prepare('SELECT hash, salt, ha_password FROM utenti WHERE id = ?')
      .bind(io.id)
      .first<Pick<RigaUtente, 'hash' | 'salt' | 'ha_password'>>();
    if (!u) return errore('Accesso richiesto.', 401);
    if (u.ha_password) {
      const prova = await hashPassword(b.vecchia, u.salt);
      if (!confrontoSicuro(prova.hash, u.hash)) return errore('La password attuale non è corretta.');
    } else {
      // prima password di un socio solo Google: serve un accesso con Google negli ultimi 10 minuti
      const segreto = chiaveFirma(c.env);
      const recente = segreto ? await verifica<{ uid: number }>(segreto, leggiCookie(c.req.raw, COOKIE_RECENTE)) : null;
      if (recente?.uid !== io.id)
        return errore('Per impostare la prima password entra di nuovo con Google e riprova entro 10 minuti.', 403);
    }
    const minima = passwordMinima(io.ruolo);
    if (b.nuova.length < minima) return errore(`La nuova password deve avere almeno ${minima} caratteri.`);
    const { hash, salt } = await hashPassword(b.nuova);
    const token = await hashToken(leggiCookie(c.req.raw, COOKIE) ?? '');
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0, ha_password = 1 WHERE id = ?').bind(
        hash,
        salt,
        io.id,
      ),
      c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ? AND token != ?').bind(io.id, token),
    ]);
    return json({ ok: true });
  });

  // con la password temporanea si può solo cambiarla
  app.use('/api/*', async (c, next) => {
    if (c.var.io.cambio_password) return errore('Prima di continuare cambia la password temporanea.', 403);
    await next();
  });

  rotteSessioni(app);
}

/**
 * Dispositivi collegati del Profilo (change sessioni-protette): elenco delle sessioni valide dell'utente, uscita da
 * una sessione o da tutte le altre. L'id è il rowid: token e impronte non escono mai dal database.
 */
function rotteSessioni(app: App): void {
  const corrente = async (c: Ctx) => hashToken(leggiCookie(c.req.raw, COOKIE) ?? '');

  app.get('/api/sessioni', async (c) => {
    const io = c.var.io;
    const ora = Date.now();
    const { results } = await c.env.DB.prepare(
      `SELECT rowid AS id, dispositivo, metodo, creata, ultimo_uso, scadenza, token = ? AS questa
       FROM sessioni WHERE utente_id = ? AND scadenza > ? ORDER BY questa DESC, COALESCE(ultimo_uso, 0) DESC`,
    )
      .bind(await corrente(c), io.id, ora)
      .all<{
        id: number;
        dispositivo: string | null;
        metodo: string | null;
        creata: number | null;
        ultimo_uso: number | null;
        scadenza: number;
        questa: number;
      }>();
    const sessioni: SessioneAperta[] = results
      .filter((r) => sessioneValida(io.ruolo, r, ora))
      .map((r) => ({
        id: r.id,
        dispositivo: r.dispositivo ?? 'Dispositivo non registrato',
        metodo: r.metodo === 'google' || r.metodo === 'password' ? r.metodo : null,
        creata: r.creata,
        ultimo_uso: r.ultimo_uso,
        questa: !!r.questa,
      }));
    return json(sessioni);
  });

  app.post('/api/sessioni/esci-altre', async (c) => {
    const r = await c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ? AND token != ?')
      .bind(c.var.io.id, await corrente(c))
      .run();
    return json({ ok: true, chiuse: r.meta.changes ?? 0 });
  });

  app.post('/api/sessioni/:id{[0-9]+}/esci', async (c) => {
    const r = await c.env.DB.prepare('DELETE FROM sessioni WHERE rowid = ? AND utente_id = ? AND token != ?')
      .bind(idDa(c), c.var.io.id, await corrente(c))
      .run();
    if (!r.meta.changes) return errore('Sessione non trovata.', 404);
    return json({ ok: true });
  });
}
