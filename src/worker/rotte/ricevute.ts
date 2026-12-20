// Ricevute di erogazione liberale e di quota emesse a mano dal direttivo (change ricevute-direttivo, spec ricevute).
// Tutte le rotte stanno dopo il controllo del ruolo direttivo e dietro l'interruttore `ricevute` (404 se spento).
// Il database tiene i dati stampati, il PDF si rigenera identico a ogni download; la firma del presidente sta nel
// bucket privato sotto `firme/` e non è mai pubblica. Una ricevuta non si cancella né si modifica: si annulla.

import { idDa, type App, type Ctx } from '../app';
import { funzioneAccesa } from '../funzioni';
import { errore, json } from '../lib/risposte';
import { pdfRicevuta, type FirmaPdf } from '../pdf/impagina';
import { infoJpeg } from '../pdf/pdf';
import { voceRegistro } from '../registro';
import { datiFiscaliSocio } from '../soci-foglio';
import { codiceFiscaleNumericoValido, codiceFiscaleValido, normalizzaCodiceFiscale } from '../../shared/codice-fiscale';
import {
  LIMITI_RICEVUTA,
  SERIE,
  annoSocialeValido,
  dataValida,
  eMezzo,
  eTipoRicevuta,
  nomeFileRicevuta,
  numeroRicevuta,
  oggiRoma,
  tracciabile,
  type AltroSocio,
  type DatiRicevuta,
  type MezzoPagamento,
  type RicevutaElenco,
  type TipoRicevuta,
} from '../../shared/ricevute-doc';
import { testo } from '../../shared/testo';
import type { Tessera } from '../../shared/tipi';

const ID = ':id{[0-9]+}';
export const CHIAVE_PRESIDENTE = 'ricevute_presidente';
export const CHIAVE_DELIBERA = 'ricevute_delibera';
export const CHIAVE_FIRMA = 'ricevute_firma';
export const PREFISSO_FIRME = 'firme/';
/** Anni per cui si tengono i dati delle ricevute (spec ricevute "Conservazione delle ricevute"). */
export const ANNI_CONSERVAZIONE = 10;

interface RigaRicevuta {
  id: number;
  tipo: TipoRicevuta;
  anno: number;
  numero: number;
  emessa: string;
  versamento: string;
  importo_cent: number;
  mezzo: MezzoPagamento;
  nome: string;
  cognome: string;
  codice_fiscale: string | null;
  indirizzo: string | null;
  utente_id: number | null;
  numero_tessera: string | null;
  tessera: Tessera | null;
  anno_sociale: string | null;
  altri_soci: string | null;
  delibera: string | null;
  presidente: string;
  firma: string | null;
  annullata: string | null;
}

export interface ImpostazioniRicevute {
  presidente: string;
  delibera: string;
  firma: boolean;
}

async function leggiImpostazioni(db: D1Database): Promise<ImpostazioniRicevute & { chiaveFirma: string | null }> {
  const { results } = await db
    .prepare('SELECT chiave, valore FROM impostazioni WHERE chiave IN (?, ?, ?)')
    .bind(CHIAVE_PRESIDENTE, CHIAVE_DELIBERA, CHIAVE_FIRMA)
    .all<{ chiave: string; valore: string }>();
  const v = new Map(results.map((r) => [r.chiave, r.valore]));
  const chiaveFirma = v.get(CHIAVE_FIRMA) || null;
  return {
    presidente: v.get(CHIAVE_PRESIDENTE) ?? '',
    delibera: v.get(CHIAVE_DELIBERA) ?? '',
    firma: !!chiaveFirma,
    chiaveFirma,
  };
}

const salvaImpostazione = (db: D1Database, chiave: string, valore: string) =>
  db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(chiave, valore);

function altriSoci(v: string | null): AltroSocio[] {
  if (!v) return [];
  try {
    const a = JSON.parse(v) as unknown;
    return Array.isArray(a) ? (a as AltroSocio[]) : [];
  } catch {
    return [];
  }
}

