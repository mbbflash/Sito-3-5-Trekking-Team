import { pulisciBlocchi, pulisciPagina, type Blocco } from '../../shared/blocchi';
import { controllaPagina } from '../../shared/controlli-pagina';
import {
  INDIRIZZI_RISERVATI,
  PAGINE_BASE,
  TITOLI_BASE,
  blocchiPredefiniti,
  eBase,
  indirizzoValido,
} from '../../shared/pagine-predefinite';
import { testo } from '../../shared/testo';
import { corpoGrezzo, idDa, type App, type Ctx } from '../app';
import { OFFLINE, errore, json } from '../lib/risposte';
import { voceRegistro } from '../registro';
import { leggiBlocchi } from './pubbliche';

// Pagine del sito a blocchi (change pagine-modificabili, spec pagine-sito e sito-pubblico).
// Le pagine di base senza riga nella tabella mostrano il contenuto di partenza del codice.

type RigaPagina = {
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
const ALTRI = 'Qualcun altro ha modificato questa pagina. Ricarica per vedere la versione più recente.';

function blocchiDa(json: string | null, slug: string): Blocco[] | null {
  if (json === null) return null;
  try {
    return pulisciPagina(slug, JSON.parse(json));
  } catch {
    return [];
  }
}

const leggiRiga = (c: Ctx, slug: string) =>
  c.env.DB.prepare('SELECT * FROM pagine WHERE slug = ?').bind(slug).first<RigaPagina>();

/** Versione visibile ai visitatori: quella pubblicata, altrimenti il contenuto di partenza delle pagine di base. */
function pubblicataDi(slug: string, r: RigaPagina | null): Blocco[] | null {
  return blocchiDa(r?.pubblicata ?? null, slug) ?? (eBase(slug) ? blocchiPredefiniti(slug) : null);
}

export function rottePaginePubbliche(app: App): void {
  app.get(`/api/pagine/${SLUG}`, async (c) => {
    const slug = c.req.param('slug');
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
        nel_menu: base || !!r?.nel_menu,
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
      nel_menu: eBase(slug) || !!r?.nel_menu,
      blocchi: blocchiDa(r?.bozza ?? null, slug) ?? pubblicati ?? [],
      pubblicati,
      modifiche: r?.bozza != null,
      mai_pubblicata: !eBase(slug) && r?.pubblicata == null,
      versione: r?.versione ?? 0,
      modificata: r?.modificata ?? null,
    });
  });

  app.put(`/api/admin/pagine-sito/${SLUG}/bozza`, async (c) => {
    const slug = c.req.param('slug');
    const corpo = await corpoGrezzo(c);
    const r = await leggiRiga(c, slug);
    if (!r && !eBase(slug)) return errore('Pagina non trovata.', 404);
    if (Number(corpo.versione) !== (r?.versione ?? 0)) return errore(ALTRI, 409);
    const blocchi = pulisciPagina(slug, corpo.blocchi);
    const testoBlocchi = JSON.stringify(blocchi);
    // tornati uguali alla versione visibile: niente più modifiche in sospeso
    const visibile = pubblicataDi(slug, r);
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
    if (Number(corpo.versione) !== (r?.versione ?? 0)) return errore(ALTRI, 409);
    const blocchi = blocchiDa(r?.bozza ?? null, slug) ?? pubblicataDi(slug, r) ?? [];
    const { errori } = controllaPagina(blocchi);
    if (errori[0]) return errore(`Prima di pubblicare sistema: ${errori[0].testo}.`);
    const titolo = r?.titolo ?? (eBase(slug) ? TITOLI_BASE[slug] : slug);
    const versione = (r?.versione ?? 0) + 1;
    const [fatto] = await c.env.DB.batch([
      r
        ? c.env.DB.prepare(
            "UPDATE pagine SET pubblicata = ?, bozza = NULL, versione = ?, pubblicata_il = datetime('now'), pubblicata_da = ? WHERE slug = ? AND versione = ?",
          ).bind(JSON.stringify(blocchi), versione, c.var.io.id, slug, r.versione)
        : c.env.DB.prepare(
            "INSERT INTO pagine (slug, titolo, pubblicata, di_base, nel_menu, versione, pubblicata_il, pubblicata_da) VALUES (?, ?, ?, 1, 1, 1, datetime('now'), ?) ON CONFLICT(slug) DO NOTHING",
          ).bind(slug, titolo, JSON.stringify(blocchi), c.var.io.id),
      voceRegistro(c.env.DB, c.var.io.id, 'pagina', titolo, 'pagina pubblicata'),
    ]);
    if (!fatto?.meta.changes) return errore(ALTRI, 409);
    return json({ ok: true, versione });
  });

  app.post(`/api/admin/pagine-sito/${SLUG}/scarta`, async (c) => {
    const slug = c.req.param('slug');
    const r = await leggiRiga(c, slug);
    if (!r) return eBase(slug) ? json({ ok: true, versione: 0 }) : errore('Pagina non trovata.', 404);
    if (r.pubblicata == null && !eBase(slug))
      return errore('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
    await c.env.DB.prepare('UPDATE pagine SET bozza = NULL, versione = versione + 1 WHERE slug = ?').bind(slug).run();
    return json({ ok: true, versione: r.versione + 1 });
  });

  // pagine di base: rimette nella bozza il contenuto di partenza del codice (rimedio senza lo storico della tappa 3)
  app.post(`/api/admin/pagine-sito/${SLUG}/originale`, async (c) => {
    const slug = c.req.param('slug');
    if (!eBase(slug)) return errore('Solo le pagine di base hanno un contenuto originale.');
    const r = await leggiRiga(c, slug);
    const originale = JSON.stringify(blocchiPredefiniti(slug));
    const bozza = r?.pubblicata == null || r.pubblicata === originale ? null : originale;
    const versione = (r?.versione ?? 0) + 1;
    await c.env.DB.prepare(
      `INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu, versione, modificata, modificata_da) VALUES (?, ?, ?, 1, 1, ?, datetime('now'), ?)
       ON CONFLICT(slug) DO UPDATE SET bozza = excluded.bozza, versione = excluded.versione, modificata = excluded.modificata, modificata_da = excluded.modificata_da`,
    )
      .bind(slug, TITOLI_BASE[slug], bozza, versione, c.var.io.id)
      .run();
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

// Pagine delle uscite con la bozza separata (change pagine-modificabili, spec pagine-uscite "Pubblicazione"):
// `pagina` è la versione che vedono i visitatori, `pagina_bozza` quella in modifica (NULL = uguale).
const ID = ':id{[0-9]+}';
type RigaPaginaUscita = { pagina: string | null; pagina_bozza: string | null; pagina_pubblicata: number };

export function rottePagineUscite(app: App): void {
  const riga = (c: Ctx) =>
    c.env.DB.prepare('SELECT pagina, pagina_bozza, pagina_pubblicata FROM eventi WHERE id = ?')
      .bind(idDa(c))
      .first<RigaPaginaUscita>();

  app.put(`/api/admin/eventi/${ID}/pagina/bozza`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const blocchi = pulisciBlocchi((await corpoGrezzo(c)).blocchi);
    const testo = JSON.stringify(blocchi);
    const uguale = testo === JSON.stringify(leggiBlocchi(e.pagina)) && e.pagina !== null;
    await c.env.DB.prepare('UPDATE eventi SET pagina_bozza = ? WHERE id = ?')
      .bind(uguale ? null : testo, idDa(c))
      .run();
    return json({ ok: true, blocchi, modifiche: !uguale });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/pubblica`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const blocchi = pulisciBlocchi(leggiBlocchi(e.pagina_bozza ?? e.pagina));
    const { errori } = controllaPagina(blocchi);
    if (errori[0]) return errore(`Prima di pubblicare sistema: ${errori[0].testo}.`);
    await c.env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_bozza = NULL, pagina_pubblicata = 1 WHERE id = ?')
      .bind(JSON.stringify(blocchi), idDa(c))
      .run();
    return json({ ok: true });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/scarta`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.pagina === null)
      return errore('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
    await c.env.DB.prepare('UPDATE eventi SET pagina_bozza = NULL WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });

  // toglie la pagina dal sito senza perderla: torna visibile solo al direttivo
  app.post(`/api/admin/eventi/${ID}/pagina/nascondi`, async (c) => {
    await c.env.DB.prepare('UPDATE eventi SET pagina_pubblicata = 0 WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });
}
