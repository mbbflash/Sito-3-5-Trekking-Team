import { salvaImpostazione } from '../lib/impostazioni';
import { pulisciPagina, type Blocco } from '../../shared/blocchi';
import { controllaPagina } from '../../shared/controlli-pagina';
import {
  INDIRIZZI_RISERVATI,
  PAGINE_BASE,
  TITOLI_BASE,
  blocchiPredefiniti,
  eBase,
  indirizzoValido,
} from '../../shared/pagine-predefinite';
import {
  CHIAVE_GUIDA,
  GUIDA,
  TITOLO_GUIDA,
  eGuida,
  eStagioneGuida,
  guidaDa,
  leggiGuida,
  slugGuida,
  versioneDellaGuida,
  type ImpostazioniGuida,
  type VersioneGuida,
} from '../../shared/guida';
import { oggiRoma, testo } from '../../shared/testo';
import { CHIAVE_ZAINO, listeDa, type ListeZaino } from '../../shared/zaino';
import { corpoGrezzo, type App, type Ctx } from '../app';
import { batchSe, type Condizione } from '../lib/batch';
import { OFFLINE, errore, json } from '../lib/risposte';
import { voceRegistro } from '../registro';
import { funzioneAccesa } from '../funzioni';
import { cancellaVersioni, inModifica, salvaVersione } from '../versioni';

// Pagine del sito a blocchi (change pagine-modificabili, spec pagine-sito e sito-pubblico).
// Le pagine di base senza riga nella tabella mostrano il contenuto di partenza del codice.

export type RigaPagina = {
  slug: string;
  titolo: string;
  bozza: string | null;
  pubblicata: string | null;
  di_base: number;
  nel_menu: number;
  ordine: number;
  versione: number;
  modificata: string | null;
  modificata_da: number | null;
  pubblicata_il: string | null;
  pubblicata_da: number | null;
};

const SLUG = ':slug{[a-z0-9-]{1,40}}';
/** Le pagine pubbliche cambiano solo alla pubblicazione: un minuto di cache basta (piano gratuito). */
const CACHE = { 'cache-control': 'public, max-age=60', ...OFFLINE };
export const ALTRI = 'Qualcun altro ha modificato questa pagina. Ricarica per vedere la versione più recente.';

export function blocchiDa(json: string | null, slug: string): Blocco[] | null {
  if (json === null) return null;
  try {
    return pulisciPagina(slug, JSON.parse(json));
  } catch {
    return [];
  }
}

export const leggiRiga = (c: Ctx, slug: string) =>
  c.env.DB.prepare('SELECT * FROM pagine WHERE slug = ?').bind(slug).first<RigaPagina>();

/** Vera finché la pagina è quella letta (`r`, null = ancora senza riga): chi scrive nel frattempo non viene coperto. */
export const ferma = (slug: string, r: RigaPagina | null): Condizione => ({
  sql: '? IS (SELECT versione FROM pagine WHERE slug = ?)',
  valori: [r?.versione ?? null, slug],
});

/** Versione visibile ai visitatori: quella pubblicata, altrimenti il contenuto di partenza delle pagine di base. */
export function pubblicataDi(slug: string, r: RigaPagina | null): Blocco[] | null {
  return blocchiDa(r?.pubblicata ?? null, slug) ?? (eBase(slug) ? blocchiPredefiniti(slug) : null);
}

/** Impostazioni della guida "La tua prima uscita" (change guida-prima-uscita). */
export async function impostazioniGuida(db: D1Database): Promise<ImpostazioniGuida> {
  const r = await db.prepare('SELECT valore FROM impostazioni WHERE chiave = ?').bind(CHIAVE_GUIDA).first<{
    valore: string;
  }>();
  return guidaDa(r?.valore);
}

/** Versione della guida da mostrare oggi, con i suoi blocchi pubblicati; null se il direttivo l'ha spenta. */
export async function guidaDiOggi(c: Ctx): Promise<{ versione: VersioneGuida; blocchi: Blocco[] } | null> {
  if (!(await funzioneAccesa(c.env.DB, 'guida_prima_uscita'))) return null;
  const g = await impostazioniGuida(c.env.DB);
  const versione = versioneDellaGuida(g, oggiRoma());
  const slug = slugGuida(versione);
  return { versione, blocchi: pubblicataDi(slug, await leggiRiga(c, slug)) ?? [] };
}