const datiDaRiga = (r: RigaRicevuta): DatiRicevuta => ({
  tipo: r.tipo,
  numero: r.numero,
  emessa: r.emessa,
  versamento: r.versamento,
  importo_cent: r.importo_cent,
  mezzo: r.mezzo,
  nome: r.nome,
  cognome: r.cognome,
  codice_fiscale: r.codice_fiscale,
  indirizzo: r.indirizzo,
  numero_tessera: r.numero_tessera,
  tessera: r.tessera,
  anno_sociale: r.anno_sociale,
  altri_soci: altriSoci(r.altri_soci),
  delibera: r.delibera,
  presidente: r.presidente,
  annullata: r.annullata !== null,
});

/** Immagine della firma dal bucket, con le misure per il PDF; null se manca o non è un JPEG utilizzabile. */
async function firmaDa(bucket: R2Bucket, chiave: string | null): Promise<FirmaPdf | null> {
  if (!chiave) return null;
  const o = await bucket.get(chiave);
  if (!o) return null;
  const bytes = new Uint8Array(await o.arrayBuffer());
  const info = infoJpeg(bytes);
  return info ? { bytes, larghezza: info.larghezza, altezza: info.altezza } : null;
}

const rispostaPdf = (b: Uint8Array, nome: string, scarica: boolean): Response =>
  new Response(b, {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `${scarica ? 'attachment' : 'inline'}; filename="${nome}"`,
      'cache-control': 'private, no-store',
    },
  });

type Esito<T> = { ok: T } | { errore: string; campo?: string };

interface DatiModulo {
  tipo: TipoRicevuta;
  utente_id: number | null;
  nome: string;
  cognome: string;
  codice_fiscale: string | null;
  indirizzo: string | null;
  numero_tessera: string | null;
  tessera: Tessera | null;
  anno_sociale: string | null;
  altri_soci: AltroSocio[];
  versamento: string;
  importo_cent: number;
  mezzo: MezzoPagamento;
}

/** Controlli del modulo (spec ricevute "Codice fiscale controllato" e limiti di design.md). */
export function controllaModulo(b: Record<string, unknown>, oggi: string): Esito<DatiModulo> {
  if (!eTipoRicevuta(b.tipo)) return { errore: 'Scegli il tipo di ricevuta.', campo: 'tipo' };
  if (!eMezzo(b.mezzo)) return { errore: 'Scegli come è stato pagato.', campo: 'mezzo' };
  const tipo = b.tipo;
  const mezzo = b.mezzo;
  const nome = testo(b.nome, LIMITI_RICEVUTA.nome);
  const cognome = testo(b.cognome, LIMITI_RICEVUTA.cognome);
  const cf = normalizzaCodiceFiscale(testo(b.codice_fiscale, 20));
  const numerico = /^\d{11}$/.test(cf);
  if (!nome) return { errore: 'Scrivi il nome.', campo: 'nome' };
  if (!cognome && !numerico) return { errore: 'Scrivi il cognome.', campo: 'cognome' };
  if (cf && !(numerico ? codiceFiscaleNumericoValido(cf) : codiceFiscaleValido(cf)))
    return { errore: 'Il codice fiscale non è valido', campo: 'codice_fiscale' };
  if (!cf && tipo === 'donazione' && tracciabile(mezzo))
    return {
      errore: 'Per una donazione con bonifico, carta o assegno serve il codice fiscale di chi dona.',
      campo: 'codice_fiscale',
    };
  const importo = typeof b.importo_cent === 'number' ? b.importo_cent : NaN;
  if (!Number.isInteger(importo) || importo < LIMITI_RICEVUTA.minimo || importo > LIMITI_RICEVUTA.massimo)
    return { errore: 'L’importo deve essere tra 0,01 e 100.000 €.', campo: 'importo' };
  const versamento = testo(b.versamento, 10);
  if (!dataValida(versamento)) return { errore: 'Scrivi la data del pagamento.', campo: 'versamento' };
  if (versamento > oggi) return { errore: 'La data del pagamento non può essere nel futuro.', campo: 'versamento' };
  let tessera: Tessera | null = null;
  let annoSociale: string | null = null;
  let altri: AltroSocio[] = [];
  if (tipo === 'quota') {
    if (b.tessera !== 'partecipante' && b.tessera !== 'sostenitore')
      return { errore: 'Scegli il tipo di tessera.', campo: 'tessera' };
    tessera = b.tessera;
    annoSociale = testo(b.anno_sociale, 7);
    if (!annoSocialeValido(annoSociale))
      return { errore: 'Scrivi l’anno sociale, per esempio 2026/27.', campo: 'anno_sociale' };
    const lista = Array.isArray(b.altri_soci) ? (b.altri_soci as unknown[]) : [];
    if (lista.length > LIMITI_RICEVUTA.altriSoci)
      return { errore: 'Al massimo dieci soci per ricevuta.', campo: 'altri_soci' };
    altri = lista
      .map((x) => {
        const o = (x ?? {}) as Record<string, unknown>;
        return { nome: testo(o.nome, 120), tessera: testo(o.tessera, LIMITI_RICEVUTA.tessera) };
      })
      .filter((x) => x.nome);
  }
  const utente = Number(b.utente_id);
  return {
    ok: {
      tipo,
      utente_id: Number.isInteger(utente) && utente > 0 ? utente : null,
      nome,
      cognome,
      codice_fiscale: cf || null,
      indirizzo: testo(b.indirizzo, LIMITI_RICEVUTA.indirizzo) || null,
      numero_tessera: testo(b.numero_tessera, LIMITI_RICEVUTA.tessera) || null,
      tessera,
      anno_sociale: annoSociale,
      altri_soci: altri,
      versamento,
      importo_cent: importo,
      mezzo,
    },
  };
}

