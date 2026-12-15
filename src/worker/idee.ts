// Idee dei soci da votare (change area-soci-nuove-funzioni, spec idee-soci e gestione-direttivo "Proposte mostrate ai
// soci"). Le idee sono le proposte di "Proponi" con uno stato deciso dal direttivo. Agli altri soci non arriva mai il
// nome di chi ha proposto, e a nessuno, direttivo compreso, arriva chi ha votato: solo i totali.

import { statoPropostaZ, votoIdeaZ } from '../shared/schemi';
import { idDa, leggi, type App } from './app';
import { funzioneAccesa } from './funzioni';
import { errore, json } from './lib/risposte';
import { voceRegistro } from './registro';

export type StatoProposta = 'nuova' | 'pubblicata' | 'chiusa' | 'realizzata';

const VOTI = '(SELECT COUNT(*) FROM voti_idee v WHERE v.proposta_id = p.id)';

/** Cosa scrive il registro del direttivo per ogni stato. */
const NOME_STATO: Record<StatoProposta, string> = {
  nuova: 'tolta dai soci',
  pubblicata: 'mostrata ai soci',
  chiusa: 'chiusa',
  realizzata: 'diventata un evento',
};

/** Rotte del socio collegato, prima della chiusura delle API dei soci. */
export function rotteIdeeSoci(app: App): void {
  app.get('/api/idee', async (c) => {
    const io = c.var.io;
    const acceso = await funzioneAccesa(c.env.DB, 'idee_soci');
    const [idee, mie] = await Promise.all([
      acceso
        ? c.env.DB.prepare(
            // colonne scelte una per una: mai utente_id né il nome di chi ha proposto
            `SELECT p.id, p.titolo, p.periodo, p.descrizione, p.stato, p.creato, p.deciso, ${VOTI} AS voti,
                    EXISTS (SELECT 1 FROM voti_idee v WHERE v.proposta_id = p.id AND v.utente_id = ?1) AS votata,
                    CASE WHEN p.utente_id = ?1 THEN 1 ELSE 0 END AS mia
             FROM proposte p
             WHERE p.stato = 'pubblicata' OR (p.stato = 'realizzata' AND p.deciso >= datetime('now', '-12 months'))
             ORDER BY CASE p.stato WHEN 'pubblicata' THEN 0 ELSE 1 END, voti DESC, p.creato DESC LIMIT 100`,
          )
            .bind(io.id)
            .all()
            .then((r) => r.results)
        : Promise.resolve([]),
      c.env.DB.prepare(
        `SELECT p.id, p.titolo, p.stato, p.creato, p.deciso, ${VOTI} AS voti FROM proposte p
         WHERE p.utente_id = ? ORDER BY p.creato DESC LIMIT 50`,
      )
        .bind(io.id)
        .all()
        .then((r) => r.results),
    ]);
    return json({ acceso, idee, mie });
  });

  app.post('/api/idee/:id{[0-9]+}/voto', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'idee_soci'))) return errore('Le idee dei soci non sono attive.', 403);
    const { voto } = await leggi(c, votoIdeaZ);
    const io = c.var.io;
    const p = await c.env.DB.prepare('SELECT id, utente_id, stato FROM proposte WHERE id = ?')
      .bind(idDa(c))
      .first<{ id: number; utente_id: number; stato: string }>();
    if (!p || p.stato !== 'pubblicata') return errore('Questa idea non si può votare.', 404);
    if (p.utente_id === io.id) return errore('Non puoi votare una tua idea.');
    await c.env.DB.prepare(
      voto
        ? 'INSERT OR IGNORE INTO voti_idee (proposta_id, utente_id) VALUES (?, ?)'
        : 'DELETE FROM voti_idee WHERE proposta_id = ? AND utente_id = ?',
    )
      .bind(p.id, io.id)
      .run();
    const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM voti_idee WHERE proposta_id = ?')
      .bind(p.id)
      .first<{ n: number }>();
    return json({ ok: true, votata: voto, voti: n?.n ?? 0 });
  });
}

/** Rotte del direttivo, dopo il controllo del ruolo. */
export function rotteIdeeDirettivo(app: App): void {
  app.post('/api/admin/proposte/:id{[0-9]+}/stato', async (c) => {
    const { stato } = await leggi(c, statoPropostaZ);
    if (!stato) return errore('Stato non valido.');
    const p = await c.env.DB.prepare('SELECT id, titolo FROM proposte WHERE id = ?')
      .bind(idDa(c))
      .first<{ id: number; titolo: string }>();
    if (!p) return errore('Proposta non trovata.', 404);
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE proposte SET stato = ?, deciso = datetime('now') WHERE id = ?").bind(stato, p.id),
      voceRegistro(c.env.DB, c.var.io.id, 'proposta', p.titolo, NOME_STATO[stato]),
    ]);
    return json({ ok: true, stato });
  });
}
