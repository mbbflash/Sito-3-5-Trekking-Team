import { messaggioApertura, nonAncoraAperte } from '../../shared/apertura';
import { ospiteZ } from '../../shared/schemi';
import { casella, emailValida, nomeValido, oggiRoma } from '../../shared/testo';
import type { RigaEvento } from '../../shared/tipi';
import { idDa, leggi, type App } from '../app';
import { serviFoto } from '../foto';
import { ics } from '../lib/ics';
import { OFFLINE, errore, json } from '../lib/risposte';
import { contaInvio, indirizzoDi, reteDi, utenteCorrente } from '../lib/sessione';
import { CAMPO_TURNSTILE, ERRORE_TURNSTILE, passaTurnstile } from '../lib/turnstile';
import { dallaCache } from '../lib/cache';
import { PIENO_SQL, alCompleto, lunghezzaCoda, promuoviDaCoda, scadiConferme } from '../lista-attesa';
import { PRESENZE_CHIUSE, iscrizioneFerma } from '../uscite-fatte';
import { accodaConfermaIscrizione, ripetiConfermaOspite, verificaOspitiAttiva } from '../avvisi';
import { accodaConferma, leggiLinkCancella } from '../conferme';
import { emailConfigurata } from '../lib/email';
import { corpoGrezzo } from '../app';
import { socioDelCodice } from '../amici';

// Spec sito-pubblico, adesione-soci (richiesta), iscrizioni-uscite (ospite), pagine-uscite (lettura), calendario-ics.

/** Iscrizioni di ospiti accettate in un'ora dallo stesso indirizzo IP (change moduli-anti-robot). */
export const INVII_OSPITE_ORA = 20;

