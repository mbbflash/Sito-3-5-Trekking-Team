import type {
  OAuthAuthorizationServer,
  OAuthHelpers,
  OAuthResourceContext,
  OAuthResourceServer,
} from '@cloudflare/workers-oauth-provider';
import { funzioneAccesa } from '../funzioni';

// Collegamento degli assistenti AI con l'account del sito (change connettore-mcp-direttivo, design decisione 5).
// Server di autorizzazione OAuth 2.1 (PKCE obbligatorio, registrazione dinamica) e risorsa protetta /mcp, con la
// libreria ufficiale di Cloudflare. Token, grant e client stanno in KV (OAUTH_KV) solo come hash; le tabelle D1
// tengono collegamenti, permesso e registro. La libreria si carica solo quando arriva una richiesta del connettore.

export const SCOPE = 'direttivo';
export const PERCORSO_MCP = '/mcp';
export const PERCORSO_AUTORIZZA = '/oauth/autorizza';
export const PERCORSO_TOKEN = '/oauth/token';
export const PERCORSO_REGISTRA = '/oauth/registra';

const ORA = 3600;
const GIORNO = 86_400;
/** durata massima di un collegamento: poi serve un nuovo accesso dal sito */
export const DURATA_COLLEGAMENTO = 30 * GIORNO;

export type Permesso = 'lettura' | 'modifiche';

/** Quello che il token porta con sé (cifrato dalla libreria). */
export interface PropsToken {
  uid: number;
}

/** Quello che ogni chiamata a /mcp riceve dopo i controlli. */
export interface Collegato {
  uid: number;
  nome: string;
  clientId: string;
  client: string;
  permesso: Permesso;
}

type Gestore = (req: Request, env: Env, ctx: OAuthResourceContext<Collegato>) => Promise<Response>;

interface Coppia {
  as: OAuthAuthorizationServer<Env>;
  rs: OAuthResourceServer<Env, Collegato>;
}

const coppie = new Map<string, Promise<Coppia>>();
let gestoreMcp: Gestore | null = null;

/** Il server MCP vero e proprio (server.ts), registrato da index.ts per non legare i due moduli. */
export function impostaGestoreMcp(g: Gestore): void {
  gestoreMcp = g;
}

/** Server di autorizzazione e risorsa per l'origine della richiesta: produzione, anteprima e Preview hanno la loro. */
export function coppia(origine: string): Promise<Coppia> {
  let c = coppie.get(origine);
  if (!c) {
    c = crea(origine);
    coppie.set(origine, c);
  }
  return c;
}

async function crea(origine: string): Promise<Coppia> {
  const { OAuthAuthorizationServer, OAuthResourceServer, OAuthError } =
    await import('@cloudflare/workers-oauth-provider');
  const risorsa = origine + PERCORSO_MCP;
  const as = new OAuthAuthorizationServer<Env>({
    issuer: origine,
    resources: [risorsa],
    defaultResource: risorsa,
    authorizeEndpoint: PERCORSO_AUTORIZZA,
    tokenEndpoint: PERCORSO_TOKEN,
    clientRegistrationEndpoint: PERCORSO_REGISTRA,
    scopesSupported: [SCOPE],
    accessTokenTTL: ORA,
    refreshTokenTTL: DURATA_COLLEGAMENTO,
    // 7 giorni senza usarlo e il collegamento scade
    refreshTokenIdleTTL: 7 * GIORNO,
    // le app registrate e mai collegate spariscono da sole
    clientRegistrationTTL: 30 * GIORNO,
    // il rinnovo rifà il controllo di ogni chiamata: senza, un collegamento finito riceverebbe token nuovi e altri 401
    // all'infinito; con invalid_grant la libreria revoca anche il grant e l'assistente chiede di ricollegarsi
    tokenExchangeCallback: async ({ env, props, clientId }) => {
      const esito = await controllaCollegamento(env, (props as PropsToken).uid, clientId);
      if (typeof esito === 'string') throw new OAuthError('invalid_grant', { description: esito });
    },
  });
  const rs = new OAuthResourceServer<Env, Collegato>({
    resourceMetadata: {
      resource: risorsa,
      authorization_servers: [origine],
      resource_name: '3/5 Trekking Team, pannello del direttivo',
    },
    requiredScopes: [SCOPE],
    handler: {
      fetch: (req, env, ctx) =>
        gestoreMcp
          ? gestoreMcp(req, env, ctx)
          : Promise.resolve(new Response('Connettore non pronto', { status: 503 })),
    },
    validateToken: (env) => async (res, token) => {
      // prima del token e con 403: un 401 direbbe all'assistente di rinnovare l'accesso e riprovare, senza fine
      if (!(await funzioneAccesa(env.DB, 'connettore_mcp')))
        throw new OAuthError('access_denied', {
          description: 'Il connettore è spento nelle Funzioni del sito.',
          statusCode: 403,
        });
      const t = await as.validateToken<PropsToken>(res, token, env);
      if (!t) return null;
      const esito = await controllaCollegamento(env, t.props.uid, t.clientId);
      if (typeof esito === 'string') throw new OAuthError('invalid_token', { description: esito });
      return {
        props: esito,
        audience: t.audience,
        expiresAt: t.expiresAt,
        scope: t.scope,
        userId: t.userId,
        clientId: t.clientId,
      };
    },
  });
  return { as, rs };
}

