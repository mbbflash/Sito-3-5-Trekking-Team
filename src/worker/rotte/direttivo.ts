import { pulisciBlocchi } from '../../shared/blocchi';
import { avvisoZ, documentoZ, eventoZ, modificaSocioZ, nuovoSocioZ, paginaZ } from '../../shared/schemi';
import { emailValida } from '../../shared/testo';
import type { AvvisiFoglioSoci, Credenziali, CredenzialiGoogle, RigaRichiesta, RigaUtente } from '../../shared/tipi';
import { corpoGrezzo, idDa, leggi, type App } from '../app';
import { b64, casuale, hashPassword, passwordTemporanea } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { frenoR2, leggiConsumi } from '../consumi';
import { leggiBlocchi } from './pubbliche';
import { POSIZIONE_SQL, promuoviDaCoda, scadiConferme } from '../lista-attesa';
import { accodaNuovoSocio, CHIAVE_AVVISI_FOGLIO, configSoci, sincronizzaSoci } from '../soci-foglio';

// Spec gestione-direttivo, adesione-soci (approvazione) e pagine-uscite (editor e foto).
// Il controllo del ruolo è già fatto in rotte/soci.ts.

const ID = ':id{[0-9]+}';

async function credenzialiNuove(): Promise<{ password: string; hash: string; salt: string }> {
  const password = passwordTemporanea();
  return { password, ...(await hashPassword(password)) };
}

