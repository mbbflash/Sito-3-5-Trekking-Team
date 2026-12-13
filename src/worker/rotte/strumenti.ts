// Strumenti del direttivo sui soci (change strumenti-direttivo, gruppo 2): scheda del socio, tessera cartacea,
// nota interna, solleciti di rinnovo e curriculum. Tutte sotto /api/admin/, quindi solo per il direttivo.
// Ogni modifica scrive una voce nel registro nella stessa batch; il testo delle note non va mai nel registro.

import { schedaSocioZ, sollecitoGruppoZ, sollecitoZ } from '../../shared/schemi';
import { idDa, leggi, type App } from '../app';
import { errore, json } from '../lib/risposte';
import { voceRegistro } from '../registro';

const ID = ':id{[0-9]+}';

interface SchedaDb {
  tessera_preparata: number;
  tessera_consegnata: number;
  nota: string | null;
}

export function rotteStrumenti(app: App): void {
  app.post(`/api/admin/soci/${ID}/scheda`, async (c) => {
    const id = idDa(c);
    const u = await c.env.DB.prepare(
      `SELECT u.id, u.nome, u.cognome, u.ritrovo_abituale, u.passaggio_abituale,
              s.tessera_preparata, s.tessera_consegnata, s.nota
       FROM utenti u LEFT JOIN schede_soci s ON s.utente_id = u.id WHERE u.id = ?`,
    )
      .bind(id)
      .first<
        { nome: string; cognome: string; ritrovo_abituale: string | null; passaggio_abituale: number | null } & {
          [K in keyof SchedaDb]: SchedaDb[K] | null;
        }
      >();
    if (!u) return errore('Socio non trovato.', 404);
    const b = await leggi(c, schedaSocioZ);
    if (b.passaggio_abituale === id) return errore('Un socio non può viaggiare con se stesso.');
    if (b.passaggio_abituale) {
      const autista = await c.env.DB.prepare('SELECT id FROM utenti WHERE id = ?').bind(b.passaggio_abituale).first();
      if (!autista) return errore('Socio del passaggio non trovato.', 404);
    }
    let preparata = b.tessera_preparata ?? u.tessera_preparata ?? 0;
    let consegnata = b.tessera_consegnata ?? u.tessera_consegnata ?? 0;
    // consegnata implica preparata; togliere preparata toglie anche consegnata
    if (b.tessera_consegnata === 1) preparata = 1;
    if (b.tessera_preparata === 0) consegnata = 0;
    const nota = b.nota === undefined ? u.nota : b.nota || null;
    const ritrovo = b.ritrovo_abituale === undefined ? u.ritrovo_abituale : b.ritrovo_abituale || null;
    const passaggio = b.passaggio_abituale === undefined ? u.passaggio_abituale : b.passaggio_abituale;
    const io = c.var.io.id;
    const chi = `${u.nome} ${u.cognome}`;
    const voci = [];
    if (preparata !== (u.tessera_preparata ?? 0) || consegnata !== (u.tessera_consegnata ?? 0))
      voci.push(
        voceRegistro(
          c.env.DB,
          io,
          'tessera',
          chi,
          consegnata ? 'tessera consegnata' : preparata ? 'tessera preparata' : 'tessera da preparare',
        ),
      );
    if (nota !== (u.nota ?? null)) voci.push(voceRegistro(c.env.DB, io, 'nota', chi, 'nota modificata'));
    if (ritrovo !== u.ritrovo_abituale || passaggio !== u.passaggio_abituale)
      voci.push(voceRegistro(c.env.DB, io, 'abituali', chi, 'ritrovo o passaggio abituale'));
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO schede_soci (utente_id, tessera_preparata, tessera_consegnata, nota, aggiornato_da)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(utente_id) DO UPDATE SET tessera_preparata = excluded.tessera_preparata,
           tessera_consegnata = excluded.tessera_consegnata, nota = excluded.nota,
           aggiornato = datetime('now'), aggiornato_da = excluded.aggiornato_da`,
      ).bind(id, preparata, consegnata, nota, io),
      c.env.DB.prepare('UPDATE utenti SET ritrovo_abituale = ?, passaggio_abituale = ? WHERE id = ?').bind(
        ritrovo,
        passaggio,
        id,
      ),
      ...voci,
    ]);
    return json({
      ok: true,
      tessera_preparata: preparata,
      tessera_consegnata: consegnata,
      nota,
      ritrovo_abituale: ritrovo,
      passaggio_abituale: passaggio,
    });
  });

  app.post(`/api/admin/soci/${ID}/solleciti`, async (c) => {
    const id = idDa(c);
    const { canale } = await leggi(c, sollecitoZ);
    if (!canale) return errore('Canale non valido.');
    const u = await c.env.DB.prepare('SELECT nome, cognome FROM utenti WHERE id = ?')
      .bind(id)
      .first<{ nome: string; cognome: string }>();
    if (!u) return errore('Socio non trovato.', 404);
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO solleciti (utente_id, canale, autore_id) VALUES (?, ?, ?)').bind(
        id,
        canale,
        c.var.io.id,
      ),
      voceRegistro(c.env.DB, c.var.io.id, 'sollecito', `${u.nome} ${u.cognome}`, canale),
    ]);
    return json({ ok: true });
  });

  app.post('/api/admin/solleciti/gruppo', async (c) => {
    const { ids } = await leggi(c, sollecitoGruppoZ);
    if (!ids.length) return errore('Nessun socio da sollecitare.');
    const { results } = await c.env.DB.prepare(`SELECT id FROM utenti WHERE id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids)
      .all<{ id: number }>();
    if (!results.length) return errore('Nessun socio da sollecitare.');
    await c.env.DB.batch([
      ...results.map((r) =>
        c.env.DB.prepare("INSERT INTO solleciti (utente_id, canale, autore_id) VALUES (?, 'email_gruppo', ?)").bind(
          r.id,
          c.var.io.id,
        ),
      ),
      voceRegistro(c.env.DB, c.var.io.id, 'sollecito', `${results.length} soci`, 'email di gruppo'),
    ]);
    return json({ ok: true, registrati: results.length });
  });

  // uscite fatte sul sito: passate, non rimandate né annullate, senza coda né disdetta e, dove il direttivo ha
  // confermato qualcuno, solo con la conferma (spec gestione-direttivo, "Uscite fatte di ogni iscritto")
  app.get(`/api/admin/soci/${ID}/curriculum`, async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.data, e.km, e.dislivello
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id
       WHERE i.utente_id = ? AND e.data < date('now') AND e.stato = '' AND i.in_attesa = 0 AND i.disdetto IS NULL
         AND (i.confermato = 1 OR NOT EXISTS (
           SELECT 1 FROM iscrizioni k WHERE k.evento_id = e.id AND k.confermato = 1))
       ORDER BY e.data DESC`,
    )
      .bind(idDa(c))
      .all();
    return json({ uscite: results });
  });
}
