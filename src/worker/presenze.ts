// Registro presenze delle uscite (change registro-presenze, spec gestione-direttivo "Presenze e nota del direttivo
// sugli iscritti", "Barra del registro presenze", "Promemoria delle presenze al direttivo" e "Presenze da segnare").
//
// Di base tutti gli iscritti validi sono presenti: il direttivo spegne solo chi non c'era (iscrizioni.assente).
// "Presenze a posto" salva chi ha controllato e quando; la mattina dopo l'uscita, se nessuno l'ha fatto, parte un
// promemoria email ai membri del direttivo, senza nomi di soci, una volta sola per uscita.

import { presenzeUscitaZ } from '../shared/schemi';
import { oggiRoma } from '../shared/testo';
import type { StatoPresenze } from '../shared/tipi';
import { idDa, leggi, type App } from './app';
import { funzioneAccesa } from './funzioni';
import { LIMITE_24H, PER_GIRO, inviatiUltime24h } from './inviti';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { NOME_MITTENTE, emailConfigurata, escHtml, giornoUscita, inviaEmail } from './lib/email';
import { errore, json } from './lib/risposte';
import { voceRegistro } from './registro';
import { ELENCO_ADMIN } from './rotte/direttivo';

const ID = ':id{[0-9]+}';
/** Giorni in cui un'uscita non controllata resta nella card "Presenze da segnare". */
export const GIORNI_DA_SEGNARE = 14;
/** Il promemoria parte da quest'ora italiana del giorno dopo l'uscita. */
export const ORA_PROMEMORIA = 9;
/** Uscite fino a tre giorni fa: se il giro di una mattina salta, il promemoria parte comunque. */
const GIORNI_PROMEMORIA = 3;
const PAUSA_MS = 600;

/** Iscritti validi: non in coda e non disdetti. */
const VALIDI = `(SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL)`;

/** Uscite pubblicate, normali, con iscritti e presenze non ancora a posto, tra `dal` e ieri compresi. */
const DA_CONTROLLARE = `e.bozza = 0 AND e.stato = '' AND e.presenze_controllate IS NULL AND e.data < ? AND e.data >= ?
  AND ${VALIDI} > 0`;

/** "2026-12-20" meno `giorni` giorni. */
function giorniPrima(data: string, giorni: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - giorni);
  return d.toISOString().slice(0, 10);
}

/** Ora italiana (0-23) di un istante. */
export function oraRoma(quando = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(quando),
  );
}

async function statoPresenze(db: D1Database, id: number): Promise<StatoPresenze | null> {
  const r = await db
    .prepare(
      `SELECT e.data, e.presenze_controllate AS controllate,
              (SELECT TRIM(u.nome || ' ' || u.cognome) FROM utenti u WHERE u.id = e.presenze_da) AS da,
              ${VALIDI} AS validi,
              (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id AND i.in_attesa = 0 AND i.disdetto IS NULL
                 AND i.assente = 0) AS presenti
       FROM eventi e WHERE e.id = ?`,
    )
    .bind(id)
    .first<{ data: string; controllate: string | null; da: string | null; validi: number; presenti: number }>();
  if (!r) return null;
  return {
    attivo: r.data <= oggiRoma(),
    controllate: r.controllate,
    da: r.da,
    validi: r.validi,
    presenti: r.presenti,
  };
}

