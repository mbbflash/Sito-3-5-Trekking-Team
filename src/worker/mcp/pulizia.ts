import { DURATA_COLLEGAMENTO } from './oauth';

// Pulizia giornaliera del connettore per assistenti AI (change connettore-mcp-direttivo): registro delle chiamate
// oltre 12 mesi, anteprime, conferme e modifiche annullabili scadute da più di un giorno, collegamenti oltre i 30
// giorni (il loro token non vale già più; grant e token in KV scadono da soli con il loro TTL).
export async function pulisciConnettore(env: Env, ora = Date.now()): Promise<Record<string, number>> {
  const giorno = 86_400_000;
  const r = await env.DB.batch([
    env.DB.prepare("DELETE FROM registro_connettore WHERE creato < datetime('now', '-12 months')"),
    env.DB.prepare('DELETE FROM conferme_connettore WHERE scade < ?').bind(ora - giorno),
    env.DB.prepare('DELETE FROM modifiche_connettore WHERE scade < ?').bind(ora - giorno),
    env.DB.prepare('DELETE FROM collegamenti_connettore WHERE creato < ?').bind(ora - DURATA_COLLEGAMENTO * 1000),
  ]);
  const [registro, conferme, modifiche, collegamenti] = r.map((x) => x.meta.changes ?? 0);
  return {
    registro: registro ?? 0,
    conferme: conferme ?? 0,
    modifiche: modifiche ?? 0,
    collegamenti: collegamenti ?? 0,
  };
}
