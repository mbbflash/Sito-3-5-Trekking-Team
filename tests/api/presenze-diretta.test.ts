import { env } from 'cloudflare:workers';
import { runDurableObjectAlarm } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import type { MessaggioDiretta, StatoDiretta } from '../../src/shared/diretta';
import type { PresenzeOggi } from '../../src/shared/tipi';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari della change presenze-in-diretta (spec gestione-direttivo "Arrivi al ritrovo in diretta", "Con te ora e
// stato del collegamento", "Card di sempre con la diretta spenta", "Partiamo scrive il registro", "Card dopo
// Partiamo", "Arrivi solo per il giorno"; piattaforma-sicurezza "Collegamento in diretta protetto", "Collegamento in
// diretta solo in ricezione", "Arrivi solo per le iscrizioni dell'uscita"; pwa "Vince il tocco più recente").
// Solo dati inventati.

const oggi = (): string => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
function giorno(n: number): string {
  const d = new Date(`${oggi()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

let direttivo = '';
let socio = { id: 0, cookie: '' };
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo, 'socio-ritrovo@esempio.it');
});

const iscrivi = (ev: number, ospite: string, extra: Record<string, string | number> = {}) =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite${Object.keys(extra)
      .map((k) => `, ${k}`)
      .join('')}) VALUES (?, ?, ?${Object.keys(extra)
      .map(() => ', ?')
      .join('')}) RETURNING id`,
  )
    .bind(ev, ospite, `${ospite.toLowerCase().replace(/\s+/g, '.')}@esempio.it`, ...Object.values(extra))
    .first<{ id: number }>()
    .then((r) => r?.id ?? 0);

const arrivo = (ev: number, iscrizione: number, arrivato: boolean, quando?: number, cookie = direttivo) =>
  chiama(`/api/admin/eventi/${ev}/arrivi`, { method: 'POST', cookie, body: { iscrizione, arrivato, quando } });
const partiamo = (ev: number, cookie = direttivo) =>
  chiama(`/api/admin/eventi/${ev}/partiamo`, { method: 'POST', cookie, body: { quando: Date.now() } });
const funzione = (chiave: string, acceso: boolean) =>
  chiama('/api/admin/impostazioni/funzioni', { method: 'PUT', cookie: direttivo, body: { chiave, acceso } });
const assente = (id: number) =>
  env.DB.prepare('SELECT assente FROM iscrizioni WHERE id = ?').bind(id).first<number>('assente');

/** Apre il WebSocket della diretta e raccoglie i messaggi. */
async function collega(ev: number, cookie = direttivo, origin = BASE) {
  const r = await chiama(`/api/admin/eventi/${ev}/diretta`, { cookie, origin, headers: { upgrade: 'websocket' } });
  const ws = r.webSocket;
  if (!ws) return { status: r.status, messaggi: [] as MessaggioDiretta[], ws: null };
  const messaggi: MessaggioDiretta[] = [];
  ws.accept();
  ws.addEventListener('message', (e) => messaggi.push(JSON.parse(String(e.data)) as MessaggioDiretta));
  return { status: r.status, messaggi, ws };
}
const attendi = async (cond: () => boolean) => {
  for (let i = 0; i < 50 && !cond(); i++) await new Promise((ok) => setTimeout(ok, 10));
  expect(cond()).toBe(true);
};

describe('arrivi al ritrovo in diretta', () => {
  it('un arrivo compare sugli altri telefoni collegati, con chi e quando, e in presenze-oggi', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania della Croce', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    await iscrivi(ev, 'Lia Seconda');
    // un secondo membro del direttivo
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(socio.id).run();
    const uno = await collega(ev);
    const due = await collega(ev, socio.cookie);
    expect(uno.status).toBe(101);
    expect(due.status).toBe(101);
    await attendi(() => (due.messaggi.at(-1)?.collegati.length ?? 0) === 2);
    expect(due.messaggi.at(-1)?.collegati).toEqual(['Anna D.', 'Mario S.']);

    const r = await arrivo(ev, a, true);
    expect(r.status).toBe(200);
    await attendi(() => !!due.messaggi.at(-1)?.stato.arrivi[a]);
    const visto = due.messaggi.at(-1)?.stato.arrivi[a];
    expect(visto).toMatchObject({ arrivato: true, da: 'Anna D.' });
    expect(Math.abs((visto?.quando ?? 0) - Date.now())).toBeLessThan(60_000);

    const d = await (await chiama('/api/admin/presenze-oggi', { cookie: direttivo })).json<PresenzeOggi[]>();
    expect(d[0]?.diretta?.arrivi[a]?.arrivato).toBe(true);
    // il registro non cambia prima di "Partiamo" e nel database non resta nulla degli arrivi
    expect(await assente(a)).toBe(0);
    uno.ws?.close();
    due.ws?.close();
  });

  it('un tocco più vecchio che arriva dopo non cancella quello più nuovo', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    const adesso = Date.now();
    expect((await arrivo(ev, a, true, adesso - 60_000)).status).toBe(200);
    const s = await (await arrivo(ev, a, false, adesso - 120_000)).json<StatoDiretta>();
    expect(s.arrivi[a]?.arrivato).toBe(true);
    // un'ora nel futuro vale come adesso
    const f = await (await arrivo(ev, a, false, adesso + 3_600_000)).json<StatoDiretta>();
    expect(f.arrivi[a]?.arrivato).toBe(false);
    expect(f.arrivi[a]?.quando).toBeLessThanOrEqual(Date.now());
  });

  it('con la diretta spenta le rotte rispondono 404 e presenze-oggi non ha la diretta', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    expect((await funzione('presenze_diretta', false)).status).toBe(200);
    expect((await arrivo(ev, a, true)).status).toBe(404);
    expect((await partiamo(ev)).status).toBe(404);
    expect((await collega(ev)).status).toBe(404);
    const d = await (await chiama('/api/admin/presenze-oggi', { cookie: direttivo })).json<PresenzeOggi[]>();
    expect(d[0]?.diretta).toBeUndefined();
  });
});

