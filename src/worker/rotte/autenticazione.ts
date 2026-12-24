import { cambioPasswordZ, esciAltreZ, loginZ, setupZ } from '../../shared/schemi';
import { emailValida } from '../../shared/testo';
import type { RigaUtente, RispostaMe, SessioneAperta, Utente } from '../../shared/tipi';
import { idDa, leggi, type App, type Ctx } from '../app';
import { datiProfilo } from '../profilo';
import { chiudiAccessi, passwordAttiva, passwordInvariata, sessioneAperta } from '../lib/accessi';
import { batchSe, tutte } from '../lib/batch';
import { chiaviVerifica, verifica } from '../lib/firma';
import { googleConfigurato } from '../lib/google';
import { chiaveTurnstile } from '../lib/turnstile';
import { confrontoSicuro, hashPassword } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { utentePerEmail } from '../persone';
import { COOKIE_RECENTE, metodiAccesso } from './google';
import {
  cookieCancellati,
  COOKIE_SEMPLICE,
  cookieSessione,
  creaSessione,
  hashToken,
  improntaSessione,
  contaInvio,
  FINESTRA,
  FINESTRA_MASSIMA,
  leggiCookie,
  reteDi,
  sessioneCorrente,
  sessioneValida,
  tokenSessione,
  utenteCorrente,
} from '../lib/sessione';
import { PASSWORD_MASSIMA, PASSWORD_MINIMA, passwordMinima } from '../../shared/accesso';

/** Tentativi di login per IP+email ogni 15 minuti e per sola email ogni ora (change accessi-robusti). */
export const TENTATIVI_LOGIN = 8;
export const TENTATIVI_LOGIN_EMAIL = 30;
/** Accessi non riusciti ammessi ogni ora dalla stessa rete, con qualunque email (change login-robusto). */
export const TENTATIVI_LOGIN_RETE = 60;

// Spec autenticazione: primo avvio, login, logout, utente corrente.

