import { cancellaVersioni, inModifica, salvaVersione } from '../versioni';
import { pulisciBlocchi, type Blocco } from '../../shared/blocchi';
import { leggiPercorso, riallineaPagina, type DatiBox, type DatiPercorso } from '../../shared/percorso';
import {
  azioneAicsZ,
  comunicazioneZ,
  avvisoZ,
  documentoZ,
  emailPersonaZ,
  eventoZ,
  modificaSocioZ,
  nuovoSocioZ,
  paginaZ,
  scartaDoppioniZ,
  unisciZ,
} from '../../shared/schemi';
import { soloPercorso } from '../../shared/traccia';
import { annoRoma, emailValida, oggiRoma } from '../../shared/testo';
import type { AvvisiFoglioSoci, Credenziali, CredenzialiGoogle, RigaRichiesta, RigaUtente } from '../../shared/tipi';
import { corpoGrezzo, idDa, leggi, type App, type Ctx } from '../app';
import { chiudiAccessi, direttivoAttivo } from '../lib/accessi';
import { batchSe, tutte } from '../lib/batch';
import { improntaSessione } from '../lib/sessione';
import { b64, casuale, hashPassword, passwordTemporanea } from '../lib/password';
import { errore, json } from '../lib/risposte';
import { contenutoCoerente } from '../lib/ricevute';
import { frenoR2, leggiConsumi } from '../consumi';
import { leggiConsumiGithub } from '../consumi-github';
import { statoCopie } from '../copie-database';
import { versioneUscita } from './pagine-uscite';
import { leggiBlocchi } from './pubbliche';
import { POSIZIONE_SQL, promuoviDaCoda, scadiConferme } from '../lista-attesa';
import { accodaUscita, riepilogoAvvisi, segnalaInvio } from '../avvisi';
import { inCodaComunicazioni, inviaComunicazione, statoComunicazioni } from '../comunicazioni';
import { accodaNuovoSocio, CHIAVE_AVVISI_FOGLIO, configSoci, sincronizzaSoci } from '../soci-foglio';
import { dimenticaTolta, emailLibera, unisci, utentePerEmail } from '../persone';
import { uscitaFatta } from '../uscite-fatte';
import { voceRegistro } from '../registro';
import { eliminaFoto, fotoNonUsate } from '../foto';
import { funzioneAccesa } from '../funzioni';
import { aperturaCambiata } from '../avvisami';

// Spec gestione-direttivo, adesione-soci (approvazione) e pagine-uscite (editor e foto).
// Il controllo del ruolo è già fatto in rotte/soci.ts.

const ID = ':id{[0-9]+}';

async function credenzialiNuove(): Promise<{ password: string; hash: string; salt: string }> {
  const password = passwordTemporanea();
  return { password, ...(await hashPassword(password)) };
}

/** Password temporanea nuova al posto di qualunque altra, anche per chi entrava solo con Google. */
const mettiTemporanea = (db: D1Database, id: number, p: { hash: string; salt: string }) =>
  db
    .prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 1, ha_password = 1 WHERE id = ?')
    .bind(p.hash, p.salt, id);

/** Impronta della sessione di chi agisce, se la modifica è sul suo stesso account: non si chiude da solo. */
const miaSessione = async (c: Ctx, id: number): Promise<string | undefined> =>
  id === c.var.io.id ? improntaSessione(c.req.raw) : undefined;

/** Scrittura nel foglio soci subito dopo un'approvazione, senza far aspettare la risposta (change libro-soci-dal-sito).
 * Gli errori restano nelle modifiche e la sincronizzazione oraria riprova. */
function scriviSubito(c: Ctx): void {
  if (!configSoci(c.env)) return;
  c.executionCtx.waitUntil(sincronizzaSoci(c.env).catch(() => undefined));
}

type Box = {
  descrizione: string | null;
  ritrovo: string | null;
  ora: string | null;
  percorso_dati?: string | DatiPercorso | null;
};
const datiBox = (e: Box): DatiBox => ({
  descrizione: e.descrizione ?? '',
  ritrovo: e.ritrovo ?? '',
  ora: e.ora ?? '',
  durata: '',
  percorso: leggiPercorso(e.percorso_dati),
});

/**
 * Salva le box del percorso e riporta nella pagina (pubblicata e bozza) solo quelle cambiate rispetto a `prima`
 * (change uscita-dalle-box e uscite-modificate-bene): i testi scritti a mano restano. Una pagina online cambiata così
 * entra nello storico. Se intanto qualcuno salva la pagina si rilegge e si riprova.
 */
