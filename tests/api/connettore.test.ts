import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della spec connettore-mcp (change connettore-mcp-direttivo): collegamento con l'account del sito, OAuth con
// PKCE, controllo a ogni chiamata, letture del pannello, contatti solo su richiesta, registro, scollegamento.
// Solo dati inventati.

const REDIRECT = 'https://assistente.esempio/callback';

let direttivo = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});

const accendi = (acceso = true) =>
  chiama('/api/admin/impostazioni/funzioni', {
    method: 'PUT',
    cookie: direttivo,
    body: { chiave: 'connettore_mcp', acceso },
  });

const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

async function pkce() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  return { verifier, challenge };
}

/** Cookie name=valore da una risposta, da aggiungere a quelli della sessione. */
const cookieDa = (r: Response) =>
  r.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');

async function registra(nome = 'Claude') {
  const r = await chiama('/oauth/registra', {
    method: 'POST',
    body: { client_name: nome, redirect_uris: [REDIRECT], token_endpoint_auth_method: 'none' },
    headers: { 'cf-connecting-ip': '203.0.113.7' },
  });
  return r;
}

/** Fino alla pagina /area/collega: restituisce handle e cookie che legano la richiesta al browser. */
async function autorizza(clientId: string, challenge: string) {
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: REDIRECT,
    scope: 'direttivo',
    state: 'stato-prova',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    resource: `${BASE}/mcp`,
  });
  const r = await chiama(`/oauth/autorizza?${q}`);
  expect(r.status).toBe(302);
  const dove = new URL(r.headers.get('location') ?? '', BASE);
  expect(dove.pathname).toBe('/area/collega');
  return { handle: dove.searchParams.get('h') ?? '', legame: cookieDa(r) };
}

/** Collegamento completo: registra l'app, la persona sceglie il permesso, l'app ottiene il token. */
async function collega(cookie = direttivo, permesso: 'lettura' | 'modifiche' = 'lettura') {
  const app = await (await registra()).json<{ client_id: string }>();
  const { verifier, challenge } = await pkce();
  const { handle, legame } = await autorizza(app.client_id, challenge);
  const r = await chiama('/api/collega', {
    method: 'POST',
    cookie: `${cookie}; ${legame}`,
    body: { h: handle, scelta: permesso },
  });
  expect(r.status).toBe(200);
  const vai = new URL((await r.json<{ vai: string }>()).vai);
  expect(vai.origin + vai.pathname).toBe(REDIRECT);
  expect(vai.searchParams.get('state')).toBe('stato-prova');
  const token = await chiediToken(app.client_id, vai.searchParams.get('code') ?? '', verifier);
  return { clientId: app.client_id, token };
}