describe('partiamo', () => {
  it('segna assenti i non arrivati, presenti gli arrivati, una voce di registro; poi gli arrivi sono fermi', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    const b = await iscrivi(ev, 'Lia Seconda', { assente: 1 });
    const c = await iscrivi(ev, 'Ugo Terzo');
    const coda = await iscrivi(ev, 'Eva Coda', { in_attesa: 1 });
    await arrivo(ev, a, true);
    await arrivo(ev, b, true);
    const r = await partiamo(ev);
    expect(r.status).toBe(200);
    expect((await r.json<StatoDiretta>()).partiti?.da).toBe('Anna D.');
    expect([await assente(a), await assente(b), await assente(c), await assente(coda)]).toEqual([0, 0, 1, 0]);
    // ripetuto (coda senza rete): stessi valori, nessuna voce in più
    expect((await partiamo(ev)).status).toBe(200);
    const voci = await env.DB.prepare(
      "SELECT dettaglio FROM registro_direttivo WHERE azione = 'presenze' ORDER BY id",
    ).all<{ dettaglio: string }>();
    expect(voci.results.map((v) => v.dettaglio)).toEqual(['partiamo: 2 su 3 arrivati']);
    // dopo la partenza la card non cambia più gli arrivi
    const tardi = await arrivo(ev, c, true);
    expect(tardi.status).toBe(409);
    expect(await tardi.text()).toContain('registro completo');
  });

  it('a fine giornata gli arrivi si cancellano e i collegamenti si chiudono', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    await arrivo(ev, a, true);
    const tel = await collega(ev);
    let chiuso = 0;
    tel.ws?.addEventListener('close', (e) => {
      chiuso = e.code;
    });
    const stub = env.PRESENZE.get(env.PRESENZE.idFromName(`uscita-${ev}`));
    expect(await runDurableObjectAlarm(stub)).toBe(true);
    expect((await stub.stato(oggi())).arrivi).toEqual({});
    await attendi(() => chiuso === 4000);
  });
});

describe('sicurezza della diretta', () => {
  it('il WebSocket da un altro sito riceve 403', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(ev, 'Gino Primo');
    expect((await collega(ev, direttivo, 'https://altro-sito.test')).status).toBe(403);
    // anche senza Origin
    const r = await chiama(`/api/admin/eventi/${ev}/diretta`, { cookie: direttivo, headers: { upgrade: 'websocket' } });
    expect(r.status).toBe(403);
  });

  it('il socio senza ruolo riceve 403 sul WebSocket e sugli arrivi', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    expect((await collega(ev, socio.cookie)).status).toBe(403);
    expect((await arrivo(ev, a, true, undefined, socio.cookie)).status).toBe(403);
    expect((await partiamo(ev, socio.cookie)).status).toBe(403);
  });

  it("un'iscrizione di un'altra uscita, in coda o un'uscita non di oggi danno errore", async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const altra = await nuovoEvento({ titolo: 'Altra', data: oggi() });
    const domani = await nuovoEvento({ titolo: 'Domani', data: giorno(1) });
    const fuori = await iscrivi(altra, 'Gino Altrove');
    const coda = await iscrivi(ev, 'Eva Coda', { in_attesa: 1 });
    const d = await iscrivi(domani, 'Ugo Domani');
    expect((await arrivo(ev, fuori, true)).status).toBe(400);
    expect((await arrivo(ev, coda, true)).status).toBe(400);
    expect((await arrivo(domani, d, true)).status).toBe(400);
    expect((await collega(domani)).status).toBe(404);
    const s = await env.PRESENZE.get(env.PRESENZE.idFromName(`uscita-${ev}`)).stato(oggi());
    expect(s.arrivi).toEqual({});
  });

  it('i messaggi del browser si ignorano', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const a = await iscrivi(ev, 'Gino Primo');
    const tel = await collega(ev);
    await attendi(() => tel.messaggi.length > 0);
    tel.ws?.send(JSON.stringify({ iscrizione: a, arrivato: true }));
    await new Promise((ok) => setTimeout(ok, 50));
    const s = await env.PRESENZE.get(env.PRESENZE.idFromName(`uscita-${ev}`)).stato(oggi());
    expect(s.arrivi).toEqual({});
    tel.ws?.close();
  });
});
