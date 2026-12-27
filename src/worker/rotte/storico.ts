import { pulisciBlocchi, pulisciPagina } from '../../shared/blocchi';
import { TITOLI_BASE, eBase } from '../../shared/pagine-predefinite';
import { corpoGrezzo, idDa, type App } from '../app';
import { errore, json } from '../lib/risposte';
import { batchSe } from '../lib/batch';
import { voceRegistro } from '../registro';
import { ALTRI, leggiRiga, pubblicataDi } from './pagine';
import { invariata, versioneUscita } from './pagine-uscite';
import { leggiBlocchi } from './pubbliche';

// Storico delle versioni pubblicate (change storico-pagine, spec pagine-sito "Storico delle versioni" e "Confronto
// e ripristino"). Solo direttivo: le rotte stanno sotto /api/admin/. Il ripristino scrive nella bozza e non pubblica.

const SLUG = ':slug{[a-z0-9-]{1,40}}';
const ID = ':id{[0-9]+}';

type RigaVersione = {
  id: number;
  tipo: 'pagina' | 'uscita';
  rif: string;
  titolo: string;
  blocchi: string;
  nota: string | null;
  creato: string;
  autore: string | null;
};

const ELENCO = `SELECT v.id, v.titolo, v.nota, v.creato, NULLIF(TRIM(COALESCE(u.nome, '') || ' ' || COALESCE(u.cognome, '')), '') AS autore
  FROM versioni_pagine v LEFT JOIN utenti u ON u.id = v.autore_id WHERE v.tipo = ? AND v.rif = ? ORDER BY v.id DESC LIMIT 100`;

export function rotteStorico(app: App): void {
  app.get(`/api/admin/pagine-sito/${SLUG}/versioni`, async (c) => {
    const { results } = await c.env.DB.prepare(ELENCO).bind('pagina', c.req.param('slug')).all();
    return json(results);
  });

  app.get(`/api/admin/eventi/${ID}/versioni`, async (c) => {
    const { results } = await c.env.DB.prepare(ELENCO)
      .bind('uscita', String(idDa(c)))
      .all();
    return json(results);
  });

  const leggiVersione = (db: D1Database, id: number) =>
    db
      .prepare(
        `SELECT v.*, NULLIF(TRIM(COALESCE(u.nome, '') || ' ' || COALESCE(u.cognome, '')), '') AS autore
         FROM versioni_pagine v LEFT JOIN utenti u ON u.id = v.autore_id WHERE v.id = ?`,
      )
      .bind(id)
      .first<RigaVersione>();

  app.get(`/api/admin/versioni/${ID}`, async (c) => {
    const v = await leggiVersione(c.env.DB, idDa(c));
    if (!v) return errore('Versione non trovata.', 404);
    const blocchi =
      v.tipo === 'pagina' ? pulisciPagina(v.rif, leggiBlocchi(v.blocchi)) : pulisciBlocchi(leggiBlocchi(v.blocchi));
    return json({
      id: v.id,
      tipo: v.tipo,
      rif: v.rif,
      titolo: v.titolo,
      nota: v.nota,
      creato: v.creato,
      autore: v.autore,
      blocchi,
    });
  });

  // copia la versione nella bozza: i visitatori vedono ancora la versione pubblicata finché non si preme Pubblica
  app.post(`/api/admin/versioni/${ID}/ripristina`, async (c) => {
    const v = await leggiVersione(c.env.DB, idDa(c));
    if (!v) return errore('Versione non trovata.', 404);
    const io = c.var.io.id;

    if (v.tipo === 'pagina') {
      const slug = v.rif;
      const r = await leggiRiga(c, slug);
      if (!r && !eBase(slug)) return errore('Pagina non trovata.', 404);
      const corpo = await corpoGrezzo(c);
      if (Number(corpo.versione) !== (r?.versione ?? 0)) return errore(ALTRI, 409);
      const blocchi = pulisciPagina(slug, leggiBlocchi(v.blocchi));
      const testoBlocchi = JSON.stringify(blocchi);
      const visibile = pubblicataDi(slug, r);
      const bozza = visibile && JSON.stringify(visibile) === testoBlocchi ? null : testoBlocchi;
      const versione = (r?.versione ?? 0) + 1;
      const titolo = r?.titolo ?? TITOLI_BASE[slug as keyof typeof TITOLI_BASE] ?? slug;
      const [fatto] = await c.env.DB.batch([
        r
          ? c.env.DB.prepare(
              "UPDATE pagine SET bozza = ?, versione = ?, modificata = datetime('now'), modificata_da = ? WHERE slug = ? AND versione = ?",
            ).bind(bozza, versione, io, slug, r.versione)
          : c.env.DB.prepare(
              "INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu, versione, modificata, modificata_da) VALUES (?, ?, ?, 1, 1, 1, datetime('now'), ?) ON CONFLICT(slug) DO NOTHING",
            ).bind(slug, titolo, bozza, io),
        voceRegistro(c.env.DB, io, 'pagina', titolo, 'versione ripristinata'),
      ]);
      if (!fatto?.meta.changes) return errore(ALTRI, 409);
      return json({ ok: true, versione, blocchi, modifiche: bozza !== null });
    }

    const e = await c.env.DB.prepare('SELECT titolo, pagina, pagina_bozza FROM eventi WHERE id = ?')
      .bind(Number(v.rif))
      .first<{ titolo: string; pagina: string | null; pagina_bozza: string | null }>();
    if (!e) return errore('Uscita non trovata.', 404);
    if ((await corpoGrezzo(c)).versione !== (await versioneUscita(e))) return errore(ALTRI, 409);
    const blocchi = pulisciBlocchi(leggiBlocchi(v.blocchi));
    const testoBlocchi = JSON.stringify(blocchi);
    const uguale = e.pagina !== null && JSON.stringify(leggiBlocchi(e.pagina)) === testoBlocchi;
    const pagina_bozza = uguale ? null : testoBlocchi;
    const fatto = await batchSe(c.env.DB, invariata(Number(v.rif), e), [
      c.env.DB.prepare(
        "UPDATE eventi SET pagina_bozza = ?, in_modifica_da = ?, in_modifica_dal = datetime('now') WHERE id = ?",
      ).bind(pagina_bozza, io, Number(v.rif)),
      voceRegistro(c.env.DB, io, 'pagina', e.titolo, 'versione ripristinata'),
    ]);
    if (!fatto) return errore(ALTRI, 409);
    const versione = await versioneUscita({ pagina: e.pagina, pagina_bozza });
    return json({ ok: true, versione, blocchi, modifiche: !uguale });
  });
}