export function rottePubbliche(app: App): void {
  app.get('/foto/:nome{[a-z0-9-]+\\.(jpg|png|webp)}', async (c) => {
    if (!c.env.FOTO) return new Response('Archivio foto non configurato', { status: 404 });
    // dalla cache di Cloudflare quando c'è (change manutenzione-codice)
    return serviFoto(c.env.FOTO, c.req.param('nome'), c.req.raw, (p) => c.executionCtx.waitUntil(p));
  });

  // file delle tracce GPX delle uscite (change traccia-gpx): sempre da scaricare, mai da aprire nel browser
  app.get('/tracce/:nome{[a-z0-9-]+\\.gpx}', async (c) => {
    if (!c.env.FOTO) return new Response('Archivio non configurato', { status: 404 });
    const o = await c.env.FOTO.get('tracce/' + c.req.param('nome'));
    if (!o) return new Response('Traccia non trovata', { status: 404 });
    return new Response(o.body, {
      headers: {
        'content-type': 'application/gpx+xml',
        'content-disposition': 'attachment; filename="traccia.gpx"',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
  });

  // i calendari dei telefoni lo rileggono di continuo, uguale per tutti: 5 minuti in cache (change rifiniture-backend)
  app.on(['GET', 'HEAD'], '/calendario.ics', (c) =>
    dallaCache(
      c.req.raw,
      (p) => c.executionCtx.waitUntil(p),
      async () => {
        const { results } = await c.env.DB.prepare(
          "SELECT * FROM eventi_pubblicati WHERE data >= date('now','-60 day') ORDER BY data",
        ).all<RigaEvento>();
        return new Response(ics(results, new URL(c.req.url).origin), {
          headers: { 'content-type': 'text/calendar; charset=utf-8' },
        });
      },
    ),
  );

  // File .ics di un solo evento, dal pulsante "Aggiungi al calendario" della sua pagina (change pagina-evento-strumenti)
  app.on(['GET', 'HEAD'], '/eventi/:file{[0-9]+\\.ics}', async (c) => {
    const id = Number(c.req.param('file').replace('.ics', ''));
    const e = await c.env.DB.prepare('SELECT * FROM eventi_pubblicati WHERE id = ?').bind(id).first<RigaEvento>();
    if (!e) return new Response('Evento non trovato', { status: 404 });
    return new Response(ics([e], new URL(c.req.url).origin), {
      headers: {
        'content-type': 'text/calendar; charset=utf-8',
        'content-disposition': `attachment; filename="evento-${id}.ics"`,
      },
    });
  });

  app.get('/api/eventi', async (c) => {
    await scadiConferme(c.env.DB);
    const { results } = await c.env.DB.prepare(
      `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.posti,
              e.aperto_non_soci, e.lista_attesa, e.conferma_subentro, e.prezzo, e.scadenza, e.pagina_pubblicata AS ha_pagina, e.stato,
              e.iscrizioni_dal,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1 AND i.disdetto IS NULL) AS in_attesa
       FROM eventi_pubblicati e WHERE e.data >= ? ORDER BY e.data, e.ora`,
    )
      // "oggi" in ora italiana: con date('now') (UTC) dopo mezzanotte restava in elenco l'uscita di ieri
      .bind(oggiRoma())
      .all();
    return json(results, 200, OFFLINE);
  });

  app.get('/api/numeri', async (c) => {
    const s = await c.env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM utenti WHERE attivo = 1) AS soci,
        (SELECT COUNT(*) FROM eventi_pubblicati WHERE tipo = 'escursione' AND data < ?1 AND stato = '') AS uscite,
        (SELECT COUNT(*) FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
          WHERE e.data < ?1 AND e.stato = '' AND i.in_attesa = 0 AND i.disdetto IS NULL) AS presenze,
        (SELECT MIN(substr(data, 1, 4)) FROM eventi_pubblicati WHERE tipo = 'escursione' AND data < ?1 AND stato = '')
          AS uscite_dal,
        (SELECT MIN(substr(e.data, 1, 4)) FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
          WHERE e.data < ?1 AND e.stato = '' AND i.in_attesa = 0 AND i.disdetto IS NULL) AS presenze_dal`,
    )
      .bind(oggiRoma())
      .first();
    return json(s, 200, { 'cache-control': 'public, max-age=600', ...OFFLINE });
  });

  app.get('/api/archivio', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT id, titolo, tipo, data, difficolta, km, dislivello, pagina_pubblicata AS ha_pagina, stato,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS partecipanti
       FROM eventi_pubblicati e WHERE data < ? ORDER BY data DESC LIMIT 300`,
    )
      .bind(oggiRoma())
      .all();
    // eventi passati: cambiano di rado, il browser li tiene 5 minuti (change foto-leggere)
    return json(results, 200, { 'cache-control': 'public, max-age=300', ...OFFLINE });
  });

  // POST /api/richiesta è servita da src/worker/iscrizione.ts (modulo d'iscrizione).

  app.post('/api/eventi/:id{[0-9]+}/ospite', async (c) => {
    const ev = await c.env.DB.prepare('SELECT * FROM eventi_pubblicati WHERE id = ?').bind(idDa(c)).first<RigaEvento>();
    if (!ev || !ev.aperto_non_soci) return errore('Questa uscita è riservata ai soci.', 403);
    if (ev.data < oggiRoma()) return errore('Uscita già passata.');
    if (ev.stato) return errore(`Uscita ${ev.stato}: le iscrizioni sono chiuse.`);
    if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
    if (ev.partiti === ev.data) return errore(PRESENZE_CHIUSE);
    // iscrizioni che aprono più avanti (change avvisami-iscrizioni)
    if (ev.iscrizioni_dal && nonAncoraAperte(ev)) return errore(messaggioApertura(ev.iscrizioni_dal));
    const b = await leggi(c, ospiteZ);
    if (b.sito) return json({ ok: true });
    // al massimo 20 iscrizioni all'ora dallo stesso indirizzo, poi controllo anti-robot (change moduli-anti-robot)
    if (!(await contaInvio(c.env, 'ospite|' + reteDi(c.req.raw), INVII_OSPITE_ORA)))
      return errore("Troppi invii da questa rete. Riprova tra un'ora.", 429);
    if (!b.nome || !emailValida(b.email) || !b.privacy) return errore('Compila nome, email e accetta la privacy.');
    if (!nomeValido(b.nome)) return errore('Nel nome usa solo lettere, spazi, apostrofi, punti e trattini.');
    if (!(await passaTurnstile(c.env, b[CAMPO_TURNSTILE], indirizzoDi(c.req.raw))))
      return errore(ERRORE_TURNSTILE, 403);
    const coda = ev.lista_attesa === 'tutti';
    await promuoviDaCoda(c.env.DB, ev.id);
    // ospite arrivato dal link "Porta un amico" di un socio (change area-soci-nuove-funzioni)
    const amico = await socioDelCodice(c.env.DB, b.amico, b.email);
    // con le email accese il posto si conferma dal link ricevuto (change ospite-conferma-posto)
    const verifica = await verificaOspitiAttiva(c.env);
    // stessa casella scritta in un altro modo (maiuscole, "+", punti di Gmail): vale l'iscrizione che c'è già
    const stessa = casella(b.email);
    const { results: ospiti } = await c.env.DB.prepare(
      `SELECT id, email_ospite FROM iscrizioni
       WHERE evento_id = ? AND utente_id IS NULL AND disdetto IS NULL AND email_ospite IS NOT NULL`,
    )
      .bind(ev.id)
      .all<{ id: number; email_ospite: string }>();
    let gia = ospiti.find((o) => casella(o.email_ospite) === stessa)?.id ?? null;
    // posti, lista d'attesa e doppioni controllati nella stessa istruzione che scrive (change iscrizioni-atomiche)
    const ins = gia
      ? null
      : await c.env.DB.prepare(
          `INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite, note, in_attesa, partenza,
                                   amico_di, da_verificare)
           SELECT ?1, ?2, ?3, ?4, ?5, p.pieno, ?7, ?8, ?10 FROM (SELECT ${PIENO_SQL} AS pieno) p
           WHERE (NOT p.pieno OR ?9)
             AND NOT EXISTS (SELECT 1 FROM iscrizioni
                             WHERE evento_id = ?1 AND lower(email_ospite) = lower(?3) AND disdetto IS NULL)
           RETURNING id, in_attesa`,
        )
          .bind(
            ev.id,
            b.nome,
            b.email,
            b.telefono,
            b.note,
            ev.posti ?? 0,
            b.partenza ? 1 : 0,
            amico,
            coda && b.attesa ? 1 : 0,
            verifica ? 1 : 0,
          )
          .first<{ id: number; in_attesa: number }>();
    if (!ins && !gia)
      gia =
        (
          await c.env.DB.prepare(
            'SELECT id FROM iscrizioni WHERE evento_id = ? AND lower(email_ospite) = lower(?) AND disdetto IS NULL',
          )
            .bind(ev.id, b.email)
            .first<{ id: number }>()
        )?.id ?? null;
    if (verifica) {
      // la risposta è la stessa per un'iscrizione nuova e per una che c'era già: la differenza la dice solo l'email
      const piena = ins ? !!ins.in_attesa : await alCompleto(c.env.DB, ev.id, ev.posti);
      if (!ins && piena && !(coda && b.attesa)) return errore('Posti esauriti.');
      if (ins) await accodaConfermaIscrizione(c.env.DB, ins.id, 'iscrizione');
      else if (gia) await ripetiConfermaOspite(c.env.DB, gia);
      return json({ ok: true, da_confermare: true, email: true, ...(piena ? { in_attesa: true } : {}) });
    }
    if (!ins) return errore(gia ? 'Risulti già iscritto a questa uscita.' : 'Posti esauriti.');
    // email di conferma con il link per cancellare l'iscrizione (change email-conferme-iscrizioni)
    const email = (await accodaConfermaIscrizione(c.env.DB, ins.id, 'iscrizione')) && emailConfigurata(c.env);
    if (ins.in_attesa)
      return json({
        ok: true,
        in_attesa: true,
        posizione: await lunghezzaCoda(c.env.DB, ev.id),
        ...(email ? { email } : {}),
      });
    return json({ ok: true, ...(email ? { email } : {}) });
  });

  // Cancellazione dell'iscrizione dell'ospite con il link personale delle email (change email-conferme-iscrizioni,
  // spec iscrizioni-uscite "Disdetta dell'ospite con il link"). La pagina /disdici legge l'uscita con la GET e
  // cancella solo con la POST del pulsante: aprire il link non cambia nulla.
  const iscrizioneDelLink = async (env: Env, t: string | undefined) => {
    const l = await leggiLinkCancella(env, t);
    if (!l) return null;
    return env.DB.prepare(
      `SELECT i.id, i.evento_id, i.in_attesa, i.da_verificare, i.nome_ospite, i.email_ospite, e.titolo, e.data, e.ora, e.stato
       FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.id = ? AND i.utente_id IS NULL AND lower(i.email_ospite) = ?`,
    )
      .bind(l.i, l.e)
      .first<{
        id: number;
        evento_id: number;
        in_attesa: number;
        da_verificare: number;
        nome_ospite: string | null;
        email_ospite: string;
        titolo: string;
        data: string;
        ora: string | null;
        stato: string;
      }>();
  };
  const LINK_NON_VALIDO = "Il link non è valido o l'iscrizione è già stata cancellata.";

  app.get('/api/ospite/iscrizione', async (c) => {
    const i = await iscrizioneDelLink(c.env, c.req.query('t'));
    if (!i) return errore(LINK_NON_VALIDO, 404);
    return json(
      {
        titolo: i.titolo,
        data: i.data,
        ora: i.ora,
        stato: i.stato,
        in_attesa: !!i.in_attesa,
        da_confermare: !!i.da_verificare,
        // prima della conferma il nome non è ancora di chi apre il link
        nome: i.da_verificare ? '' : ((i.nome_ospite ?? '').trim().split(/\s+/)[0] ?? ''),
        passata: i.data < oggiRoma(),
      },
      200,
      { 'cache-control': 'no-store' },
    );
  });

  // Conferma del posto dallo stesso link personale, sempre con il pulsante (change ospite-conferma-posto)
  app.post('/api/ospite/conferma', async (c) => {
    const b = await corpoGrezzo(c);
    const i = await iscrizioneDelLink(c.env, typeof b.t === 'string' ? b.t : undefined);
    if (!i) return errore(LINK_NON_VALIDO, 404);
    if (i.data < oggiRoma()) return errore("L'uscita è già passata.");
    const ok = await c.env.DB.prepare(
      'UPDATE iscrizioni SET da_verificare = 0, verifica_entro = NULL WHERE id = ? AND da_verificare = 1 RETURNING id',
    )
      .bind(i.id)
      .first();
    // chi era in coda può subentrare subito, se nel frattempo si è liberato un posto; poi parte il riepilogo
    const subentrati = ok && i.in_attesa ? await promuoviDaCoda(c.env.DB, i.evento_id) : 0;
    const ora = await c.env.DB.prepare('SELECT in_attesa FROM iscrizioni WHERE id = ?')
      .bind(i.id)
      .first<{ in_attesa: number }>();
    // chi è appena subentrato riceve già l'email del posto libero
    if (ok && !(subentrati && !ora?.in_attesa)) await accodaConfermaIscrizione(c.env.DB, i.id, 'iscrizione');
    return json({ ok: true, in_attesa: !!ora?.in_attesa });
  });

  app.post('/api/ospite/disdici', async (c) => {
    const b = await corpoGrezzo(c);
    const i = await iscrizioneDelLink(c.env, typeof b.t === 'string' ? b.t : undefined);
    if (!i) return errore(LINK_NON_VALIDO, 404);
    if (i.data < oggiRoma()) return errore("L'uscita è già passata.");
    const tolta = await c.env.DB.prepare(
      `DELETE FROM iscrizioni WHERE id = ? AND NOT EXISTS (SELECT 1 FROM eventi_pubblicati e WHERE e.id = iscrizioni.evento_id
         AND ${iscrizioneFerma('iscrizioni')}) RETURNING in_attesa`,
    )
      .bind(i.id)
      .first<{ in_attesa: number }>();
    if (!tolta) {
      const resta = await c.env.DB.prepare('SELECT 1 FROM iscrizioni WHERE id = ?').bind(i.id).first();
      return resta ? errore(PRESENZE_CHIUSE) : errore(LINK_NON_VALIDO, 404);
    }
    const subentrati = tolta.in_attesa ? 0 : await promuoviDaCoda(c.env.DB, i.evento_id);
    const email =
      (await accodaConferma(c.env, i.email_ospite, {
        tipo: 'disdetta',
        dati: {
          nome: i.da_verificare ? '' : (i.nome_ospite ?? ''),
          titolo: i.titolo,
          data: i.data,
          inAttesa: !!tolta.in_attesa,
          subentro: subentrati > 0,
          ospite: true,
        },
      })) && emailConfigurata(c.env);
    return json({ ok: true, ...(email ? { email } : {}) });
  });

  app.get('/api/eventi/:id{[0-9]+}/pagina', async (c) => {
    await scadiConferme(c.env.DB);
    const e = await c.env.DB.prepare(
      // colonne elencate una per una: la bozza della pagina, chi la sta modificando, il contatto del giorno e i campi
      // del registro presenze non escono mai da questa rotta pubblica (spec pagine-uscite, "Pubblicazione")
      `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.posti,
              e.aperto_non_soci, e.lista_attesa, e.conferma_subentro, e.prezzo, e.scadenza, e.pagina, e.pagina_pubblicata,
              e.pagina_pubblicata AS ha_pagina, e.stato, e.bozza, e.iscrizioni_dal,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1 AND i.disdetto IS NULL) AS in_attesa
       FROM eventi e WHERE e.id = ?`, // anche le uscite in bozza, ma solo per il direttivo (controllo sotto)
    )
      .bind(idDa(c))
      .first<RigaEvento & { iscritti: number; in_attesa: number }>();
    if (!e) return errore('Pagina non trovata.', 404);
    const nascosta = !e.pagina_pubblicata || !!e.bozza;
    if (nascosta) {
      const chi = await utenteCorrente(c.req.raw, c.env);
      // con la password temporanea il direttivo non vede ancora nulla di riservato (change accessi-robusti)
      if (!chi || chi.ruolo !== 'direttivo' || chi.cambio_password) return errore('Pagina non trovata.', 404);
    }
    // il contatto del giorno non è tra le colonne lette: va solo agli iscritti, da /api/mie (change giorno-uscita-zaino)
    const { pagina, ...evento } = e;
    return json({ evento, blocchi: leggiBlocchi(pagina) }, 200, nascosta ? {} : OFFLINE);
  });
}

/** Blocchi salvati nel database; una pagina rovinata vale come pagina vuota. */
export function leggiBlocchi(pagina: string | null): unknown[] {
  try {
    const v: unknown = JSON.parse(pagina || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
