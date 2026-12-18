import type { OAuthResourceContext } from '@cloudflare/workers-oauth-provider';
import { z } from 'zod';
import { contaInvio } from '../lib/sessione';
import { strumentiAttivi, type Area, type Strumento } from './catalogo';
import { filtra } from './filtro';
import { AREE, guida, ISTRUZIONI, PROMPT } from './guide';
import type { Collegato } from './oauth';
import { chiamaRotta } from './sito';

// Server MCP del connettore (change connettore-mcp-direttivo, design decisione 6): SDK ufficiale con
// createMcpHandler senza stato, un'istanza per richiesta, nessun Durable Object. Gli strumenti vengono dal catalogo e
// chiamano le rotte del pannello dentro il Worker con l'identità della persona collegata.

/** chiamate agli strumenti per persona ogni 10 minuti (spec connettore-mcp "Limiti contro gli abusi") */
export const MAX_CHIAMATE = 120;
const FINESTRA = 10 * 60 * 1000;
/** lunghezza massima dei parametri salvati nel registro */
const MAX_PARAMETRI = 500;

export async function registra(
  env: Env,
  chi: Collegato,
  s: Pick<Strumento, 'nome' | 'livello'>,
  parametri: unknown,
  esito: string,
  stato: number | null,
): Promise<void> {
  const testo = JSON.stringify(parametri ?? {});
  await env.DB.prepare(
    'INSERT INTO registro_connettore (utente_id, client, strumento, livello, parametri, esito, stato) VALUES (?,?,?,?,?,?,?)',
  )
    .bind(chi.uid, chi.client, s.nome, s.livello, testo.slice(0, MAX_PARAMETRI), esito, stato)
    .run();
}

type Risultato = { content: { type: 'text'; text: string }[]; isError?: boolean };

const testo = (t: string, errore = false): Risultato => ({
  content: [{ type: 'text', text: t }],
  ...(errore ? { isError: true } : {}),
});

/** Esegue uno strumento del catalogo per la persona collegata: limite, rotta del pannello, filtro, registro. */
export async function esegui(
  env: Env,
  ctx: ExecutionContext,
  origine: string,
  chi: Collegato,
  s: Strumento,
  argomenti: unknown,
): Promise<Risultato> {
  if (!(await contaInvio(env, `connettore:${chi.uid}`, MAX_CHIAMATE, FINESTRA))) {
    await registra(env, chi, s, argomenti, 'rifiutata: troppe chiamate', 429);
    return testo('Troppe richieste in poco tempo: riprova tra qualche minuto.', true);
  }
  if (!s.richiesta) {
    await registra(env, chi, s, argomenti, 'rifiutata: non attivo', null);
    return testo('Questa azione per ora si fa dal pannello del sito.', true);
  }
  const a = s.input.parse(argomenti ?? {});
  const c = s.richiesta(a);
  const r = await chiamaRotta(env, ctx, origine, chi.uid, c.metodo, c.percorso, c.corpo);
  const ok = r.stato < 400;
  await registra(env, chi, s, a, ok ? 'ok' : 'errore', r.stato);
  if (!ok) {
    const msg = (r.dati as { errore?: string } | null)?.errore ?? `Errore ${r.stato}`;
    return testo(msg, true);
  }
  const dati = filtra(s.dopo ? s.dopo(r.dati, a) : r.dati, s.contatti);
  return testo(JSON.stringify(dati ?? null));
}

/** Un'istanza del server MCP per la persona collegata. */
async function creaServer(env: Env, ctx: ExecutionContext, origine: string, chi: Collegato) {
  const { McpServer } = await import('@modelcontextprotocol/server');
  const server = new McpServer(
    { name: 'tre-quinti-direttivo', title: '3/5 Trekking Team, direttivo', version: '1.0.0' },
    { instructions: ISTRUZIONI },
  );
  for (const s of strumentiAttivi()) {
    server.registerTool(
      s.nome,
      {
        title: s.titolo,
        description: s.descrizione,
        inputSchema: s.input,
        annotations: {
          title: s.titolo,
          readOnlyHint: s.livello === 'lettura',
          destructiveHint: s.livello === 'irreversibile',
          idempotentHint: s.livello === 'lettura',
          openWorldHint: false,
        },
      },
      (a: unknown) => esegui(env, ctx, origine, chi, s, a),
    );
  }
  for (const [area, a] of Object.entries(AREE) as [Area, (typeof AREE)[Area]][]) {
    server.registerResource(
      `guida_${area}`,
      `guida://${area}`,
      { title: `Guida: ${a.titolo}`, description: a.testo, mimeType: 'text/markdown' },
      async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: guida(area) }] }),
    );
  }
  for (const p of PROMPT) {
    const messaggi = (args: Record<string, string>) => ({
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: p.testo(args) } }],
    });
    if (p.argomenti.length)
      server.registerPrompt(
        p.nome,
        {
          title: p.titolo,
          description: p.descrizione,
          argsSchema: z.object(Object.fromEntries(p.argomenti.map((n) => [n, z.string().max(200)]))),
        },
        (args) => messaggi(args as Record<string, string>),
      );
    else server.registerPrompt(p.nome, { title: p.titolo, description: p.descrizione }, () => messaggi({}));
  }
  return server;
}

/** Risponde a una richiesta a /mcp già autorizzata dalla risorsa OAuth. */
export async function serviMcp(req: Request, env: Env, ctx: OAuthResourceContext<Collegato>): Promise<Response> {
  const { createMcpHandler } = await import('@modelcontextprotocol/server');
  const origine = new URL(req.url).origin;
  const chi = ctx.props;
  const h = createMcpHandler(() => creaServer(env, ctx, origine, chi), { legacy: 'stateless', responseMode: 'json' });
  return h.fetch(req);
}
