// Statistiche e assistente "Prossima uscita" (change strumenti-direttivo, gruppo 4). Tutto sotto /api/admin/.

import type { UscitaNota } from '../../shared/assistente';
import { differenzeWrappedZ } from '../../shared/schemi';
import { oggiRoma } from '../../shared/testo';
import { leggi, type App } from '../app';
import { errore, json } from '../lib/risposte';
import { riepilogoGradimento } from '../gradimento';
import { leggiSchedeTecniche } from '../statistiche';
import {
  applicaDifferenze,
  CHIAVE_DIFFERENZE,
  differenzeWrapped,
  salvaNumeroDifferenze,
  statisticheSito,
  wrappedAttivo,
} from '../wrapped';

interface EventoDb {
  id: number;
  titolo: string;
  data: string;
  tipo: string;
  stato: string;
  km: number | null;
  dislivello: number | null;
  validi: number;
  /** validi non segnati assenti (change registro-presenze) */
  presenti: number;
}

const EVENTI = `SELECT e.id, e.titolo, e.data, e.tipo, e.stato, e.km, e.dislivello,
    (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL) AS validi,
    (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL
       AND i.assente = 0) AS presenti
  FROM eventi_pubblicati e`;

export function rotteStatistiche(app: App): void {
  // gradimento delle uscite, senza nomi (change gradimento-uscite, spec statistiche-uscite)
  app.get('/api/admin/gradimento', async (c) => json(await riepilogoGradimento(c.env.DB)));

  // statistiche dal database, storico importato compreso (change wrapped-dal-sito)
  app.get('/api/admin/statistiche', async (c) => json(await statisticheSito(c.env.DB)));

  // differenze tra foglio Wrapped e sito; ?aggiorna=1 rilegge il foglio senza cache
  app.get('/api/admin/wrapped/differenze', async (c) => {
    const d = await differenzeWrapped(c.env, !!c.req.query('aggiorna'));
    // l'avviso della scheda Uscite segue l'ultimo controllo fatto
    if (d.attivo && !d.messaggio) await salvaNumeroDifferenze(c.env.DB, d.differenze.length);
    return json(d);
  });

  app.post('/api/admin/wrapped/differenze', async (c) => {
    const b = await leggi(c, differenzeWrappedZ);
    if (!b.scelte.length) return errore('Nessuna scelta.');
    try {
      const esito = await applicaDifferenze(c.env, b.scelte, c.var.io.id);
      const d = await differenzeWrapped(c.env);
      if (d.attivo && !d.messaggio) await salvaNumeroDifferenze(c.env.DB, d.differenze.length);
      return json({ ...esito, ...d });
    } catch (e) {
      return errore(e instanceof Error ? e.message : 'Foglio Wrapped non raggiungibile.');
    }
  });

  // card della scheda Uscite: numero di differenze dell'ultimo controllo, senza leggere il foglio
  app.get('/api/admin/wrapped/avviso', async (c) => {
    if (!(await wrappedAttivo(c.env))) return json({ differenze: 0 });
    const r = await c.env.DB.prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
      .bind(CHIAVE_DIFFERENZE)
      .first<{ valore: string }>();
    return json({ differenze: Number(r?.valore ?? 0) || 0 });
  });

  app.get('/api/admin/assistente', async (c) => {
    const forza = !!c.req.query('aggiorna');
    const schede = await leggiSchedeTecniche(c.env, forza);
    const { results } = await c.env.DB.prepare(`${EVENTI} WHERE e.tipo = 'escursione' ORDER BY e.data`).all<EventoDb>();
    const oggi = oggiRoma();
    // presenze dal database, storico importato compreso (change wrapped-dal-sito)
    const uscite: UscitaNota[] = results.map((e) =>
      e.stato
        ? { data: e.data, nome: e.titolo, presenti: null, stato: e.stato, iscritti: e.validi }
        : { data: e.data, nome: e.titolo, presenti: e.data < oggi ? e.presenti || null : null, stato: null },
    );
    return json({ schede, statistiche: true, uscite });
  });
}