async function chiediToken(clientId: string, code: string, verifier: string): Promise<string> {
  const r = await exports.default.fetch(
    new Request(`${BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT,
        client_id: clientId,
        code_verifier: verifier,
        resource: `${BASE}/mcp`,
      }),
    }),
  );
  expect(r.status).toBe(200);
  return (await r.json<{ access_token: string }>()).access_token;
}

let idRpc = 0;
/** Una chiamata JSON-RPC al server MCP con il token. */
async function mcp(token: string, method: string, params: unknown = {}) {
  return chiama('/mcp', {
    method: 'POST',
    body: { jsonrpc: '2.0', id: ++idRpc, method, params },
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-06-18',
    },
  });
}

async function strumento(token: string, name: string, args: unknown = {}) {
  const r = await mcp(token, 'tools/call', { name, arguments: args });
  expect(r.status).toBe(200);
  const b = await leggiRpc<{ content: { text: string }[]; isError?: boolean }>(r);
  return { errore: !!b.isError, testo: b.content[0]?.text ?? '' };
}

/** Risposta JSON-RPC, in JSON o in un evento SSE. */
async function leggiRpc<T>(r: Response): Promise<T> {
  const t = await r.text();
  const json = t.trimStart().startsWith('{')
    ? t
    : (t
        .split('\n')
        .find((l) => l.startsWith('data:'))
        ?.slice(5) ?? '{}');
  const b = JSON.parse(json) as { result?: T; error?: unknown };
  if (!b.result) throw new Error(`risposta senza result: ${t}`);
  return b.result;
}

describe('Interruttore del connettore', () => {
  it('spento di partenza: niente registrazioni e niente pagina di collegamento', async () => {
    expect((await registra()).status).toBe(403);
    const r = await chiama('/oauth/autorizza?response_type=code&client_id=x');
    expect(r.status).toBe(400);
    expect(await r.text()).toContain('spento');
  });
});

describe("Collegamento con l'account del sito", () => {
  beforeEach(async () => {
    expect((await accendi()).status).toBe(200);
  });

  it('pubblica i metadati OAuth e chiede il token per /mcp', async () => {
    const as = await (await chiama('/.well-known/oauth-authorization-server')).json<Record<string, unknown>>();
    expect(as.issuer).toBe(BASE);
    expect(as.authorization_endpoint).toBe(`${BASE}/oauth/autorizza`);
    expect(as.code_challenge_methods_supported).toContain('S256');
    const rs = await (await chiama('/.well-known/oauth-protected-resource/mcp')).json<Record<string, unknown>>();
    expect(rs.resource).toBe(`${BASE}/mcp`);
    const senza = await chiama('/mcp', { method: 'POST', body: {} });
    expect(senza.status).toBe(401);
    expect(senza.headers.get('www-authenticate')).toContain('resource_metadata');
  });

  it("la pagina mostra il nome dell'app e l'indirizzo di ritorno", async () => {
    const app = await (await registra('Assistente di prova')).json<{ client_id: string }>();
    const { handle, legame } = await autorizza(app.client_id, (await pkce()).challenge);
    const d = await (
      await chiama(`/api/collega?h=${encodeURIComponent(handle)}`, { cookie: `${direttivo}; ${legame}` })
    ).json<Record<string, unknown>>();
    expect(d).toMatchObject({ client: 'Assistente di prova', indirizzo: 'assistente.esempio', locale: false });
  });

  it('un socio non può collegare un assistente', async () => {
    const socio = await creaSocio(direttivo, 'socio-connettore@esempio.it');
    const app = await (await registra()).json<{ client_id: string }>();
    const { handle, legame } = await autorizza(app.client_id, (await pkce()).challenge);
    const r = await chiama('/api/collega', {
      method: 'POST',
      cookie: `${socio.cookie}; ${legame}`,
      body: { h: handle, scelta: 'lettura' },
    });
    expect(r.status).toBe(403);
  });

  it('collegamento completo: token, strumenti di sola lettura, riga in Dispositivi collegati', async () => {
    const { token, clientId } = await collega();
    const lista = await leggiRpc<{ tools: { name: string; annotations?: { readOnlyHint?: boolean } }[] }>(
      await mcp(token, 'tools/list'),
    );
    const nomi = lista.tools.map((t) => t.name);
    expect(nomi).toContain('eventi_elenco');
    expect(nomi).toContain('contatti');
    expect(nomi).not.toContain('elimina_evento');
    expect(lista.tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);
    const miei = await (
      await chiama('/api/collegamenti', { cookie: direttivo })
    ).json<{ client_id: string; client: string; permesso: string }[]>();
    expect(miei).toEqual([expect.objectContaining({ client_id: clientId, client: 'Claude', permesso: 'lettura' })]);
  });

  it("annullare torna all'app con access_denied", async () => {
    const app = await (await registra()).json<{ client_id: string }>();
    const { handle, legame } = await autorizza(app.client_id, (await pkce()).challenge);
    const r = await chiama('/api/collega', {
      method: 'POST',
      cookie: `${direttivo}; ${legame}`,
      body: { h: handle, scelta: 'annulla' },
    });
    expect(new URL((await r.json<{ vai: string }>()).vai).searchParams.get('error')).toBe('access_denied');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM collegamenti_connettore').first('n')).toBe(0);
  });

  it('senza il cookie del browser che ha iniziato, la richiesta non vale', async () => {
    const app = await (await registra()).json<{ client_id: string }>();
    const { handle } = await autorizza(app.client_id, (await pkce()).challenge);
    const r = await chiama('/api/collega', {
      method: 'POST',
      cookie: direttivo,
      body: { h: handle, scelta: 'lettura' },
    });
    expect(r.status).toBe(400);
  });
});

describe('Letture, contatti e registro', () => {
  beforeEach(async () => {
    await accendi();
  });

  it('gli elenchi non hanno contatti, lo strumento contatti sì, e tutto finisce nel registro', async () => {
    const socio = await creaSocio(direttivo, 'socio-contatti@esempio.it');
    const { token } = await collega();
    const elenco = await strumento(token, 'soci_elenco');
    expect(elenco.errore).toBe(false);
    expect(elenco.testo).toContain('Mario');
    expect(elenco.testo).not.toContain('socio-contatti@esempio.it');
    const c = await strumento(token, 'contatti', { socio_id: socio.id });
    expect(c.testo).toContain('socio-contatti@esempio.it');
    const { results } = await env.DB.prepare(
      'SELECT strumento, esito, client FROM registro_connettore ORDER BY id',
    ).all();
    expect(results).toEqual([
      { strumento: 'soci_elenco', esito: 'ok', client: 'Claude' },
      { strumento: 'contatti', esito: 'ok', client: 'Claude' },
    ]);
  });

  it('gli iscritti di un evento arrivano senza email e telefono', async () => {
    const ev = await nuovoEvento({ titolo: 'Uscita al lago', data: traGiorni(5) });
    await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite) VALUES (?, 'Ospite Prova', 'ospite@esempio.it', '3330000000')",
    )
      .bind(ev)
      .run();
    const { token } = await collega();
    const eventi = await strumento(token, 'eventi_elenco');
    expect(eventi.testo).toContain('Uscita al lago');
    const iscritti = await strumento(token, 'evento_dettaglio', { id: ev, vista: 'iscritti' });
    expect(iscritti.testo).toContain('Ospite Prova');
    expect(iscritti.testo).not.toContain('ospite@esempio.it');
    expect(iscritti.testo).not.toContain('3330000000');
  });

  it("la guida di un'area elenca gli strumenti dal catalogo", async () => {
    const { token } = await collega();
    const r = await leggiRpc<{ contents: { text: string }[] }>(
      await mcp(token, 'resources/read', { uri: 'guida://eventi' }),
    );
    expect(r.contents[0]?.text).toContain('eventi_elenco');
  });
});

describe('Controllo a ogni chiamata e scollegamento', () => {
  beforeEach(async () => {
    await accendi();
  });

  it('funzione spenta: il token non vale più', async () => {
    const { token } = await collega();
    await accendi(false);
    expect((await mcp(token, 'tools/list')).status).toBe(401);
  });

  it('ruolo Direttivo tolto: il token non vale più', async () => {
    const { token } = await collega();
    await env.DB.prepare("UPDATE utenti SET ruolo = 'socio'").run();
    expect((await mcp(token, 'tools/list')).status).toBe(401);
  });

  it('collegamento più vecchio di 30 giorni: va rifatto', async () => {
    const { token } = await collega();
    await env.DB.prepare('UPDATE collegamenti_connettore SET creato = ?')
      .bind(Date.now() - 31 * 86_400_000)
      .run();
    expect((await mcp(token, 'tools/list')).status).toBe(401);
  });

  it('Scollega da Dispositivi collegati: il token smette di funzionare', async () => {
    const { token, clientId } = await collega();
    expect((await mcp(token, 'tools/list')).status).toBe(200);
    const r = await chiama(`/api/collegamenti?client=${encodeURIComponent(clientId)}`, {
      method: 'DELETE',
      cookie: direttivo,
    });
    expect(r.status).toBe(200);
    expect((await mcp(token, 'tools/list')).status).toBe(401);
  });

  it('il direttivo vede e toglie dalla card i collegamenti di tutti', async () => {
    const { token, clientId } = await collega();
    await strumento(token, 'eventi_elenco');
    const card = await (
      await chiama('/api/admin/connettore', { cookie: direttivo })
    ).json<{
      attivo: boolean;
      collegamenti: { utente_id: number; persona: string }[];
      chiamate: { strumento: string; titolo: string }[];
    }>();
    expect(card.attivo).toBe(true);
    expect(card.collegamenti[0]?.persona).toBe('Anna Direttivo');
    expect(card.chiamate[0]).toMatchObject({ strumento: 'eventi_elenco', titolo: 'Elenco degli eventi' });
    const uid = card.collegamenti[0]?.utente_id;
    const r = await chiama(`/api/admin/connettore/collegamenti?utente=${uid}&client=${encodeURIComponent(clientId)}`, {
      method: 'DELETE',
      cookie: direttivo,
    });
    expect(r.status).toBe(200);
    expect((await mcp(token, 'tools/list')).status).toBe(401);
  });

  it('oltre 120 chiamate in 10 minuti lo strumento chiede di riprovare più tardi', async () => {
    const { token } = await collega();
    const uid = await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id');
    await env.DB.prepare('INSERT INTO tentativi_login (chiave, conteggio, dal) VALUES (?, 120, ?)')
      .bind(`connettore:${uid}`, Date.now())
      .run();
    const r = await strumento(token, 'eventi_elenco');
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('riprova');
    expect(await env.DB.prepare('SELECT esito FROM registro_connettore').first('esito')).toBe(
      'rifiutata: troppe chiamate',
    );
  });
});

describe('Pulizia del connettore', () => {
  it('toglie registro oltre 12 mesi e collegamenti oltre 30 giorni, tiene il resto', async () => {
    const { pulisciConnettore } = await import('../../src/worker/mcp/pulizia');
    const uid = await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id');
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO registro_connettore (utente_id, strumento, livello, esito, creato) VALUES (?1, 'vecchio', 'lettura', 'ok', datetime('now', '-13 months')), (?1, 'recente', 'lettura', 'ok', datetime('now'))",
      ).bind(uid),
      env.DB.prepare(
        "INSERT INTO collegamenti_connettore (utente_id, client_id, client, permesso, creato) VALUES (?1, 'vecchio', 'A', 'lettura', ?2), (?1, 'nuovo', 'B', 'lettura', ?3)",
      ).bind(uid, Date.now() - 31 * 86_400_000, Date.now()),
    ]);
    expect(await pulisciConnettore(env)).toMatchObject({ registro: 1, collegamenti: 1 });
    expect((await env.DB.prepare('SELECT strumento FROM registro_connettore').all()).results).toEqual([
      { strumento: 'recente' },
    ]);
    expect((await env.DB.prepare('SELECT client_id FROM collegamenti_connettore').all()).results).toEqual([
      { client_id: 'nuovo' },
    ]);
  });
});

describe('Richieste interne del connettore', () => {
  const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as unknown as ExecutionContext;

  it('una richiesta interna per un socio non passa le rotte del direttivo', async () => {
    const { chiamaRotta } = await import('../../src/worker/mcp/sito');
    const socio = await creaSocio(direttivo, 'socio-interno@esempio.it');
    expect((await chiamaRotta(env, ctx, BASE, socio.id, 'GET', '/api/admin/soci')).stato).toBe(403);
    const uid = await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id');
    expect((await chiamaRotta(env, ctx, BASE, uid ?? 0, 'GET', '/api/admin/soci')).stato).toBe(200);
  });

  it('una richiesta interna per una persona disattivata non entra', async () => {
    const { chiamaRotta } = await import('../../src/worker/mcp/sito');
    const uid = await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id');
    await env.DB.prepare('UPDATE utenti SET attivo = 0').run();
    expect((await chiamaRotta(env, ctx, BASE, uid ?? 0, 'GET', '/api/admin/soci')).stato).toBe(401);
  });

  it('una richiesta da fuori senza cookie resta senza accesso anche verso le rotte del pannello', async () => {
    expect((await chiama('/api/admin/soci')).status).toBe(401);
  });
});
