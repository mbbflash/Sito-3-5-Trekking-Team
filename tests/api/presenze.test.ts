import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { svuotaCacheToken } from '../../src/worker/lib/email';
import { inviaPromemoriaPresenze } from '../../src/worker/presenze';
import { accendiGmail, spegniGmail, type EmailLetta } from './google-finto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari della change registro-presenze (spec gestione-direttivo "Presenze e nota del direttivo sugli iscritti",
// "Barra del registro presenze", "Promemoria delle presenze al direttivo", "Presenze da segnare"; statistiche-uscite
// "Aggiunta al foglio con anteprima e conferma"). Solo dati inventati.

const oggi = (): string => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
/** Data italiana di oggi più n giorni. */
function giorno(n: number): string {
  const d = new Date(`${oggi()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Oggi alle ore UTC indicate (10 UTC = 11 o 12 italiane, 5 UTC = 6 o 7 italiane). */
const alle = (oraUtc: number) => new Date(`${oggi()}T${String(oraUtc).padStart(2, '0')}:00:00Z`);

let inviate: EmailLetta[] = [];

let direttivo = '';
let socio = { id: 0, cookie: '' };

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo);
});
afterEach(() => {
  spegniGmail();
});

/** Accende il Gmail finto e fa il giro del promemoria. */
async function promemoria(adesso: Date) {
  await accendiGmail((e) => inviate.push(e));
  return inviaPromemoriaPresenze(env, { adesso, pausaMs: 0 });
}

const iscrivi = (ev: number, utente: number | null, extra: Record<string, string | number> = {}) =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, utente_id, nome_ospite, email_ospite${Object.keys(extra)
      .map((k) => `, ${k}`)
      .join('')}) VALUES (?, ?, ?, ?${Object.keys(extra)
      .map(() => ', ?')
      .join('')}) RETURNING id`,
  )
    .bind(
      ev,
      utente,
      utente ? null : 'Gino Ospitato',
      utente ? null : 'gino.ospitato@esempio.it',
      ...Object.values(extra),
    )
    .first<{ id: number }>()
    .then((r) => r?.id ?? 0);
const presente = (id: number, si: boolean) =>
  chiama(`/api/admin/iscrizioni/${id}/direttivo`, { method: 'POST', cookie: direttivo, body: { presente: si } });
const stato = async (ev: number) =>
  (await chiama(`/api/admin/eventi/${ev}/presenze`, { cookie: direttivo })).json<Record<string, unknown>>();
const azione = (ev: number, body: Record<string, unknown>, cookie = direttivo) =>
  chiama(`/api/admin/eventi/${ev}/presenze`, { method: 'POST', cookie, body });
const uscitaFatta = async (ev: number) => {
  const e = await env.DB.prepare('SELECT titolo FROM eventi WHERE id = ?').bind(ev).first<{ titolo: string }>();
  const mie = await (await chiama('/api/mie', { cookie: socio.cookie })).json<{ titolo: string; fatta: number }[]>();
  return mie.find((x) => x.titolo === e?.titolo)?.fatta;
};
const funzione = (acceso: boolean) =>
  chiama('/api/admin/impostazioni/funzioni', {
    method: 'PUT',
    cookie: direttivo,
    body: { chiave: 'promemoria_presenze', acceso },
  });

describe('registro presenze', () => {
  it("di base tutti presenti; l'assente non conta tra le uscite fatte e finisce nel registro", async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: giorno(-1) });
    const io = await iscrivi(ev, socio.id);
    await iscrivi(ev, null);
    expect(await stato(ev)).toMatchObject({ attivo: true, controllate: null, validi: 2, presenti: 2 });
    expect(await uscitaFatta(ev)).toBe(1);

    expect((await presente(io, false)).status).toBe(200);
    expect(await stato(ev)).toMatchObject({ validi: 2, presenti: 1 });
    expect(await uscitaFatta(ev)).toBe(0);
    const reg = await env.DB.prepare('SELECT azione, dettaglio FROM registro_direttivo ORDER BY id').all();
    expect(reg.results).toEqual([{ azione: 'presenza', dettaglio: 'assente' }]);

    expect((await presente(io, true)).status).toBe(200);
    expect(await uscitaFatta(ev)).toBe(1);
  });

  it("prima del giorno dell'uscita le presenze non si segnano", async () => {
    const ev = await nuovoEvento({ titolo: 'Domani', data: giorno(1) });
    const io = await iscrivi(ev, socio.id);
    expect(await stato(ev)).toMatchObject({ attivo: false });
    expect((await presente(io, false)).status).toBe(400);
    expect((await azione(ev, { a_posto: true })).status).toBe(400);
    // la nota si scrive anche prima
    const r = await chiama(`/api/admin/iscrizioni/${io}/direttivo`, {
      method: 'POST',
      cookie: direttivo,
      body: { nota_direttivo: 'Porta i bastoncini' },
    });
    expect(r.status).toBe(200);
  });

  it('"Tutti presenti" rimette gli assenti, "Presenze a posto" salva chi e quando', async () => {
    const ev = await nuovoEvento({ titolo: 'Procinto', data: giorno(0) });
    const a = await iscrivi(ev, socio.id);
    const b = await iscrivi(ev, null);
    await presente(a, false);
    await presente(b, false);
    expect((await azione(ev, { tutti_presenti: true })).status).toBe(200);
    expect(await stato(ev)).toMatchObject({ presenti: 2, controllate: null });
    const r = await (await azione(ev, { a_posto: true })).json<Record<string, unknown>>();
    expect(r).toMatchObject({ presenti: 2, da: 'Anna Direttivo' });
    expect(r.controllate).toEqual(expect.any(String));
    const reg = await env.DB.prepare(
      "SELECT dettaglio FROM registro_direttivo WHERE azione = 'presenze' ORDER BY id",
    ).all();
    expect(reg.results.map((x) => x.dettaglio)).toEqual(['tutti presenti', 'presenze a posto']);
    // solo per il direttivo
    expect((await azione(ev, { a_posto: true }, socio.cookie)).status).toBe(403);
    expect((await chiama(`/api/admin/eventi/${ev}/presenze`, { cookie: socio.cookie })).status).toBe(403);
  });

  it('il socio non vede le presenze', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: giorno(-3), tipo: 'escursione' });
    const io = await iscrivi(ev, socio.id);
    await presente(io, false);
    const mie = await (await chiama('/api/mie', { cookie: socio.cookie })).text();
    expect(mie).not.toContain('assente');
  });
});

