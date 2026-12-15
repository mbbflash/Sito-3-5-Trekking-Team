import { ospiteZ } from '../../shared/schemi';
import { emailValida, oggiRoma } from '../../shared/testo';
import type { RigaEvento } from '../../shared/tipi';
import { idDa, leggi, type App } from '../app';
import { ics } from '../lib/ics';
import { OFFLINE, errore, json } from '../lib/risposte';
import { contaInvio, utenteCorrente } from '../lib/sessione';
import { CAMPO_TURNSTILE, ERRORE_TURNSTILE, passaTurnstile } from '../lib/turnstile';
import { lunghezzaCoda, promuoviDaCoda, scadiConferme } from '../lista-attesa';

// Spec sito-pubblico, adesione-soci (richiesta), iscrizioni-uscite (ospite), pagine-uscite (lettura), calendario-ics.

/** Iscrizioni di ospiti accettate in un'ora dallo stesso indirizzo IP (change moduli-anti-robot). */
export const INVII_OSPITE_ORA = 20;

export function rottePubbliche(app: App): void {
  app.get('/foto/:nome{[a-z0-9-]+\\.(jpg|png|webp)}', async (c) => {
    if (!c.env.FOTO) return new Response('Archivio foto non configurato', { status: 404 });
    const o = await c.env.FOTO.get('foto/' + c.req.param('nome'));
    if (!o) return new Response('Foto non trovata', { status: 404 });
    return new Response(o.body, {
      headers: {
        'content-type': o.httpMetadata?.contentType || 'image/jpeg',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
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

  app.all('/calendario.ics', async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM eventi_pubblicati WHERE data >= date('now','-60 day') ORDER BY data",
    ).all<RigaEvento>();
    return new Response(ics(results, new URL(c.req.url).origin), {
      headers: { 'content-type': 'text/calendar; charset=utf-8' },
    });
  });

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
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1) AS in_attesa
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
          WHERE e.data < ?1 AND e.stato = '' AND i.in_attesa = 0 AND i.disdetto IS NULL) AS presenze`,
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
    return json(results, 200, OFFLINE);
  });

  // POST /api/richiesta è servita da src/worker/iscrizione.ts (modulo d'iscrizione).

  app.post('/api/eventi/:id{[0-9]+}/ospite', async (c) => {
    const ev = await c.env.DB.prepare('SELECT * FROM eventi_pubblicati WHERE id = ?').bind(idDa(c)).first<RigaEvento>();
    if (!ev || !ev.aperto_non_soci) return errore('Questa uscita è riservata ai soci.', 403);
    if (ev.data < oggiRoma()) return errore('Uscita già passata.');
    if (ev.stato) return errore(`Uscita ${ev.stato}: le iscrizioni sono chiuse.`);
    if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
    const b = await leggi(c, ospiteZ);
    if (b.sito) return json({ ok: true });
    // al massimo 20 iscrizioni all'ora dallo stesso indirizzo, poi controllo anti-robot (change moduli-anti-robot)
    const ip = c.req.header('cf-connecting-ip');
    if (!(await contaInvio(c.env, 'ospite|' + (ip ?? ''), INVII_OSPITE_ORA)))
      return errore("Troppi invii da questa rete. Riprova tra un'ora.", 429);
    if (!b.nome || !emailValida(b.email) || !b.privacy) return errore('Compila nome, email e accetta la privacy.');
    if (!(await passaTurnstile(c.env, b[CAMPO_TURNSTILE], ip))) return errore(ERRORE_TURNSTILE, 403);
    const coda = ev.lista_attesa === 'tutti';
    await promuoviDaCoda(c.env.DB, ev.id);
    const n = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ? AND in_attesa = 0 AND disdetto IS NULL',
    )
      .bind(ev.id)
      .first<{ n: number }>();
    const piena = !!ev.posti && (n?.n ?? 0) >= ev.posti;
    if (piena && !(coda && b.attesa)) return errore('Posti esauriti.');
    const doppia = await c.env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND email_ospite = ?')
      .bind(ev.id, b.email)
      .first();
    if (doppia) return errore('Risulti già iscritto a questa uscita.');
    await c.env.DB.prepare(
      'INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite, note, in_attesa, partenza) VALUES (?,?,?,?,?,?,?)',
    )
      .bind(ev.id, b.nome, b.email, b.telefono, b.note, piena ? 1 : 0, b.partenza ? 1 : 0)
      .run();
    if (piena) return json({ ok: true, in_attesa: true, posizione: await lunghezzaCoda(c.env.DB, ev.id) });
    return json({ ok: true });
  });

  app.get('/api/eventi/:id{[0-9]+}/pagina', async (c) => {
    await scadiConferme(c.env.DB);
    const e = await c.env.DB.prepare(
      `SELECT e.*, (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS iscritti,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 1) AS in_attesa
       FROM eventi e WHERE e.id = ?`, // anche le uscite in bozza, ma solo per il direttivo (controllo sotto)
    )
      .bind(idDa(c))
      .first<RigaEvento & { iscritti: number; in_attesa: number }>();
    if (!e) return errore('Pagina non trovata.', 404);
    const nascosta = !e.pagina_pubblicata || !!e.bozza;
    if (nascosta) {
      const chi = await utenteCorrente(c.req.raw, c.env);
      if (!chi || chi.ruolo !== 'direttivo') return errore('Pagina non trovata.', 404);
    }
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