/** Liste dello zaino salvate dal direttivo, o quelle di partenza (change giorno-uscita-zaino). */
export async function listeZaino(db: D1Database): Promise<{ liste: ListeZaino; salvate: boolean }> {
  const r = await db.prepare('SELECT valore FROM impostazioni WHERE chiave = ?').bind(CHIAVE_ZAINO).first<{
    valore: string;
  }>();
  return { liste: listeDa(r?.valore ?? null), salvate: !!r };
}

export function rottePaginePubbliche(app: App): void {
  app.get(`/api/pagine/${SLUG}`, async (c) => {
    const slug = c.req.param('slug');
    // guida per la prima uscita: un solo indirizzo pubblico, con la versione scelta dal direttivo
    if (eStagioneGuida(slug)) return errore('Pagina non trovata.', 404);
    if (slug === GUIDA) {
      const g = await guidaDiOggi(c);
      return g ? json({ slug, titolo: TITOLO_GUIDA, ...g }, 200, CACHE) : errore('Pagina non trovata.', 404);
    }
    // pagina Sostienici: solo con l'interruttore "donazioni" acceso (change sostienici-donazioni)
    if (slug === 'sostienici' && !(await funzioneAccesa(c.env.DB, 'donazioni')))
      return errore('Pagina non trovata.', 404);
    const r = await leggiRiga(c, slug);
    const blocchi = pubblicataDi(slug, r);
    if (!blocchi) return errore('Pagina non trovata.', 404);
    return json({ slug, titolo: r?.titolo ?? (eBase(slug) ? TITOLI_BASE[slug] : slug), blocchi }, 200, CACHE);
  });

  app.get('/api/menu', async (c) => {
    const { results } = await c.env.DB.prepare(
      'SELECT slug, titolo FROM pagine WHERE nel_menu = 1 AND di_base = 0 AND pubblicata IS NOT NULL ORDER BY ordine, titolo',
    ).all<{ slug: string; titolo: string }>();
    return json(results, 200, CACHE);
  });
}

