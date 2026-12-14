import type { RigaEvento } from '../shared/tipi';
import type { App } from './app';
import { funzioneAccesa } from './funzioni';
import { casualeUrl } from './lib/google';
import { ics } from './lib/ics';
import { json } from './lib/risposte';

// Calendario personale del socio: solo le uscite a cui è iscritto (change calendario-personale, spec calendario-ics).

const NON_TROVATO = () => new Response('Calendario non trovato', { status: 404 });
const indirizzo = (origine: string, codice: string | null) => (codice ? `${origine}/calendario/${codice}.ics` : null);

/** Indirizzo pubblico, prima del login: il codice nell'indirizzo è l'unica protezione. */
export function rotteCalendarioPubblico(app: App): void {
  app.on(['GET', 'HEAD'], '/calendario/:file{[A-Za-z0-9_-]{43}\\.ics}', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'calendario_personale'))) return NON_TROVATO();
    const codice = c.req.param('file').slice(0, -4);
    const u = await c.env.DB.prepare('SELECT id FROM utenti WHERE calendario_token = ? AND attivo = 1')
      .bind(codice)
      .first<{ id: number }>();
    if (!u) return NON_TROVATO();
    const { results } = await c.env.DB.prepare(
      `SELECT e.*, i.in_attesa FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.utente_id = ? AND i.disdetto IS NULL AND e.data >= date('now','-60 day') ORDER BY e.data`,
    )
      .bind(u.id)
      .all<RigaEvento & { in_attesa: number }>();
    const eventi = results.map((e) => (e.in_attesa ? { ...e, titolo: "In lista d'attesa: " + e.titolo } : e));
    return new Response(ics(eventi, new URL(c.req.url).origin, 'Tre Quinti Trekking - I miei eventi'), {
      headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900' },
    });
  });
}

/** API del socio collegato (dopo richiediLogin). */
export function rotteCalendarioPersonale(app: App): void {
  app.get('/api/calendario-personale', async (c) => {
    const r = await c.env.DB.prepare('SELECT calendario_token AS codice FROM utenti WHERE id = ?')
      .bind(c.var.io.id)
      .first<{ codice: string | null }>();
    return json({ url: indirizzo(new URL(c.req.url).origin, r?.codice ?? null) });
  });

  // crea il link, o lo cambia: il vecchio smette subito di funzionare
  app.post('/api/calendario-personale', async (c) => {
    const codice = casualeUrl();
    await c.env.DB.prepare('UPDATE utenti SET calendario_token = ? WHERE id = ?').bind(codice, c.var.io.id).run();
    return json({ url: indirizzo(new URL(c.req.url).origin, codice) });
  });

  app.delete('/api/calendario-personale', async (c) => {
    await c.env.DB.prepare('UPDATE utenti SET calendario_token = NULL WHERE id = ?').bind(c.var.io.id).run();
    return json({ url: null });
  });
}