/** Rotte del direttivo: da registrare dopo il controllo del ruolo su /api/admin/*. */
export function rottePresenze(app: App): void {
  app.get(`/api/admin/eventi/${ID}/presenze`, async (c) => {
    const s = await statoPresenze(c.env.DB, idDa(c));
    return s ? json(s) : errore('Uscita non trovata.', 404);
  });

  app.post(`/api/admin/eventi/${ID}/presenze`, async (c) => {
    const id = idDa(c);
    const e = await c.env.DB.prepare('SELECT titolo, data FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ titolo: string; data: string }>();
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.data > oggiRoma()) return errore("Le presenze si segnano dal giorno dell'uscita.");
    const b = await leggi(c, presenzeUscitaZ);
    if (!b.tutti_presenti && !b.a_posto) return errore('Niente da fare.');
    const io = c.var.io.id;
    const uscita = `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`;
    const db = c.env.DB;
    await db.batch([
      ...(b.tutti_presenti
        ? [
            db.prepare('UPDATE iscrizioni SET assente = 0 WHERE evento_id = ? AND assente = 1').bind(id),
            voceRegistro(db, io, 'presenze', uscita, 'tutti presenti'),
          ]
        : []),
      ...(b.a_posto
        ? [
            db
              .prepare("UPDATE eventi SET presenze_controllate = datetime('now'), presenze_da = ? WHERE id = ?")
              .bind(io, id),
            voceRegistro(db, io, 'presenze', uscita, 'presenze a posto'),
          ]
        : []),
    ]);
    return json(await statoPresenze(db, id));
  });

  // card "Presenze da segnare" della scheda Uscite: vuota con la funzione spenta
  app.get('/api/admin/presenze-da-segnare', async (c) => {
    if (!(await funzioneAccesa(c.env.DB, 'promemoria_presenze'))) return json([]);
    const oggi = oggiRoma();
    const { results } = await c.env.DB.prepare(`${ELENCO_ADMIN} WHERE ${DA_CONTROLLARE} ORDER BY e.data DESC, e.id`)
      .bind(oggi, giorniPrima(oggi, GIORNI_DA_SEGNARE))
      .all();
    return json(results);
  });
}

export interface UscitaDaControllare {
  id: number;
  titolo: string;
  data: string;
  iscritti: number;
}