export function rotteAccesso(app: App): void {
  // primo avvio: crea il primo account del direttivo (solo se non esiste nessun utente)
  app.post('/api/setup', async (c) => {
    const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first<{ n: number }>();
    if ((n?.n ?? 0) > 0) return errore('Configurazione già fatta.', 403);
    const b = await leggi(c, setupZ);
    // SETUP_CODE è un secret facoltativo: non compare nei tipi generati se manca in .dev.vars
    const codice = (c.env as Env & { SETUP_CODE?: string }).SETUP_CODE;
    // confronto a tempo costante sulle impronte, che hanno sempre la stessa lunghezza (change accessi-robusti)
    if (codice && !confrontoSicuro(await hashToken(String(b.codice ?? '')), await hashToken(codice)))
      return errore('Codice di configurazione errato.', 403);
    // il primo account è del direttivo: password di almeno 14 caratteri (change sessioni-protette)
    if (
      !emailValida(b.email) ||
      !b.nome ||
      !b.cognome ||
      b.password.length < PASSWORD_MINIMA.direttivo ||
      b.password.length > PASSWORD_MASSIMA
    )
      return errore(`Servono nome, cognome, email e una password di almeno ${PASSWORD_MINIMA.direttivo} caratteri.`);
    const { hash, salt } = await hashPassword(b.password);
    // l'inserimento controlla di nuovo che non ci sia nessuno: due richieste insieme non creano due direttivi
    const r = await c.env.DB.prepare(
      `INSERT INTO utenti (email, nome, cognome, hash, salt, ruolo, cambio_password)
       SELECT ?, ?, ?, ?, ?, 'direttivo', 0 WHERE NOT EXISTS (SELECT 1 FROM utenti)`,
    )
      .bind(b.email, b.nome, b.cognome, hash, salt)
      .run();
    if (!r.meta.changes) return errore('Configurazione già fatta.', 403);
    return json({ ok: true });
  });

  app.get('/api/setup', async (c) => {
    const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first<{ n: number }>();
    return json({ serve: (n?.n ?? 0) === 0 });
  });

  app.post('/api/login', async (c) => {
    const b = await leggi(c, loginZ);
    // una password lunghissima non arriva nemmeno all'hash: costerebbe solo tempo di calcolo
    if (b.password.length > PASSWORD_MASSIMA) return errore('Email o password non corretti.', 401);
    // un indirizzo non valido non è di nessuno: stessa risposta delle credenziali errate, senza occupare un contatore
    if (!emailValida(b.email)) return errore('Email o password non corretti.', 401);
    // ogni tentativo si conta prima di provare la password, con un solo comando per contatore: anche richieste in
    // parallelo restano nel limite; oltre a IP+email c'è un limite per la sola email (change accessi-robusti)
    // l'ordine conta: chi è già fermo per la sua rete non consuma il limite dell'email, che è del socio
    const ip = reteDi(c.req.raw);
    const chiave = ip + '|' + b.email;
    const chiaveRete = 'login-rete|' + ip;
    const chiaveEmail = 'login-email|' + b.email;
    if (
      !(await contaInvio(c.env, chiave, TENTATIVI_LOGIN, FINESTRA)) ||
      !(await contaInvio(c.env, chiaveRete, TENTATIVI_LOGIN_RETE, FINESTRA_MASSIMA)) ||
      !(await contaInvio(c.env, chiaveEmail, TENTATIVI_LOGIN_EMAIL, FINESTRA_MASSIMA))
    )
      return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
    // l'email può essere la principale o una secondaria della persona (change persone-email-ruoli)
    const uid = await utentePerEmail(c.env.DB, b.email);
    const u = uid
      ? await c.env.DB.prepare('SELECT * FROM utenti WHERE id = ? AND attivo = 1').bind(uid).first<RigaUtente>()
      : null;
    // l'hash si calcola anche se l'utente non esiste, così il tempo di risposta rivela il meno possibile
    const prova = await hashPassword(b.password, u ? u.salt : undefined);
    // un socio solo Google (ha_password = 0) non entra con la password, come per credenziali errate
    if (!u || !u.ha_password || !confrontoSicuro(prova.hash, u.hash))
      return errore('Email o password non corretti.', 401);
    const extra = [
      c.env.DB.prepare('DELETE FROM tentativi_login WHERE chiave IN (?, ?)').bind(chiave, chiaveEmail),
      // un accesso riuscito non conta per la rete, ma non cancella gli errori fatti con altre email
      c.env.DB.prepare('UPDATE tentativi_login SET conteggio = conteggio - 1 WHERE chiave = ? AND conteggio > 0').bind(
        chiaveRete,
      ),
    ];
    // chi è nel direttivo con una password più corta del minimo entra, ma deve sceglierne subito una nuova
    // (change sessioni-protette)
    if (b.password.length < passwordMinima(u.ruolo))
      extra.push(c.env.DB.prepare('UPDATE utenti SET cambio_password = 1 WHERE id = ?').bind(u.id));
    const token = await creaSessione(
      c.env,
      u.id,
      'password',
      tutte(passwordInvariata(u.id, u.hash), passwordAttiva(u.id)),
      extra,
      c.req.header('user-agent'),
    );
    // password cambiata o socio disattivato mentre si controllava
    if (!token) return errore('Email o password non corretti.', 401);
    return json({ ok: true }, 200, { 'set-cookie': cookieSessione(token, c.req.url) });
  });

  app.post('/api/logout', async (c) => {
    if (tokenSessione(c.req.raw))
      await c.env.DB.prepare('DELETE FROM sessioni WHERE token = ?')
        .bind(await improntaSessione(c.req.raw))
        .run();
    const r = json({ ok: true });
    for (const x of cookieCancellati(c.req.url)) r.headers.append('set-cookie', x);
    return r;
  });

  app.all('/api/me', async (c) => {
    const sessione = await sessioneCorrente(c.req.raw, c.env);
    const io = sessione?.utente ?? null;
    // tutte insieme, dopo la sessione: due viaggi verso il database in tutto (change risposte-piu-veloci)
    const [utente, accesso] = io
      ? await Promise.all([conProfilo(c.env.DB, io), metodiAccesso(c.env, io.id)])
      : [null, null];
    const risposta: RispostaMe = {
      // avatar e preferenze per le auto: solo per il socio stesso, letti a parte, fuori dalla sessione
      utente,
      google: googleConfigurato(c.env),
      accesso,
      turnstile: chiaveTurnstile(c.env),
      sessione: sessione
        ? { metodo: sessione.metodo === 'google' || sessione.metodo === 'password' ? sessione.metodo : null }
        : null,
    };
    // il cookie si rimanda a ogni apertura dell'app: la scadenza del browser segue quella del server
    // Chi ha ancora il cookie con il nome di prima riceve quello nuovo e l'altro si toglie (change login-robusto).
    const token = tokenSessione(c.req.raw);
    const r = json(risposta);
    if (sessione && token) {
      const [, vecchio] = leggiCookie(c.req.raw, COOKIE_SEMPLICE) ? cookieCancellati(c.req.url) : [];
      for (const x of [cookieSessione(token, c.req.url), vecchio]) if (x) r.headers.append('set-cookie', x);
    }
    return r;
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
    // sulle rotte del pannello il controllo in cima a index.ts ha già trovato l'utente (change permessi-direttivo-in-cima)
    const io = (c.get('io') as Utente | undefined) ?? (await utenteCorrente(c.req.raw, c.env));
    if (!io) return errore('Accesso richiesto.', 401);
    c.set('io', io);
    await next();
  });

  app.post('/api/password', async (c) => {
    const io = c.var.io;
    const b = await leggi(c, cambioPasswordZ);
    if (b.nuova.length > PASSWORD_MASSIMA || b.vecchia.length > PASSWORD_MASSIMA)
      return errore(`La password può avere al massimo ${PASSWORD_MASSIMA} caratteri.`);
    const u = await c.env.DB.prepare('SELECT hash, salt, ha_password FROM utenti WHERE id = ?')
      .bind(io.id)
      .first<Pick<RigaUtente, 'hash' | 'salt' | 'ha_password'>>();
    if (!u) return errore('Accesso richiesto.', 401);
    const tentativi = 'password|' + io.id;
    if (u.ha_password) {
      // stesso limite del login: con una sessione aperta non si prova la password all'infinito
      if (!(await contaInvio(c.env, tentativi, TENTATIVI_LOGIN, FINESTRA)))
        return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
      const prova = await hashPassword(b.vecchia, u.salt);
      if (!confrontoSicuro(prova.hash, u.hash)) return errore('La password attuale non è corretta.');
    } else {
      // prima password di un socio solo Google: serve un accesso con Google negli ultimi 10 minuti
      const chiavi = chiaviVerifica(c.env);
      const recente = chiavi.length
        ? await verifica<{ uid: number }>(chiavi, 'recente', leggiCookie(c.req.raw, COOKIE_RECENTE))
        : null;
      if (recente?.uid !== io.id)
        return errore('Per impostare la prima password entra di nuovo con Google e riprova entro 10 minuti.', 403);
    }
    const minima = passwordMinima(io.ruolo);
    if (b.nuova.length < minima) return errore(`La nuova password deve avere almeno ${minima} caratteri.`);
    const { hash, salt } = await hashPassword(b.nuova);
    const token = await improntaSessione(c.req.raw);
    // password e dispositivo devono valere ancora: se il direttivo li ha appena chiusi, vince quello che ha fatto lui
    const fatto = await batchSe(c.env.DB, tutte(passwordInvariata(io.id, u.hash), sessioneAperta(io.id, token)), [
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0, ha_password = 1 WHERE id = ?').bind(
        hash,
        salt,
        io.id,
      ),
      c.env.DB.prepare('DELETE FROM tentativi_login WHERE chiave = ?').bind(tentativi),
      ...chiudiAccessi(c.env.DB, io.id, {
        tranne: token,
        google: b.scollega,
        inviti: true,
        assistenti: true,
        calendario: b.nuovo_calendario,
      }),
    ]);
    if (!fatto) return errore('La password è cambiata nel frattempo: esci e rientra.', 409);
    return json({ ok: true });
  });

  // con la password temporanea si può solo cambiarla: queste rotte e tutte quelle registrate dopo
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
  const corrente = (c: Ctx) => improntaSessione(c.req.raw);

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
    const io = c.var.io;
    const { scollega } = await leggi(c, esciAltreZ);
    const r = await batchSe(
      c.env.DB,
      {
        // chi entra solo con Google ne tiene almeno uno
        sql: `EXISTS (SELECT 1 FROM utenti WHERE id = ?1 AND ha_password = 1) OR EXISTS (SELECT 1 FROM accessi_esterni
              WHERE utente_id = ?1 AND provider = 'google' AND id NOT IN (SELECT value FROM json_each(?2)))`,
        valori: [io.id, JSON.stringify(scollega)],
      },
      chiudiAccessi(c.env.DB, io.id, { tranne: await corrente(c), google: scollega, assistenti: true }),
    );
    if (!r)
      return errore('Google è il tuo unico metodo di accesso: imposta prima una password, poi potrai scollegarlo.');
    return json({ ok: true, chiuse: r[0]?.meta.changes ?? 0 });
  });

  app.post('/api/sessioni/:id{[0-9]+}/esci', async (c) => {
    const r = await c.env.DB.prepare('DELETE FROM sessioni WHERE rowid = ? AND utente_id = ? AND token != ?')
      .bind(idDa(c), c.var.io.id, await corrente(c))
      .run();
    if (!r.meta.changes) return errore('Sessione non trovata.', 404);
    return json({ ok: true });
  });
}
