import {
  CHIAVE_STAGIONI,
  calendario,
  controllaCalendario,
  leggiCalendario,
  ricorrenzaDelGiorno,
  type CalendarioSalvato,
  type Decorazione,
} from '../shared/stagioni';
import { oggiRoma } from '../shared/testo';
import { corpoGrezzo, type App } from './app';
import { errore, json } from './lib/risposte';

// Calendario delle decorazioni di stagione (change tema-stagionale, spec sito-pubblico e gestione-direttivo).

export async function calendarioSalvato(db: D1Database): Promise<CalendarioSalvato> {
  const r = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(CHIAVE_STAGIONI)
    .first<{ valore: string }>();
  return leggiCalendario(r?.valore);
}

/** Decorazione di oggi (ora di Roma), con l'interruttore già controllato da chi chiama. */
export async function decorazioneDiOggi(db: D1Database, giorno = oggiRoma()): Promise<Decorazione | null> {
  return ricorrenzaDelGiorno(giorno, calendario(await calendarioSalvato(db)))?.decorazione ?? null;
}

/** Dopo il controllo del ruolo direttivo su /api/admin/*. */
export function rotteStagioni(app: App): void {
  app.get('/api/admin/impostazioni/stagioni', async (c) => {
    const oggi = oggiRoma();
    const cal = calendario(await calendarioSalvato(c.env.DB));
    return json({ calendario: cal, oggi, attiva: ricorrenzaDelGiorno(oggi, cal)?.chiave ?? null });
  });

  app.put('/api/admin/impostazioni/stagioni', async (c) => {
    const r = controllaCalendario((await corpoGrezzo(c)).calendario);
    if ('errore' in r) return errore(r.errore);
    await c.env.DB.prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
      .bind(CHIAVE_STAGIONI, JSON.stringify(r.calendario))
      .run();
    const oggi = oggiRoma();
    const cal = calendario(r.calendario);
    return json({ calendario: cal, oggi, attiva: ricorrenzaDelGiorno(oggi, cal)?.chiave ?? null });
  });
}
