import type { Context } from 'hono';
import { z } from 'zod';
import { leggi, type App, type AppEnv } from '../app';
import { errore, json } from '../lib/risposte';
import { frenoKV } from '../consumi';
import { funzioneAccesa } from '../funzioni';
import { contaInvio, reteDi } from '../lib/sessione';
import {
  chiaveConsenso,
  coppia,
  DURATA_CONSENSO,
  helpers,
  PERCORSO_AUTORIZZA,
  PERCORSO_MCP,
  PERCORSO_REGISTRA,
  PERCORSO_TOKEN,
  SCOPE,
  scollega,
  type DescrizioneCollegamento,
  type Permesso,
} from './oauth';

// Rotte del connettore per assistenti AI (change connettore-mcp-direttivo):
// - pubbliche, prima della protezione della beta e del login: metadati OAuth, token, registrazione, /mcp;
// - /oauth/autorizza porta alla pagina /area/collega, dove la persona entra con il suo account e sceglie il permesso;
// - /api/collega e /api/collegamenti per la persona collegata, /api/admin/connettore per la card del direttivo.
// Il catalogo degli strumenti e chi lo usa si caricano solo quando servono (change risposte-piu-veloci): mai un import
// normale di ./catalogo, ./esecuzione, ./conferme o ./server da qui.

/** collegamenti iniziati per rete ogni ora: ognuno scrive in KV (change connettore-limiti-e-contatti) */
const MAX_AUTORIZZAZIONI = 20;
/** registrazioni di nuove app per indirizzo IP ogni ora (spec connettore-mcp "Limiti contro gli abusi") */
const MAX_REGISTRAZIONI = 10;

const origineDi = (c: Context<AppEnv>) => new URL(c.req.url).origin;
// il tipo di Hono per il contesto di esecuzione è più vecchio di quello di workerd: stesso oggetto
const ctxDi = (c: Context<AppEnv>) => c.executionCtx as unknown as ExecutionContext;

