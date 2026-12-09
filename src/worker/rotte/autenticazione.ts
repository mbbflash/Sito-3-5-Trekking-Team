import { cambioPasswordZ, loginZ, setupZ } from '../../shared/schemi';
import { emailValida } from '../../shared/testo';
import type { RigaUtente } from '../../shared/tipi';
import { leggi, type App } from '../app';
import { confrontoSicuro, hashPassword, nuovoToken } from '../lib/password';
import { errore, json } from '../lib/risposte';
import {
  COOKIE,
  SESSIONE_GIORNI,
  cookieCancellato,
  cookieSessione,
  leggiCookie,
  puoProvare,
  registraFallimento,
  utenteCorrente,
} from '../lib/sessione';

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
    if (!emailValida(b.email) || !b.nome || !b.cognome || b.password.length < 10)
      return errore('Servono nome, cognome, email e una password di almeno 10 caratteri.');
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
    const u = await c.env.DB.prepare('SELECT * FROM utenti WHERE email = ? AND attivo = 1')
      .bind(b.email)
      .first<RigaUtente>();
    // l'hash si calcola anche se l'utente non esiste, così il tempo di risposta non rivela quali email sono registrate
    const prova = await hashPassword(b.password, u ? u.salt : undefined);
    if (!u || !confrontoSicuro(prova.hash, u.hash)) {
      await registraFallimento(c.env, chiave);
      return errore('Email o password non corretti.', 401);
    }
    const token = nuovoToken();
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(Date.now()),
      c.env.DB.prepare('INSERT INTO sessioni (token, utente_id, scadenza) VALUES (?,?,?)').bind(
        token,
        u.id,
        Date.now() + SESSIONE_GIORNI * 864e5,
      ),
      c.env.DB.prepare('DELETE FROM tentativi_login WHERE chiave = ?').bind(chiave),
    ]);
    return json({ ok: true }, 200, { 'set-cookie': cookieSessione(token) });
  });

  app.post('/api/logout', async (c) => {
    const token = leggiCookie(c.req.raw, COOKIE);
    if (token) await c.env.DB.prepare('DELETE FROM sessioni WHERE token = ?').bind(token).run();
    return json({ ok: true }, 200, { 'set-cookie': cookieCancellato });
  });

  app.all('/api/me', async (c) => {
    const io = await utenteCorrente(c.req.raw, c.env);
    return json({ utente: io });
  });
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
    const u = await c.env.DB.prepare('SELECT hash, salt FROM utenti WHERE id = ?')
      .bind(io.id)
      .first<Pick<RigaUtente, 'hash' | 'salt'>>();
    if (!u) return errore('Accesso richiesto.', 401);
    const prova = await hashPassword(b.vecchia, u.salt);
    if (!confrontoSicuro(prova.hash, u.hash)) return errore('La password attuale non è corretta.');
    if (b.nuova.length < 10) return errore('La nuova password deve avere almeno 10 caratteri.');
    const { hash, salt } = await hashPassword(b.nuova);
    const token = leggiCookie(c.req.raw, COOKIE);
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0 WHERE id = ?').bind(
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
}
