import {
  avatarZ,
  compagniZ,
  gradimentoZ,
  emergenzaZ,
  emailSocioZ,
  iscrizioneZ,
  preferenzeZ,
  profiloZ,
  propostaZ,
  richiestaDatiZ,
} from '../../shared/schemi';
import { oggiRoma } from '../../shared/testo';
import type { RigaEvento } from '../../shared/tipi';
import { idDa, leggi, type App } from '../app';
import { chiudiAccessi } from '../lib/accessi';
import { batchSe } from '../lib/batch';
import { errore, json } from '../lib/risposte';
import { improntaSessione } from '../lib/sessione';
import { configSoci } from '../soci-foglio';
import { PIENO_SQL, POSIZIONE_SQL, lunghezzaCoda, promuoviDaCoda, scadiConferme } from '../lista-attesa';
import { accodaConfermaIscrizione, confermaPerSocio } from '../avvisi';
import { accodaConferma } from '../conferme';
import { emailConfigurata } from '../lib/email';
import { PRESENZE_CHIUSE, iscrizioneFerma, uscitaFatta } from '../uscite-fatte';
import { compagniDi } from '../viaggi-auto';
import { domandeAperte, vota } from '../gradimento';
import { funzioneAccesa } from '../funzioni';
import { chiediAvviso, mieRichieste, togliAvviso } from '../avvisami';
import { messaggioApertura, nonAncoraAperte } from '../../shared/apertura';
import { datiProfilo, salvaAvatar } from '../profilo';
import { datiPersonali, nuovaRichiesta, richiesteAperte } from '../dati-personali';
import { listeZaino } from './pagine';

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
    const ev = await c.env.DB.prepare('SELECT * FROM eventi_pubblicati WHERE id = ?').bind(idDa(c)).first<RigaEvento>();
    if (!ev) return errore('Uscita non trovata.', 404);
    if (ev.data < oggiRoma()) return errore('Uscita già passata.');
    if (ev.stato) return errore(`Uscita ${ev.stato}: le iscrizioni sono chiuse.`);
    if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
    if (ev.partiti === ev.data) return errore(PRESENZE_CHIUSE);
    const b = await leggi(c, iscrizioneZ);
    const coda = ev.lista_attesa !== 'no';
    // prima chi è già in coda (anche se nel frattempo la lista è stata spenta), poi i nuovi
    await scadiConferme(c.env.DB);
    await promuoviDaCoda(c.env.DB, ev.id);
    const gia = await c.env.DB.prepare(
      'SELECT id, in_attesa, disdetto, auto, posti_auto, note, partenza, assente FROM iscrizioni WHERE evento_id = ? AND utente_id = ?',
    )
      .bind(ev.id, io.id)
      .first<{
        id: number;
        in_attesa: number;
        disdetto: string | null;
        auto: number;
        posti_auto: number | null;
        note: string | null;
        partenza: number;
        assente: number;
      }>();
    // chi il direttivo ha già segnato assente oggi non si iscrive di nuovo da solo (change iscrizioni-e-presenze-ferme)
    if (gia?.disdetto && gia.assente && ev.data === oggiRoma()) return errore(PRESENZE_CHIUSE);
    // prima dell'apertura nessuna iscrizione nuova; chi è già iscritto può modificare (change avvisami-iscrizioni)
    if ((!gia || gia.disdetto) && ev.iscrizioni_dal && nonAncoraAperte(ev))
      return errore(messaggioApertura(ev.iscrizioni_dal));
    // chi era stato segnato come disdetto e si iscrive di nuovo torna iscritto come chi arriva adesso: posti,
    // lista d'attesa e posizione in coda come una nuova iscrizione (change iscrizioni-rifiniture)
    const diNuovo = !!gia?.disdetto;
    let attesa = gia?.in_attesa === 1 && !diNuovo;
    const auto = b.auto ? 1 : 0;
    const posti = auto ? Math.max(0, Math.min(8, b.posti_auto ?? 0)) : 0;
    // posti contati e iscrizione scritta nella stessa istruzione (change iscrizioni-atomiche): due soci che prendono
    // insieme l'ultimo posto non entrano entrambi, il secondo va in lista d'attesa o riceve "Posti esauriti"
    const puoAttendere = coda && b.attesa ? 1 : 0;
    if (!gia) {
      const r = await c.env.DB.prepare(
        `INSERT INTO iscrizioni (evento_id, utente_id, auto, posti_auto, note, in_attesa, partenza)
         SELECT ?1, ?2, ?3, ?4, ?5, p.pieno, ?7 FROM (SELECT ${PIENO_SQL} AS pieno) p WHERE NOT p.pieno OR ?8
         ON CONFLICT(evento_id, utente_id) DO NOTHING RETURNING in_attesa`,
      )
        .bind(ev.id, io.id, auto, posti, b.note, ev.posti ?? 0, b.partenza ? 1 : 0, puoAttendere)
        .first<{ in_attesa: number }>();
      if (!r) {
        // doppio invio arrivato insieme: l'iscrizione c'è già
        const doppia = await c.env.DB.prepare('SELECT 1 FROM iscrizioni WHERE evento_id = ? AND utente_id = ?')
          .bind(ev.id, io.id)
          .first();
        return errore(doppia ? 'Risulti già iscritto a questa uscita.' : 'Posti esauriti.');
      }
      attesa = r.in_attesa === 1;
    } else {
      // chi è già in coda aggiorna auto e note senza perdere la posizione
      await c.env.DB.prepare('UPDATE iscrizioni SET auto = ?, posti_auto = ?, note = ?, partenza = ? WHERE id = ?')
        .bind(auto, posti, b.note, b.partenza ? 1 : 0, gia.id)
        .run();
      if (diNuovo) {
        const r = await c.env.DB.prepare(
          `UPDATE iscrizioni SET disdetto = NULL, in_attesa = ${PIENO_SQL}, creato = datetime('now'), subentrato = NULL,
             conferma_entro = NULL, assente = 0
           WHERE id = ?2 AND disdetto IS NOT NULL AND (NOT ${PIENO_SQL} OR ?8) RETURNING in_attesa`,
        )
          .bind(ev.id, gia.id, null, null, null, ev.posti ?? 0, null, puoAttendere)
          .first<{ in_attesa: number }>();
        if (!r) return errore('Posti esauriti.');
        attesa = r.in_attesa === 1;
      }
    }
    // email di conferma: nuova iscrizione, oppure modifica se è cambiato qualcosa (change email-conferme-iscrizioni)
    const nuova = !gia || diNuovo;
    const cambiata =
      !!gia &&
      (gia.auto !== auto ||
        (gia.posti_auto ?? 0) !== posti ||
        (gia.note ?? '') !== (b.note ?? '') ||
        gia.partenza !== (b.partenza ? 1 : 0));
    let email = false;
    if (nuova || cambiata) {
      const id =
        gia?.id ??
        (await c.env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND utente_id = ?')
          .bind(ev.id, io.id)
          .first<number>('id'));
      email =
        !!id &&
        (await confermaPerSocio(c.env, io.id)) &&
        (await accodaConfermaIscrizione(c.env.DB, id, nuova ? 'iscrizione' : 'modifica')) &&
        emailConfigurata(c.env);
    }
    if (attesa) {
      const p = await c.env.DB.prepare(`SELECT ${POSIZIONE_SQL} AS posizione FROM iscrizioni i WHERE i.id = ?`)
        .bind(gia?.id ?? 0)
        .first<{ posizione: number }>();
      return json({
        ok: true,
        in_attesa: true,
        posizione: p?.posizione ?? (await lunghezzaCoda(c.env.DB, ev.id)),
        ...(email ? { email } : {}),
      });
    }
    return json({ ok: true, ...(email ? { email } : {}) });
  });

  app.delete('/api/eventi/:id{[0-9]+}/iscrivi', async (c) => {
    const io = c.var.io;
    // un'uscita già fatta o già partita non si cancella: con l'iscrizione sparirebbero presenza, nota del direttivo e
    // statistiche (change iscrizioni-atomiche, come già per l'ospite che usa il link dell'email)
    const tolta = await c.env.DB.prepare(
      `DELETE FROM iscrizioni WHERE evento_id = ?1 AND utente_id = ?2
         AND NOT EXISTS (SELECT 1 FROM eventi_pubblicati e WHERE e.id = ?1
                          AND (e.data < ?3 OR ${iscrizioneFerma('iscrizioni')}))
       RETURNING in_attesa, disdetto`,
    )
      .bind(idDa(c), io.id, oggiRoma())
      .first<{ in_attesa: number; disdetto: string | null }>();
    if (!tolta) {
      const resta = await c.env.DB.prepare(
        `SELECT e.data FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
         WHERE i.evento_id = ? AND i.utente_id = ?`,
      )
        .bind(idDa(c), io.id)
        .first<{ data: string }>();
      if (!resta) return json({ ok: true });
      return errore(
        resta.data < oggiRoma()
          ? "L'uscita è già passata: per cambiare la tua presenza scrivi al direttivo."
          : PRESENZE_CHIUSE,
      );
    }
    // un posto valido che si libera passa al primo della lista d'attesa (change lista-attesa)
    const subentrati = tolta.in_attesa ? 0 : await promuoviDaCoda(c.env.DB, idDa(c));
    // email di conferma della disdetta, solo per uscite future (change email-conferme-iscrizioni)
    const ev = await c.env.DB.prepare('SELECT titolo, data FROM eventi_pubblicati WHERE id = ? AND data >= ?')
      .bind(idDa(c), oggiRoma())
      .first<{ titolo: string; data: string }>();
    const email =
      !!ev &&
      !tolta.disdetto &&
      (await confermaPerSocio(c.env, io.id)) &&
      (await accodaConferma(c.env, io.email, {
        tipo: 'disdetta',
        dati: {
          nome: io.nome,
          titolo: ev.titolo,
          data: ev.data,
          inAttesa: !!tolta.in_attesa,
          subentro: subentrati > 0,
        },
      })) &&
      emailConfigurata(c.env);
    return json({ ok: true, ...(email ? { email } : {}) });
  });

  app.post('/api/eventi/:id{[0-9]+}/conferma', async (c) => {
    await scadiConferme(c.env.DB);
    const r = await c.env.DB.prepare(
      'UPDATE iscrizioni SET conferma_entro = NULL WHERE evento_id = ? AND utente_id = ? AND conferma_entro IS NOT NULL',
    )
      .bind(idDa(c), c.var.io.id)
      .run();
    if (!r.meta.changes) return errore('Non hai un posto da confermare per questa uscita.');
    return json({ ok: true });
  });

  app.get('/api/mie', async (c) => {
    await scadiConferme(c.env.DB);
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.data, e.ora, e.ritrovo, e.stato, i.auto, i.posti_auto, i.note, i.partenza,
              -- il socio vede se il direttivo l'ha segnato come disdetto (change iscrizioni-rifiniture)
              CASE WHEN i.disdetto IS NULL THEN 0 ELSE 1 END AS disdetto,
              i.in_attesa, ${POSIZIONE_SQL} AS posizione, i.subentrato, i.conferma_entro,
              -- storico e traguardi (change area-socio-arricchita): stessa regola delle uscite fatte del direttivo
              e.tipo, e.difficolta, e.km, e.dislivello, CASE WHEN ${uscitaFatta()} THEN 1 ELSE 0 END AS fatta,
              -- contatto per il giorno dell'uscita, solo a chi ha il posto (change giorno-uscita-zaino)
              CASE WHEN i.in_attesa = 0 AND i.disdetto IS NULL THEN e.contatto_giorno END AS contatto_giorno,
              -- nota privata del diario (change area-soci-nuove-funzioni)
              (SELECT d.testo FROM diario d WHERE d.utente_id = i.utente_id AND d.evento_id = e.id) AS diario
       FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.utente_id = ? ORDER BY e.data DESC`,
    )
      .bind(c.var.io.id)
      .all();
    return json(results);
  });

  // dati facoltativi del Profilo (change area-socio-arricchita): solo i propri, salvati subito anche con il foglio
  // soci collegato perché il foglio non li contiene
  app.get('/api/profilo', async (c) => {
    const [p, richieste] = await Promise.all([
      datiProfilo(c.env.DB, c.var.io.id),
      richiesteAperte(c.env.DB, c.var.io.id),
    ]);
    return json({ ...p, richieste });
  });

  // scarico dei propri dati (spec privacy): solo il socio collegato, mai in cache né nella copia offline
  app.get('/api/profilo/dati', async (c) => {
    const giorno = oggiRoma();
    return json(await datiPersonali(c.env.DB, c.var.io.id), 200, {
      'content-disposition': `attachment; filename="tre-quinti-miei-dati-${giorno}.json"`,
    });
  });

  // richieste sui dati personali: le gestisce il direttivo a mano dalla scheda Richieste
  app.post('/api/profilo/richiesta-dati', async (c) => {
    const b = await leggi(c, richiestaDatiZ);
    if (!b.tipo) return errore('Scegli il tipo di richiesta.');
    if (!(await nuovaRichiesta(c.env.DB, c.var.io.id, b.tipo, b.testo)))
      return errore('Hai già una richiesta di questo tipo in attesa.');
    return json({ ok: true, richieste: await richiesteAperte(c.env.DB, c.var.io.id) });
  });

  app.post('/api/profilo/preferenze', async (c) => {
    const b = await leggi(c, preferenzeZ);
    const posti = b.auto ? Math.max(0, Math.min(8, b.posti ?? 3)) : null;
    await c.env.DB.prepare('UPDATE utenti SET auto_abituale = ?, posti_abituali = ?, zona_partenza = ? WHERE id = ?')
      .bind(b.auto ? 1 : 0, posti, b.zona || null, c.var.io.id)
      .run();
    return json({ ok: true });
  });

  // email non essenziali scelte dal socio (change area-soci-nuove-funzioni): conferme e avvisi restano sempre
  app.post('/api/profilo/email', async (c) => {
    const b = await leggi(c, emailSocioZ);
    await c.env.DB.prepare('UPDATE utenti SET email_promemoria = ?, email_novita = ? WHERE id = ?')
      .bind(b.promemoria ? 1 : 0, b.novita ? 1 : 0, c.var.io.id)
      .run();
    return json({ ok: true, email_promemoria: b.promemoria ? 1 : 0, email_novita: b.novita ? 1 : 0 });
  });

  app.post('/api/profilo/emergenza', async (c) => {
    const b = await leggi(c, emergenzaZ);
    if (b.nome && !b.telefono) return errore('Scrivi anche il telefono del contatto di emergenza.');
    await c.env.DB.prepare('UPDATE utenti SET emergenza_nome = ?, emergenza_telefono = ? WHERE id = ?')
      .bind(b.nome || null, b.telefono || null, c.var.io.id)
      .run();
    return json({ ok: true });
  });

  // avatar da escursionista (change area-socio-arricchita): preferenza del sito, vale subito anche con il foglio soci
  app.post('/api/profilo/avatar', async (c) => {
    const b = await leggi(c, avatarZ);
    return json({ ok: true, avatar: await salvaAvatar(c.env.DB, c.var.io.id, b.avatar) });
  });

  // compagni di viaggio (change area-socio-arricchita, spec iscrizioni-uscite "Compagni di viaggio")
  app.get('/api/mie/compagni', async (c) => {
    const io = c.var.io;
    // ?anno=AAAA per "Il tuo anno con 3/5" (change anno-con-tre-quinti); un valore diverso vale come tutti gli anni
    const anno = /^\d{4}$/.test(c.req.query('anno') ?? '') ? Number(c.req.query('anno')) : undefined;
    const [lista, mia] = await Promise.all([
      compagniDi(c.env.DB, io.id, anno),
      c.env.DB.prepare('SELECT nascondi_compagni FROM utenti WHERE id = ?')
        .bind(io.id)
        .first<{ nascondi_compagni: number }>(),
    ]);
    return json({ ...lista, nascondi: !!mia?.nascondi_compagni });
  });

  // la scelta è del socio e non passa dal foglio soci: vale subito anche con il foglio collegato
  app.post('/api/profilo/compagni', async (c) => {
    const b = await leggi(c, compagniZ);
    await c.env.DB.prepare('UPDATE utenti SET nascondi_compagni = ? WHERE id = ?')
      .bind(b.nascondi ? 1 : 0, c.var.io.id)
      .run();
    return json({ ok: true, nascondi: b.nascondi });
  });

  // gradimento dopo le uscite (change gradimento-uscite, spec iscrizioni-uscite "Gradimento dopo l'uscita")
  app.get('/api/mie/gradimento', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'gradimento'))) return json([]);
    return json(await domandeAperte(c.env.DB, c.var.io.id));
  });

  app.post('/api/eventi/:id{[0-9]+}/gradimento', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'gradimento')))
      return errore('Il gradimento dopo le uscite non è attivo.', 403);
    const b = await leggi(c, gradimentoZ);
    const problema = await vota(c.env.DB, c.var.io.id, idDa(c), b.voto ?? 0, b.nota);
    return problema ? errore(problema) : json({ ok: true });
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

  // lista dello zaino per la scheda del giorno dell'uscita (change giorno-uscita-zaino): vuota a funzione spenta
  app.get('/api/zaino', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'zaino')))
      return json({ attivo: false, liste: { inverno: [], primavera: [], estate: [], autunno: [] } });
    return json({ attivo: true, liste: (await listeZaino(c.env.DB)).liste });
  });

  // "Avvisami" all'apertura delle iscrizioni (change avvisami-iscrizioni)
  app.get('/api/mie/avvisami', async (c) => json(await mieRichieste(c.env.DB, c.var.io.id)));
  app.post('/api/eventi/:id{[0-9]+}/avvisami', async (c) => {
    const r = await chiediAvviso(c.env.DB, c.var.io.id, idDa(c));
    return r.ok ? json({ ok: true }) : errore(r.errore, r.stato);
  });
  app.delete('/api/eventi/:id{[0-9]+}/avvisami', async (c) => {
    await togliAvviso(c.env.DB, c.var.io.id, idDa(c));
    return json({ ok: true });
  });

  app.get('/api/avvisi', async (c) => {
    const { results } = await c.env.DB.prepare('SELECT * FROM avvisi ORDER BY creato DESC LIMIT 30').all();
    return json(results);
  });

  // scollegamento di Google dal Profilo, solo se resta la password (change accesso-google)
  app.delete('/api/collegamenti/google', async (c) => {
    // chiude anche gli altri dispositivi, che potrebbero essere entrati con quell'account (change accessi-chiusi-insieme)
    const io = c.var.io;
    const fatto = await batchSe(
      c.env.DB,
      { sql: 'EXISTS (SELECT 1 FROM utenti WHERE id = ? AND ha_password = 1)', valori: [io.id] },
      chiudiAccessi(c.env.DB, io.id, {
        tranne: await improntaSessione(c.req.raw),
        google: 'tutti',
        inviti: true,
      }),
    );
    if (!fatto)
      return errore('Google è il tuo unico metodo di accesso: imposta prima una password, poi potrai scollegarlo.');
    return json({ ok: true });
  });

  // oltre questo punto solo le API del direttivo
  app.use('/api/*', async (c, next) => {
    if (!c.req.path.startsWith('/api/admin/')) return errore('Non trovato', 404);
    if (c.var.io.ruolo !== 'direttivo') return errore('Riservato al direttivo.', 403);
    await next();
  });
}
