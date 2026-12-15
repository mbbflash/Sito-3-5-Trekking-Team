// Statistiche e assistente "Prossima uscita" (change strumenti-direttivo, gruppo 4). Tutto sotto /api/admin/.

import type { UscitaNota } from '../../shared/assistente';
import { aggiungiStatisticheZ } from '../../shared/schemi';
import { grafiaNelFoglio, usciteMancanti } from '../../shared/statistiche';
import { oggiRoma } from '../../shared/testo';
import { leggi, type App } from '../app';
import { errore, json } from '../lib/risposte';
import { voceRegistro } from '../registro';
import { riepilogoGradimento } from '../gradimento';
import { aggiungiPresenze, leggiSchedeTecniche, leggiStatistiche } from '../statistiche';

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

  app.get('/api/admin/statistiche', async (c) => json(await leggiStatistiche(c.env, !!c.req.query('aggiorna'))));

  app.get('/api/admin/statistiche/mancanti', async (c) => {
    const s = await leggiStatistiche(c.env);
    if (!s.configurato || s.messaggio) return json({ configurato: s.configurato, messaggio: s.messaggio, uscite: [] });
    const { results } = await c.env.DB.prepare(
      `${EVENTI} WHERE e.data < date('now') ORDER BY e.data DESC LIMIT 300`,
    ).all<EventoDb>();
    const anni = new Set(s.anni);
    const primo = s.anni.length ? Math.min(...s.anni) : Number(oggiRoma().slice(0, 4));
    const mancanti = usciteMancanti(results, s.righe, oggiRoma()).filter((e) => Number(e.data.slice(0, 4)) >= primo);
    const nomi = [...new Set(s.righe.map((r) => r.socio))];
    const uscite = [];
    for (const e of mancanti.slice(0, 20)) {
      // gli iscritti validi non segnati assenti nel registro presenze (change registro-presenze)
      const { results: chi } = await c.env.DB.prepare(
        `SELECT COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome
         FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
         WHERE i.evento_id = ? AND i.in_attesa = 0 AND i.disdetto IS NULL AND i.assente = 0
         ORDER BY i.creato, i.id`,
      )
        .bind(e.id)
        .all<{ nome: string }>();
      uscite.push({
        id: e.id,
        titolo: e.titolo,
        data: e.data,
        km: e.km ?? 0,
        dislivello: e.dislivello ?? 0,
        scheda: anni.has(Number(e.data.slice(0, 4))),
        persone: chi.map((x) => grafiaNelFoglio(x.nome, nomi)),
      });
    }
    return json({ configurato: true, uscite, nomi });
  });

  app.post('/api/admin/statistiche/aggiungi', async (c) => {
    const b = await leggi(c, aggiungiStatisticheZ);
    const righe = b.righe.filter((r) => r.socio);
    if (!righe.length) return errore('Nessuna riga da scrivere.');
    const e = await c.env.DB.prepare('SELECT titolo, data, stato FROM eventi WHERE id = ?')
      .bind(b.evento_id)
      .first<{ titolo: string; data: string; stato: string }>();
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.stato) return errore('Le uscite rimandate o annullate non vanno nel foglio.');
    const s = await leggiStatistiche(c.env);
    const nomi = [...new Set(s.righe.map((r) => r.socio))];
    const esito = await aggiungiPresenze(
      c.env,
      { data: e.data, nome: e.titolo },
      righe.map((r) => ({ ...r, socio: grafiaNelFoglio(r.socio, nomi) })),
    ).catch(() => ({ ok: false as const, errore: 'Foglio statistiche non raggiungibile.' }));
    if (!esito.ok) return errore(esito.errore);
    await voceRegistro(
      c.env.DB,
      c.var.io.id,
      'foglio_statistiche',
      `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`,
      `${esito.scritte} righe`,
    ).run();
    return json(esito);
  });

  app.get('/api/admin/assistente', async (c) => {
    const forza = !!c.req.query('aggiorna');
    const [schede, s] = await Promise.all([leggiSchedeTecniche(c.env, forza), leggiStatistiche(c.env, forza)]);
    const { results } = await c.env.DB.prepare(`${EVENTI} WHERE e.tipo = 'escursione' ORDER BY e.data`).all<EventoDb>();
    const oggi = oggiRoma();
    const uscite: UscitaNota[] = [];
    // presenze vere dal foglio statistiche, una per uscita
    const dalFoglio = new Map<string, UscitaNota>();
    for (const r of s.righe) {
      if (!r.data) continue;
      const k = `${r.data}|${r.nome.toLowerCase()}`;
      const u = dalFoglio.get(k);
      if (u) u.presenti = (u.presenti ?? 0) + 1;
      else dalFoglio.set(k, { data: r.data, nome: r.nome, presenti: 1, stato: null });
    }
    const dateFoglio = new Set([...dalFoglio.values()].map((u) => u.data));
    uscite.push(...[...dalFoglio.values()].filter((u) => !/\b(rimandat|annullat|cancellat)[aoie]\b/i.test(u.nome)));
    for (const e of results) {
      if (e.stato) uscite.push({ data: e.data, nome: e.titolo, presenti: null, stato: e.stato, iscritti: e.validi });
      else if (!dateFoglio.has(e.data))
        uscite.push({ data: e.data, nome: e.titolo, presenti: e.data < oggi ? e.presenti || null : null, stato: null });
    }
    return json({ schede, statistiche: s.configurato && !s.messaggio, uscite });
  });
}