describe('conversione dei dati della vecchia spunta "Confermato"', () => {
  it('nelle uscite con conferme i non confermati diventano assenti, le altre restano tutte presenti', async () => {
    const conConferme = await nuovoEvento({ titolo: 'Con conferme', data: giorno(-20) });
    const senza = await nuovoEvento({ titolo: 'Senza conferme', data: giorno(-10) });
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    await iscrivi(conConferme, socio.id);
    await iscrivi(conConferme, altro.id, { confermato: 1 });
    await iscrivi(conConferme, null, { in_attesa: 1 });
    await iscrivi(senza, socio.id);
    // le istruzioni UPDATE della migrazione, sui dati scritti con la regola di prima
    const sql = env.TEST_MIGRAZIONI.find((m) => m.nome.includes('registro_presenze'))?.sql ?? '';
    const aggiornamenti = sql
      .replace(/--.*$/gm, '')
      .split(';')
      .map((x) => x.trim())
      .filter((x) => x.startsWith('UPDATE'));
    expect(aggiornamenti).toHaveLength(2);
    for (const u of aggiornamenti) await env.DB.prepare(u).run();
    const righe = await env.DB.prepare(
      'SELECT evento_id, utente_id, in_attesa, assente FROM iscrizioni ORDER BY evento_id, id',
    ).all();
    expect(righe.results).toEqual([
      { evento_id: conConferme, utente_id: socio.id, in_attesa: 0, assente: 1 },
      { evento_id: conConferme, utente_id: altro.id, in_attesa: 0, assente: 0 },
      { evento_id: conConferme, utente_id: null, in_attesa: 1, assente: 0 },
      { evento_id: senza, utente_id: socio.id, in_attesa: 0, assente: 0 },
    ]);
    // stessi conteggi della vecchia regola: 0 dove altri erano confermati e lui no, 1 dove nessuno era confermato
    expect([await uscitaFatta(conConferme), await uscitaFatta(senza)]).toEqual([0, 1]);
    expect(await stato(conConferme)).toMatchObject({ controllate: expect.any(String) });
    expect(await stato(senza)).toMatchObject({ controllate: null });
  });
});

