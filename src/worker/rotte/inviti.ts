import { primoAccessoZ } from '../../shared/schemi';
import type { EsitoInvito, RispostaPrimoAccesso } from '../../shared/tipi';
import { idDa, leggi, type App, type Ctx } from '../app';
import {
  accodaInvito,
  accodaTutti,
  COOKIE_INVITO,
  consumaInvito,
  DURATA_INVITO,
  contaDaInvitare,
  inviaCoda,
  inviatiUltime24h,
  LIMITE_24H,
  leggiToken,
  origineLink,
  riepilogoInviti,
  senzaAccesso,
} from '../inviti';
import { emailConfigurata } from '../lib/email';
import { chiaveFirma, cookieTemporaneo, firma } from '../lib/firma';
import { googleConfigurato } from '../lib/google';
import { hashPassword } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { cookieSessione, creaSessione, puoProvare, registraFallimento } from '../lib/sessione';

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

const chiaveTentativi = (c: Ctx): string => 'invito|' + (c.req.header('cf-connecting-ip') || '');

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
        await firma(segreto, { invito: t.invito }, DURATA_INVITO),
        DURATA_INVITO,
      );
    const risposta: RispostaPrimoAccesso = { ok: true, nome: t.nome, email: t.email, google };
    return json(risposta, 200, extra);
  });

  // password scelta dal socio: l'invito si consuma e il socio entra subito
  app.post('/api/primo-accesso', async (c) => {
    const chiave = chiaveTentativi(c);
    if (!(await puoProvare(c.env, chiave, MASSIMO_TENTATIVI)))
      return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
    const b = await leggi(c, primoAccessoZ);
    if (b.password.length < 10) return errore('La password deve avere almeno 10 caratteri.');
    if (b.password.length > 200) return errore('La password è troppo lunga.');
    const t = await leggiToken(c.env, b.token);
    if (!t.ok) {
      if (t.codice === 'non-valido') await registraFallimento(c.env, chiave);
      return json({ ok: false, codice: t.codice, errore: MESSAGGI_TOKEN[t.codice] }, 400);
    }
    const { hash, salt } = await hashPassword(b.password);
    if (!(await consumaInvito(c.env, t.invito)))
      return json({ ok: false, codice: 'usato', errore: MESSAGGI_TOKEN.usato }, 400);
    // prima si chiudono le sessioni vecchie (per esempio con la password temporanea), poi nasce quella nuova
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0, ha_password = 1 WHERE id = ?').bind(
        hash,
        salt,
        t.utente,
      ),
      c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(t.utente),
    ]);
    const token = await creaSessione(c.env, t.utente, 'password');
    return json({ ok: true }, 200, { 'set-cookie': cookieSessione(token) });
  });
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

  app.get('/api/admin/inviti/tutti', async (c) => {
    const quanti = await contaDaInvitare(c.env);
    return json({
      quanti,
      oggi: Math.max(0, Math.min(quanti, LIMITE_24H - (await inviatiUltime24h(c.env)))),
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