export function rotteDirettivo(app: App): void {
  // ----- richieste di adesione -----
  app.get('/api/admin/richieste', async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM richieste ORDER BY stato = 'nuova' DESC, creato DESC LIMIT 200",
    ).all();
    return json(results);
  });

  app.post(`/api/admin/richieste/${ID}/:azione{approva|rifiuta}`, async (c) => {
    const r = await c.env.DB.prepare('SELECT * FROM richieste WHERE id = ?').bind(idDa(c)).first<RigaRichiesta>();
    if (!r) return errore('Richiesta non trovata.', 404);
    if (c.req.param('azione') === 'rifiuta') {
      await c.env.DB.prepare("UPDATE richieste SET stato = 'rifiutata', deciso = datetime('now') WHERE id = ?")
        .bind(r.id)
        .run();
      return json({ ok: true });
    }
    const esiste = await c.env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(r.email).first();
    if (esiste) return errore('Esiste già un socio con questa email.');
    const anno = new Date().getFullYear();
    if (r.google_sub) {
      // richiesta avviata con Google: account già collegato, nessuna password temporanea (change accesso-google)
      const usato = await c.env.DB.prepare(
        "SELECT utente_id FROM accessi_esterni WHERE provider = 'google' AND soggetto = ?",
      )
        .bind(r.google_sub)
        .first();
      if (usato) return errore("L'account Google di questa richiesta è già collegato a un altro socio.");
      // hash di una password casuale mai comunicata: hash resta obbligatorio, ha_password = 0 blocca il login con password
      const { hash, salt } = await hashPassword(b64(casuale(32)));
      await c.env.DB.batch([
        c.env.DB.prepare(
          `INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno, tessera, cambio_password, ha_password)
           VALUES (?,?,?,?,?,?,?,?,0,0)`,
        ).bind(r.email, r.nome, r.cognome, r.telefono, hash, salt, anno, r.tessera || 'partecipante'),
        c.env.DB.prepare(
          `INSERT INTO accessi_esterni (utente_id, provider, soggetto, email)
           SELECT id, 'google', ?, ? FROM utenti WHERE email = ?`,
        ).bind(r.google_sub, r.google_email ?? r.email, r.email),
        c.env.DB.prepare("UPDATE richieste SET stato = 'approvata', deciso = datetime('now') WHERE id = ?").bind(r.id),
      ]);
      await accodaNuovoSocio(c.env, r.email);
      return json({ ok: true, email: r.email, nome: r.nome, google: true } satisfies CredenzialiGoogle);
    }
    const { password, hash, salt } = await credenzialiNuove();
    await c.env.DB.batch([
      c.env.DB.prepare(
        'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno, tessera) VALUES (?,?,?,?,?,?,?,?)',
      ).bind(r.email, r.nome, r.cognome, r.telefono, hash, salt, anno, r.tessera || 'partecipante'),
      c.env.DB.prepare("UPDATE richieste SET stato = 'approvata', deciso = datetime('now') WHERE id = ?").bind(r.id),
    ]);
    // l'approvazione dell'adesione vale anche per la riga nuova nel foglio soci (change sincronizzazione-soci)
    await accodaNuovoSocio(c.env, r.email);
    const nuovo = await c.env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(r.email).first<{ id: number }>();
    return json({ ok: true, email: r.email, nome: r.nome, password, id: nuovo?.id } satisfies Credenziali);
  });

  // ----- foglio soci (change sincronizzazione-soci) -----
  app.get('/api/admin/foglio-soci', async (c) => {
    const ultima = await c.env.DB.prepare('SELECT * FROM sincronizzazioni ORDER BY id DESC LIMIT 1').first<
      Record<string, unknown> & { scartate: string }
    >();
    const { results: modifiche } = await c.env.DB.prepare(
      `SELECT m.id, m.campo, m.valore, m.precedente, m.stato, m.errore, m.creato, u.nome, u.cognome, u.email
       FROM modifiche_foglio m JOIN utenti u ON u.id = m.utente_id
       WHERE m.stato = 'in_attesa' OR (m.stato = 'approvata' AND m.errore IS NOT NULL) ORDER BY m.id`,
    ).all();
    return json({
      configurato: !!configSoci(c.env),
      ultima: ultima ? { ...ultima, scartate: JSON.parse(ultima.scartate) as unknown } : null,
      modifiche,
      avvisi: await avvisiFoglio(c.env.DB),
    });
  });

  app.post('/api/admin/foglio-soci/sincronizza', async (c) => {
    const r = await sincronizzaSoci(c.env);
    if (!r) return errore('Foglio soci non configurato: mancano i secret.');
    return json(r);
  });

  app.post(`/api/admin/modifiche-foglio/${ID}/:azione{approva|rifiuta}`, async (c) => {
    const m = await c.env.DB.prepare("SELECT * FROM modifiche_foglio WHERE id = ? AND stato = 'in_attesa'")
      .bind(idDa(c))
      .first<{ id: number; utente_id: number; campo: string; valore: string | null }>();
    if (!m) return errore('Modifica non trovata o già decisa.', 404);
    const approva = c.req.param('azione') === 'approva';
    const istr = [
      c.env.DB.prepare("UPDATE modifiche_foglio SET stato = ?, deciso = datetime('now') WHERE id = ?").bind(
        approva ? 'approvata' : 'rifiutata',
        m.id,
      ),
    ];
    // approvata: il sito usa subito il valore nuovo; nel foglio lo scrive la prossima sincronizzazione
    if (approva && m.campo === 'telefono')
      istr.push(c.env.DB.prepare('UPDATE utenti SET telefono = ? WHERE id = ?').bind(m.valore, m.utente_id));
    await c.env.DB.batch(istr);
    return json({ ok: true });
  });

  // ----- soci -----
  app.get('/api/admin/soci', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT u.id, u.email, u.nome, u.cognome, u.telefono, u.ruolo, u.quota_anno, u.tessera, u.attivo, u.cambio_password,
              EXISTS (SELECT 1 FROM volontari v WHERE v.utente_id = u.id) AS volontario,
              u.ha_password, a.email AS google_email, a.id IS NOT NULL AS google, u.ultimo_accesso, u.ultimo_metodo,
              i.invito_stato, i.invito_data
       FROM utenti u
       LEFT JOIN (
         -- ultimo invito di primo accesso di ogni socio (change email-primo-accesso)
         SELECT utente_id,
                CASE WHEN stato = 'inviato' AND scade <= datetime('now') THEN 'scaduto' ELSE stato END AS invito_stato,
                COALESCE(usato, inviato, creato) AS invito_data
         FROM inviti WHERE id IN (SELECT MAX(id) FROM inviti GROUP BY utente_id)
       ) i ON i.utente_id = u.id LEFT JOIN accessi_esterni a ON a.utente_id = u.id AND a.provider = 'google'
       ORDER BY u.cognome, u.nome`,
    ).all();
    return json(results);
  });

  // aggiunta manuale di un socio (es. iscritto di persona)
  app.post('/api/admin/soci', async (c) => {
    const b = await leggi(c, nuovoSocioZ);
    if (!emailValida(b.email) || !b.nome || !b.cognome) return errore('Servono nome, cognome ed email.');
    const esiste = await c.env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(b.email).first();
    if (esiste) return errore('Esiste già un socio con questa email.');
    const { password, hash, salt } = await credenzialiNuove();
    const nuovo = await c.env.DB.prepare(
      'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno) VALUES (?,?,?,?,?,?,?) RETURNING id',
    )
      .bind(b.email, b.nome, b.cognome, b.telefono, hash, salt, new Date().getFullYear())
      .first<{ id: number }>();
    await accodaNuovoSocio(c.env, b.email);
    return json({ ok: true, email: b.email, nome: b.nome, password, id: nuovo?.id } satisfies Credenziali);
  });

  app.post(`/api/admin/soci/${ID}/reset`, async (c) => {
    const id = idDa(c);
    const u = await c.env.DB.prepare('SELECT email, nome FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'email' | 'nome'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const { password, hash, salt } = await credenzialiNuove();
    await c.env.DB.batch([
      // vale anche per i soci solo Google: da ora hanno anche una password
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 1, ha_password = 1 WHERE id = ?').bind(
        hash,
        salt,
        id,
      ),
      c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(id),
    ]);
    return json({ ok: true, email: u.email, nome: u.nome, password } satisfies Credenziali);
  });

  // rimozione del collegamento Google (account compromesso): sessioni chiuse e, se manca la password, una temporanea
  app.delete(`/api/admin/soci/${ID}/collegamenti/google`, async (c) => {
    const id = idDa(c);
    const u = await c.env.DB.prepare('SELECT email, nome, ha_password FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'email' | 'nome' | 'ha_password'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const istruzioni = [
      c.env.DB.prepare("DELETE FROM accessi_esterni WHERE utente_id = ? AND provider = 'google'").bind(id),
      c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(id),
    ];
    if (u.ha_password) {
      await c.env.DB.batch(istruzioni);
      return json({ ok: true });
    }
    const { password, hash, salt } = await credenzialiNuove();
    istruzioni.push(
      c.env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 1, ha_password = 1 WHERE id = ?').bind(
        hash,
        salt,
        id,
      ),
    );
    await c.env.DB.batch(istruzioni);
    return json({ ok: true, email: u.email, nome: u.nome, password } satisfies Credenziali);
  });

  app.post(`/api/admin/soci/${ID}`, async (c) => {
    const id = idDa(c);
    const grezzo = await corpoGrezzo(c);
    if (id === c.var.io.id && (grezzo.ruolo === 'socio' || grezzo.attivo === 0))
      return errore('Non puoi togliere a te stesso il ruolo o disattivarti.');
    const u = await c.env.DB.prepare('SELECT * FROM utenti WHERE id = ?').bind(id).first<RigaUtente>();
    if (!u) return errore('Socio non trovato.', 404);
    const b = modificaSocioZ.parse(grezzo);
    const istruzioni = [
      c.env.DB.prepare('UPDATE utenti SET tessera = ?, quota_anno = ?, ruolo = ?, attivo = ? WHERE id = ?').bind(
        b.tessera ?? u.tessera,
        b.quota_anno === undefined ? u.quota_anno : b.quota_anno,
        b.ruolo ?? u.ruolo,
        b.attivo ?? u.attivo,
        u.id,
      ),
    ];
    // come il Worker storico, le sessioni si chiudono quando arriva esattamente attivo: 0
    if (grezzo.attivo === 0) istruzioni.push(c.env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(u.id));
    await c.env.DB.batch(istruzioni);
    return json({ ok: true });
  });

  // ----- uscite -----
  app.post('/api/admin/eventi', async (c) => {
    const b = await leggi(c, eventoZ);
    if (!b.titolo || !b.data) return errore('Servono titolo e data.');
    const v = [
      b.titolo,
      b.tipo,
      b.data,
      b.ora,
      b.ritrovo,
      b.difficolta,
      b.km,
      b.dislivello,
      b.descrizione,
      b.posti,
      b.aperto_non_soci,
      b.prezzo,
      b.scadenza,
      b.lista_attesa,
      b.conferma_subentro,
    ];
    if (b.id) {
      await c.env.DB.prepare(
        'UPDATE eventi SET titolo=?, tipo=?, data=?, ora=?, ritrovo=?, difficolta=?, km=?, dislivello=?, descrizione=?, posti=?, aperto_non_soci=?, prezzo=?, scadenza=?, lista_attesa=?, conferma_subentro=? WHERE id=?',
      )
        .bind(...v, b.id)
        .run();
      // più posti (o nessun limite) fanno subentrare chi è in coda
      await promuoviDaCoda(c.env.DB, Number(b.id));
    } else {
      await c.env.DB.prepare(
        'INSERT INTO eventi (titolo, tipo, data, ora, ritrovo, difficolta, km, dislivello, descrizione, posti, aperto_non_soci, prezzo, scadenza, lista_attesa, conferma_subentro) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      )
        .bind(...v)
        .run();
    }
    return json({ ok: true });
  });

  app.delete(`/api/admin/eventi/${ID}`, async (c) => {
    const id = idDa(c);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ?').bind(id),
      c.env.DB.prepare('DELETE FROM eventi WHERE id = ?').bind(id),
    ]);
    return json({ ok: true });
  });

  app.get(`/api/admin/eventi/${ID}/iscritti`, async (c) => {
    await scadiConferme(c.env.DB);
    const { results } = await c.env.DB.prepare(
      `SELECT i.id, COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome,
              COALESCE(u.telefono, i.telefono_ospite) AS telefono, COALESCE(u.email, i.email_ospite) AS email,
              i.utente_id IS NULL AS ospite, i.auto, i.posti_auto, i.note,
              i.in_attesa, ${POSIZIONE_SQL} AS posizione, i.subentrato, i.conferma_entro, i.creato
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id = ? ORDER BY i.in_attesa, i.creato, i.id`,
    )
      .bind(idDa(c))
      .all();
    return json(results);
  });

  app.delete(`/api/admin/iscrizioni/${ID}`, async (c) => {
    const tolta = await c.env.DB.prepare('DELETE FROM iscrizioni WHERE id = ? RETURNING evento_id, in_attesa')
      .bind(idDa(c))
      .first<{ evento_id: number; in_attesa: number }>();
    if (tolta && !tolta.in_attesa) await promuoviDaCoda(c.env.DB, tolta.evento_id);
    return json({ ok: true });
  });

  // il direttivo conferma il posto al posto del socio subentrato (change lista-attesa)
  app.post(`/api/admin/iscrizioni/${ID}/conferma`, async (c) => {
    await c.env.DB.prepare('UPDATE iscrizioni SET conferma_entro = NULL WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });

  app.get('/api/admin/eventi-tutti', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.posti, e.aperto_non_soci, e.prezzo, e.scadenza,
              e.lista_attesa, e.conferma_subentro, e.pagina_pubblicata AS ha_pagina,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0) AS iscritti,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1) AS in_attesa
       FROM eventi e ORDER BY e.data DESC LIMIT 300`,
    ).all();
    return json(results);
  });

  // ----- pagine delle uscite e foto -----
  app.post(`/api/admin/eventi/${ID}/pagina`, async (c) => {
    const b = await leggi(c, paginaZ);
    const blocchi = pulisciBlocchi(b.blocchi);
    await c.env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_pubblicata = ? WHERE id = ?')
      .bind(JSON.stringify(blocchi), b.pubblicata ? 1 : 0, idDa(c))
      .run();
    return json({ ok: true, blocchi });
  });

  app.get(`/api/admin/eventi/${ID}/bozza`, async (c) => {
    const e = await c.env.DB.prepare('SELECT pagina, pagina_pubblicata FROM eventi WHERE id = ?')
      .bind(idDa(c))
      .first<{ pagina: string | null; pagina_pubblicata: number }>();
    if (!e) return errore('Uscita non trovata.', 404);
    return json({ blocchi: leggiBlocchi(e.pagina), pubblicata: !!e.pagina_pubblicata });
  });

  app.get('/api/admin/pagine', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT id, titolo, tipo, data, pagina_pubblicata FROM eventi WHERE pagina IS NOT NULL AND pagina != '[]' ORDER BY data DESC LIMIT 300`,
    ).all();
    return json(results);
  });

  app.post('/api/admin/foto', async (c) => {
    if (!c.env.FOTO) return errore('Archivio foto non configurato: crea il bucket R2 (vedi LEGGIMI).', 500);
    const tipo = (c.req.header('content-type') || '').split(';')[0] ?? '';
    const estensioni: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    const est = estensioni[tipo];
    if (!est) return errore('Formato non supportato: usa JPG, PNG o WebP.');
    const dati = await c.req.arrayBuffer();
    if (dati.byteLength > 5 * 1024 * 1024) return errore('Foto troppo grande (max 5 MB).');
    if (await frenoR2(c.env, c.req.url))
      return errore('Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita.', 503);
    const nome = crypto.randomUUID() + '.' + est;
    await c.env.FOTO.put('foto/' + nome, dati, { httpMetadata: { contentType: tipo } });
    return json({ ok: true, url: '/foto/' + nome });
  });

  // ----- consumi dell'account Cloudflare (change controllo-consumi) -----
  app.get('/api/admin/consumi', async (c) => json(await leggiConsumi(c.env, c.req.url)));

  // ----- proposte, documenti, avvisi -----
  app.get('/api/admin/proposte', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT p.*, u.nome || ' ' || u.cognome AS autore, u.email, u.telefono FROM proposte p JOIN utenti u ON u.id = p.utente_id ORDER BY p.creato DESC`,
    ).all();
    return json(results);
  });

  app.delete(`/api/admin/proposte/${ID}`, async (c) => {
    await c.env.DB.prepare('DELETE FROM proposte WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });

  app.post('/api/admin/documenti', async (c) => {
    const b = await leggi(c, documentoZ);
    if (!b.titolo || !/^https:\/\//.test(b.url)) return errore('Servono un titolo e un link https.');
    await c.env.DB.prepare('INSERT INTO documenti (titolo, url, categoria) VALUES (?,?,?)')
      .bind(b.titolo, b.url, b.categoria || 'Varie')
      .run();
    return json({ ok: true });
  });

  app.delete(`/api/admin/documenti/${ID}`, async (c) => {
    await c.env.DB.prepare('DELETE FROM documenti WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });

  app.post('/api/admin/avvisi', async (c) => {
    const b = await leggi(c, avvisoZ);
    if (!b.titolo || !b.testo) return errore('Servono titolo e testo.');
    await c.env.DB.prepare('INSERT INTO avvisi (titolo, testo) VALUES (?,?)').bind(b.titolo, b.testo).run();
    return json({ ok: true });
  });

  app.delete(`/api/admin/avvisi/${ID}`, async (c) => {
    await c.env.DB.prepare('DELETE FROM avvisi WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });
}

/** Colonne utili mancanti nel foglio e soci attivi senza scadenza (change strumenti-direttivo). */
export async function avvisiFoglio(db: D1Database): Promise<AvvisiFoglioSoci> {
  const salvati = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(CHIAVE_AVVISI_FOGLIO)
    .first<{ valore: string }>();
  let colonneMancanti: string[] = [];
  try {
    const v = salvati ? (JSON.parse(salvati.valore) as { colonneMancanti?: unknown }) : {};
    if (Array.isArray(v.colonneMancanti)) colonneMancanti = v.colonneMancanti.filter((x) => typeof x === 'string');
  } catch {
    // valore illeggibile: nessun avviso sulle colonne
  }
  const { results } = await db
    .prepare(
      `SELECT numero_tessera, nome, cognome FROM utenti WHERE attivo = 1 AND scadenza IS NULL
       ORDER BY CAST(numero_tessera AS INTEGER), cognome, nome`,
    )
    .all<{ numero_tessera: string | null; nome: string; cognome: string }>();
  return {
    colonneMancanti,
    senzaScadenza: results.map((u) => (u.numero_tessera ? `n° ${u.numero_tessera}` : `${u.nome} ${u.cognome}`)),
  };
}