async function corpo(c: Ctx): Promise<Record<string, unknown>> {
  try {
    const b = await c.req.json<unknown>();
    return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const SELEZIONE_ELENCO = `SELECT r.id, r.tipo, r.anno, r.numero, r.nome, r.cognome, r.importo_cent, r.emessa, r.mezzo, r.annullata,
         r.motivo, CASE WHEN e.id IS NULL THEN NULL ELSE e.nome || ' ' || e.cognome END AS emessa_da_nome,
         CASE WHEN a.id IS NULL THEN NULL ELSE a.nome || ' ' || a.cognome END AS annullata_da_nome
  FROM ricevute r LEFT JOIN utenti e ON e.id = r.emessa_da LEFT JOIN utenti a ON a.id = r.annullata_da`;

type RigaElenco = Omit<RicevutaElenco, 'numero'> & { anno: number; numero: number };
const perElenco = (r: RigaElenco): RicevutaElenco => {
  const { anno, numero, ...resto } = r;
  return { ...resto, numero: numeroRicevuta(numero, anno, r.tipo) };
};

/** Elenco di un anno, per il pannello e per il connettore (che non vede codice fiscale né indirizzo). */
export async function elencoRicevute(db: D1Database, anno: number): Promise<RicevutaElenco[]> {
  const { results } = await db
    .prepare(`${SELEZIONE_ELENCO} WHERE r.anno = ? ORDER BY r.emessa DESC, r.id DESC LIMIT 500`)
    .bind(anno)
    .all<RigaElenco>();
  return results.map(perElenco);
}

/** Ricevute del socio per "Scarica i miei dati": quelle intestate a lui. */
export async function ricevuteDelSocio(db: D1Database, utenteId: number): Promise<Record<string, unknown>[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT tipo, anno, numero, emessa, versamento, importo_cent, mezzo, nome, cognome, codice_fiscale, indirizzo,
                numero_tessera, tessera, anno_sociale, annullata
         FROM ricevute WHERE utente_id = ? ORDER BY emessa, id`,
      )
      .bind(utenteId)
      .all<Record<string, unknown> & { tipo: TipoRicevuta; anno: number; numero: number }>();
    return results.map(({ anno, numero, ...r }) => ({ ...r, numero: numeroRicevuta(numero, anno, r.tipo) }));
  } catch {
    return [];
  }
}

/** Pulizia giornaliera: ricevute oltre i 10 anni e immagini di firma che nessuna ricevuta usa e non sono l'attuale. */
export async function pulisciRicevute(env: Env): Promise<{ ricevute: number; firme: number }> {
  const r = await env.DB.prepare("DELETE FROM ricevute WHERE emessa < date('now', ?)")
    .bind(`-${ANNI_CONSERVAZIONE} years`)
    .run();
  const { chiaveFirma } = await leggiImpostazioni(env.DB);
  const { results } = await env.DB.prepare('SELECT DISTINCT firma FROM ricevute WHERE firma IS NOT NULL').all<{
    firma: string;
  }>();
  const usate = new Set(results.map((x) => x.firma));
  if (chiaveFirma) usate.add(chiaveFirma);
  let firme = 0;
  const elenco = await env.FOTO.list({ prefix: PREFISSO_FIRME });
  for (const o of elenco.objects)
    if (!usate.has(o.key)) {
      await env.FOTO.delete(o.key);
      firme++;
    }
  return { ricevute: r.meta.changes ?? 0, firme };
}

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

/** Rotte del direttivo: da registrare dopo il controllo del ruolo. */
export function rotteRicevute(app: App): void {
  // interruttore: spento, le rotte non esistono
  app.use('/api/admin/ricevute', async (c, next) => {
    if (!(await funzioneAccesa(c.env.DB, 'ricevute'))) return errore('Non trovato', 404);
    await next();
  });
  app.use('/api/admin/ricevute/*', async (c, next) => {
    if (!(await funzioneAccesa(c.env.DB, 'ricevute'))) return errore('Non trovato', 404);
    await next();
  });

  app.get('/api/admin/ricevute', async (c) => {
    const oggi = oggiRoma();
    const richiesto = Number(c.req.query('anno'));
    const anno =
      Number.isInteger(richiesto) && richiesto >= 2000 && richiesto <= 2100 ? richiesto : Number(oggi.slice(0, 4));
    const { results } = await c.env.DB.prepare('SELECT DISTINCT anno FROM ricevute ORDER BY anno DESC').all<{
      anno: number;
    }>();
    const anni = [...new Set([Number(oggi.slice(0, 4)), ...results.map((r) => r.anno)])].sort((a, b) => b - a);
    const { chiaveFirma: _, ...impostazioni } = await leggiImpostazioni(c.env.DB);
    return json({ anno, anni, ricevute: await elencoRicevute(c.env.DB, anno), impostazioni, oggi });
  });

  // dati del socio per il modulo: nome e tessera dal database, codice fiscale e indirizzo dal Libro Soci, al momento
  app.get(`/api/admin/ricevute/socio/${ID}`, async (c) => {
    const u = await c.env.DB.prepare('SELECT id, nome, cognome, numero_tessera, tessera FROM utenti WHERE id = ?')
      .bind(idDa(c))
      .first<{ id: number; nome: string; cognome: string; numero_tessera: string | null; tessera: Tessera }>();
    if (!u) return errore('Socio non trovato.', 404);
    let avviso: string | null = null;
    let fiscali = { codice_fiscale: null as string | null, indirizzo: null as string | null };
    if (!u.numero_tessera) avviso = 'Il socio non ha un numero di tessera: scrivi a mano codice fiscale e indirizzo.';
    else {
      const d = await datiFiscaliSocio(c.env, u.numero_tessera, (i, o) => fetch(i, o)).catch((e: unknown) => {
        console.error('Libro Soci non letto per la ricevuta', e instanceof Error ? e.message : 'errore sconosciuto');
        return undefined;
      });
      if (d === null) avviso = 'Il Libro Soci non è collegato: scrivi a mano codice fiscale e indirizzo.';
      else if (d === undefined) avviso = 'Il Libro Soci non risponde: scrivi a mano codice fiscale e indirizzo.';
      else if (!d.trovato) avviso = `Nel Libro Soci non c'è la tessera n. ${u.numero_tessera}: scrivi a mano i dati.`;
      else {
        fiscali = { codice_fiscale: d.codice_fiscale, indirizzo: d.indirizzo };
        if (!d.codice_fiscale || !d.indirizzo) avviso = 'Nel Libro Soci manca qualche dato: completalo a mano.';
      }
    }
    return json({ ...u, ...fiscali, avviso });
  });

  app.post('/api/admin/ricevute/anteprima', async (c) => {
    const oggi = oggiRoma();
    const e = controllaModulo(await corpo(c), oggi);
    if ('errore' in e) return json(e, 400);
    const imp = await leggiImpostazioni(c.env.DB);
    if (!imp.presidente) return json({ errore: 'Imposta prima il nome del presidente in "Firma e presidente".' }, 400);
    const d: DatiRicevuta = {
      ...e.ok,
      numero: null,
      emessa: oggi,
      delibera: e.ok.tipo === 'quota' ? imp.delibera || null : null,
      presidente: imp.presidente,
      annullata: false,
    };
    return rispostaPdf(
      pdfRicevuta(d, await firmaDa(c.env.FOTO, imp.chiaveFirma), true),
      'Anteprima ricevuta.pdf',
      false,
    );
  });

  app.post('/api/admin/ricevute', async (c) => {
    const oggi = oggiRoma();
    const e = controllaModulo(await corpo(c), oggi);
    if ('errore' in e) return json(e, 400);
    const imp = await leggiImpostazioni(c.env.DB);
    if (!imp.presidente) return json({ errore: 'Imposta prima il nome del presidente in "Firma e presidente".' }, 400);
    const d = e.ok;
    if (d.utente_id) {
      const u = await c.env.DB.prepare('SELECT id FROM utenti WHERE id = ?').bind(d.utente_id).first();
      if (!u) d.utente_id = null;
    }
    const anno = Number(oggi.slice(0, 4));
    const db = c.env.DB;
    // numero e voce del registro nella stessa batch: il numero è il successivo della serie, l'indice unico vieta i
    // doppioni; se due emissioni si scontrano si riprova una volta
    const emetti = () =>
      db.batch<{ id: number; numero: number }>([
        db
          .prepare(
            `INSERT INTO ricevute (tipo, anno, numero, emessa, versamento, importo_cent, mezzo, nome, cognome, codice_fiscale,
               indirizzo, utente_id, numero_tessera, tessera, anno_sociale, altri_soci, delibera, presidente, firma, emessa_da)
             SELECT ?1, ?2, COALESCE(MAX(numero), 0) + 1, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19
             FROM ricevute WHERE tipo = ?1 AND anno = ?2
             RETURNING id, numero`,
          )
          .bind(
            d.tipo,
            anno,
            oggi,
            d.versamento,
            d.importo_cent,
            d.mezzo,
            d.nome,
            d.cognome,
            d.codice_fiscale,
            d.indirizzo,
            d.utente_id,
            d.numero_tessera,
            d.tessera,
            d.anno_sociale,
            d.altri_soci.length ? JSON.stringify(d.altri_soci) : null,
            d.tipo === 'quota' ? imp.delibera || null : null,
            imp.presidente,
            imp.chiaveFirma,
            c.var.io.id,
          ),
        db
          .prepare(
            `INSERT INTO registro_direttivo (autore_id, azione, oggetto, dettaglio)
             SELECT ?, 'ricevuta', 'Ricevuta ' || printf('%02d/%02d-%s', numero, anno % 100, ?), 'emessa'
             FROM ricevute WHERE id = last_insert_rowid()`,
          )
          .bind(c.var.io.id, SERIE[d.tipo]),
      ]);
    let risultato;
    try {
      risultato = await emetti();
    } catch (err) {
      if (!/UNIQUE/i.test(err instanceof Error ? err.message : '')) throw err;
      risultato = await emetti();
    }
    const nuova = risultato[0]?.results[0];
    if (!nuova) return errore('Ricevuta non emessa: riprova.', 500);
    const riga = await db.prepare(`${SELEZIONE_ELENCO} WHERE r.id = ?`).bind(nuova.id).first<RigaElenco>();
    return json({ ricevuta: riga ? perElenco(riga) : null });
  });

  app.get(`/api/admin/ricevute/${ID}/pdf`, async (c) => {
    const r = await c.env.DB.prepare('SELECT * FROM ricevute WHERE id = ?').bind(idDa(c)).first<RigaRicevuta>();
    if (!r) return errore('Ricevuta non trovata.', 404);
    const numero = numeroRicevuta(r.numero, r.anno, r.tipo);
    return rispostaPdf(pdfRicevuta(datiDaRiga(r), await firmaDa(c.env.FOTO, r.firma)), nomeFileRicevuta(numero), true);
  });

  app.post(`/api/admin/ricevute/${ID}/annulla`, async (c) => {
    const motivo = testo((await corpo(c)).motivo, LIMITI_RICEVUTA.motivo);
    if (!motivo) return json({ errore: 'Scrivi il motivo dell’annullamento.', campo: 'motivo' }, 400);
    const r = await c.env.DB.prepare('SELECT tipo, anno, numero, annullata FROM ricevute WHERE id = ?')
      .bind(idDa(c))
      .first<{ tipo: TipoRicevuta; anno: number; numero: number; annullata: string | null }>();
    if (!r) return errore('Ricevuta non trovata.', 404);
    if (r.annullata) return errore('Questa ricevuta è già annullata.');
    const numero = numeroRicevuta(r.numero, r.anno, r.tipo);
    const [u] = await c.env.DB.batch([
      c.env.DB.prepare(
        "UPDATE ricevute SET annullata = datetime('now'), annullata_da = ?, motivo = ? WHERE id = ? AND annullata IS NULL",
      ).bind(c.var.io.id, motivo, idDa(c)),
      voceRegistro(c.env.DB, c.var.io.id, 'ricevuta', `Ricevuta ${numero}`, 'annullata'),
    ]);
    if (!u?.meta.changes) return errore('Questa ricevuta è già annullata.');
    return json({ ok: true });
  });

  app.get('/api/admin/ricevute/impostazioni', async (c) => {
    const { chiaveFirma: _, ...imp } = await leggiImpostazioni(c.env.DB);
    return json(imp);
  });

  app.put('/api/admin/ricevute/impostazioni', async (c) => {
    const b = await corpo(c);
    const presidente = testo(b.presidente, LIMITI_RICEVUTA.presidente);
    const delibera = testo(b.delibera, 10);
    if (!presidente) return json({ errore: 'Scrivi il nome del presidente.', campo: 'presidente' }, 400);
    if (delibera && (!dataValida(delibera) || delibera > oggiRoma()))
      return json({ errore: 'La data della delibera non è valida.', campo: 'delibera' }, 400);
    await c.env.DB.batch([
      salvaImpostazione(c.env.DB, CHIAVE_PRESIDENTE, presidente),
      salvaImpostazione(c.env.DB, CHIAVE_DELIBERA, delibera),
    ]);
    const { chiaveFirma: _, ...imp } = await leggiImpostazioni(c.env.DB);
    return json(imp);
  });

  // immagine della firma attuale, per il riquadro "Firma e presidente": solo dal pannello, mai un indirizzo pubblico
  app.get('/api/admin/ricevute/firma', async (c) => {
    const { chiaveFirma } = await leggiImpostazioni(c.env.DB);
    const o = chiaveFirma ? await c.env.FOTO.get(chiaveFirma) : null;
    if (!o) return errore('Nessuna firma.', 404);
    return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } });
  });

  // firma già ritagliata dal browser su fondo bianco e mandata come JPEG; il nome del file è la sua impronta
  app.put('/api/admin/ricevute/firma', async (c) => {
    const dati = await c.req.arrayBuffer().catch(() => new ArrayBuffer(0));
    if (!dati.byteLength || dati.byteLength > LIMITI_RICEVUTA.firma)
      return errore('La firma deve essere un’immagine fino a 1 MB.');
    const bytes = new Uint8Array(dati);
    const info = infoJpeg(bytes);
    if (!info || info.larghezza > 4000 || info.altezza > 4000) return errore('La firma deve essere un’immagine JPEG.');
    const chiave = `${PREFISSO_FIRME}${hex(await crypto.subtle.digest('SHA-256', dati))}.jpg`;
    await c.env.FOTO.put(chiave, dati, { httpMetadata: { contentType: 'image/jpeg' } });
    await salvaImpostazione(c.env.DB, CHIAVE_FIRMA, chiave).run();
    return json({ firma: true });
  });

  // senza firma il PDF lascia la riga vuota da firmare a mano; il file resta finché qualche ricevuta lo usa
  app.delete('/api/admin/ricevute/firma', async (c) => {
    await salvaImpostazione(c.env.DB, CHIAVE_FIRMA, '').run();
    return json({ firma: false });
  });
}
