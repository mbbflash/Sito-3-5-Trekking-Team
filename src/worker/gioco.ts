// Livelli, badge e sfide (change livelli-badge-sfide, spec livelli-e-badge e gestione-direttivo).
// Il calcolo personale lo fa il browser (src/shared/gioco.ts); qui solo quello che il browser non può sapere:
// i totali del gruppo (mai dati per persona), i badge speciali e i punti dati dal direttivo, gli obiettivi.

import { ICONE_BADGE, type AnnoGruppo, type Gruppo, type Riconoscimento } from '../shared/gioco';
import { badgeSpecialeZ, obiettiviZ, riconoscimentoZ } from '../shared/schemi';
import { oggiRoma } from '../shared/testo';
import { idDa, leggi, type App } from './app';
import { errore, json, OFFLINE } from './lib/risposte';
import { voceRegistro } from './registro';
import { uscitaFatta } from './uscite-fatte';
import { nomeCompagno } from './viaggi-auto';

const ID = ':id{[0-9]+}';
const chiaveAnno = (anno: number) => `gioco:obiettivo:${anno}`;
const chiaveMese = (mese: string) => `gioco:mese:${mese}`;

export interface BadgeSpeciale {
  id: number;
  nome: string;
  descrizione: string;
  icona: string;
  /** soci a cui è assegnato */
  assegnati: number;
}

/** Totali del gruppo dell'anno in corso e mesi dell'anno in corso e del precedente. */
export async function totaliGruppo(db: D1Database, oggi = oggiRoma()): Promise<Gruppo> {
  const anno = Number(oggi.slice(0, 4));
  const [mesi, imp] = await Promise.all([
    db
      .prepare(
        `SELECT substr(e.data, 1, 7) AS mese, COUNT(*) AS presenze,
                SUM(CASE WHEN e.tipo = 'escursione' AND e.dislivello > 0 THEN e.dislivello ELSE 0 END) AS salita
         FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
         WHERE e.data >= ? AND ${uscitaFatta()}
         GROUP BY mese ORDER BY mese`,
      )
      .bind(`${anno - 1}-01-01`)
      .all<{ mese: string; presenze: number; salita: number }>(),
    db
      .prepare("SELECT chiave, valore FROM impostazioni WHERE chiave LIKE 'gioco:%'")
      .all<{ chiave: string; valore: string }>(),
  ]);
  const valori = new Map(imp.results.map((r) => [r.chiave, Number(r.valore) || null]));
  const fatti = new Map(mesi.results.map((m) => [m.mese, m]));
  const elenco: Gruppo['mesi'] = [];
  for (const a of [anno - 1, anno])
    for (let m = 1; m <= 12; m++) {
      const mese = `${a}-${String(m).padStart(2, '0')}`;
      const obiettivo = valori.get(chiaveMese(mese)) ?? null;
      const f = fatti.get(mese);
      if (f || obiettivo) elenco.push({ mese, presenze: f?.presenze ?? 0, obiettivo });
    }
  const dellAnno = mesi.results.filter((m) => m.mese.startsWith(String(anno)));
  return {
    anno,
    obiettivo: valori.get(chiaveAnno(anno)) ?? null,
    salita: dellAnno.reduce((t, m) => t + (m.salita ?? 0), 0),
    presenze: dellAnno.reduce((t, m) => t + m.presenze, 0),
    mesi: elenco,
  };
}

/**
 * Totali del gruppo in un anno per la storia "Il tuo anno con 3/5" (change anno-storia-animata): solo somme sulle
 * uscite fatte, nessun dato per persona. Km e salita sono sommati per presenza, solo per le escursioni.
 */
