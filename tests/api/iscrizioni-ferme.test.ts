import { env } from 'cloudflare:workers';
import { runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MessaggioDiretta } from '../../src/shared/diretta';
import { accodaPromemoria, inviaAvvisi } from '../../src/worker/avvisi';
import { linkCancella } from '../../src/worker/conferme';
import { oraRomaInUtc, promuoviDaCoda, scadiConferme } from '../../src/worker/lista-attesa';
import { PRESENZE_CHIUSE } from '../../src/worker/uscite-fatte';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari della change iscrizioni-e-presenze-ferme (spec iscrizioni-uscite, gestione-direttivo e piattaforma-sicurezza).
// Solo dati inventati.

const oggi = (): string => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
function giorno(n: number): string {
  const d = new Date(`${oggi()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const segreti = env as unknown as Record<string, string | undefined>;
let direttivo = '';
const soci: { id: number; cookie: string }[] = [];

beforeEach(async () => {
  await svuota();
  segreti.SESSION_SECRET = 'segreto-di-prova-per-i-link';
  direttivo = await creaDirettivo();
  soci.length = 0;
  for (const n of [1, 2, 3]) soci.push(await creaSocio(direttivo, `socio${n}@esempio.it`));
});
afterEach(() => {
  delete segreti.SESSION_SECRET;
});

const socio = (k: number) => soci[k] as { id: number; cookie: string };
const iscrivi = (k: number, id: number, attesa = true) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio(k).cookie, body: { attesa } });
const annulla = (k: number, id: number) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio(k).cookie });
const statoEvento = (id: number, stato: string) =>
  chiama(`/api/admin/eventi/${id}/stato`, { method: 'POST', cookie: direttivo, body: { stato } });
const partiamo = (id: number) =>
  chiama(`/api/admin/eventi/${id}/partiamo`, { method: 'POST', cookie: direttivo, body: { quando: Date.now() } });
const riga = (k: number, id: number) =>
  env.DB.prepare(
    'SELECT id, in_attesa, assente, disdetto, conferma_entro FROM iscrizioni WHERE evento_id = ? AND utente_id = ?',
  )
    .bind(id, socio(k).id)
    .first<{
      id: number;
      in_attesa: number;
      assente: number;
      disdetto: string | null;
      conferma_entro: string | null;
    }>();

describe('iscrizioni ferme dopo la partenza', () => {
  it('il socio non annulla e nessuno si iscrive più; il messaggio non dice la presenza', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(0, id);
    expect((await partiamo(id)).status).toBe(200);
    for (const r of [await annulla(0, id), await iscrivi(0, id), await iscrivi(1, id)]) {
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ errore: PRESENZE_CHIUSE });
    }
    expect(PRESENZE_CHIUSE).not.toMatch(/assent/i);
    expect(await riga(0, id)).toMatchObject({ assente: 1 });
    expect(await riga(1, id)).toBeNull();
  });

  it("l'ospite non si toglie dal link della sua email e non si iscrive di nuovo", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: oggi(), aperto_non_soci: 1 });
    const o = await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'Lia Ospite', 'lia@esempio.it') RETURNING id",
    )
      .bind(id)
      .first<{ id: number }>();
    await partiamo(id);
    const link = await linkCancella(env, o?.id ?? 0, 'lia@esempio.it', oggi());
    const t = new URL(link ?? '').searchParams.get('t');
    const r = await chiama('/api/ospite/disdici', { method: 'POST', body: { t } });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: PRESENZE_CHIUSE });
    const ospite = await chiama(`/api/eventi/${id}/ospite`, {
      method: 'POST',
      body: { nome: 'Ugo Tardi', email: 'ugo@esempio.it', privacy: true },
    });
    expect(await ospite.json()).toEqual({ errore: PRESENZE_CHIUSE });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?').bind(id).first('n')).toBe(
      1,
    );
  });

  it('oggi chi è già segnato assente non si toglie; gli altri sì', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await env.DB.prepare('UPDATE iscrizioni SET assente = 1 WHERE id = ?')
      .bind((await riga(0, id))?.id ?? 0)
      .run();
    expect(await (await annulla(0, id)).json()).toEqual({ errore: PRESENZE_CHIUSE });
    expect((await annulla(1, id)).status).toBe(200);
    // segnato assente e poi disdetto dal direttivo: non torna presente iscrivendosi di nuovo
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = datetime('now') WHERE id = ?")
      .bind((await riga(0, id))?.id ?? 0)
      .run();
    expect(await (await iscrivi(0, id)).json()).toEqual({ errore: PRESENZE_CHIUSE });
    expect(await riga(0, id)).toMatchObject({ assente: 1 });
  });

  it("spostato a un altro giorno l'evento riapre", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(0, id);
    await partiamo(id);
    await env.DB.prepare('UPDATE eventi SET data = ? WHERE id = ?').bind(giorno(7), id).run();
    expect((await iscrivi(1, id)).status).toBe(200);
    expect((await annulla(0, id)).status).toBe(200);
  });
});

describe('coda e posti', () => {
  it('con un evento rimandato la coda sta ferma e nessuno perde il posto; poi riparte', async () => {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: giorno(10),
      posti: 1,
      lista_attesa: 'soci',
      conferma_subentro: 1,
    });
    for (const k of [0, 1, 2]) await iscrivi(k, id);
    await annulla(0, id);
    expect((await riga(1, id))?.conferma_entro).toBeTruthy();
    expect((await statoEvento(id, 'rimandata')).status).toBe(200);
    await env.DB.prepare(
      "UPDATE iscrizioni SET conferma_entro = datetime('now', '-1 hour') WHERE conferma_entro IS NOT NULL",
    ).run();
    expect(await scadiConferme(env.DB)).toBe(0);
    expect(await riga(1, id)).toMatchObject({ in_attesa: 0 });
    // un posto che si libera intanto non fa subentrare nessuno
    await env.DB.prepare('UPDATE eventi SET posti = 2 WHERE id = ?').bind(id).run();
    expect(await promuoviDaCoda(env.DB, id)).toBe(0);
    expect(await riga(2, id)).toMatchObject({ in_attesa: 1 });

    expect((await statoEvento(id, '')).status).toBe(200);
    const adesso = new Date().toISOString().slice(0, 19).replace('T', ' ');
    expect((await riga(1, id))?.conferma_entro ?? '').toSatisfy((x: string) => x > adesso);
    expect(await riga(2, id)).toMatchObject({ in_attesa: 0 });
    expect(await scadiConferme(env.DB)).toBe(0);
  });

  it('un posto libero con qualcuno in coda non va a chi arriva in quel momento', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: giorno(10), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    // posto liberato e iscrizione nuova prima che la coda si muova: si prova la stessa istruzione della rotta
    await env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ? AND utente_id = ?').bind(id, socio(0).id).run();
    const { PIENO_SQL } = await import('../../src/worker/lista-attesa');
    const pieno = () =>
      env.DB.prepare(`SELECT ${PIENO_SQL} AS p`).bind(id, null, null, null, null, 1).first<number>('p');
    expect(await pieno()).toBe(1);
    // chi in coda non può subentrare (disdetto, ospite senza conferma) non blocca gli altri
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = datetime('now') WHERE evento_id = ?").bind(id).run();
    expect(await pieno()).toBe(0);
    expect(await promuoviDaCoda(env.DB, id)).toBe(0);
    await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, in_attesa, da_verificare) VALUES (?, 'Eva', 'eva@esempio.it', 1, 1)",
    )
      .bind(id)
      .run();
    expect(await pieno()).toBe(0);
    expect((await iscrivi(2, id)).status).toBe(200);
    expect(await riga(2, id)).toMatchObject({ in_attesa: 0 });
  });

  it('il contatto del giorno arriva solo a chi ha il posto', async () => {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: giorno(5),
      posti: 1,
      lista_attesa: 'soci',
      contatto_giorno: 'Guida 333 000 0000',
    });
    await iscrivi(0, id);
    await iscrivi(1, id);
    const contatto = async (k: number) =>
      (await (await chiama('/api/mie', { cookie: socio(k).cookie })).json<{ contatto_giorno: string | null }[]>())[0]
        ?.contatto_giorno;
    expect(await contatto(0)).toBe('Guida 333 000 0000');
    expect(await contatto(1)).toBeNull();
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = datetime('now') WHERE utente_id = ?")
      .bind(socio(0).id)
      .run();
    expect(await contatto(0)).toBeNull();
  });
});

describe('soci disattivati', () => {
  const spegni = (k: number) => env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(socio(k).id).run();
  const comunica = (id: number) =>
    chiama(`/api/admin/eventi/${id}/comunicazioni`, {
      method: 'POST',
      cookie: direttivo,
      body: { oggetto: 'Informazioni', testo: 'Ritrovo alle 8.' },
    });
  const domani = giorno(1);
  const sera = oraRomaInUtc(oggi(), 18);

  it('non sono tra i destinatari e non hanno il promemoria', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: domani });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await spegni(0);
    expect(await (await comunica(id)).json()).toMatchObject({ destinatari: 1 });
    expect(await accodaPromemoria(env, sera)).toBe(1);
  });

  it("disattivati con l'email già in coda, l'email si salta", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: domani });
    await iscrivi(0, id);
    expect(await (await comunica(id)).json()).toMatchObject({ destinatari: 1 });
    expect(await accodaPromemoria(env, sera)).toBe(1);
    await env.DB.prepare("DELETE FROM avvisi_email WHERE tipo = 'iscrizione'").run();
    await spegni(0);
    // con l'invio configurato ma nessuna email da mandare il servizio non viene mai chiamato
    segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
    segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
    segreti.GMAIL_SA_KEY = 'non serve';
    try {
      expect(await inviaAvvisi(env, { pausaMs: 0 })).toEqual({ inviati: 0, saltati: 2, errori: 0 });
    } finally {
      delete segreti.GMAIL_UTENTE;
      delete segreti.GMAIL_SA_EMAIL;
      delete segreti.GMAIL_SA_KEY;
    }
  });
});

describe('collegamento in diretta ricontrollato', () => {
  async function collega(ev: number, cookie: string) {
    const r = await chiama(`/api/admin/eventi/${ev}/diretta`, {
      cookie,
      origin: BASE,
      headers: { upgrade: 'websocket' },
    });
    expect(r.status).toBe(101);
    const ws = r.webSocket as WebSocket;
    const c = { messaggi: [] as MessaggioDiretta[], chiuso: 0, ws };
    ws.accept();
    ws.addEventListener('message', (e) => {
      c.messaggi.push(JSON.parse(String(e.data)) as MessaggioDiretta);
    });
    ws.addEventListener('close', (e) => {
      c.chiuso = e.code;
    });
    return c;
  }
  const attendi = async (cond: () => boolean) => {
    for (let i = 0; i < 50 && !cond(); i++) await new Promise((ok) => setTimeout(ok, 10));
    expect(cond()).toBe(true);
  };
  /** Fa finta che sia passato il minuto tra un controllo e l'altro. */
  const passaUnMinuto = (ev: number) =>
    runInDurableObject(env.PRESENZE.get(env.PRESENZE.idFromName(`uscita-${ev}`)), (o) => {
      (o as unknown as { controllati: number }).controllati = 0;
    });
  const secondo = 'secondo@esempio.it';

  it.each([
    ['perde il ruolo', "UPDATE utenti SET ruolo = 'socio' WHERE email = ?"],
    ['viene disattivato', 'UPDATE utenti SET attivo = 0 WHERE email = ?'],
    ['esce', 'DELETE FROM sessioni WHERE utente_id = (SELECT id FROM utenti WHERE email = ?)'],
  ])('chi %s viene chiuso senza ricevere lo stato', async (_, sql) => {
    const s = await creaSocio(direttivo, secondo);
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(s.id).run();
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(0, ev);
    const a = (await riga(0, ev))?.id ?? 0;
    const uno = await collega(ev, direttivo);
    const due = await collega(ev, s.cookie);
    await attendi(() => (uno.messaggi.at(-1)?.collegati.length ?? 0) === 2);
    await attendi(() => due.messaggi.length > 0);
    const prima = due.messaggi.length;
    await env.DB.prepare(sql).bind(secondo).run();
    await passaUnMinuto(ev);
    const r = await chiama(`/api/admin/eventi/${ev}/arrivi`, {
      method: 'POST',
      cookie: direttivo,
      body: { iscrizione: a, arrivato: true },
    });
    expect(r.status).toBe(200);
    await attendi(() => due.chiuso === 4003);
    expect(due.messaggi).toHaveLength(prima);
    await attendi(() => !!uno.messaggi.at(-1)?.stato.arrivi[a]);
    expect(uno.messaggi.at(-1)?.collegati).toHaveLength(1);
    uno.ws.close();
  });
});
