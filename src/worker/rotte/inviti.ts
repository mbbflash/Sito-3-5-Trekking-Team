import { primoAccessoZ } from '../../shared/schemi';
import { emailValida, testo } from '../../shared/testo';
import type { EsitoEmailProva, EsitoInvito, RispostaPrimoAccesso } from '../../shared/tipi';
import { corpoGrezzo, idDa, leggi, type App, type Ctx } from '../app';
import {
  accodaInvito,
  accodaTutti,
  COOKIE_INVITO,
  DURATA_INVITO,
  contaDaInvitare,
  inviaCoda,
  invitoValido,
  margine24h,
  PER_GIRO,
  leggiToken,
  origineLink,
  riepilogoInviti,
  senzaAccesso,
  usaInvito,
} from '../inviti';
import { chiudiAccessi } from '../lib/accessi';
import { emailConfigurata, emailDiProva, inviaEmail } from '../lib/email';
import { chiaveFirma, cookieTemporaneo, firma } from '../lib/firma';
import { googleConfigurato } from '../lib/google';
import { hashPassword } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { cookieSessione, creaSessione, puoProvare, registraFallimento, reteDi } from '../lib/sessione';
import { PASSWORD_MINIMA, passwordMinima } from '../../shared/accesso';

// Spec autenticazione (primo accesso da link d'invito) e gestione-direttivo (email di primo accesso),
// change email-primo-accesso.

/** Token sbagliati ammessi ogni 15 minuti dallo stesso IP. */
const MASSIMO_TENTATIVI = 20;

const MESSAGGI_TOKEN = {
  'non-valido': 'Questo link non è valido o è stato sostituito da uno più recente.',
  scaduto: 'Questo link è scaduto. Chiedine uno nuovo al direttivo.',
  usato: 'Questo link è già stato usato. Entra nell’area soci con Google o con la tua password.',
  'ha-gia-accesso': 'Hai già un accesso all’area soci: entra con Google o con la tua password.',
} as const;

/** Email di prova ammesse ogni 15 minuti per ogni membro del direttivo (change email-di-prova). */
export const MASSIMO_PROVE = 10;

/** Suggerimento in italiano sulla causa probabile di un invio di prova non riuscito. */
export function suggerimentoEmail(codice: string, dettaglio: string): string {
  if (codice === 'chiave')
    return "Il sito non riesce a leggere la chiave dell'account di servizio (GMAIL_SA_KEY): ricrea il secret su Cloudflare con il valore di private_key del file JSON, da -----BEGIN PRIVATE KEY----- a -----END PRIVATE KEY-----, oppure con l'intero file JSON.";
  if (codice.startsWith('token-')) {
    if (/unauthorized_client/.test(dettaglio))
      return "Google non concede il token: controlla nell'admin Workspace (Sicurezza > Controllo API > Delega a livello di dominio) che l'ID client dell'account di servizio sia autorizzato con lo scope https://www.googleapis.com/auth/gmail.send. Le modifiche possono richiedere qualche minuto.";
    if (/invalid_grant/.test(dettaglio))
      return "Google rifiuta l'utente o la chiave: controlla che GMAIL_UTENTE sia un utente esistente del Workspace e che la chiave dell'account di servizio non sia stata revocata.";
    return "Google non concede il token: controlla email e chiave dell'account di servizio nei secret di Cloudflare e la delega a livello di dominio.";
  }
  if (codice === 'http-429' || (codice === 'http-403' && /limit|quota/i.test(dettaglio)))
    return 'Gmail ha ricevuto troppe richieste: riprova più tardi.';
  if (codice === 'http-400' || codice === 'http-403')
    return "Il token è valido ma Gmail rifiuta l'invio: controlla che l'API Gmail sia attiva nel progetto Google Cloud, che l'utente abbia Gmail attivo e che EMAIL_MITTENTE, se impostato, sia l'utente o un suo alias.";
  if (codice === 'rete') return 'Google non ha risposto: riprova tra poco.';
  return 'Gmail ha risposto con un errore: riprova tra poco; se continua, controlla la configurazione in docs/email.md.';
}

const chiaveTentativi = (c: Ctx): string => 'invito|' + reteDi(c.req.raw);

