// Strumenti del direttivo sui soci (change strumenti-direttivo, gruppo 2): scheda del socio, tessera cartacea,
// nota interna, solleciti di rinnovo e curriculum. Tutte sotto /api/admin/, quindi solo per il direttivo.
// Ogni modifica scrive una voce nel registro nella stessa batch; il testo delle note non va mai nel registro.

import {
  iscrittoDirettivoZ,
  schedaSocioZ,
  sollecitoGruppoZ,
  sollecitoZ,
  statoUscitaZ,
  storicoPresenzeZ,
} from '../../shared/schemi';
import { oggiRoma } from '../../shared/testo';
import { avvisiUscita, type IscrittoAvvisi } from '../../shared/uscite';
import { idDa, leggi, type App } from '../app';
import { accodaUscita } from '../avvisi';
import { promuoviDaCoda, riprendiCoda } from '../lista-attesa';
import { errore, json, testoErrore } from '../lib/risposte';
import { voceRegistro } from '../registro';
import { anteprimaVecchiaApp, copiaConfigurata, copiaSuiFogli, importaVecchiaApp, leggiEsito } from '../copia-fogli';
import { anteprimaStorico, daFoglioCollegato, importaStorico } from '../storico-presenze';
import { utenteInterno } from '../lib/interne';
import { allineaUscita, configFogliUscite } from '../fogli-uscite';
import { uscitaFatta } from '../uscite-fatte';
import { datiProfilo } from '../profilo';
import { NOME_TIPO, type TipoRichiesta } from '../../shared/richieste-dati';

const ID = ':id{[0-9]+}';
/** Voci del registro per pagina. */
const PER_PAGINA = 100;