async function salvaPercorso(db: D1Database, id: number, prima: Box, b: Box, autoreId: number): Promise<void> {
  if (!b.percorso_dati) return;
  const [da, a] = [datiBox(prima), datiBox(b)];
  const uguali = JSON.stringify(da) === JSON.stringify(a);
  const box = db.prepare('UPDATE eventi SET percorso_dati = ? WHERE id = ?').bind(JSON.stringify(b.percorso_dati), id);
  for (let giro = 0; giro < 3 && !uguali; giro++) {
    const e = await db
      .prepare('SELECT titolo, pagina, pagina_bozza, pagina_pubblicata FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ titolo: string; pagina: string | null; pagina_bozza: string | null; pagina_pubblicata: number }>();
    if (!e) return;
    const nuova = (t: string | null) => t && JSON.stringify(riallineaPagina(leggiBlocchi(t) as Blocco[], da, a));
    const [pagina, bozza] = [nuova(e.pagina), nuova(e.pagina_bozza)];
    const istruzioni = [
      box,
      db.prepare('UPDATE eventi SET pagina = ?, pagina_bozza = ? WHERE id = ?').bind(pagina, bozza, id),
    ];
    if (pagina && e.pagina_pubblicata && pagina !== e.pagina)
      istruzioni.push(
        salvaVersione(db, {
          tipo: 'uscita',
          rif: String(id),
          titolo: e.titolo,
          blocchi: JSON.parse(pagina) as Blocco[],
          nota: "Aggiornata dai dati dell'uscita",
          autoreId,
        }),
      );
    const se = {
      sql: 'EXISTS (SELECT 1 FROM eventi WHERE id = ? AND pagina IS ? AND pagina_bozza IS ?)',
      valori: [id, e.pagina, e.pagina_bozza],
    };
    if (await batchSe(db, se, istruzioni)) return;
  }
  await box.run();
}

/** Uscite come le vede il pannello del direttivo, bozze comprese (change uscite-guidate). */
export const ELENCO_ADMIN = `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.ore, e.descrizione, e.posti,
        e.aperto_non_soci, e.prezzo, e.scadenza, e.lista_attesa, e.conferma_subentro, e.pagina_pubblicata AS ha_pagina, e.stato, e.bozza,
        e.contatto_giorno,
        e.iscrizioni_dal, e.percorso_dati,
        (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti,
        (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1 AND i.disdetto IS NULL) AS in_attesa,
        -- foglio Google degli iscritti (change fogli-iscritti-uscite)
        f.file_id AS foglio_id, f.errore AS foglio_errore
 FROM eventi e LEFT JOIN fogli_uscite f ON f.evento_id = e.id`;

/** Foto e tracce caricate dal direttivo: al massimo 5 MB. */
const MAX_FILE = 5 * 1024 * 1024;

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
    // un altro membro del direttivo può averla decisa con la pagina già aperta (change dati-soci-coerenti)
    const decisa = () => errore('Questa richiesta è già stata decisa: ricarica la pagina.', 409);
    if (r.stato !== 'nuova') return decisa();
    if (c.req.param('azione') === 'rifiuta') {
      const no = await c.env.DB.prepare(
        "UPDATE richieste SET stato = 'rifiutata', deciso = datetime('now') WHERE id = ? AND stato = 'nuova'",
      )
        .bind(r.id)
        .run();
      return no.meta.changes ? json({ ok: true }) : decisa();
    }
    if (!(await emailLibera(c.env.DB, r.email))) return errore('Esiste già un socio con questa email.');
    const anno = annoRoma();
    // ancora da decidere, e nessun'altra richiesta con la stessa email approvata nello stesso momento
    const ancoraNuova = {
      sql: "EXISTS (SELECT 1 FROM richieste WHERE id = ? AND stato = 'nuova') AND NOT EXISTS (SELECT 1 FROM utenti WHERE email = ?)",
      valori: [r.id, r.email],
    };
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
      const fatto = await batchSe(c.env.DB, ancoraNuova, [
        c.env.DB.prepare(
          `INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno, tessera, cambio_password, ha_password)
           VALUES (?,?,?,?,?,?,?,?,0,0)`,
        ).bind(r.email, r.nome, r.cognome, r.telefono, hash, salt, anno, r.tessera || 'partecipante'),
        c.env.DB.prepare(
          `INSERT INTO accessi_esterni (utente_id, provider, soggetto, email)
           SELECT id, 'google', ?, ? FROM utenti WHERE email = ?`,
        ).bind(r.google_sub, r.google_email ?? r.email, r.email),
        dimenticaTolta(c.env.DB, r.email),
        c.env.DB.prepare("UPDATE richieste SET stato = 'approvata', deciso = datetime('now') WHERE id = ?").bind(r.id),
        ...accodaNuovoSocio(c.env, r.email, r.id),
      ]);
      if (!fatto) return decisa();
      scriviSubito(c);
      return json({ ok: true, email: r.email, nome: r.nome, google: true } satisfies CredenzialiGoogle);
    }
    const { password, hash, salt } = await credenzialiNuove();
    // l'approvazione dell'adesione vale anche per la riga nuova nel foglio soci (change sincronizzazione-soci):
    // numero di tessera e riga nel Libro Soci li scrive subito il sito, in sottofondo (change libro-soci-dal-sito)
    const fatto = await batchSe(c.env.DB, ancoraNuova, [
      c.env.DB.prepare(
        'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno, tessera) VALUES (?,?,?,?,?,?,?,?)',
      ).bind(r.email, r.nome, r.cognome, r.telefono, hash, salt, anno, r.tessera || 'partecipante'),
      dimenticaTolta(c.env.DB, r.email),
      c.env.DB.prepare("UPDATE richieste SET stato = 'approvata', deciso = datetime('now') WHERE id = ?").bind(r.id),
      ...accodaNuovoSocio(c.env, r.email, r.id),
    ]);
    if (!fatto) return decisa();
    scriviSubito(c);
    const nuovo = await c.env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(r.email).first<{ id: number }>();
    return json({ ok: true, email: r.email, nome: r.nome, password, id: nuovo?.id } satisfies Credenziali);
  });

  // ----- portale AICS (change attivazione-assicurazione-aics, spec aics) -----
  // Il sito non parla mai con AICS: qui si registra solo che il direttivo ha copiato i dati o inserito il socio.
  app.post(`/api/admin/richieste/${ID}/aics`, async (c) => {
    const { azione } = await leggi(c, azioneAicsZ);
    if (!azione) return errore('Azione non valida.');
    const r = await c.env.DB.prepare(
      'SELECT id, nome, cognome, stato, tessera, codice_fiscale, aics FROM richieste WHERE id = ?',
    )
      .bind(idDa(c))
      .first<{
        id: number;
        nome: string;
        cognome: string;
        stato: string;
        tessera: string | null;
        codice_fiscale: string | null;
        aics: string | null;
      }>();
    if (!r) return errore('Richiesta non trovata.', 404);
    if (r.stato !== 'approvata' || (r.tessera || 'partecipante') !== 'partecipante')
      return errore('Su AICS vanno solo le richieste partecipante approvate.');
    if (azione !== 'annulla' && !r.codice_fiscale) return errore('La richiesta non ha più i dati anagrafici.');
    const chi = `${r.nome} ${r.cognome}`;
    const io = c.var.io.id;
    if (azione === 'copiato') {
      await c.env.DB.batch([voceRegistro(c.env.DB, io, 'aics', chi, 'dati copiati per AICS')]);
      return json({ ok: true, aics: r.aics });
    }
    const fatto = azione === 'fatto';
    await c.env.DB.batch([
      fatto
        ? c.env.DB.prepare("UPDATE richieste SET aics = datetime('now'), aics_da = ? WHERE id = ?").bind(io, r.id)
        : c.env.DB.prepare('UPDATE richieste SET aics = NULL, aics_da = NULL WHERE id = ?').bind(r.id),
      voceRegistro(c.env.DB, io, 'aics', chi, fatto ? 'fatto su AICS' : 'segno AICS annullato'),
    ]);
    const dopo = await c.env.DB.prepare('SELECT aics FROM richieste WHERE id = ?')
      .bind(r.id)
      .first<string | null>('aics');
    return json({ ok: true, aics: dopo });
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
    // "Disattiva comunque": oltre la soglia di sicurezza solo se il direttivo lo chiede (change soglia-foglio-soci)
    const { forza } = (await corpoGrezzo(c)) as { forza?: unknown };
    const r = await sincronizzaSoci(c.env, fetch, { forzaDisattivazioni: forza === true });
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
      `SELECT u.id, u.email, u.nome, u.cognome, u.telefono, u.ruolo, u.socio, u.quota_anno, u.tessera, u.attivo, u.disattivato_da, u.cambio_password,
              v.utente_id IS NOT NULL AS volontario, COALESCE(v.origine = 'foglio', 0) AS volontario_foglio,
              (SELECT group_concat(e.email, ',') FROM email_utenti e WHERE e.utente_id = u.id) AS email_altre,
              u.ha_password, g.google_email, g.google_email IS NOT NULL AS google, u.ultimo_accesso, u.ultimo_metodo,
              i.invito_stato, i.invito_data,
              -- strumenti del direttivo (change strumenti-direttivo)
              u.scadenza, u.numero_tessera, u.ritrovo_abituale, u.passaggio_abituale,
              COALESCE(s.tessera_preparata, 0) AS tessera_preparata, COALESCE(s.tessera_consegnata, 0) AS tessera_consegnata,
              s.nota, so.creato AS sollecito_data, so.canale AS sollecito_canale,
              TRIM(au.nome || ' ' || au.cognome) AS sollecito_autore
       FROM utenti u
       LEFT JOIN schede_soci s ON s.utente_id = u.id
       LEFT JOIN solleciti so ON so.id = (SELECT MAX(id) FROM solleciti x WHERE x.utente_id = u.id)
       LEFT JOIN utenti au ON au.id = so.autore_id
       LEFT JOIN volontari v ON v.utente_id = u.id
       LEFT JOIN (
         -- ultimo invito di primo accesso di ogni socio (change email-primo-accesso)
         SELECT utente_id,
                CASE WHEN stato = 'inviato' AND scade <= datetime('now') THEN 'scaduto' ELSE stato END AS invito_stato,
                COALESCE(usato, inviato, creato) AS invito_data
         FROM inviti WHERE id IN (SELECT MAX(id) FROM inviti GROUP BY utente_id)
       ) i ON i.utente_id = u.id
       LEFT JOIN (
         -- tutti gli account Google della persona (change persone-email-ruoli)
         SELECT utente_id, group_concat(COALESCE(email, ''), ', ') AS google_email
         FROM accessi_esterni WHERE provider = 'google' GROUP BY utente_id
       ) g ON g.utente_id = u.id
       ORDER BY u.cognome, u.nome`,
    ).all<Record<string, unknown> & { email_altre: string | null }>();
    return json(results.map((r) => ({ ...r, email_altre: r.email_altre ? r.email_altre.split(',').sort() : [] })));
  });

  // aggiunta manuale di un socio (es. iscritto di persona)
  app.post('/api/admin/soci', async (c) => {
    const b = await leggi(c, nuovoSocioZ);
    if (!emailValida(b.email) || !b.nome || !b.cognome) return errore('Servono nome, cognome ed email.');
    if (!(await emailLibera(c.env.DB, b.email))) return errore('Esiste già un socio con questa email.');
    const { password, hash, salt } = await credenzialiNuove();
    const [nuovo] = await c.env.DB.batch<{ id: number }>([
      c.env.DB.prepare(
        'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno) VALUES (?,?,?,?,?,?,?) RETURNING id',
      ).bind(b.email, b.nome, b.cognome, b.telefono, hash, salt, annoRoma()),
      dimenticaTolta(c.env.DB, b.email),
      ...accodaNuovoSocio(c.env, b.email),
    ]);
    return json({ ok: true, email: b.email, nome: b.nome, password, id: nuovo?.results[0]?.id } satisfies Credenziali);
  });

  app.post(`/api/admin/soci/${ID}/reset`, async (c) => {
    const id = idDa(c);
    const u = await c.env.DB.prepare('SELECT email, nome, cognome FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'email' | 'nome' | 'cognome'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const { password, hash, salt } = await credenzialiNuove();
    await c.env.DB.batch([
      voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, 'nuova password temporanea'),
      // si usa quando un account è compromesso: resta solo la password nuova (change accessi-chiusi-insieme)
      mettiTemporanea(c.env.DB, id, { hash, salt }),
      ...chiudiAccessi(c.env.DB, id, { google: 'tutti', inviti: true, assistenti: true, calendario: true }),
    ]);
    return json({ ok: true, email: u.email, nome: u.nome, password } satisfies Credenziali);
  });

  // rimozione del collegamento Google (account compromesso): accessi chiusi e sempre una password temporanea nuova,
  // perché chi è entrato con Google poteva averne impostata una sua (change accessi-chiusi-insieme)
  app.delete(`/api/admin/soci/${ID}/collegamenti/google`, async (c) => {
    const id = idDa(c);
    const u = await c.env.DB.prepare('SELECT email, nome, cognome FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'email' | 'nome' | 'cognome'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const { password, hash, salt } = await credenzialiNuove();
    await c.env.DB.batch([
      voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, 'collegamento Google tolto'),
      mettiTemporanea(c.env.DB, id, { hash, salt }),
      ...chiudiAccessi(c.env.DB, id, { google: 'tutti', inviti: true, assistenti: true }),
    ]);
    return json({ ok: true, email: u.email, nome: u.nome, password } satisfies Credenziali);
  });

  app.post(`/api/admin/soci/${ID}`, async (c) => {
    const id = idDa(c);
    const b = modificaSocioZ.parse(await corpoGrezzo(c));
    // caselle dei ruoli (change persone-email-ruoli); il vecchio campo ruolo vale ancora per Direttivo
    const direttivo = b.direttivo ?? (b.ruolo ? b.ruolo === 'direttivo' : undefined);
    // `b.attivo` è già 0 anche per false o "" (change accessi-robusti): prima si guardava solo il valore grezzo 0
    if (id === c.var.io.id && (direttivo === false || b.attivo === 0))
      return errore('Non puoi togliere a te stesso il ruolo o disattivarti.');
    const u = await c.env.DB.prepare(
      `SELECT u.*, v.origine AS volontario_origine FROM utenti u LEFT JOIN volontari v ON v.utente_id = u.id WHERE u.id = ?`,
    )
      .bind(id)
      .first<RigaUtente & { socio: number; volontario_origine: string | null }>();
    if (!u) return errore('Socio non trovato.', 404);
    const ruoli = {
      socio: b.socio ?? !!u.socio,
      direttivo: direttivo ?? u.ruolo === 'direttivo',
      volontario: b.volontario ?? u.volontario_origine !== null,
    };
    if (!ruoli.socio && !ruoli.direttivo && !ruoli.volontario) return errore('Serve almeno un ruolo.');
    if (b.volontario === false && u.volontario_origine === 'foglio')
      return errore('È nella scheda dei volontari del foglio soci: toglilo da lì e sincronizza.');
    const attivo = b.attivo ?? u.attivo;
    const eraDirettivo = u.ruolo === 'direttivo' && u.attivo === 1;
    if (eraDirettivo && (!ruoli.direttivo || !attivo)) {
      const altri = await c.env.DB.prepare(
        "SELECT COUNT(*) AS n FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1 AND id != ?",
      )
        .bind(u.id)
        .first<{ n: number }>();
      if (!altri?.n) return errore('Deve restare almeno un membro del direttivo attivo.');
    }
    const cambi = [
      ruoli.direttivo !== (u.ruolo === 'direttivo')
        ? ruoli.direttivo
          ? 'ruolo Direttivo dato'
          : 'ruolo Direttivo tolto'
        : '',
      attivo !== u.attivo ? (attivo ? 'riattivato' : 'disattivato') : '',
    ].filter(Boolean);
    const istruzioni = [
      // solo i campi arrivati: due modifiche insieme non si annullano a vicenda (change accessi-chiusi-insieme). La
      // disattivazione dal pannello resta finché non si riattiva (change disattivazioni-del-direttivo)
      c.env.DB.prepare(
        `UPDATE utenti SET tessera = COALESCE(?1, tessera), quota_anno = CASE WHEN ?2 = 1 THEN ?3 ELSE quota_anno END,
           ruolo = COALESCE(?4, ruolo), socio = COALESCE(?5, socio), attivo = COALESCE(?6, attivo),
           disattivato = CASE WHEN ?6 IS NULL THEN disattivato WHEN ?6 = 0 THEN COALESCE(disattivato, datetime('now')) END,
           disattivato_da = CASE WHEN ?6 IS NULL THEN disattivato_da WHEN ?6 = 0 THEN 'direttivo' END WHERE id = ?7`,
      ).bind(
        b.tessera ?? null,
        b.quota_anno === undefined ? 0 : 1,
        b.quota_anno ?? null,
        direttivo === undefined ? null : direttivo ? 'direttivo' : 'socio',
        b.socio === undefined ? null : b.socio ? 1 : 0,
        b.attivo ?? null,
        u.id,
      ),
    ];
    if (cambi.length)
      istruzioni.push(voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, cambi.join(', ')));
    if (b.volontario === true && u.volontario_origine === null)
      istruzioni.push(c.env.DB.prepare("INSERT INTO volontari (utente_id, origine) VALUES (?, 'sito')").bind(u.id));
    if (b.volontario === false && u.volontario_origine === 'sito')
      istruzioni.push(c.env.DB.prepare('DELETE FROM volontari WHERE utente_id = ?').bind(u.id));
    // chi viene disattivato, entra nel direttivo o ne esce lascia tutti i dispositivi e gli assistenti AI
    const cambiaRuolo = ruoli.direttivo !== (u.ruolo === 'direttivo');
    if (b.attivo === 0 || cambiaRuolo)
      istruzioni.push(...chiudiAccessi(c.env.DB, u.id, { inviti: b.attivo === 0, assistenti: true }));
    // si ricontrolla tutto al momento di scrivere: due richieste insieme non lasciano il sito senza direttivo
    const resta = {
      sql: "EXISTS (SELECT 1 FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1 AND id != ?)",
      valori: [u.id],
    };
    const toglie = direttivo === false || b.attivo === 0;
    const fatto = await batchSe(
      c.env.DB,
      toglie ? tutte(direttivoAttivo(c.var.io.id), resta) : direttivoAttivo(c.var.io.id),
      istruzioni,
    );
    if (!fatto) return errore('Qualcosa è cambiato nel frattempo: ricarica la pagina e riprova.', 409);
    return json({ ok: true });
  });

  // ----- email di una persona (change persone-email-ruoli) -----
  app.post(`/api/admin/soci/${ID}/email`, async (c) => {
    const id = idDa(c);
    const { email } = await leggi(c, emailPersonaZ);
    if (!emailValida(email)) return errore('Scrivi un indirizzo email valido.');
    const u = await c.env.DB.prepare('SELECT nome, cognome FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'nome' | 'cognome'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const di = await utentePerEmail(c.env.DB, email);
    if (di === id) return errore('Questa email è già sua.');
    if (di !== null) return errore("Questa email è già di un'altra persona: se è la stessa, usa Unisci.");
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO email_utenti (email, utente_id) VALUES (?, ?)').bind(email, id),
      dimenticaTolta(c.env.DB, email),
      voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, 'email secondaria aggiunta'),
    ]);
    return json({ ok: true });
  });

  app.delete(`/api/admin/soci/${ID}/email`, async (c) => {
    const id = idDa(c);
    const { email } = await leggi(c, emailPersonaZ);
    const u = await c.env.DB.prepare(
      `SELECT email, nome, cognome, cambio_password, ha_password, (SELECT COUNT(*) FROM accessi_esterni a
         WHERE a.utente_id = u.id AND a.provider = 'google' AND lower(COALESCE(a.email, '')) != ?) AS altri_google
       FROM utenti u WHERE id = ?`,
    )
      .bind(email, id)
      .first<RigaUtente & { altri_google: number }>();
    const nonTrovata = () =>
      errore("Email non trovata tra le secondarie: la principale si toglie dopo averne scelta un'altra.", 404);
    if (!u) return nonTrovata();
    // chi aveva quella casella può aver ricevuto un invito o la password temporanea: si annullano, e se non resta un
    // altro modo di entrare se ne crea una nuova (change accessi-chiusi-insieme)
    const nuove = u.cambio_password || (!u.ha_password && !u.altri_google) ? await credenzialiNuove() : null;
    const fatto = await batchSe(
      c.env.DB,
      { sql: 'EXISTS (SELECT 1 FROM email_utenti WHERE email = ? AND utente_id = ?)', valori: [email, id] },
      [
        c.env.DB.prepare('DELETE FROM email_utenti WHERE email = ? AND utente_id = ?').bind(email, id),
        // se nel foglio soci c'è ancora, la sincronizzazione non ne fa un account (change foglio-soci-email-tolte)
        c.env.DB.prepare('INSERT OR REPLACE INTO email_tolte (email, utente_id, tolta_da) VALUES (?, ?, ?)').bind(
          email,
          id,
          c.var.io.id,
        ),
        voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, 'email secondaria tolta'),
        ...(nuove ? [mettiTemporanea(c.env.DB, id, nuove)] : []),
        ...chiudiAccessi(c.env.DB, id, {
          tranne: await miaSessione(c, id),
          google: { email },
          inviti: true,
          assistenti: true,
        }),
      ],
    );
    if (!fatto) return nonTrovata();
    return json(
      nuove
        ? ({ ok: true, email: u.email, nome: u.nome, password: nuove.password } satisfies Credenziali)
        : { ok: true },
    );
  });

  app.post(`/api/admin/soci/${ID}/email/principale`, async (c) => {
    const id = idDa(c);
    const { email } = await leggi(c, emailPersonaZ);
    const u = await c.env.DB.prepare('SELECT email, nome, cognome FROM utenti WHERE id = ?')
      .bind(id)
      .first<Pick<RigaUtente, 'email' | 'nome' | 'cognome'>>();
    if (!u) return errore('Socio non trovato.', 404);
    const sua = await c.env.DB.prepare('SELECT email FROM email_utenti WHERE email = ? AND utente_id = ?')
      .bind(email, id)
      .first();
    if (!sua) return errore('Questa email non è tra le sue email secondarie.', 404);
    // scambio in un solo batch: la vecchia principale diventa secondaria
    await c.env.DB.batch([
      voceRegistro(c.env.DB, c.var.io.id, 'account', `${u.nome} ${u.cognome}`, 'email principale cambiata'),
      c.env.DB.prepare('DELETE FROM email_utenti WHERE email = ?').bind(email),
      c.env.DB.prepare('UPDATE utenti SET email = ? WHERE id = ?').bind(email, id),
      c.env.DB.prepare('INSERT OR IGNORE INTO email_utenti (email, utente_id) VALUES (?, ?)').bind(
        u.email.toLowerCase(),
        id,
      ),
      // un invito ancora valido era partito per la vecchia principale
      c.env.DB.prepare(
        "UPDATE inviti SET stato = 'annullato', token_hash = NULL WHERE utente_id = ? AND stato IN ('in_coda', 'inviato')",
      ).bind(id),
    ]);
    return json({ ok: true });
  });

  // ----- unione di due righe della stessa persona (change persone-email-ruoli) -----
  app.post(`/api/admin/soci/${ID}/unisci`, async (c) => {
    const id = idDa(c);
    const { altro } = await leggi(c, unisciZ);
    if (!altro || altro === id) return errore('Scegli due righe diverse.');
    if (altro === c.var.io.id)
      return errore('Questa è la riga con cui sei collegato: tienila come principale e unisci l’altra dentro di lei.');
    const nomi = await c.env.DB.prepare('SELECT id, nome, cognome FROM utenti WHERE id IN (?, ?)')
      .bind(id, altro)
      .all<{ id: number; nome: string; cognome: string }>();
    const nome = (x: number) => {
      const r = nomi.results.find((n) => n.id === x);
      return r ? `${r.nome} ${r.cognome}` : '';
    };
    const voce = voceRegistro(c.env.DB, c.var.io.id, 'account', nome(id), `unita la riga di ${nome(altro)}`);
    if (!(await unisci(c.env.DB, id, altro, [voce]))) return errore('Socio non trovato.', 404);
    return json({ ok: true });
  });

  // ----- possibili doppioni segnati come "non doppioni" (change doppioni-scartati) -----
  app.get('/api/admin/doppioni-scartati', async (c) => {
    const { results } = await c.env.DB.prepare('SELECT a, b FROM doppioni_scartati ORDER BY a, b').all<{
      a: number;
      b: number;
    }>();
    return json(results);
  });

  app.post('/api/admin/doppioni-scartati', async (c) => {
    const scelti = (await leggi(c, scartaDoppioniZ)).ids.filter((x): x is number => x !== null);
    const ids = [...new Set(scelti)].sort((x, y) => x - y);
    if (ids.length < 2) return errore('Scegli almeno due righe diverse.');
    const trovati = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM utenti WHERE id IN (SELECT value FROM json_each(?))',
    )
      .bind(JSON.stringify(ids))
      .first<{ n: number }>();
    if ((trovati?.n ?? 0) !== ids.length) return errore('Socio non trovato.', 404);
    const istr: D1PreparedStatement[] = [];
    for (const [i, a] of ids.entries())
      for (const b of ids.slice(i + 1))
        istr.push(
          c.env.DB.prepare('INSERT OR IGNORE INTO doppioni_scartati (a, b, autore_id) VALUES (?, ?, ?)').bind(
            a,
            b,
            c.var.io.id,
          ),
        );
    await c.env.DB.batch(istr);
    return json({ ok: true });
  });

  app.delete('/api/admin/doppioni-scartati', async (c) => {
    await c.env.DB.prepare('DELETE FROM doppioni_scartati').run();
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
      b.ore,
      b.descrizione,
      b.posti,
      b.aperto_non_soci,
      b.prezzo,
      b.scadenza,
      b.lista_attesa,
      b.conferma_subentro,
    ];
    if (b.id) {
      const id = Number(b.id);
      if (b.bozza === 1) {
        // un'uscita con iscritti non può sparire dal calendario: si usa "Annullata" (change uscite-guidate)
        const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?')
          .bind(id)
          .first<{ n: number }>();
        if (n?.n) return errore("L'uscita ha già degli iscritti: non può tornare bozza.");
      }
      const prima = await c.env.DB.prepare(
        `SELECT titolo, tipo, data, ora, ritrovo, difficolta, km, dislivello, ore, descrizione, posti, aperto_non_soci, prezzo,
           scadenza, lista_attesa, conferma_subentro, bozza, contatto_giorno, iscrizioni_dal, percorso_dati FROM eventi WHERE id = ?`,
      )
        .bind(id)
        .first<Box & { data: string; iscrizioni_dal: string | null }>();
      if (!prima) return errore('Uscita non trovata.', 404);
      // il modulo riscrive tutti i campi: se intanto sono cambiati, coprirebbe il lavoro di un altro
      const { letta } = b;
      if (letta && Object.entries(prima).some(([k, v]) => k in letta && letta[k] !== v))
        return errore(
          'Questa uscita è cambiata dopo che l’hai aperta: ricarica la pagina per vedere i dati di adesso.',
          409,
        );
      await c.env.DB.prepare(
        'UPDATE eventi SET titolo=?, tipo=?, data=?, ora=?, ritrovo=?, difficolta=?, km=?, dislivello=?, ore=?, descrizione=?, posti=?, aperto_non_soci=?, prezzo=?, scadenza=?, lista_attesa=?, conferma_subentro=?, bozza=COALESCE(?, bozza) WHERE id=?',
      )
        .bind(...v, b.bozza ?? null, id)
        .run();
      // contatto del giorno solo se la richiesta lo porta (change giorno-uscita-zaino)
      if (b.contatto_giorno !== undefined)
        await c.env.DB.prepare('UPDATE eventi SET contatto_giorno = ? WHERE id = ?').bind(b.contatto_giorno, id).run();
      // box del percorso (change uscita-dalle-box): si salvano e la pagina dell'uscita si riallinea da sola
      if (b.percorso_dati !== undefined) await salvaPercorso(c.env.DB, id, prima, b, c.var.io.id);
      // apertura delle iscrizioni solo se la richiesta la porta; spostata più avanti, chi aveva chiesto l'avviso lo
      // riceve di nuovo (change avvisami-iscrizioni)
      if (b.iscrizioni_dal !== undefined) {
        await c.env.DB.prepare('UPDATE eventi SET iscrizioni_dal = ? WHERE id = ?').bind(b.iscrizioni_dal, id).run();
        if (b.iscrizioni_dal !== prima.iscrizioni_dal) await aperturaCambiata(c.env.DB, id, b.iscrizioni_dal);
      }
      // più posti (o nessun limite) fanno subentrare chi è in coda
      await promuoviDaCoda(c.env.DB, id);
      // data, ora o ritrovo cambiati: email agli iscritti e alla lista d'attesa (change avvisi-email-iscritti)
      const cambiata =
        prima.data !== b.data || (prima.ora ?? '') !== (b.ora ?? '') || (prima.ritrovo ?? '') !== (b.ritrovo ?? '');
      const avvisati = cambiata ? await accodaUscita(c.env.DB, id, 'cambio') : 0;
      return json({ ok: true, id, avvisati });
    }
    // la pagina preparata nel percorso "Nuova uscita" nasce pubblicata: la nasconde la bozza dell'uscita
    const blocchi = Array.isArray(b.pagina) ? pulisciBlocchi(b.pagina) : [];
    const nuova = await c.env.DB.prepare(
      'INSERT INTO eventi (titolo, tipo, data, ora, ritrovo, difficolta, km, dislivello, ore, descrizione, posti, aperto_non_soci, prezzo, scadenza, lista_attesa, conferma_subentro, bozza, pagina, pagina_pubblicata) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id',
    )
      .bind(...v, b.bozza ?? 0, blocchi.length ? JSON.stringify(blocchi) : null, blocchi.length ? 1 : 0)
      .first<{ id: number }>();
    if (nuova && b.contatto_giorno)
      await c.env.DB.prepare('UPDATE eventi SET contatto_giorno = ? WHERE id = ?')
        .bind(b.contatto_giorno, nuova.id)
        .run();
    if (nuova && b.percorso_dati)
      await c.env.DB.prepare('UPDATE eventi SET percorso_dati = ? WHERE id = ?')
        .bind(JSON.stringify(b.percorso_dati), nuova.id)
        .run();
    if (nuova && b.iscrizioni_dal)
      await c.env.DB.prepare('UPDATE eventi SET iscrizioni_dal = ? WHERE id = ?')
        .bind(b.iscrizioni_dal, nuova.id)
        .run();
    return json({ ok: true, id: nuova?.id });
  });

  // pubblica un'uscita salvata come bozza (change uscite-guidate)
  app.post(`/api/admin/eventi/${ID}/pubblica`, async (c) => {
    const r = await c.env.DB.prepare('UPDATE eventi SET bozza = 0 WHERE id = ? RETURNING id').bind(idDa(c)).first();
    if (!r) return errore('Uscita non trovata.', 404);
    return json({ ok: true });
  });

  // elenco del pannello, con le bozze: da oggi in poi, oppure tutte con ?passate=1 (change uscite-guidate)
  app.get('/api/admin/eventi', async (c) => {
    const passate = !!c.req.query('passate');
    // "oggi" in ora italiana, come nel calendario pubblico
    const { results } = await (
      passate
        ? c.env.DB.prepare(`${ELENCO_ADMIN} ORDER BY e.data DESC LIMIT 300`)
        : c.env.DB.prepare(`${ELENCO_ADMIN} WHERE e.data >= ? ORDER BY e.data, e.ora`).bind(oggiRoma())
    ).all();
    return json(results);
  });

  app.delete(`/api/admin/eventi/${ID}`, async (c) => {
    const id = idDa(c);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ?').bind(id),
      c.env.DB.prepare('DELETE FROM eventi WHERE id = ?').bind(id),
      cancellaVersioni(c.env.DB, 'uscita', String(id)),
    ]);
    return json({ ok: true });
  });

  // avvisi email dell'uscita per la finestra degli iscritti (change avvisi-email-iscritti)
  app.get(`/api/admin/eventi/${ID}/avvisi-email`, async (c) => json(await riepilogoAvvisi(c.env, idDa(c))));

  // comunicazioni ai partecipanti inviate dal sito (change comunicazioni-dal-sito)
  app.get(`/api/admin/eventi/${ID}/comunicazioni`, async (c) => json(await statoComunicazioni(c.env, idDa(c))));
  app.post(`/api/admin/eventi/${ID}/comunicazioni`, async (c) => {
    const b = await leggi(c, comunicazioneZ);
    const r = await inviaComunicazione(c.env, idDa(c), c.var.io.id, b.oggetto, b.testo, b.segna);
    return r.ok ? json(r) : errore(r.errore, r.stato);
  });
  // la finestra aperta chiede un altro giro di email finché ce ne sono in coda: ogni richiesta ha le sue sottorichieste
  app.post(`/api/admin/eventi/${ID}/comunicazioni/continua`, async (c) => {
    const in_coda = await inCodaComunicazioni(c.env.DB, idDa(c));
    if (in_coda) segnalaInvio();
    return json({ in_coda });
  });

  app.get(`/api/admin/eventi/${ID}/iscritti`, async (c) => {
    await scadiConferme(c.env.DB);
    const { results } = await c.env.DB.prepare(
      `SELECT i.id, COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome,
              COALESCE(u.telefono, i.telefono_ospite) AS telefono, COALESCE(u.email, i.email_ospite) AS email,
              i.utente_id IS NULL AS ospite, i.auto, i.posti_auto, i.note,
              i.in_attesa, ${POSIZIONE_SQL} AS posizione, i.subentrato, i.conferma_entro, i.creato,
              i.da_verificare, i.verifica_entro,
              -- strumenti del direttivo (change strumenti-direttivo)
              i.utente_id, i.assente, i.nota_direttivo, i.disdetto, i.partenza, i.passaggio_id,
              u.socio, u.scadenza, u.quota_anno, u.numero_tessera, u.ritrovo_abituale, u.passaggio_abituale,
              -- solo il direttivo vede avatar, zona di partenza e contatto di emergenza dei soci (change area-socio-arricchita)
              u.avatar, u.zona_partenza, u.emergenza_nome, u.emergenza_telefono,
              CASE WHEN i.utente_id IS NOT NULL THEN
                (SELECT COUNT(DISTINCT e2.id) FROM iscrizioni i2 JOIN eventi e2 ON e2.id = i2.evento_id
                 WHERE i2.utente_id = i.utente_id AND ${uscitaFatta('i2', 'e2')})
              WHEN COALESCE(i.email_ospite, '') <> '' THEN
                (SELECT COUNT(DISTINCT e2.id) FROM iscrizioni i2 JOIN eventi e2 ON e2.id = i2.evento_id
                 WHERE i2.email_ospite = i.email_ospite AND ${uscitaFatta('i2', 'e2')})
              ELSE 0 END AS uscite_fatte
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id = ? ORDER BY i.in_attesa, i.disdetto IS NOT NULL, i.creato, i.id`,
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

  // il direttivo conferma il posto al posto del socio subentrato (change lista-attesa) o dell'ospite che non riesce a
  // farlo dall'email: questo solo con `ospite: true`, che il pannello manda e il connettore per assistenti AI no
  // (change ospite-conferma-posto)
  app.post(`/api/admin/iscrizioni/${ID}/conferma`, async (c) => {
    const { ospite } = await corpoGrezzo(c);
    const i = await c.env.DB.prepare(
      `UPDATE iscrizioni SET conferma_entro = NULL, da_verificare = CASE WHEN ?2 THEN 0 ELSE da_verificare END,
              verifica_entro = CASE WHEN ?2 THEN NULL ELSE verifica_entro END WHERE id = ?1
       RETURNING evento_id, in_attesa`,
    )
      .bind(idDa(c), ospite === true ? 1 : 0)
      .first<{ evento_id: number; in_attesa: number }>();
    if (i?.in_attesa) await promuoviDaCoda(c.env.DB, i.evento_id);
    return json({ ok: true });
  });

  // ----- pagine delle uscite e foto -----
  app.post(`/api/admin/eventi/${ID}/pagina`, async (c) => {
    const b = await leggi(c, paginaZ);
    const blocchi = pulisciBlocchi(b.blocchi);
    // salvataggio diretto (pagina e visibilità insieme): non resta nessuna bozza in sospeso
    await c.env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_bozza = NULL, pagina_pubblicata = ? WHERE id = ?')
      .bind(JSON.stringify(blocchi), b.pubblicata ? 1 : 0, idDa(c))
      .run();
    return json({ ok: true, blocchi });
  });

  app.get(`/api/admin/eventi/${ID}/bozza`, async (c) => {
    const e = await c.env.DB.prepare(
      'SELECT pagina, pagina_bozza, pagina_pubblicata, in_modifica_da, in_modifica_dal FROM eventi WHERE id = ?',
    )
      .bind(idDa(c))
      .first<{
        pagina: string | null;
        pagina_bozza: string | null;
        pagina_pubblicata: number;
        in_modifica_da: number | null;
        in_modifica_dal: string | null;
      }>();
    if (!e) return errore('Uscita non trovata.', 404);
    // la bozza separata dalla versione visibile (change pagine-modificabili): l'editor parte dalla bozza
    return json({
      blocchi: leggiBlocchi(e.pagina_bozza ?? e.pagina),
      pubblicata: !!e.pagina_pubblicata,
      pubblicati: e.pagina_pubblicata ? leggiBlocchi(e.pagina) : null,
      modifiche: e.pagina_bozza !== null,
      versione: await versioneUscita(e),
      // un altro membro del direttivo ha salvato da poco (change storico-pagine)
      in_modifica: await inModifica(c.env.DB, e.in_modifica_da, e.in_modifica_dal, c.var.io.id),
    });
  });

  app.get('/api/admin/pagine', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT id, titolo, tipo, data, pagina_pubblicata FROM eventi WHERE COALESCE(pagina_bozza, pagina) IS NOT NULL AND COALESCE(pagina_bozza, pagina) != '[]' ORDER BY data DESC LIMIT 300`,
    ).all();
    return json(results);
  });

  app.post('/api/admin/foto', async (c) => {
    if (!c.env.FOTO) return errore('Archivio foto non configurato: crea il bucket R2 (vedi LEGGIMI).', 500);
    const tipo = (c.req.header('content-type') || '').split(';')[0] ?? '';
    const estensioni: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    const est = estensioni[tipo];
    if (!est) return errore('Formato non supportato: usa JPG, PNG o WebP.');
    // dimensione dichiarata controllata prima di leggere il corpo, primi byte coerenti col tipo (revisione del 16 dicembre)
    if (Number(c.req.header('content-length') ?? 0) > MAX_FILE) return errore('Foto troppo grande (max 5 MB).');
    const dati = await c.req.arrayBuffer();
    if (dati.byteLength > MAX_FILE) return errore('Foto troppo grande (max 5 MB).');
    if (!contenutoCoerente(tipo, new Uint8Array(dati, 0, Math.min(16, dati.byteLength))))
      return errore('Il file non è una foto JPG, PNG o WebP.');
    if (await frenoR2(c.env, c.req.url))
      return errore('Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita.', 503);
    const nome = crypto.randomUUID() + '.' + est;
    await c.env.FOTO.put('foto/' + nome, dati, { httpMetadata: { contentType: tipo } });
    return json({ ok: true, url: '/foto/' + nome });
  });

  // traccia GPX del blocco "Traccia GPX" (change traccia-gpx): i numeri e il profilo li calcola l'editor, qui solo il file
  app.post('/api/admin/tracce', async (c) => {
    if (!c.env.FOTO) return errore('Archivio file non configurato: crea il bucket R2 (vedi LEGGIMI).', 500);
    if (Number(c.req.header('content-length') ?? 0) > MAX_FILE) return errore('Traccia troppo grande (max 5 MB).');
    const dati = await c.req.arrayBuffer();
    if (dati.byteLength > MAX_FILE) return errore('Traccia troppo grande (max 5 MB).');
    const testo = new TextDecoder().decode(dati);
    if (!/<gpx[\s>]/.test(testo.slice(0, 4096))) return errore('Il file non è un GPX valido.');
    // l'editor prepara un file con i soli punti: uno con altro viene da una pagina aperta prima dell'aggiornamento
    if (!soloPercorso(testo)) return errore('Il file ha dati in più del percorso: ricarica la pagina e riprova.');
    if (await frenoR2(c.env, c.req.url))
      return errore('Caricamento sospeso: quota gratuita di Cloudflare quasi esaurita.', 503);
    const nome = crypto.randomUUID() + '.gpx';
    await c.env.FOTO.put('tracce/' + nome, dati, { httpMetadata: { contentType: 'application/gpx+xml' } });
    return json({ ok: true, url: '/tracce/' + nome });
  });

  // ----- foto non usate (change manutenzione-codice): elenco ed eliminazione manuale -----
  app.get('/api/admin/foto-non-usate', async (c) => {
    if (!c.env.FOTO) return json({ configurato: false, foto: [], totale: 0, spazio: 0 });
    if (!(await funzioneAccesa(c.env.DB, 'foto_non_usate')))
      return errore('La funzione "Foto non usate" è spenta.', 403);
    return json({ configurato: true, ...(await fotoNonUsate(c.env.FOTO, c.env.DB)) });
  });

  app.delete('/api/admin/foto/:nome', async (c) => {
    if (!c.env.FOTO) return errore('Archivio foto non configurato.', 500);
    if (!(await funzioneAccesa(c.env.DB, 'foto_non_usate')))
      return errore('La funzione "Foto non usate" è spenta.', 403);
    const nome = c.req.param('nome');
    const problema = await eliminaFoto(c.env.FOTO, c.env.DB, nome, c.req.url);
    if (problema) return errore(problema);
    await c.env.DB.batch([voceRegistro(c.env.DB, c.var.io.id, 'foto', nome, 'foto non usata eliminata')]);
    return json({ ok: true });
  });

  // ----- consumi dell'account Cloudflare (change controllo-consumi) -----
  app.get('/api/admin/consumi', async (c) => json(await leggiConsumi(c.env, c.req.url)));
  // ----- copie settimanali del database su R2 e Drive (change copie-database) -----
  app.get('/api/admin/copie-database', async (c) => json(await statoCopie(c.env)));
  // ----- minuti e spesa di GitHub Actions (change consumi-github-actions) -----
  app.get('/api/admin/consumi-github', async (c) => json(await leggiConsumiGithub(c.env, c.req.url)));

  // ----- proposte, documenti, avvisi -----
  app.get('/api/admin/proposte', async (c) => {
    const { results } = await c.env.DB.prepare(
      // idee dei soci (change area-soci-nuove-funzioni): prima le nuove da leggere, poi le visibili ai soci per voti
      `SELECT p.*, u.nome || ' ' || u.cognome AS autore, u.email, u.telefono,
              (SELECT COUNT(*) FROM voti_idee v WHERE v.proposta_id = p.id) AS voti
       FROM proposte p JOIN utenti u ON u.id = p.utente_id
       ORDER BY CASE p.stato WHEN 'nuova' THEN 0 WHEN 'pubblicata' THEN 1 ELSE 2 END,
                CASE WHEN p.stato = 'pubblicata' THEN voti ELSE 0 END DESC, COALESCE(p.deciso, p.creato) DESC`,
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

/** Colonne utili mancanti nel foglio, soci attivi senza scadenza (change strumenti-direttivo) o senza anno di quota. */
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
      `SELECT numero_tessera, nome, cognome, scadenza IS NULL AS senza_scadenza, quota_anno IS NULL AND socio = 1 AS senza_quota
       FROM utenti WHERE attivo = 1 AND (scadenza IS NULL OR quota_anno IS NULL)
       ORDER BY CAST(numero_tessera AS INTEGER), cognome, nome`,
    )
    .all<{
      numero_tessera: string | null;
      nome: string;
      cognome: string;
      senza_scadenza: number;
      senza_quota: number;
    }>();
  const chi = (u: { numero_tessera: string | null; nome: string; cognome: string }) =>
    u.numero_tessera ? `n° ${u.numero_tessera}` : `${u.nome} ${u.cognome}`;
  return {
    colonneMancanti,
    senzaScadenza: results.filter((u) => u.senza_scadenza).map(chi),
    // data di tesseramento vuota o non leggibile nel Libro Soci (change quota-in-regola)
    senzaQuota: results.filter((u) => u.senza_quota).map(chi),
  };
}
