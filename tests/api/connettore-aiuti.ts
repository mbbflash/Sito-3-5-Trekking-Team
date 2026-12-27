import { exports } from 'cloudflare:workers';
import { expect } from 'vitest';
import { BASE, chiama } from './helpers';

// Aiuti dei test del connettore per assistenti AI (change connettore-mcp-direttivo): collegamento OAuth completo con
// PKCE e chiamate JSON-RPC al server MCP. Solo dati inventati.

export const REDIRECT = 'https://assistente.esempio/callback';

export const accendi = (direttivo: string, acceso = true) =>
  chiama('/api/admin/impostazioni/funzioni', {
    method: 'PUT',
    cookie: direttivo,
    body: { chiave: 'connettore_mcp', acceso },
  });

export const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export async function pkce() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  return { verifier, challenge };
}

/** Cookie name=valore da una risposta, da aggiungere a quelli della sessione. */
export const cookieDa = (r: Response) =>
  r.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');

export async function registra(nome = 'Claude') {
  const r = await chiama('/oauth/registra', {
    method: 'POST',
    body: { client_name: nome, redirect_uris: [REDIRECT], token_endpoint_auth_method: 'none' },
    headers: { 'cf-connecting-ip': '203.0.113.7' },
  });
  return r;
}

/** Fino alla pagina /area/collega: restituisce handle e cookie che legano la richiesta al browser. */
export async function autorizza(clientId: string, challenge: string) {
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

/** Il codice del link di conferma nel testo di uno strumento, vuoto se non c'è. */
export const codiceLink = (t: string) => /\/area\/conferma\/([A-Za-z0-9_-]{22})/.exec(t)?.[1] ?? '';

/** "Conferma" o "Annulla" nella pagina del sito, con la sessione di chi ha il cookie. */
export const decidi = (codice: string, azione: 'conferma' | 'annulla', cookie: string) =>
  chiama(`/api/conferme-connettore/${codice}`, { method: 'POST', cookie, body: { azione } });

/** Collegamento completo: registra l'app, la persona sceglie il permesso, l'app ottiene il token. */
export async function collega(cookie: string, permesso: 'lettura' | 'modifiche' = 'lettura') {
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
  const { access_token: token, refresh_token: rinnovo } = await chiediToken(
    app.client_id,
    vai.searchParams.get('code') ?? '',
    verifier,
  );
  return { clientId: app.client_id, token, rinnovo };
}

const postaToken = (campi: Record<string, string>) =>
  exports.default.fetch(
    new Request(`${BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...campi, resource: `${BASE}/mcp` }),
    }),
  );

/** L'assistente rinnova l'accesso, come fa da solo quando riceve un 401. */
export const rinnova = (clientId: string, rinnovo: string) =>
  postaToken({ grant_type: 'refresh_token', client_id: clientId, refresh_token: rinnovo });

export async function chiediToken(clientId: string, code: string, verifier: string) {
  const r = await postaToken({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT,
    client_id: clientId,
    code_verifier: verifier,
  });
  expect(r.status).toBe(200);
  return r.json<{ access_token: string; refresh_token: string }>();
}

let idRpc = 0;
/** Una chiamata JSON-RPC al server MCP con il token. */
export async function mcp(token: string, method: string, params: unknown = {}) {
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

export async function strumento(token: string, name: string, args: unknown = {}) {
  const r = await mcp(token, 'tools/call', { name, arguments: args });
  expect(r.status).toBe(200);
  const b = await leggiRpc<{ content: { text: string }[]; isError?: boolean }>(r);
  const testo = b.content[0]?.text ?? '';
  // ogni campo restituito dagli strumenti deve essere classificato in src/worker/mcp/filtro.ts
  expect(testo, `campi non classificati in ${name}`).not.toContain('sono stati omessi');
  return { errore: !!b.isError, testo, avviso: b.content[1]?.text ?? '' };
}

/** Risposta JSON-RPC, in JSON o in un evento SSE. */
export async function leggiRpc<T>(r: Response): Promise<T> {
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