/** "Pania" del 12/01 nel registro. */
const nomeUscita = (e: { titolo: string; data: string }) => `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`;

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
    // json_each invece di un "?" per id: D1 accetta al massimo 100 parametri per query (change coda-email-ordinata)
    const { results } = await c.env.DB.prepare('SELECT id FROM utenti WHERE id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(ids))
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

  app.get(`/api/admin/soci/${ID}/curriculum`, async (c) => {
    const u = await c.env.DB.prepare('SELECT nome, cognome FROM utenti WHERE id = ?')
      .bind(idDa(c))
      .first<{ nome: string; cognome: string }>();
    // contatto di emergenza per la scheda del socio (change area-socio-arricchita)
    const p = await datiProfilo(c.env.DB, idDa(c));
    if (!u) return errore('Socio non trovato.', 404);
    // presenze dal database, storico importato compreso: ore, km e dislivello dagli eventi (change wrapped-dal-sito)
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.data, e.km, e.dislivello, e.ore
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id
       WHERE i.utente_id = ? AND ${uscitaFatta()}
       ORDER BY e.data DESC`,
    )
      .bind(idDa(c))
      .all<{ km: number | null; dislivello: number | null; ore: number | null }>();
    const totali = {
      ore: results.reduce((t, x) => t + (x.ore ?? 0), 0),
      km: results.reduce((t, x) => t + (x.km ?? 0), 0),
      disl: results.reduce((t, x) => t + (x.dislivello ?? 0), 0),
    };
    const emergenza = p.emergenza_telefono ? { nome: p.emergenza_nome, telefono: p.emergenza_telefono } : null;
    return json({ uscite: results, totali, emergenza });
  });

  // ----- uscite e partecipanti (gruppo 3) -----

  app.post(`/api/admin/eventi/${ID}/stato`, async (c) => {
    const id = idDa(c);
    const { stato } = await leggi(c, statoUscitaZ);
    if (stato === null) return errore('Stato non valido.');
    const e = await c.env.DB.prepare('SELECT titolo, data, stato FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ titolo: string; data: string; stato: string }>();
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.stato === stato) return json({ ok: true, stato });
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE eventi SET stato = ? WHERE id = ?').bind(stato, id),
      voceRegistro(c.env.DB, c.var.io.id, 'stato_uscita', nomeUscita(e), stato || 'di nuovo in programma'),
    ]);
    // iscritti e lista d'attesa ricevono un'email (change avvisi-email-iscritti)
    const avvisati = await accodaUscita(c.env.DB, id, stato || 'in_programma');
    // la coda, ferma con l'uscita rimandata o annullata, riparte (change iscrizioni-e-presenze-ferme)
    if (stato === '') await riprendiCoda(c.env.DB, id);
    return json({ ok: true, stato, avvisati });
  });

  app.post(`/api/admin/iscrizioni/${ID}/direttivo`, async (c) => {
    const id = idDa(c);
    const i = await c.env.DB.prepare(
      `SELECT i.evento_id, i.in_attesa, i.assente, i.nota_direttivo, i.disdetto, i.partenza, i.passaggio_id,
              COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome, e.titolo, e.data
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.id = ?`,
    )
      .bind(id)
      .first<{
        evento_id: number;
        in_attesa: number;
        assente: number;
        nota_direttivo: string | null;
        disdetto: string | null;
        partenza: number;
        passaggio_id: number | null;
        nome: string;
        titolo: string;
        data: string;
      }>();
    if (!i) return errore('Iscrizione non trovata.', 404);
    const b = await leggi(c, iscrittoDirettivoZ);
    if (b.passaggio_id) {
      if (b.passaggio_id === id) return errore('Un iscritto non può viaggiare con se stesso.');
      const a = await c.env.DB.prepare(
        'SELECT id FROM iscrizioni WHERE id = ? AND evento_id = ? AND auto = 1 AND in_attesa = 0 AND disdetto IS NULL',
      )
        .bind(b.passaggio_id, i.evento_id)
        .first();
      if (!a) return errore("L'autista scelto non è tra gli iscritti con l'auto.");
    }
    // le presenze si segnano solo dal giorno dell'uscita (change registro-presenze)
    if (b.presente !== undefined && i.data > oggiRoma())
      return errore("Le presenze si segnano dal giorno dell'uscita.");
    const assente = b.presente === undefined ? i.assente : b.presente ? 0 : 1;
    const nota = b.nota_direttivo === undefined ? i.nota_direttivo : b.nota_direttivo || null;
    const disdetto = b.disdetto === undefined ? i.disdetto : b.disdetto ? (i.disdetto ?? 'adesso') : null;
    const partenza = b.partenza ?? i.partenza;
    const passaggio = b.passaggio_id === undefined ? i.passaggio_id : b.passaggio_id;
    const io = c.var.io.id;
    const chi = `${i.nome}, ${nomeUscita(i)}`;
    const voci = [];
    if (assente !== i.assente) voci.push(voceRegistro(c.env.DB, io, 'presenza', chi, assente ? 'assente' : 'presente'));
    if (nota !== i.nota_direttivo) voci.push(voceRegistro(c.env.DB, io, 'nota_iscritto', chi, 'nota modificata'));
    if (!!disdetto !== !!i.disdetto)
      voci.push(voceRegistro(c.env.DB, io, 'disdetto', chi, disdetto ? 'disdetto' : 'disdetta annullata'));
    if (partenza !== i.partenza || passaggio !== i.passaggio_id)
      voci.push(voceRegistro(c.env.DB, io, 'auto', chi, partenza ? 'direttamente alla partenza' : 'auto cambiata'));
    await c.env.DB.batch([
      c.env.DB.prepare(
        `UPDATE iscrizioni SET assente = ?, nota_direttivo = ?,
           disdetto = CASE WHEN ? = 'adesso' THEN datetime('now') ELSE ? END, partenza = ?, passaggio_id = ?
         WHERE id = ?`,
      ).bind(assente, nota, disdetto, disdetto, partenza, passaggio, id),
      // chi viaggiava con un autista che ora disdice o va alla partenza torna libero
      ...(disdetto || partenza
        ? [c.env.DB.prepare('UPDATE iscrizioni SET passaggio_id = NULL WHERE passaggio_id = ?').bind(id)]
        : []),
      ...voci,
    ]);
    // un posto lasciato da chi disdice passa al primo della lista d'attesa, come quando si toglie l'iscrizione
    if (disdetto && !i.disdetto && !i.in_attesa) await promuoviDaCoda(c.env.DB, i.evento_id);
    return json({ ok: true });
  });

  app.get(`/api/admin/eventi/${ID}/avvisi`, async (c) => {
    const id = idDa(c);
    const e = await c.env.DB.prepare('SELECT data FROM eventi WHERE id = ?').bind(id).first<{ data: string }>();
    if (!e) return errore('Uscita non trovata.', 404);
    const { results } = await c.env.DB.prepare(
      `SELECT i.id, COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome, i.utente_id,
              COALESCE(u.email, i.email_ospite) AS email, u.socio, u.scadenza, u.quota_anno,
              s.tessera_consegnata,
              CASE WHEN i.utente_id IS NULL AND COALESCE(i.email_ospite, '') <> '' THEN
                (SELECT MAX(x.attivo) FROM utenti x
                 WHERE x.email = lower(i.email_ospite)
                    OR x.id IN (SELECT utente_id FROM email_utenti WHERE email = lower(i.email_ospite)))
              END AS email_di_socio
       FROM iscrizioni i
       LEFT JOIN utenti u ON u.id = i.utente_id
       LEFT JOIN schede_soci s ON s.utente_id = i.utente_id
       WHERE i.evento_id = ? AND i.in_attesa = 0 AND i.disdetto IS NULL
       ORDER BY i.creato, i.id`,
    )
      .bind(id)
      .all<IscrittoAvvisi>();
    return json(avvisiUscita(results, e.data, oggiRoma()));
  });

  // ----- registro e notifiche (gruppo 5) -----

  app.get('/api/admin/registro', async (c) => {
    const pagina = Math.max(1, Math.min(1000, parseInt(c.req.query('pagina') ?? '1', 10) || 1));
    const { results } = await c.env.DB.prepare(
      `SELECT r.id, r.creato, r.azione, r.oggetto, r.dettaglio, TRIM(u.nome || ' ' || u.cognome) AS autore
       FROM registro_direttivo r LEFT JOIN utenti u ON u.id = r.autore_id
       ORDER BY r.creato DESC, r.id DESC LIMIT ? OFFSET ?`,
    )
      .bind(PER_PAGINA + 1, (pagina - 1) * PER_PAGINA)
      .all();
    return json({ voci: results.slice(0, PER_PAGINA), altre: results.length > PER_PAGINA, pagina });
  });

  // novità dall'ultimo controllo della campanella: al massimo 7 giorni indietro, solo nomi e conteggi
  app.get('/api/admin/novita', async (c) => {
    const adesso = await c.env.DB.prepare("SELECT datetime('now') AS t").first<{ t: string }>();
    const dal = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(c.req.query('dal') ?? '')
      ? (c.req.query('dal') ?? '').replace('T', ' ')
      : (adesso?.t ?? '');
    const [isc, ric, pro] = await c.env.DB.batch([
      c.env.DB.prepare(
        `SELECT e.titolo, COALESCE(u.nome || ' ' || substr(u.cognome, 1, 1) || '.', i.nome_ospite) AS nome, i.in_attesa,
                (SELECT COUNT(*) FROM iscrizioni k WHERE k.evento_id = e.id AND k.in_attesa = 0 AND k.disdetto IS NULL) AS totale
         FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id LEFT JOIN utenti u ON u.id = i.utente_id
         WHERE i.creato > ? AND i.creato > datetime('now', '-7 days') ORDER BY i.creato LIMIT 50`,
      ).bind(dal),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS n FROM richieste WHERE stato = 'nuova' AND creato > ? AND creato > datetime('now', '-7 days')",
      ).bind(dal),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS n FROM proposte WHERE creato > ? AND creato > datetime('now', '-7 days')",
      ).bind(dal),
    ]);
    // a parte: prima della migrazione (anteprima di una PR) la tabella non c'è e le altre novità devono arrivare
    const dati = await c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM richieste_dati WHERE creato > ? AND creato > datetime('now', '-7 days')",
    )
      .bind(dal)
      .first<{ n: number }>()
      .catch(() => null);
    // rinnovi della tessera arrivati (change rinnovo-con-ricevuta), a parte per lo stesso motivo
    const rinnovi = await c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM rinnovi WHERE stato = 'da_controllare' AND creato > ? AND creato > datetime('now', '-7 days')",
    )
      .bind(dal)
      .first<{ n: number }>()
      .catch(() => null);
    return json({
      adesso: adesso?.t,
      iscrizioni: isc?.results ?? [],
      richieste: (ric?.results[0] as { n: number } | undefined)?.n ?? 0,
      proposte: (pro?.results[0] as { n: number } | undefined)?.n ?? 0,
      dati: dati?.n ?? 0,
      rinnovi: rinnovi?.n ?? 0,
    });
  });

  // ----- richieste sui dati personali (change area-socio-arricchita, spec gestione-direttivo) -----

  // da gestire, più quelle gestite negli ultimi 30 giorni per ricordare chi le ha chiuse
  app.get('/api/admin/richieste-dati', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT r.id, r.tipo, r.testo, r.stato, r.creato, r.gestita, TRIM(u.nome || ' ' || u.cognome) AS socio,
              TRIM(g.nome || ' ' || g.cognome) AS gestita_da
       FROM richieste_dati r JOIN utenti u ON u.id = r.utente_id LEFT JOIN utenti g ON g.id = r.gestita_da
       WHERE r.stato = 'aperta' OR r.gestita > datetime('now', '-30 days')
       ORDER BY r.stato = 'gestita', r.creato`,
    ).all();
    return json(results);
  });

  // la richiesta e la voce del registro (nome del socio e tipo, mai il testo) nella stessa batch
  app.post('/api/admin/richieste-dati/:id{[0-9]+}/gestita', async (c) => {
    const db = c.env.DB;
    const r = await db
      .prepare(
        `SELECT r.tipo, TRIM(u.nome || ' ' || u.cognome) AS socio
         FROM richieste_dati r JOIN utenti u ON u.id = r.utente_id WHERE r.id = ? AND r.stato = 'aperta'`,
      )
      .bind(idDa(c))
      .first<{ tipo: TipoRichiesta; socio: string }>();
    if (!r) return errore('Richiesta non trovata o già gestita.', 404);
    await db.batch([
      db
        .prepare(
          "UPDATE richieste_dati SET stato = 'gestita', gestita = datetime('now'), gestita_da = ? WHERE id = ? AND stato = 'aperta'",
        )
        .bind(c.var.io.id, idDa(c)),
      voceRegistro(db, c.var.io.id, 'richiesta_dati', r.socio, NOME_TIPO[r.tipo]),
    ]);
    return json({ ok: true });
  });

  // ----- copia sui Fogli della vecchia app e importazione (gruppo 6) -----

  app.get('/api/admin/copia-fogli', async (c) =>
    json({ configurato: copiaConfigurata(c.env), ...(await leggiEsito(c.env.DB)) }),
  );

  app.post('/api/admin/copia-fogli', async (c) => {
    if (!copiaConfigurata(c.env)) return errore('Manca il secret FOGLIO_DIRETTIVO_ID.', 400);
    return json({ configurato: true, ...(await copiaSuiFogli(c.env, { subito: true })) });
  });

  // crea o riprova il foglio degli iscritti di un'uscita, anche fuori dalla finestra dei 7 giorni
  // (change fogli-iscritti-uscite): risponde con l'id del foglio, null se un altro aggiornamento è ancora in corso
  app.post(`/api/admin/eventi/${ID}/foglio`, async (c) => {
    if (!configFogliUscite(c.env)) return errore('Manca il secret FOGLI_USCITE_CARTELLA.', 400);
    const id = idDa(c);
    const ev = await c.env.DB.prepare('SELECT bozza FROM eventi WHERE id = ?').bind(id).first<{ bozza: number }>();
    if (!ev) return errore('Uscita non trovata.', 404);
    if (ev.bozza)
      return errore("Pubblica prima l'uscita: il foglio iscritti si crea solo per le uscite pubblicate.", 400);
    const esito = await allineaUscita(c.env, id);
    if (!esito.ok) return errore(`Foglio non aggiornato: ${esito.errore ?? 'errore'}`, 502);
    const f = await c.env.DB.prepare('SELECT file_id FROM fogli_uscite WHERE evento_id = ?')
      .bind(id)
      .first<{ file_id: string | null }>();
    return json({ ok: true, foglio_id: f?.file_id ?? null });
  });

  // storico delle presenze da un foglio Google del direttivo (change storico-presenze)
  // dal connettore per assistenti AI solo i fogli già collegati al sito (change connettore-limiti-e-contatti)
  const NON_COLLEGATO =
    'Dall’assistente si leggono solo i fogli già collegati al sito: per un altro foglio usa il pannello.';
  const soloCollegati = (req: Request, env: Env, link: string) =>
    utenteInterno(req) !== undefined && !daFoglioCollegato(env, link);
  app.post('/api/admin/storico-presenze/anteprima', async (c) => {
    const b = await leggi(c, storicoPresenzeZ);
    if (!b.link) return errore('Incolla il link del foglio.');
    if (soloCollegati(c.req.raw, c.env, b.link)) return errore(NON_COLLEGATO, 403);
    try {
      return json(await anteprimaStorico(c.env, b.link));
    } catch (e) {
      return errore(`Foglio non leggibile: ${testoErrore(e, 'riprova tra poco')}`, 502);
    }
  });

  app.post('/api/admin/storico-presenze/importa', async (c) => {
    const b = await leggi(c, storicoPresenzeZ);
    if (!b.link) return errore('Incolla il link del foglio.');
    if (soloCollegati(c.req.raw, c.env, b.link)) return errore(NON_COLLEGATO, 403);
    try {
      return json(await importaStorico(c.env, b.link, b.scelte, c.var.io.id));
    } catch (e) {
      return errore(`Foglio non leggibile: ${testoErrore(e, 'riprova tra poco')}`, 502);
    }
  });

  app.post('/api/admin/vecchia-app/anteprima', async (c) => {
    if (!copiaConfigurata(c.env)) return errore('Manca il secret FOGLIO_DIRETTIVO_ID.', 400);
    try {
      return json({ righe: await anteprimaVecchiaApp(c.env) });
    } catch (e) {
      return errore(`Foglio della vecchia app non leggibile: ${testoErrore(e, 'riprova tra poco')}`, 502);
    }
  });

  app.post('/api/admin/vecchia-app/importa', async (c) => {
    if (!copiaConfigurata(c.env)) return errore('Manca il secret FOGLIO_DIRETTIVO_ID.', 400);
    try {
      return json(await importaVecchiaApp(c.env, c.var.io.id));
    } catch (e) {
      return errore(`Foglio della vecchia app non leggibile: ${testoErrore(e, 'riprova tra poco')}`, 502);
    }
  });
}