export async function helpers(env: Env, origine: string): Promise<OAuthHelpers> {
  return (await coppia(origine)).as.getOAuthApi(env);
}

/**
 * Controllo a ogni chiamata (spec connettore-mcp "Controllo a ogni chiamata"), dopo l'interruttore, e a ogni rilascio di
 * token: persona attiva nel direttivo senza password temporanea, collegamento ancora presente e nato da meno di 30
 * giorni. Restituisce il collegamento oppure il motivo del rifiuto, che l'assistente mostra alla persona.
 */
export async function controllaCollegamento(env: Env, uid: number, clientId: string): Promise<Collegato | string> {
  const r = await env.DB.prepare(
    `SELECT u.nome, u.cognome, u.ruolo, u.attivo, u.cambio_password, c.client, c.permesso, c.creato
     FROM collegamenti_connettore c JOIN utenti u ON u.id = c.utente_id
     WHERE c.utente_id = ? AND c.client_id = ?`,
  )
    .bind(uid, clientId)
    .first<{
      nome: string;
      cognome: string;
      ruolo: string;
      attivo: number;
      cambio_password: number;
      client: string;
      permesso: Permesso;
      creato: number;
    }>();
  if (!r) return "Collegamento tolto dal sito: collega di nuovo l'assistente.";
  if (!r.attivo || r.ruolo !== 'direttivo') return 'Il connettore è riservato al direttivo.';
  if (r.cambio_password) return 'Prima cambia la password temporanea dal sito.';
  if (Date.now() - r.creato > DURATA_COLLEGAMENTO * 1000)
    return "Collegamento scaduto dopo 30 giorni: collega di nuovo l'assistente.";
  // ultimo uso al massimo una volta all'ora, per non scrivere a ogni chiamata
  await env.DB.prepare(
    'UPDATE collegamenti_connettore SET ultimo_uso = ?1 WHERE utente_id = ?2 AND client_id = ?3 AND (ultimo_uso IS NULL OR ?1 - ultimo_uso > 3600000)',
  )
    .bind(Date.now(), uid, clientId)
    .run();
  return { uid, nome: `${r.nome} ${r.cognome}`, clientId, client: r.client, permesso: r.permesso };
}

/** Scollega un assistente: toglie la riga del collegamento e revoca grant e token nella libreria. */
export async function scollega(env: Env, origine: string, uid: number, clientId: string): Promise<boolean> {
  const tolto = await env.DB.prepare('DELETE FROM collegamenti_connettore WHERE utente_id = ? AND client_id = ?')
    .bind(uid, clientId)
    .run();
  const api = await helpers(env, origine);
  const grant = (await api.listUserGrants(String(uid))).items.filter((g) => g.clientId === clientId);
  for (const g of grant) await api.revokeGrant(g.id, String(uid));
  return (tolto.meta.changes ?? 0) > 0 || grant.length > 0;
}

/** Chiave KV della descrizione del consenso, legata all'hash dell'handle (mai l'handle in chiaro). */
export async function chiaveConsenso(handle: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(handle));
  return 'tq-collega:' + [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Quello che la pagina di collegamento mostra: tutto viene dall'app che chiede, la pagina lo tratta come testo. */
export interface DescrizioneCollegamento {
  client: string;
  dominio: string | null;
  indirizzo: string;
  locale: boolean;
}

export const DURATA_CONSENSO = 600;
