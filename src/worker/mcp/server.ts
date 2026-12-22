import type { OAuthResourceContext } from '@cloudflare/workers-oauth-provider';
import { z } from 'zod';
import { strumentiAttivi, type Area } from './catalogo';
import { esitoConferma } from './conferme';
import { annullaModifica, entroLeChiamate, esegui, registra, schemaDi, TROPPE, type Giro } from './esecuzione';
import { nascondiContatti } from './filtro';
import { AREE, guida, ISTRUZIONI, PROMPT } from './guide';
import type { Collegato } from './oauth';

// Server MCP del connettore (change connettore-mcp-direttivo, design decisione 6): SDK ufficiale con
// createMcpHandler senza stato, un'istanza per richiesta, nessun Durable Object. Gli strumenti vengono dal catalogo e
// chiamano le rotte del pannello dentro il Worker con l'identità della persona collegata.

/** Un'istanza del server MCP per la persona collegata. */
async function creaServer(env: Env, ctx: ExecutionContext, origine: string, chi: Collegato) {
  const { McpServer } = await import('@modelcontextprotocol/server');
  const giro: Giro & { chi: Collegato } = { env, ctx, origine, chi };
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
        inputSchema: schemaDi(s),
        annotations: {
          title: s.titolo,
          readOnlyHint: s.livello === 'lettura',
          destructiveHint: s.livello === 'irreversibile',
          idempotentHint: s.livello === 'lettura',
          openWorldHint: false,
        },
      },
      (a: unknown) => esegui(giro, s, a),
    );
  }
  server.registerTool(
    'annulla_modifica',
    {
      title: 'Annulla una modifica fatta dal connettore',
      description:
        "Rimette com'era una modifica normale fatta da questo assistente negli ultimi 10 minuti. Senza numero annulla " +
        "l'ultima. Se nel frattempo qualcuno ha cambiato di nuovo lo stesso dato, non annulla e lo spiega.",
      inputSchema: z.object({ modifica: z.number().int().positive().optional().describe('numero della modifica') }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ modifica }) => {
      const voce = { nome: 'annulla_modifica', livello: 'scrittura' as const };
      if (!(await entroLeChiamate(env, chi, voce, { modifica }))) return TROPPE;
      if (chi.permesso !== 'modifiche') {
        await registra(env, chi, voce, { modifica }, 'rifiutata: sola lettura', 403);
        return { content: [{ type: 'text', text: 'Questo collegamento è in sola lettura.' }], isError: true };
      }
      const r = await annullaModifica(giro, modifica ?? null, chi.uid);
      return { content: [{ type: 'text', text: nascondiContatti(r.messaggio) }], ...(r.ok ? {} : { isError: true }) };
    },
  );
  server.registerTool(
    'esito_conferma',
    {
      title: "Esito di un'azione da confermare nel sito",
      description:
        "Dice se un'azione irreversibile preparata da te è stata confermata ed eseguita, annullata, è scaduta o è " +
        "ancora in attesa. Senza link dice l'ultima.",
      inputSchema: z.object({
        link: z.string().max(300).optional().describe('il link di conferma dato alla persona'),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ link }) => {
      const voce = { nome: 'esito_conferma', livello: 'lettura' as const };
      if (!(await entroLeChiamate(env, chi, voce, {}))) return TROPPE;
      const t = await esitoConferma(env, chi.uid, link);
      await registra(env, chi, voce, {}, 'ok', 200);
      return { content: [{ type: 'text', text: t }] };
    },
  );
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