/** Email del promemoria: titolo, data e numero di iscritti di ogni uscita, mai nomi di soci o ospiti. */
export function emailPromemoriaPresenze(
  nome: string,
  uscite: UscitaDaControllare[],
  sito: string,
): { oggetto: string; testo: string; html: string } {
  const una = uscite.length === 1 ? uscite[0] : undefined;
  const oggetto = una ? `Chi c'era a ${una.titolo}?` : `Chi c'era alle ultime ${uscite.length} uscite?`;
  const saluto = nome ? `Ciao ${nome.split(' ')[0]},` : 'Ciao,';
  const intro = una
    ? 'le presenze di questa uscita non sono ancora state segnate.'
    : 'le presenze di queste uscite non sono ancora state segnate.';
  const spiega =
    'Nel registro tutti gli iscritti risultano presenti: spegni "Presente" solo per chi non è venuto, poi premi "Presenze a posto". Se un altro membro del direttivo l\'ha già fatto, non serve altro.';
  const link = (u: UscitaDaControllare) => `${sito}/area/direttivo/uscite?presenze=${u.id}`;
  const riga = (u: UscitaDaControllare) =>
    `${u.titolo}, ${giornoUscita(u.data)}: ${u.iscritti} ${u.iscritti === 1 ? 'iscritto' : 'iscritti'}`;
  const testo = [
    saluto,
    '',
    intro,
    '',
    ...uscite.flatMap((u) => [riga(u), `Segna le presenze: ${link(u)}`, '']),
    spiega,
    '',
    NOME_MITTENTE,
  ].join('\n');
  const p = (t: string, stile = 'font-size:16px;line-height:1.5;margin:0 0 16px') =>
    `<p style="${stile}">${escHtml(t)}</p>`;
  const blocco = (u: UscitaDaControllare) =>
    `<div style="margin:0 0 16px;padding:14px 16px;background:#f6f3ef;border-radius:6px">
<p style="font-size:16px;line-height:1.4;margin:0 0 10px"><strong>${escHtml(u.titolo)}</strong><br><span style="color:#555">${escHtml(giornoUscita(u.data))} · ${u.iscritti} ${u.iscritti === 1 ? 'iscritto' : 'iscritti'}</span></p>
<a href="${escHtml(link(u))}" style="display:inline-block;background:#730B2D;color:#ffffff;text-decoration:none;font-weight:600;padding:10px 20px;border-radius:6px">Segna le presenze</a>
</div>`;
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
${p(saluto)}
${p(intro)}
${uscite.map(blocco).join('\n')}
${p(spiega, 'font-size:15px;line-height:1.5;color:#555;margin:0 0 16px')}
${p(NOME_MITTENTE, 'font-size:14px;color:#555;margin:0')}
</div></body></html>`;
  return { oggetto, testo, html };
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Giro orario: dalle 9 italiane manda a ogni membro attivo del direttivo una sola email con le uscite di ieri (o dei
 * giorni appena prima) ancora da controllare, poi le segna, così il promemoria non si ripete. Non fa nulla con la
 * funzione spenta, senza email configurata, senza margine nel giro o nelle 24 ore.
 */
export async function inviaPromemoriaPresenze(
  env: Env,
  opz: { max?: number; adesso?: Date; pausaMs?: number } = {},
): Promise<{ uscite: number; inviati: number; errori: number }> {
  const esito = { uscite: 0, inviati: 0, errori: 0 };
  const adesso = opz.adesso ?? new Date();
  if (oraRoma(adesso) < ORA_PROMEMORIA) return esito;
  if (!emailConfigurata(env) || !(await funzioneAccesa(env.DB, 'promemoria_presenze'))) return esito;
  const oggi = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const { results: uscite } = await env.DB.prepare(
    `SELECT e.id, e.titolo, e.data, ${VALIDI} AS iscritti FROM eventi e
     WHERE ${DA_CONTROLLARE} AND e.promemoria_presenze IS NULL ORDER BY e.data, e.id`,
  )
    .bind(oggi, giorniPrima(oggi, GIORNI_PROMEMORIA))
    .all<UscitaDaControllare>();
  if (!uscite.length) return esito;
  const { results: direttivo } = await env.DB.prepare(
    `SELECT email, nome FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1 AND COALESCE(email, '') <> ''`,
  ).all<{ email: string; nome: string | null }>();
  const max = Math.min(opz.max ?? PER_GIRO, LIMITE_24H - (await inviatiUltime24h(env)));
  // tutti o nessuno: un promemoria a metà direttivo lascerebbe gli altri senza
  if (!direttivo.length || direttivo.length > max) return esito;
  // l'uscita si segna prima dell'invio: un altro giro nello stesso momento non manda doppioni
  const segnate = await env.DB.prepare(
    `UPDATE eventi SET promemoria_presenze = datetime('now')
     WHERE id IN (SELECT value FROM json_each(?)) AND promemoria_presenze IS NULL RETURNING id`,
  )
    .bind(JSON.stringify(uscite.map((u) => u.id)))
    .all<{ id: number }>();
  const mie = new Set(segnate.results.map((r) => r.id));
  const daMandare = uscite.filter((u) => mie.has(u.id));
  if (!daMandare.length) return esito;
  esito.uscite = daMandare.length;
  let primo = true;
  for (const d of direttivo) {
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const invio = await inviaEmail(env, {
      a: d.email,
      ...emailPromemoriaPresenze(d.nome ?? '', daMandare, DOMINIO_PRINCIPALE),
    });
    if (invio.ok) esito.inviati++;
    else {
      esito.errori++;
      if (invio.riprova) break;
    }
  }
  // nessuna email partita (servizio giù o configurazione sbagliata): si riprova al giro dopo
  if (!esito.inviati)
    await env.DB.prepare('UPDATE eventi SET promemoria_presenze = NULL WHERE id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(daMandare.map((u) => u.id)))
      .run();
  console.log('Promemoria presenze', JSON.stringify(esito));
  return esito;
}
