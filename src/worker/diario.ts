// Diario privato delle uscite (change area-soci-nuove-funzioni, spec area-soci "Diario delle uscite" e privacy
// "Diario privato"). Una nota per uscita, scritta e letta solo dal socio: nessuna rotta del direttivo la legge.

import { diarioZ } from '../shared/schemi';
import { oggiRoma } from '../shared/testo';
import { idDa, leggi, type App } from './app';
import { funzioneAccesa } from './funzioni';
import { errore, json } from './lib/risposte';

export function rotteDiario(app: App): void {
  app.put('/api/mie/:id{[0-9]+}/diario', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'diario'))) return errore('Il diario non è attivo.', 403);
    const { testo } = await leggi(c, diarioZ);
    const io = c.var.io;
    const iscr = await c.env.DB.prepare(
      `SELECT e.id, e.data FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.evento_id = ? AND i.utente_id = ? AND i.in_attesa = 0 AND i.disdetto IS NULL`,
    )
      .bind(idDa(c), io.id)
      .first<{ id: number; data: string }>();
    if (!iscr) return errore('Puoi scrivere nel diario solo delle uscite a cui eri iscritto.', 404);
    if (iscr.data > oggiRoma()) return errore('Il diario si scrive dal giorno dell’uscita.');
    if (!testo) {
      await c.env.DB.prepare('DELETE FROM diario WHERE utente_id = ? AND evento_id = ?').bind(io.id, iscr.id).run();
      return json({ ok: true, testo: null });
    }
    await c.env.DB.prepare(
      `INSERT INTO diario (utente_id, evento_id, testo) VALUES (?, ?, ?)
       ON CONFLICT(utente_id, evento_id) DO UPDATE SET testo = excluded.testo, aggiornato = datetime('now')`,
    )
      .bind(io.id, iscr.id, testo)
      .run();
    return json({ ok: true, testo });
  });
}