export function rottePagineDirettivo(app: App): void {
  // versioni della guida per la prima uscita (change guida-prima-uscita, spec guida-prima-uscita)
  const statoGuida = (g: ImpostazioniGuida) => ({
    impostazioni: g,
    online: versioneDellaGuida(g, oggiRoma()),
    oggi: oggiRoma(),
  });
  app.get('/api/admin/guida', async (c) => json(statoGuida(await impostazioniGuida(c.env.DB))));

  app.put('/api/admin/guida', async (c) => {
    const g = leggiGuida(await corpoGrezzo(c), true);
    if (typeof g === 'string') return errore(g);
    await c.env.DB.batch([
      salvaImpostazione(c.env.DB, CHIAVE_GUIDA, JSON.stringify(g)),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', TITOLO_GUIDA, 'versioni della guida cambiate'),
    ]);
    return json(statoGuida(g));
  });

  // liste dello zaino per stagione (change giorno-uscita-zaino, spec gestione-direttivo "Liste dello zaino")
  app.get('/api/admin/zaino', async (c) => json(await listeZaino(c.env.DB)));

  app.put('/api/admin/zaino', async (c) => {
    const liste = listeDa((await corpoGrezzo(c)).liste ?? {});
    await c.env.DB.batch([
      salvaImpostazione(c.env.DB, CHIAVE_ZAINO, JSON.stringify(liste)),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', 'Lista dello zaino', 'liste per stagione cambiate'),
    ]);
    return json({ liste, salvate: true });
  });

  app.get('/api/admin/pagine-sito', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT p.*, TRIM(m.nome || ' ' || m.cognome) AS modificata_da_nome, TRIM(u.nome || ' ' || u.cognome) AS pubblicata_da_nome
       FROM pagine p LEFT JOIN utenti m ON m.id = p.modificata_da LEFT JOIN utenti u ON u.id = p.pubblicata_da`,
    ).all<RigaPagina & { modificata_da_nome: string | null; pubblicata_da_nome: string | null }>();
    const per = new Map(results.map((r) => [r.slug, r]));
    const voce = (slug: string) => {
      const r = per.get(slug);
      const base = eBase(slug);
      const stato =
        r?.bozza != null
          ? r.pubblicata == null && !base
            ? 'bozza'
            : 'modifiche'
          : r?.pubblicata != null
            ? 'pubblicata'
            : base
              ? 'originale'
              : 'bozza';
      const blocchi = blocchiDa(r?.bozza ?? null, slug) ?? pubblicataDi(slug, r ?? null) ?? [];
      const testa = blocchi.find((b) => b.tipo === 'intestazione');
      return {
        slug,
        titolo: r?.titolo ?? (base ? TITOLI_BASE[slug] : slug),
        di_base: base,
        nel_menu: (base && !eGuida(slug)) || !!r?.nel_menu,
        ordine: r?.ordine ?? 0,
        stato,
        versione: r?.versione ?? 0,
        modificata: r?.modificata ?? null,
        modificata_da: r?.modificata_da_nome ?? null,
        pubblicata_il: r?.pubblicata_il ?? null,
        pubblicata_da: r?.pubblicata_da_nome ?? null,
        foto: testa?.tipo === 'intestazione' ? testa.foto : '',
      };
    };
    const nuove = results
      .filter((r) => !eBase(r.slug))
      .sort((a, b) => a.ordine - b.ordine || a.titolo.localeCompare(b.titolo))
      .map((r) => r.slug);
    return json([...PAGINE_BASE, ...nuove].map(voce));
  });

  app.get(`/api/admin/pagine-sito/${SLUG}/bozza`, async (c) => {
    const slug = c.req.param('slug');
    const r = await leggiRiga(c, slug);
    if (!r && !eBase(slug)) return errore('Pagina non trovata.', 404);
    const pubblicati = pubblicataDi(slug, r);
    return json({
      slug,
      titolo: r?.titolo ?? (eBase(slug) ? TITOLI_BASE[slug] : slug),
      di_base: eBase(slug),
      nel_menu: (eBase(slug) && !eGuida(slug)) || !!r?.nel_menu,
      blocchi: blocchiDa(r?.bozza ?? null, slug) ?? pubblicati ?? [],
      pubblicati,
      modifiche: r?.bozza != null,
      mai_pubblicata: !eBase(slug) && r?.pubblicata == null,
      versione: r?.versione ?? 0,
      modificata: r?.modificata ?? null,
      // un altro membro del direttivo ha salvato da poco (change storico-pagine)
      in_modifica: await inModifica(c.env.DB, r?.modificata_da, r?.modificata, c.var.io.id),
    });
  });

  app.put(`/api/admin/pagine-sito/${SLUG}/bozza`, async (c) => {
    const slug = c.req.param('slug');
    const corpo = await corpoGrezzo(c);
    const r = await leggiRiga(c, slug);
    if (!r && !eBase(slug)) return errore('Pagina non trovata.', 404);
    const blocchi = pulisciPagina(slug, corpo.blocchi);
    const testoBlocchi = JSON.stringify(blocchi);
    const visibile = pubblicataDi(slug, r);
    if (Number(corpo.versione) !== (r?.versione ?? 0)) {
      // stesso contenuto già salvato: è un nuovo tentativo dopo una risposta persa per strada, non un conflitto
      if (r && testoBlocchi === (r.bozza ?? JSON.stringify(visibile)))
        return json({ ok: true, versione: r.versione, blocchi, modifiche: r.bozza !== null });
      return errore(ALTRI, 409);
    }
    // tornati uguali alla versione visibile: niente più modifiche in sospeso
    const bozza =
      visibile && JSON.stringify(visibile) === testoBlocchi && (r?.pubblicata != null || eBase(slug))
        ? null
        : testoBlocchi;
    const versione = (r?.versione ?? 0) + 1;
    const fatto = r
      ? await c.env.DB.prepare(
          "UPDATE pagine SET bozza = ?, versione = ?, modificata = datetime('now'), modificata_da = ? WHERE slug = ? AND versione = ?",
        )
          .bind(bozza, versione, c.var.io.id, slug, r.versione)
          .run()
      : await c.env.DB.prepare(
          "INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu, versione, modificata, modificata_da) VALUES (?, ?, ?, 1, 1, 1, datetime('now'), ?) ON CONFLICT(slug) DO NOTHING",
        )
          .bind(slug, eBase(slug) ? TITOLI_BASE[slug] : slug, bozza, c.var.io.id)
          .run();
    if (!fatto.meta.changes) return errore(ALTRI, 409);
    return json({ ok: true, versione, blocchi, modifiche: bozza !== null });
  });

  app.post(`/api/admin/pagine-sito/${SLUG}/pubblica`, async (c) => {
    const slug = c.req.param('slug');
    const corpo = await corpoGrezzo(c);
    const r = await leggiRiga(c, slug);
    if (!r && !eBase(slug)) return errore('Pagina non trovata.', 404);
    if (Number(corpo.versione) !== (r?.versione ?? 0)) {
      // già online proprio questi blocchi: la risposta della prima pubblicazione si è persa per strada
      const chiesti = Array.isArray(corpo.blocchi) && JSON.stringify(pulisciPagina(slug, corpo.blocchi));
      if (r && r.bozza === null && r.pubblicata === chiesti) return json({ ok: true, versione: r.versione });
      return errore(ALTRI, 409);
    }
    const blocchi = blocchiDa(r?.bozza ?? null, slug) ?? pubblicataDi(slug, r) ?? [];
    const { errori } = controllaPagina(blocchi);
    if (errori[0]) return errore(`Prima di pubblicare sistema: ${errori[0].testo}.`);
    const titolo = r?.titolo ?? (eBase(slug) ? TITOLI_BASE[slug] : slug);
    const versione = (r?.versione ?? 0) + 1;
    const nota = testo(corpo.nota, 200);
    // storico (change storico-pagine): alla prima pubblicazione di una pagina di base si tiene anche il punto di partenza
    const storico = [
      ...(eBase(slug) && r?.pubblicata == null
        ? [
            salvaVersione(c.env.DB, {
              tipo: 'pagina',
              rif: slug,
              titolo,
              blocchi: blocchiPredefiniti(slug),
              nota: 'Contenuto originale del sito',
              autoreId: null,
            }),
          ]
        : []),
      salvaVersione(c.env.DB, { tipo: 'pagina', rif: slug, titolo, blocchi, nota, autoreId: c.var.io.id }),
    ];
    const fatto = await batchSe(c.env.DB, ferma(slug, r), [
      r
        ? c.env.DB.prepare(
            "UPDATE pagine SET pubblicata = ?, bozza = NULL, versione = ?, pubblicata_il = datetime('now'), pubblicata_da = ? WHERE slug = ?",
          ).bind(JSON.stringify(blocchi), versione, c.var.io.id, slug)
        : c.env.DB.prepare(
            "INSERT INTO pagine (slug, titolo, pubblicata, di_base, nel_menu, versione, pubblicata_il, pubblicata_da) VALUES (?, ?, ?, 1, 1, 1, datetime('now'), ?)",
          ).bind(slug, titolo, JSON.stringify(blocchi), c.var.io.id),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', titolo, 'pagina pubblicata'),
      ...storico,
    ]);
    if (!fatto) return errore(ALTRI, 409);
    return json({ ok: true, versione });
  });

  app.post(`/api/admin/pagine-sito/${SLUG}/scarta`, async (c) => {
    const slug = c.req.param('slug');
    const r = await leggiRiga(c, slug);
    if (!r) return eBase(slug) ? json({ ok: true, versione: 0 }) : errore('Pagina non trovata.', 404);
    if (r.pubblicata == null && !eBase(slug))
      return errore('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
    // la bozza che si butta deve essere quella che si sta guardando, non il lavoro salvato intanto da un altro
    if (Number((await corpoGrezzo(c)).versione) !== r.versione) return errore(ALTRI, 409);
    const fatto = await c.env.DB.prepare(
      'UPDATE pagine SET bozza = NULL, versione = versione + 1 WHERE slug = ? AND versione = ?',
    )
      .bind(slug, r.versione)
      .run();
    if (!fatto.meta.changes) return errore(ALTRI, 409);
    return json({ ok: true, versione: r.versione + 1 });
  });

  // pagine di base: rimette nella bozza il contenuto di partenza del codice (rimedio senza lo storico della tappa 3)
  app.post(`/api/admin/pagine-sito/${SLUG}/originale`, async (c) => {
    const slug = c.req.param('slug');
    if (!eBase(slug)) return errore('Solo le pagine di base hanno un contenuto originale.');
    const r = await leggiRiga(c, slug);
    if (Number((await corpoGrezzo(c)).versione) !== (r?.versione ?? 0)) return errore(ALTRI, 409);
    const originale = JSON.stringify(blocchiPredefiniti(slug));
    const bozza = r?.pubblicata == null || r.pubblicata === originale ? null : originale;
    const versione = (r?.versione ?? 0) + 1;
    const fatto = await c.env.DB.prepare(
      `INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu, versione, modificata, modificata_da) VALUES (?, ?, ?, 1, 1, ?, datetime('now'), ?)
       ON CONFLICT(slug) DO UPDATE SET bozza = excluded.bozza, versione = excluded.versione, modificata = excluded.modificata, modificata_da = excluded.modificata_da
       WHERE pagine.versione = excluded.versione - 1`,
    )
      .bind(slug, TITOLI_BASE[slug], bozza, versione, c.var.io.id)
      .run();
    if (!fatto.meta.changes) return errore(ALTRI, 409);
    return json({ ok: true, versione });
  });

  app.post('/api/admin/pagine-sito', async (c) => {
    const corpo = await corpoGrezzo(c);
    const titolo = testo(corpo.titolo, 80);
    const slug = testo(corpo.slug, 60).toLowerCase();
    if (!titolo) return errore('Scrivi il titolo della pagina.');
    if (INDIRIZZI_RISERVATI.includes(slug)) return errore('Questo indirizzo è già usato dal sito.');
    if (!indirizzoValido(slug))
      return errore("L'indirizzo può avere solo lettere minuscole, numeri e trattini, da 2 a 40 caratteri.");
    if (await leggiRiga(c, slug)) return errore('Questo indirizzo è già usato da un’altra pagina.');
    const inizio = pulisciPagina(slug, [
      { tipo: 'intestazione', titolo, testo: '', foto: '/img/fascia-crinale.jpg', fuoco: '40% 45%' },
      { tipo: 'testo', testo: '' },
    ]);
    const { ultimo } = (await c.env.DB.prepare('SELECT COALESCE(MAX(ordine), 0) AS ultimo FROM pagine').first<{
      ultimo: number;
    }>()) ?? { ultimo: 0 };
    await c.env.DB.batch([
      c.env.DB.prepare(
        "INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu, ordine, versione, modificata, modificata_da) VALUES (?, ?, ?, 0, ?, ?, 1, datetime('now'), ?)",
      ).bind(slug, titolo, JSON.stringify(inizio), corpo.nel_menu === true ? 1 : 0, ultimo + 1, c.var.io.id),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', titolo, 'pagina creata'),
    ]);
    return json({ ok: true, slug });
  });

  // titolo e voce nel menu delle pagine nuove
  app.patch(`/api/admin/pagine-sito/${SLUG}`, async (c) => {
    const slug = c.req.param('slug');
    if (eBase(slug)) return errore('Titolo e menu delle pagine di base sono fissi.');
    const r = await leggiRiga(c, slug);
    if (!r) return errore('Pagina non trovata.', 404);
    const corpo = await corpoGrezzo(c);
    const titolo = corpo.titolo === undefined ? r.titolo : testo(corpo.titolo, 80);
    if (!titolo) return errore('Scrivi il titolo della pagina.');
    const menu = corpo.nel_menu === undefined ? r.nel_menu : corpo.nel_menu === true ? 1 : 0;
    await c.env.DB.prepare('UPDATE pagine SET titolo = ?, nel_menu = ? WHERE slug = ?').bind(titolo, menu, slug).run();
    return json({ ok: true });
  });

  app.delete(`/api/admin/pagine-sito/${SLUG}`, async (c) => {
    const slug = c.req.param('slug');
    if (eBase(slug)) return errore('Questa pagina non si può eliminare.');
    const r = await leggiRiga(c, slug);
    if (!r) return errore('Pagina non trovata.', 404);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM pagine WHERE slug = ?').bind(slug),
      cancellaVersioni(c.env.DB, 'pagina', slug),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', r.titolo, 'pagina eliminata'),
    ]);
    return json({ ok: true });
  });

  // ordine delle pagine nuove nel menu, dopo le voci fisse
  app.put('/api/admin/menu', async (c) => {
    const corpo = await corpoGrezzo(c);
    const ordine = (Array.isArray(corpo.ordine) ? (corpo.ordine as unknown[]) : [])
      .filter((s): s is string => typeof s === 'string' && !eBase(s))
      .slice(0, 100);
    if (ordine.length)
      await c.env.DB.batch(
        ordine.map((s, i) =>
          c.env.DB.prepare('UPDATE pagine SET ordine = ? WHERE slug = ? AND di_base = 0').bind(i + 1, s),
        ),
      );
    return json({ ok: true });
  });
}