describe('presenze da segnare e promemoria', () => {
  it('la card elenca le uscite di oggi e recenti, normali, con iscritti e non controllate', async () => {
    const oggi = await nuovoEvento({ titolo: 'Oggi', data: giorno(0) });
    const ieri = await nuovoEvento({ titolo: 'Ieri', data: giorno(-1) });
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: giorno(-20) });
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: giorno(-2), stato: 'annullata' });
    const vuota = await nuovoEvento({ titolo: 'Vuota', data: giorno(-2) });
    const controllata = await nuovoEvento({ titolo: 'Controllata', data: giorno(-3) });
    const futura = await nuovoEvento({ titolo: 'Futura', data: giorno(2) });
    for (const e of [oggi, ieri, vecchia, annullata, controllata, futura]) await iscrivi(e, socio.id);
    void vuota;
    await azione(controllata, { a_posto: true });
    const elenco = async () =>
      (await (await chiama('/api/admin/presenze-da-segnare', { cookie: direttivo })).json<{ titolo: string }[]>()).map(
        (x) => x.titolo,
      );
    expect(await elenco()).toEqual(['Oggi', 'Ieri']);
    await funzione(false);
    expect(await elenco()).toEqual([]);
  });

  it('la mattina dopo una sola email a ogni membro del direttivo, senza nomi dei soci, una volta sola', async () => {
    const ev = await nuovoEvento({ titolo: 'Anello delle Panie', data: giorno(-1) });
    await iscrivi(ev, socio.id);
    await iscrivi(ev, null);
    const secondo = await creaSocio(direttivo, 'segretaria@esempio.it');
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(secondo.id).run();
    const ex = await creaSocio(direttivo, 'ex@esempio.it');
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo', attivo = 0 WHERE id = ?").bind(ex.id).run();

    // prima delle 9 non parte nulla
    expect(await promemoria(alle(5))).toMatchObject({ inviati: 0 });
    expect(inviate).toEqual([]);

    expect(await promemoria(alle(10))).toMatchObject({ uscite: 1, inviati: 2, errori: 0 });
    expect(inviate.map((m) => m.a).sort()).toEqual(['presidente@esempio.it', 'segretaria@esempio.it']);
    const m = inviate[0];
    expect(m?.oggetto).toBe("Chi c'era? Anello delle Panie");
    expect(m?.testo).toContain('Iscritti: 2');
    expect(m?.testo).toContain(`/area/direttivo/uscite?presenze=${ev}`);
    for (const nome of ['Mario', 'Socio', 'Gino', 'Ospitato', 'gino.ospitato']) expect(m?.testo).not.toContain(nome);

    // un'ora dopo non si ripete
    inviate = [];
    expect(await promemoria(alle(11))).toMatchObject({ inviati: 0 });
    expect(inviate).toEqual([]);
  });

  it('niente promemoria se le presenze sono già a posto o la funzione è spenta', async () => {
    const fatta = await nuovoEvento({ titolo: 'Già fatta', data: giorno(-1) });
    const spenta = await nuovoEvento({ titolo: 'Spenta', data: giorno(-2) });
    await iscrivi(fatta, socio.id);
    await iscrivi(spenta, socio.id);
    await azione(fatta, { a_posto: true });
    await funzione(false);
    expect(await promemoria(alle(10))).toMatchObject({ inviati: 0 });
    await funzione(true);
    expect(await promemoria(alle(10))).toMatchObject({ uscite: 1, inviati: 1 });
    expect(inviate.map((m) => m.oggetto)).toEqual(["Chi c'era? Spenta"]);
  });
});
