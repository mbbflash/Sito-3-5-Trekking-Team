import { iscrizioneZ, profiloZ, propostaZ } from '../../shared/schemi';
import { oggiRoma } from '../../shared/testo';
import type { RigaEvento } from '../../shared/tipi';
import { idDa, leggi, type App } from '../app';
import { errore, json } from '../lib/risposte';
import { configSoci } from '../soci-foglio';

// Spec area-soci e iscrizioni-uscite (soci collegati).

export function rotteSoci(app: App): void {
  app.post('/api/profilo', async (c) => {
    const b = await leggi(c, profiloZ);
    const io = c.var.io;
    // con il foglio soci collegato comanda il foglio: il cambio diventa una proposta per il direttivo
    if (configSoci(c.env)) {
      if ((io.telefono ?? '') === b.telefono) return json({ ok: true });
      await c.env.DB.batch([
        c.env.DB.prepare(
          "DELETE FROM modifiche_foglio WHERE utente_id = ? AND campo = 'telefono' AND stato = 'in_attesa'",
        ).bind(io.id),
        c.env.DB.prepare(
          "INSERT INTO modifiche_foglio (utente_id, campo, valore, precedente) VALUES (?, 'telefono', ?, ?)",
        ).bind(io.id, b.telefono || null, io.telefono ?? null),
      ]);
      return json({ ok: true, in_attesa: true });
    }
    await c.env.DB.prepare('UPDATE utenti SET telefono = ? WHERE id = ?').bind(b.telefono, io.id).run();
    return json({ ok: true });
  });

  app.post('/api/eventi/:id{[0-9]+}/iscrivi', async (c) => {
    const io = c.var.io;
    const ev = await c.env.DB.prepare('SELECT * FROM eventi WHERE id = ?').bind(idDa(c)).first<RigaEvento>();
    if (!ev) return errore('Uscita non trovata.', 404);
    if (ev.data < oggiRoma()) return errore('Uscita già passata.');
    if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
    const b = await leggi(c, iscrizioneZ);
    const gia = await c.env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND utente_id = ?')
      .bind(ev.id, io.id)
      .first();
    if (!gia) {
      const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?')
        .bind(ev.id)
        .first<{ n: number }>();
      if (ev.posti && (n?.n ?? 0) >= ev.posti) return errore('Posti esauriti.');
    }
    const auto = b.auto ? 1 : 0;
    const posti = auto ? Math.max(0, Math.min(8, b.posti_auto ?? 0)) : 0;
    await c.env.DB.prepare(
      `INSERT INTO iscrizioni (evento_id, utente_id, auto, posti_auto, note) VALUES (?,?,?,?,?)
       ON CONFLICT(evento_id, utente_id) DO UPDATE SET auto = excluded.auto, posti_auto = excluded.posti_auto, note = excluded.note`,
    )
      .bind(ev.id, io.id, auto, posti, b.note)
      .run();
    return json({ ok: true });
  });

  app.delete('/api/eventi/:id{[0-9]+}/iscrivi', async (c) => {
    await c.env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ? AND utente_id = ?')
      .bind(idDa(c), c.var.io.id)
      .run();
    return json({ ok: true });
  });

  app.get('/api/mie', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.data, e.ora, e.ritrovo, i.auto, i.posti_auto, i.note
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id
       WHERE i.utente_id = ? ORDER BY e.data DESC`,
    )
      .bind(c.var.io.id)
      .all();
    return json(results);
  });

  app.post('/api/proposte', async (c) => {
    const b = await leggi(c, propostaZ);
    if (!b.titolo || !b.descrizione) return errore('Servono un titolo e una descrizione.');
    await c.env.DB.prepare('INSERT INTO proposte (utente_id, titolo, periodo, descrizione) VALUES (?,?,?,?)')
      .bind(c.var.io.id, b.titolo, b.periodo, b.descrizione)
      .run();
    return json({ ok: true });
  });

  app.get('/api/documenti', async (c) => {
    const { results } = await c.env.DB.prepare('SELECT * FROM documenti ORDER BY categoria, creato DESC').all();
    return json(results);
  });

  app.get('/api/avvisi', async (c) => {
    const { results } = await c.env.DB.prepare('SELECT * FROM avvisi ORDER BY creato DESC LIMIT 30').all();
    return json(results);
  });

  // scollegamento di Google dal Profilo, solo se resta la password (change accesso-google)
  app.delete('/api/collegamenti/google', async (c) => {
    const u = await c.env.DB.prepare('SELECT ha_password FROM utenti WHERE id = ?')
      .bind(c.var.io.id)
      .first<{ ha_password: number }>();
    if (!u?.ha_password)
      return errore('Google è il tuo unico metodo di accesso: imposta prima una password, poi potrai scollegarlo.');
    await c.env.DB.prepare("DELETE FROM accessi_esterni WHERE utente_id = ? AND provider = 'google'")
      .bind(c.var.io.id)
      .run();
    return json({ ok: true });
  });

  // oltre questo punto solo le API del direttivo
  app.use('/api/*', async (c, next) => {
    if (!c.req.path.startsWith('/api/admin/')) return errore('Non trovato', 404);
    if (c.var.io.ruolo !== 'direttivo') return errore('Riservato al direttivo.', 403);
    await next();
  });
}