export async function annoGruppo(db: D1Database, anno: number, oggi = oggiRoma()): Promise<AnnoGruppo> {
  const r = await db
    .prepare(
      `SELECT COUNT(DISTINCT CASE WHEN e.tipo = 'escursione' THEN e.id END) AS escursioni,
              COUNT(*) AS presenze,
              COUNT(DISTINCT CASE WHEN i.utente_id IS NOT NULL THEN 'u' || i.utente_id
                                  ELSE 'o' || lower(trim(coalesce(i.nome_ospite, ''))) END) AS persone,
              SUM(CASE WHEN e.tipo = 'escursione' AND e.km > 0 THEN e.km ELSE 0 END) AS km,
              SUM(CASE WHEN e.tipo = 'escursione' AND e.dislivello > 0 THEN e.dislivello ELSE 0 END) AS salita
       FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE e.data >= ? AND e.data <= ? AND ${uscitaFatta('i', 'e', oggi)}`,
    )
    .bind(`${anno}-01-01`, `${anno}-12-31`)
    .first<{ escursioni: number; presenze: number; persone: number; km: number | null; salita: number | null }>();
  return {
    anno,
    escursioni: r?.escursioni ?? 0,
    presenze: r?.presenze ?? 0,
    persone: r?.persone ?? 0,
    km: Math.round(r?.km ?? 0),
    salita: Math.round(r?.salita ?? 0),
  };
}

