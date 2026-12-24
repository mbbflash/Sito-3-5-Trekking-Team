import { PREFISSO_FUNZIONE, eFunzione, valoriFunzioni, type ChiaveFunzione } from '../shared/funzioni';
import { corpoGrezzo, type App } from './app';
import { errore, json } from './lib/risposte';

// Interruttori delle funzioni non essenziali (change funzioni-attivabili, spec gestione-direttivo).

export async function leggiFunzioni(db: D1Database): Promise<Record<ChiaveFunzione, boolean>> {
  const { results } = await db
    .prepare('SELECT chiave, valore FROM impostazioni WHERE chiave LIKE ?')
    .bind(PREFISSO_FUNZIONE + '%')
    .all<{ chiave: string; valore: string }>();
  return valoriFunzioni(results);
}

/**
 * Una funzione è accesa? Per le rotte del Worker che devono rispettare l'interruttore. Ogni chiamata legge il database:
 * chi ne guarda più di una nella stessa richiesta usa `leggiFunzioni` una volta sola (change risposte-piu-veloci).
 */
export async function funzioneAccesa(db: D1Database, chiave: ChiaveFunzione): Promise<boolean> {
  return (await leggiFunzioni(db))[chiave];
}

/** Dopo il controllo del ruolo direttivo su /api/admin/*. */
export function rotteFunzioni(app: App): void {
  app.put('/api/admin/impostazioni/funzioni', async (c) => {
    const b = await corpoGrezzo(c);
    if (!eFunzione(b.chiave)) return errore('Funzione sconosciuta.');
    await c.env.DB.prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
      .bind(PREFISSO_FUNZIONE + b.chiave, b.acceso ? '1' : '0')
      .run();
    return json({ funzioni: await leggiFunzioni(c.env.DB) });
  });
}