/** Rotte pubbliche della pagina /primo-accesso (prima del login obbligatorio). */
export function rottePrimoAccesso(app: App): void {
  // controlla il link senza consumarlo; per il flusso Google lascia un cookie firmato con l'id dell'invito
  app.post('/api/primo-accesso/verifica', async (c) => {
    const chiave = chiaveTentativi(c);
    if (!(await puoProvare(c.env, chiave, MASSIMO_TENTATIVI)))
      return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
    const { token } = await leggi(c, primoAccessoZ);
    const t = await leggiToken(c.env, token);
    if (!t.ok) {
      if (t.codice === 'non-valido') await registraFallimento(c.env, chiave);
      return json({ ok: false, codice: t.codice, errore: MESSAGGI_TOKEN[t.codice] }, 400);
    }
    const segreto = chiaveFirma(c.env);
    const google = googleConfigurato(c.env) && !!segreto;
    const extra: Record<string, string> = {};
    if (google && segreto)
      extra['set-cookie'] = cookieTemporaneo(
        COOKIE_INVITO,
        await firma(segreto, 'invito', { invito: t.invito }, DURATA_INVITO),
        DURATA_INVITO,
      );
    const risposta: RispostaPrimoAccesso = {
      ok: true,
      nome: t.nome,
      email: t.email,
      google,
      password_minima: passwordMinima(await ruoloDi(c.env, t.utente)),
    };
    return json(risposta, 200, extra);
  });

  // password scelta dal socio: l'invito si consuma e il socio entra subito
  app.post('/api/primo-accesso', async (c) => {
    const chiave = chiaveTentativi(c);
    if (!(await puoProvare(c.env, chiave, MASSIMO_TENTATIVI)))
      return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
    const b = await leggi(c, primoAccessoZ);
    if (b.password.length < PASSWORD_MINIMA.socio)
      return errore(`La password deve avere almeno ${PASSWORD_MINIMA.socio} caratteri.`);
    if (b.password.length > 200) return errore('La password è troppo lunga.');
    const t = await leggiToken(c.env, b.token);
    if (!t.ok) {
      if (t.codice === 'non-valido') await registraFallimento(c.env, chiave);
      return json({ ok: false, codice: t.codice, errore: MESSAGGI_TOKEN[t.codice] }, 400);
    }
    // chi è nel direttivo sceglie una password più lunga (change sessioni-protette)
    const minima = passwordMinima(await ruoloDi(c.env, t.utente));
    if (b.password.length < minima) return errore(`La password deve avere almeno ${minima} caratteri.`);
    const { hash, salt } = await hashPassword(b.password);
    // tutto insieme, solo se l'invito vale ancora: si consuma, si chiudono gli accessi vecchi (per esempio una
    // sessione con la password temporanea o un altro invito) e nasce la sessione nuova
    const token = await creaSessione(
      c.env,
      t.utente,
      'password',
      invitoValido(t.invito, t.utente),
      [
        usaInvito(c.env.DB, t.invito),
        c.env.DB.prepare(
          'UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0, ha_password = 1 WHERE id = ?',
        ).bind(hash, salt, t.utente),
        ...chiudiAccessi(c.env.DB, t.utente, { inviti: true, assistenti: true }),
      ],
      c.req.header('user-agent'),
    );
    if (!token) return json({ ok: false, codice: 'usato', errore: MESSAGGI_TOKEN.usato }, 400);
    return json({ ok: true }, 200, { 'set-cookie': cookieSessione(token, c.req.url) });
  });
}

async function ruoloDi(env: Env, id: number): Promise<string | null> {
  const r = await env.DB.prepare('SELECT ruolo FROM utenti WHERE id = ?').bind(id).first<{ ruolo: string }>();
  return r?.ruolo ?? null;
}

/** Rotte del direttivo (dopo il controllo del ruolo). */
export function rotteInviti(app: App): void {
  app.get('/api/admin/inviti', async (c) => json(await riepilogoInviti(c.env)));

  app.post('/api/admin/soci/:id{[0-9]+}/invito', async (c) => {
    if (!emailConfigurata(c.env)) return errore("Invio email non configurato: manca l'account Gmail del sito.", 503);
    const id = idDa(c);
    const u = await c.env.DB.prepare('SELECT id FROM utenti WHERE id = ?').bind(id).first();
    if (!u) return errore('Socio non trovato.', 404);
    if (!(await senzaAccesso(c.env, id)))
      return errore('Questo socio ha già un accesso suo, oppure non è attivo: nessuna email inviata.', 409);
    const invito = await accodaInvito(c.env, id, origineLink(c.req.url), c.var.io.id);
    await inviaCoda(c.env);
    const r = await c.env.DB.prepare('SELECT stato, errore FROM inviti WHERE id = ?')
      .bind(invito)
      .first<{ stato: string; errore: string | null }>();
    const risposta: EsitoInvito = {
      ok: true,
      stato: r?.stato === 'inviato' ? 'inviato' : r?.stato === 'errore' ? 'errore' : 'in_coda',
    };
    return json(risposta);
  });

  // email di prova a un indirizzo scelto, subito e fuori dalla coda (change email-di-prova)
  app.post('/api/admin/email-prova', async (c) => {
    if (!emailConfigurata(c.env)) return errore("Invio email non configurato: manca l'account Gmail del sito.", 503);
    const a = testo((await corpoGrezzo(c)).a, 200).trim();
    if (!emailValida(a)) return errore('Scrivi un indirizzo email valido.', 400);
    const chiave = `email-prova|${c.var.io.id}`;
    if (!(await puoProvare(c.env, chiave, MASSIMO_PROVE)))
      return errore(`Hai già mandato ${MASSIMO_PROVE} email di prova negli ultimi 15 minuti: riprova più tardi.`, 429);
    // ogni prova conta, riuscita o no
    await registraFallimento(c.env, chiave);
    const r = await inviaEmail(c.env, { a, ...emailDiProva(new Date()) });
    if (r.ok) return json({ ok: true } satisfies EsitoEmailProva);
    const passo = r.codice.startsWith('token-')
      ? 'token'
      : r.codice === 'chiave' || r.codice === 'rete'
        ? r.codice
        : 'gmail';
    const dettaglio = r.dettaglio ?? '';
    const esito: EsitoEmailProva = {
      ok: false,
      passo,
      codice: r.codice,
      dettaglio,
      suggerimento: suggerimentoEmail(r.codice, dettaglio),
    };
    return json(esito);
  });

  app.get('/api/admin/inviti/tutti', async (c) => {
    const quanti = await contaDaInvitare(c.env);
    return json({
      quanti,
      // il giro orario ne manda PER_GIRO per volta
      oggi: Math.min(quanti, await margine24h(c.env), 24 * PER_GIRO),
      configurato: emailConfigurata(c.env),
    });
  });

  app.post('/api/admin/inviti/tutti', async (c) => {
    if (!emailConfigurata(c.env)) return errore("Invio email non configurato: manca l'account Gmail del sito.", 503);
    const in_coda = await accodaTutti(c.env, origineLink(c.req.url), c.var.io.id);
    // la risposta non aspetta le email: partono in sottofondo e poi con il cron orario
    if (in_coda) c.executionCtx.waitUntil(inviaCoda(c.env));
    return json({ ok: true, in_coda });
  });
}