/** Riconoscimenti di un socio, dal più recente. */
export async function riconoscimentiDi(db: D1Database, utenteId: number): Promise<Riconoscimento[]> {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.badge_id, b.nome, b.descrizione, b.icona, r.punti, r.motivo, r.creato,
              d.nome AS da_nome, d.cognome AS da_cognome
       FROM riconoscimenti r
       LEFT JOIN badge_speciali b ON b.id = r.badge_id
       LEFT JOIN utenti d ON d.id = r.creato_da
       WHERE r.utente_id = ? ORDER BY r.creato DESC, r.id DESC`,
    )
    .bind(utenteId)
    .all<Omit<Riconoscimento, 'da'> & { da_nome: string | null; da_cognome: string | null }>();
  return results.map(({ da_nome, da_cognome, ...r }) => ({
    ...r,
    da: da_nome ? nomeCompagno(da_nome, da_cognome ?? '') : null,
  }));
}

/** Totali del gruppo: pubblici, prima del login. */
export function rotteGiocoPubbliche(app: App): void {
  app.get('/api/gruppo', async (c) =>
    json(await totaliGruppo(c.env.DB), 200, { 'cache-control': 'public, max-age=600', ...OFFLINE }),
  );
}

/** Badge speciali e punti del socio collegato: prima della chiusura delle API dei soci. */
export function rotteGiocoSoci(app: App): void {
  app.get('/api/mie/riconoscimenti', async (c) => json(await riconoscimentiDi(c.env.DB, c.var.io.id)));
  app.get('/api/mie/anno-gruppo', async (c) => {
    const testo = c.req.query('anno') ?? '';
    const anno = Number(testo);
    const oggi = oggiRoma();
    if (!/^\d{4}$/.test(testo) || anno < 2020 || anno > Number(oggi.slice(0, 4)))
      return errore('Anno non valido.', 400);
    return json(await annoGruppo(c.env.DB, anno, oggi), 200, { 'cache-control': 'private, max-age=600', ...OFFLINE });
  });
}

const nomeSocio = (db: D1Database, id: number) =>
  db.prepare('SELECT nome, cognome FROM utenti WHERE id = ?').bind(id).first<{ nome: string; cognome: string }>();

/** Rotte del direttivo, dopo il controllo del ruolo. */
export function rotteGiocoDirettivo(app: App): void {
  app.get('/api/admin/gioco', async (c) => {
    const anno = Number(c.req.query('anno')) || Number(oggiRoma().slice(0, 4));
    const [badge, imp] = await Promise.all([
      c.env.DB.prepare(
        `SELECT b.id, b.nome, b.descrizione, b.icona,
                (SELECT COUNT(*) FROM riconoscimenti r WHERE r.badge_id = b.id) AS assegnati
         FROM badge_speciali b ORDER BY b.nome COLLATE NOCASE`,
      ).all<BadgeSpeciale>(),
      c.env.DB.prepare('SELECT chiave, valore FROM impostazioni WHERE chiave = ? OR chiave LIKE ?')
        .bind(chiaveAnno(anno), `gioco:mese:${anno}-%`)
        .all<{ chiave: string; valore: string }>(),
    ]);
    const v = new Map(imp.results.map((r) => [r.chiave, Number(r.valore) || null]));
    return json({
      badge: badge.results,
      anno,
      obiettivo: v.get(chiaveAnno(anno)) ?? null,
      mesi: Array.from(
        { length: 12 },
        (_, i) => v.get(chiaveMese(`${anno}-${String(i + 1).padStart(2, '0')}`)) ?? null,
      ),
    });
  });

  const controllaBadge = (b: { nome: string; icona: string }) => {
    if (!b.nome) return 'Scrivi il nome del badge.';
    if (!(ICONE_BADGE as readonly string[]).includes(b.icona)) return "Scegli un'icona.";
    return null;
  };

  app.post('/api/admin/badge-speciali', async (c) => {
    const b = await leggi(c, badgeSpecialeZ);
    const no = controllaBadge(b);
    if (no) return errore(no);
    const [r] = await c.env.DB.batch([
      c.env.DB.prepare(
        'INSERT INTO badge_speciali (nome, descrizione, icona, creato_da) VALUES (?, ?, ?, ?) RETURNING id',
      ).bind(b.nome, b.descrizione, b.icona, c.var.io.id),
      voceRegistro(c.env.DB, c.var.io.id, 'badge', b.nome, 'creato'),
    ]);
    return json({ ok: true, id: (r?.results[0] as { id: number } | undefined)?.id ?? null });
  });

  app.put(`/api/admin/badge-speciali/${ID}`, async (c) => {
    const b = await leggi(c, badgeSpecialeZ);
    const no = controllaBadge(b);
    if (no) return errore(no);
    const [r] = await c.env.DB.batch([
      c.env.DB.prepare('UPDATE badge_speciali SET nome = ?, descrizione = ?, icona = ? WHERE id = ?').bind(
        b.nome,
        b.descrizione,
        b.icona,
        idDa(c),
      ),
      voceRegistro(c.env.DB, c.var.io.id, 'badge', b.nome, 'modificato'),
    ]);
    if (!r?.meta.changes) return errore('Badge non trovato.', 404);
    return json({ ok: true });
  });

  app.delete(`/api/admin/badge-speciali/${ID}`, async (c) => {
    const id = idDa(c);
    const b = await c.env.DB.prepare(
      'SELECT nome, (SELECT COUNT(*) FROM riconoscimenti WHERE badge_id = ?1) AS assegnati FROM badge_speciali WHERE id = ?1',
    )
      .bind(id)
      .first<{ nome: string; assegnati: number }>();
    if (!b) return errore('Badge non trovato.', 404);
    await c.env.DB.batch([
      // le assegnazioni vanno via con il badge (ON DELETE CASCADE), qui anche dove le chiavi esterne sono spente
      c.env.DB.prepare('DELETE FROM riconoscimenti WHERE badge_id = ?').bind(id),
      c.env.DB.prepare('DELETE FROM badge_speciali WHERE id = ?').bind(id),
      voceRegistro(
        c.env.DB,
        c.var.io.id,
        'badge',
        b.nome,
        b.assegnati ? `eliminato, tolto a ${b.assegnati} ${b.assegnati === 1 ? 'socio' : 'soci'}` : 'eliminato',
      ),
    ]);
    return json({ ok: true, tolti: b.assegnati });
  });

  app.get(`/api/admin/soci/${ID}/riconoscimenti`, async (c) => json(await riconoscimentiDi(c.env.DB, idDa(c))));

  app.post(`/api/admin/soci/${ID}/riconoscimenti`, async (c) => {
    const id = idDa(c);
    const b = await leggi(c, riconoscimentoZ);
    if (!b.motivo) return errore('Scrivi il motivo: il socio lo vedrà nella sua area.');
    const socio = await nomeSocio(c.env.DB, id);
    if (!socio) return errore('Socio non trovato.', 404);
    const nome = `${socio.nome} ${socio.cognome}`.trim();
    if (b.badge !== null) {
      const badge = await c.env.DB.prepare('SELECT nome FROM badge_speciali WHERE id = ?')
        .bind(b.badge)
        .first<{ nome: string }>();
      if (!badge) return errore('Badge non trovato.', 404);
      const gia = await c.env.DB.prepare('SELECT 1 FROM riconoscimenti WHERE utente_id = ? AND badge_id = ?')
        .bind(id, b.badge)
        .first();
      const doppio = errore(`${socio.nome} ha già il badge “${badge.nome}”.`);
      if (gia) return doppio;
      try {
        await c.env.DB.batch([
          c.env.DB.prepare(
            'INSERT INTO riconoscimenti (utente_id, badge_id, motivo, creato_da) VALUES (?, ?, ?, ?)',
          ).bind(id, b.badge, b.motivo, c.var.io.id),
          voceRegistro(c.env.DB, c.var.io.id, 'riconoscimento', nome, `badge “${badge.nome}” dato`),
        ]);
      } catch (e) {
        // stesso badge dato due volte insieme: l'indice unico ferma il secondo, che riceve il messaggio e non un 500
        if (e instanceof Error && /UNIQUE/i.test(e.message)) return doppio;
        throw e;
      }
    } else {
      if (b.punti === null || b.punti < 1 || b.punti > 500) return errore('I punti vanno da 1 a 500.');
      await c.env.DB.batch([
        c.env.DB.prepare('INSERT INTO riconoscimenti (utente_id, punti, motivo, creato_da) VALUES (?, ?, ?, ?)').bind(
          id,
          b.punti,
          b.motivo,
          c.var.io.id,
        ),
        voceRegistro(c.env.DB, c.var.io.id, 'riconoscimento', nome, `${b.punti} punti dati`),
      ]);
    }
    return json({ ok: true, riconoscimenti: await riconoscimentiDi(c.env.DB, id) });
  });

  app.delete(`/api/admin/riconoscimenti/${ID}`, async (c) => {
    const r = await c.env.DB.prepare(
      `SELECT r.utente_id, r.punti, b.nome AS badge, u.nome, u.cognome
       FROM riconoscimenti r JOIN utenti u ON u.id = r.utente_id LEFT JOIN badge_speciali b ON b.id = r.badge_id
       WHERE r.id = ?`,
    )
      .bind(idDa(c))
      .first<{ utente_id: number; punti: number | null; badge: string | null; nome: string; cognome: string }>();
    if (!r) return errore('Assegnazione non trovata.', 404);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM riconoscimenti WHERE id = ?').bind(idDa(c)),
      voceRegistro(
        c.env.DB,
        c.var.io.id,
        'riconoscimento',
        `${r.nome} ${r.cognome}`.trim(),
        r.badge ? `badge “${r.badge}” tolto` : `${r.punti} punti tolti`,
      ),
    ]);
    return json({ ok: true, riconoscimenti: await riconoscimentiDi(c.env.DB, r.utente_id) });
  });

  app.put('/api/admin/gioco/obiettivi', async (c) => {
    const b = await leggi(c, obiettiviZ);
    const anno = b.anno ?? 0;
    if (anno < 2020 || anno > 2100) return errore('Anno non valido.');
    const db = c.env.DB;
    const salva = (chiave: string, valore: number | null) =>
      valore && valore > 0
        ? db
            .prepare(
              `INSERT INTO impostazioni (chiave, valore) VALUES (?, ?)
               ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = datetime('now')`,
            )
            .bind(chiave, String(valore))
        : db.prepare('DELETE FROM impostazioni WHERE chiave = ?').bind(chiave);
    const obiettivo = b.obiettivo !== null && b.obiettivo > 0 ? Math.min(b.obiettivo, 100_000_000) : null;
    await db.batch([
      salva(chiaveAnno(anno), obiettivo),
      ...b.mesi.map((m, i) => salva(chiaveMese(`${anno}-${String(i + 1).padStart(2, '0')}`), m)),
      voceRegistro(db, c.var.io.id, 'obiettivi', String(anno), obiettivo ? `${obiettivo} m` : 'senza obiettivo'),
    ]);
    return json({ ok: true });
  });
}