const PAGINA_ERRORE = (testo: string, stato = 400) =>
  new Response(
    `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>Connettore per assistenti AI</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem">` +
      `<h1 style="font-size:1.25rem">Collegamento non riuscito</h1><p>${testo}</p><p><a href="/area">Torna all'area soci</a></p></body></html>`,
    { status: stato, headers: { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY' } },
  );

export function rotteConnettorePubbliche(app: App): void {
  // metadati del server di autorizzazione e token (anche revoca): li serve la libreria
  app.on(['GET', 'POST', 'OPTIONS'], ['/.well-known/oauth-authorization-server', PERCORSO_TOKEN], async (c) =>
    (await coppia(origineDi(c))).as.fetch(c.req.raw, c.env, ctxDi(c)),
  );

  // registrazione dinamica delle app: limite per IP e freno quando le scritture KV di oggi sono al 90%
  app.on(['POST', 'OPTIONS'], PERCORSO_REGISTRA, async (c) => {
    if (c.req.method === 'POST') {
      if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp')))
        return c.json({ error: 'access_denied', error_description: 'Il connettore è spento.' }, 403);
      if (!(await contaInvio(c.env, `registra:${reteDi(c.req.raw)}`, MAX_REGISTRAZIONI, 3_600_000)))
        return c.json(
          { error: 'temporarily_unavailable', error_description: 'Troppe registrazioni, riprova più tardi.' },
          429,
        );
      if (await frenoKV(c.env, c.req.url))
        return c.json(
          {
            error: 'temporarily_unavailable',
            error_description: 'Limite giornaliero quasi raggiunto, riprova domani.',
          },
          503,
        );
    }
    return (await coppia(origineDi(c))).as.fetch(c.req.raw, c.env, ctxDi(c));
  });

  // risorsa protetta: metadati RFC 9728 e il server MCP, solo con un token valido
  app.on(
    ['GET', 'POST', 'DELETE', 'OPTIONS'],
    [PERCORSO_MCP, '/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/*'],
    async (c) => (await coppia(origineDi(c))).rs.fetch(c.req.raw, c.env, ctxDi(c)),
  );

  // inizio del collegamento: controlla la richiesta dell'app, lega la pagina a questo browser e porta a /area/collega
  app.get(PERCORSO_AUTORIZZA, async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp')))
      return PAGINA_ERRORE('Il connettore per assistenti AI è spento nelle Funzioni del sito.');
    if (!(await contaInvio(c.env, `autorizza:${reteDi(c.req.raw)}`, MAX_AUTORIZZAZIONI, 3_600_000)))
      return PAGINA_ERRORE('Troppi collegamenti iniziati da questa rete: riprova tra un’ora.', 429);
    if (await frenoKV(c.env, c.req.url))
      return PAGINA_ERRORE('Il limite giornaliero del sito è quasi raggiunto: riprova domani.', 503);
    const api = await helpers(c.env, origineDi(c));
    try {
      const richiesta = await api.parseAuthRequest(c.req.raw);
      const d = await api.describeConsent(richiesta);
      const { handle, headers } = await api.beginConsent(richiesta);
      const descrizione: DescrizioneCollegamento = {
        client: d.clientName.slice(0, 80),
        dominio: d.clientDomain ?? null,
        indirizzo: d.redirectHost.slice(0, 200),
        locale: d.redirectIsLoopback,
      };
      await c.env.OAUTH_KV.put(await chiaveConsenso(handle), JSON.stringify(descrizione), {
        expirationTtl: DURATA_CONSENSO,
      });
      headers.set('location', `/area/collega?h=${encodeURIComponent(handle)}`);
      return new Response(null, { status: 302, headers });
    } catch {
      // sempre la pagina del sito, mai un rimando all'indirizzo registrato dall'app: l'app può essere di chiunque
      return PAGINA_ERRORE("La richiesta dell'assistente non è valida. Riprova a collegarlo dall'app.");
    }
  });
}

const collegaZ = z.object({
  h: z.string().min(1).max(500),
  scelta: z.enum(['lettura', 'modifiche', 'annulla']),
});

const decisioneZ = z.object({ azione: z.enum(['conferma', 'annulla']) });

const permessoZ = z.object({
  client_id: z.string().min(1).max(300),
  permesso: z.enum(['lettura', 'modifiche']),
});

interface RigaCollegamento {
  utente_id: number;
  client_id: string;
  client: string;
  permesso: Permesso;
  creato: number;
  ultimo_uso: number | null;
}

/** Rotte della persona collegata: dopo il login, prima della chiusura delle API dei soci. Solo direttivo. */
export function rotteCollegamento(app: App): void {
  const soloDirettivo = (c: Context<AppEnv>) => c.var.io.ruolo === 'direttivo' && !c.var.io.cambio_password;

  app.get('/api/collega', async (c) => {
    if (!soloDirettivo(c)) return errore('Il connettore per assistenti AI è riservato al direttivo.', 403);
    if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp'))) return errore('Il connettore è spento.', 403);
    const h = c.req.query('h') ?? '';
    const d = h ? await c.env.OAUTH_KV.get<DescrizioneCollegamento>(await chiaveConsenso(h), 'json') : null;
    if (!d) return errore("Richiesta scaduta: ricomincia il collegamento dall'assistente.", 404);
    return json(d);
  });

  app.post('/api/collega', async (c) => {
    if (!soloDirettivo(c)) return errore('Il connettore per assistenti AI è riservato al direttivo.', 403);
    if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp'))) return errore('Il connettore è spento.', 403);
    const b = await leggi(c, collegaZ);
    const chiave = await chiaveConsenso(b.h);
    const d = await c.env.OAUTH_KV.get<DescrizioneCollegamento>(chiave, 'json');
    if (!d) return errore("Richiesta scaduta: ricomincia il collegamento dall'assistente.", 404);
    const api = await helpers(c.env, origineDi(c));
    try {
      if (b.scelta === 'annulla') {
        const no = await api.denyConsent(c.req.raw, b.h);
        await c.env.OAUTH_KV.delete(chiave);
        return rispostaConCookie({ vai: no.redirectTo }, no.headers);
      }
      const si = await api.approveConsent(c.req.raw, b.h, { scope: [SCOPE] });
      const uid = c.var.io.id;
      const { redirectTo } = await api.completeAuthorization({
        request: si.request,
        userId: String(uid),
        metadata: { client: d.client },
        scope: [SCOPE],
        props: { uid },
        // un collegamento per persona e app: i token di quelli di prima non tornano validi ricollegandosi
        revokeExistingGrants: true,
      });
      await c.env.DB.prepare(
        `INSERT INTO collegamenti_connettore (utente_id, client_id, client, permesso, creato) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT (utente_id, client_id) DO UPDATE SET client = ?3, permesso = ?4, creato = ?5, ultimo_uso = NULL`,
      )
        .bind(uid, si.request.clientId, d.client, b.scelta, Date.now())
        .run();
      await c.env.OAUTH_KV.delete(chiave);
      return rispostaConCookie({ vai: redirectTo }, si.headers);
    } catch {
      return errore("Richiesta già usata o scaduta: ricomincia il collegamento dall'assistente.", 400);
    }
  });

  // conferma nel sito di un'azione irreversibile preparata dall'assistente: solo la stessa persona, con la sua sessione
  const CONFERMA = '/api/conferme-connettore/:codice{[A-Za-z0-9_-]{22}}';
  app.get(CONFERMA, async (c) => {
    if (!soloDirettivo(c)) return errore('Il connettore per assistenti AI è riservato al direttivo.', 403);
    if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp'))) return errore('Il connettore è spento.', 403);
    const { leggiConferma } = await import('./conferme');
    const r = await leggiConferma(c.env, c.req.param('codice'), c.var.io.id);
    return r.ok ? json(r.dati) : errore(r.messaggio, r.stato);
  });

  app.post(CONFERMA, async (c) => {
    if (!soloDirettivo(c)) return errore('Il connettore per assistenti AI è riservato al direttivo.', 403);
    if (!(await funzioneAccesa(c.env.DB, 'connettore_mcp'))) return errore('Il connettore è spento.', 403);
    const { azione } = await leggi(c, decisioneZ);
    const { decidiConferma } = await import('./conferme');
    const r = await decidiConferma(
      { env: c.env, ctx: ctxDi(c), origine: origineDi(c), chi: { uid: c.var.io.id, client: 'sito' } },
      c.req.param('codice'),
      azione,
    );
    return r.ok ? json(r.dati) : errore(r.messaggio, r.stato);
  });

  // "Dispositivi collegati" del Profilo: i propri assistenti, il permesso e Scollega
  app.get('/api/collegamenti', async (c) => {
    if (!soloDirettivo(c)) return json([]);
    const { results } = await c.env.DB.prepare(
      'SELECT client_id, client, permesso, creato, ultimo_uso FROM collegamenti_connettore WHERE utente_id = ? ORDER BY creato DESC',
    )
      .bind(c.var.io.id)
      .all<Omit<RigaCollegamento, 'utente_id'>>();
    return json(results);
  });

  app.put('/api/collegamenti', async (c) => {
    if (!soloDirettivo(c)) return errore('Riservato al direttivo.', 403);
    const b = await leggi(c, permessoZ);
    const r = await c.env.DB.prepare(
      'UPDATE collegamenti_connettore SET permesso = ? WHERE utente_id = ? AND client_id = ?',
    )
      .bind(b.permesso, c.var.io.id, b.client_id)
      .run();
    return r.meta.changes ? json({ ok: true }) : errore('Collegamento non trovato.', 404);
  });

  app.delete('/api/collegamenti', async (c) => {
    if (!soloDirettivo(c)) return errore('Riservato al direttivo.', 403);
    const client = c.req.query('client') ?? '';
    if (!client) return errore("Manca l'app da scollegare.");
    return (await scollega(c.env, origineDi(c), c.var.io.id, client))
      ? json({ ok: true })
      : errore('Collegamento non trovato.', 404);
  });
}

/** Rotte della card del direttivo (dopo il controllo del ruolo su /api/admin/*): escluse dal connettore stesso. */
export function rotteConnettoreDirettivo(app: App): void {
  app.get('/api/admin/connettore', async (c) => {
    const [collegamenti, chiamate, annullabili] = await Promise.all([
      c.env.DB.prepare(
        `SELECT c.utente_id, u.nome || ' ' || u.cognome AS persona, c.client_id, c.client, c.permesso, c.creato, c.ultimo_uso
         FROM collegamenti_connettore c JOIN utenti u ON u.id = c.utente_id ORDER BY c.creato DESC`,
      ).all<RigaCollegamento & { persona: string }>(),
      c.env.DB.prepare(
        `SELECT r.id, u.nome || ' ' || u.cognome AS persona, r.client, r.strumento, r.livello, r.parametri, r.esito, r.creato
         FROM registro_connettore r LEFT JOIN utenti u ON u.id = r.utente_id ORDER BY r.id DESC LIMIT 30`,
      ).all<{ strumento: string }>(),
      // scritture del connettore ancora annullabili, di chiunque nel direttivo (spec "Annullare una scrittura normale")
      c.env.DB.prepare(
        `SELECT m.id, u.nome || ' ' || u.cognome AS persona, m.strumento, m.scade
         FROM modifiche_connettore m JOIN utenti u ON u.id = m.utente_id
         WHERE m.annullata = 0 AND m.scade > ? ORDER BY m.id DESC LIMIT 20`,
      )
        .bind(Date.now())
        .all<{ strumento: string }>(),
    ]);
    const { STRUMENTI } = await import('./catalogo');
    const titoli = new Map(STRUMENTI.map((x) => [x.nome, x.titolo]));
    return json({
      attivo: await funzioneAccesa(c.env.DB, 'connettore_mcp'),
      indirizzo: origineDi(c) + PERCORSO_MCP,
      collegamenti: collegamenti.results,
      chiamate: chiamate.results.map((x) => ({ ...x, titolo: titoli.get(x.strumento) ?? null })),
      annullabili: annullabili.results.map((x) => ({ ...x, titolo: titoli.get(x.strumento) ?? x.strumento })),
    });
  });

  // "Annulla" della card: rimette i dati com'erano, a nome di chi preme il pulsante
  app.post(`/api/admin/connettore/modifiche/:id{[0-9]+}/annulla`, async (c) => {
    const { annullaModifica } = await import('./esecuzione');
    const r = await annullaModifica(
      { env: c.env, ctx: ctxDi(c), origine: origineDi(c), chi: { uid: c.var.io.id, client: 'sito' } },
      Number(c.req.param('id')),
      null,
    );
    return r.ok ? json({ ok: true, messaggio: r.messaggio }) : errore(r.messaggio, r.stato);
  });

  app.delete('/api/admin/connettore/collegamenti', async (c) => {
    const utente = Number(c.req.query('utente'));
    const client = c.req.query('client') ?? '';
    if (!utente || !client) return errore('Manca il collegamento da togliere.');
    return (await scollega(c.env, origineDi(c), utente, client))
      ? json({ ok: true })
      : errore('Collegamento non trovato.', 404);
  });
}

function rispostaConCookie(corpo: unknown, headers: Headers): Response {
  const h = new Headers(headers);
  h.delete('location');
  h.set('content-type', 'application/json');
  return new Response(JSON.stringify(corpo), { status: 200, headers: h });
}
