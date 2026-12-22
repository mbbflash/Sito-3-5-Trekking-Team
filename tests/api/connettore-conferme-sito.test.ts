import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { accendi, codiceLink, collega, decidi, strumento } from './connettore-aiuti';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Accessi, soldi, email e contatti si confermano nel sito (change connettore-conferme-nel-sito): l'assistente prepara, la
// persona decide con la sua sessione. Solo dati inventati.

let direttivo = '';
let token = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
  token = (await collega(direttivo, 'modifiche')).token;
});

/** Chiama lo strumento e pretende un link di conferma, senza codice da ripassare. */
async function prepara(nome: string, args: Record<string, unknown>) {
  const r = await strumento(token, nome, args);
  expect(r.errore, r.testo).toBe(false);
  expect(r.testo).not.toMatch(/codice "/);
  const codice = codiceLink(r.testo);
  expect(codice, r.testo).toHaveLength(22);
  return { testo: r.testo, codice };
}

const pagina = async (codice: string) =>
  (await chiama(`/api/conferme-connettore/${codice}`, { cookie: direttivo })).json<{
    riepilogo: string;
    definitiva: boolean;
  }>();
const conferma = (codice: string) => decidi(codice, 'conferma', direttivo);
const emailDi = async (id: number) =>
  (await env.DB.prepare('SELECT email FROM email_utenti WHERE utente_id = ?').bind(id).all<{ email: string }>())
    .results;
const daiDirettivo = (id: number) =>
  env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(id).run();

async function evento(campi: Record<string, unknown> = {}, iscritti: { in_attesa: number }[] = [{ in_attesa: 0 }]) {
  const id = await nuovoEvento({ titolo: 'Anello di prova', data: traGiorni(5), ora: '08:00', bozza: 0, ...campi });
  for (const [n, i] of iscritti.entries()) {
    const s = await creaSocio(direttivo, `iscritto-${n}@esempio.it`, { cambia: false });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, in_attesa) VALUES (?, ?, ?)')
      .bind(id, s.id, i.in_attesa)
      .run();
  }
  return id;
}
const campo = (id: number, nome: 'ora' | 'stato' | 'posti') =>
  env.DB.prepare(`SELECT ${nome} FROM eventi WHERE id = ?`).bind(id).first(nome);

describe('Accessi', () => {
  it("l'email di un socio si aggiunge solo dopo la conferma e in chat non escono le sue email", async () => {
    const s = await creaSocio(direttivo, 'mario@esempio.it', { cambia: false });
    const args = { id: s.id, azione: 'aggiungi', email: 'mario.nuova@esempio.it' };
    const p = await prepara('email_socio', args);
    expect(p.testo).not.toContain('mario@esempio.it');
    // un codice inventato o ripetuto non cambia nulla: serve sempre il link
    expect(codiceLink((await strumento(token, 'email_socio', { ...args, codice: 'ABC234' })).testo)).toHaveLength(22);
    expect(await emailDi(s.id)).toEqual([]);
    const v = await pagina(p.codice);
    expect(v.riepilogo).toContain('Email di oggi: mario@esempio.it.');
    expect(v.definitiva).toBe(false);
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await emailDi(s.id)).toEqual([{ email: 'mario.nuova@esempio.it' }]);
  });

  it('le email di chi è nel direttivo si cambiano solo dal pannello', async () => {
    const s = await creaSocio(direttivo, 'vice@esempio.it', { cambia: false });
    const args = { id: s.id, azione: 'aggiungi', email: 'altra@esempio.it' };
    const p = await prepara('email_socio', args);
    await daiDirettivo(s.id);
    // ruolo dato dopo il riepilogo: alla conferma non parte
    const r = await conferma(p.codice);
    expect(r.status).toBe(409);
    expect((await r.json<{ errore: string }>()).errore).toContain('solo dal pannello');
    for (const azione of ['aggiungi', 'principale']) {
      const no = await strumento(token, 'email_socio', { ...args, azione });
      expect(no.errore).toBe(true);
      expect(no.testo).toContain('solo dal pannello');
      expect(codiceLink(no.testo)).toBe('');
    }
    expect(await emailDi(s.id)).toEqual([]);
  });

  it('un nuovo socio nasce solo dopo la conferma', async () => {
    const p = await prepara('nuovo_socio', { nome: 'Lia', cognome: 'Nuova', email: 'lia@esempio.it' });
    const n = () => env.DB.prepare("SELECT COUNT(*) AS n FROM utenti WHERE email = 'lia@esempio.it'").first('n');
    expect(await n()).toBe(0);
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await n()).toBe(1);
  });

  it('unione: ruoli e stato in chat, email solo nella pagina, mai con una riga del direttivo', async () => {
    const a = await creaSocio(direttivo, 'uno@esempio.it', { cambia: false });
    const b = await creaSocio(direttivo, 'due@esempio.it', { cambia: false });
    await chiama(`/api/admin/soci/${b.id}`, { method: 'POST', cookie: direttivo, body: { attivo: 0 } });
    const p = await prepara('unisci_soci', { id: a.id, altro: b.id });
    expect(p.testo).toContain('Socio, attivo');
    expect(p.testo).toContain('Socio, disattivato dal direttivo');
    expect(p.testo).toContain('la riga unita sarà attiva');
    expect(p.testo).not.toContain('@esempio.it');
    const v = await pagina(p.codice);
    expect(v.riepilogo).toContain('uno@esempio.it');
    expect(v.riepilogo).toContain('due@esempio.it');
    expect(v.definitiva).toBe(true);
    await daiDirettivo(b.id);
    expect((await conferma(p.codice)).status).toBe(409);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM utenti WHERE id = ?').bind(b.id).first('n')).toBe(1);
    for (const args of [
      { id: a.id, altro: b.id },
      { id: b.id, altro: a.id },
    ])
      expect((await strumento(token, 'unisci_soci', args)).testo).toContain('solo dal pannello');
  });

  it('due soci senza ruolo Direttivo si uniscono dopo la conferma', async () => {
    const a = await creaSocio(direttivo, 'uno@esempio.it', { cambia: false });
    const b = await creaSocio(direttivo, 'due@esempio.it', { cambia: false });
    const p = await prepara('unisci_soci', { id: a.id, altro: b.id });
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await emailDi(a.id)).toEqual([{ email: 'due@esempio.it' }]);
  });
});

describe('Soldi', () => {
  it('il conto PayPal cambia solo dopo la conferma', async () => {
    const p = await prepara('paypal', { nome: 'trequinti' });
    const ora = async () =>
      (await (await chiama('/api/admin/impostazioni/paypal', { cookie: direttivo })).json<{ nome: string | null }>())
        .nome;
    expect(await ora()).toBeFalsy();
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await ora()).toBe('trequinti');
  });
});

describe('Email agli iscritti', () => {
  it('cambiare ora con un iscritto chiede la conferma nel sito', async () => {
    const id = await evento();
    const p = await prepara('modifica_evento', { id, ora: '09:00' });
    expect(p.testo).toContain("Riceveranno un'email 1 persona");
    expect(await campo(id, 'ora')).toBe('08:00');
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await campo(id, 'ora')).toBe('09:00');
  });

  it('cambiare la descrizione, o un evento in bozza, resta con il codice in chat', async () => {
    const id = await evento();
    expect((await strumento(token, 'modifica_evento', { id, descrizione: 'Bello' })).testo).toMatch(/codice "/);
    await env.DB.prepare('UPDATE eventi SET bozza = 1 WHERE id = ?').bind(id).run();
    expect((await strumento(token, 'modifica_evento', { id, ora: '09:00' })).testo).toMatch(/codice "/);
  });

  it("il codice di un'anteprima non basta se nel frattempo l'evento è pubblico con un iscritto", async () => {
    const id = await evento({ bozza: 1 });
    const args = { id, ora: '09:00' };
    const codice = /codice "([A-Z0-9]{6})"/.exec((await strumento(token, 'modifica_evento', args)).testo)?.[1];
    expect(codice).toBeTruthy();
    await env.DB.prepare('UPDATE eventi SET bozza = 0 WHERE id = ?').bind(id).run();
    const r = await strumento(token, 'modifica_evento', { ...args, codice });
    expect(codiceLink(r.testo)).toHaveLength(22);
    expect(await campo(id, 'ora')).toBe('08:00');
  });

  it("più posti con qualcuno in lista d'attesa: la persona conferma nel sito", async () => {
    const id = await evento({ posti: 1, lista_attesa: 1 }, [{ in_attesa: 0 }, { in_attesa: 1 }]);
    const p = await prepara('modifica_evento', { id, posti: 5 });
    expect(p.testo).toContain('prende i posti liberi');
    expect(await campo(id, 'posti')).toBe(1);
    expect((await strumento(token, 'modifica_evento', { id, km: 9 })).testo).toMatch(/codice "/);
  });

  it('rimandare un evento: link con iscritti, codice senza', async () => {
    const con = await evento();
    const p = await prepara('stato_evento', { id: con, stato: 'rimandata' });
    expect((await conferma(p.codice)).status).toBe(200);
    expect(await campo(con, 'stato')).toBe('rimandata');
    const senza = await evento({}, []);
    expect((await strumento(token, 'stato_evento', { id: senza, stato: 'rimandata' })).testo).toMatch(/codice "/);
  });
});

describe('Contatti', () => {
  const chiedi = (id: number, t = token) => strumento(t, 'contatti', { socio_id: id });

  it('la conferma vale una volta, per la stessa app e solo finché è fresca', async () => {
    const s = await creaSocio(direttivo, 'rubrica@esempio.it', { cambia: false });
    const altra = (await collega(direttivo, 'lettura')).token;
    const { codice } = await prepara('contatti', { socio_id: s.id });
    expect((await conferma(codice)).status).toBe(200);
    // un'altra app della stessa persona non prende i dati approvati per la prima
    expect((await chiedi(s.id, altra)).testo).not.toContain('rubrica@esempio.it');
    expect((await strumento(token, 'esito_conferma', {})).errore).toBe(false);
    expect((await chiedi(s.id)).testo).toContain('rubrica@esempio.it');
    expect((await chiedi(s.id)).testo).not.toContain('rubrica@esempio.it');

    const due = await prepara('contatti', { socio_id: s.id });
    expect((await conferma(due.codice)).status).toBe(200);
    await env.DB.prepare('UPDATE conferme_connettore SET scade = ?')
      .bind(Date.now() - 1)
      .run();
    expect((await chiedi(s.id)).testo).not.toContain('rubrica@esempio.it');
  });

  it('se la persona annulla i contatti non escono', async () => {
    const s = await creaSocio(direttivo, 'rubrica@esempio.it', { cambia: false });
    const { codice } = await prepara('contatti', { socio_id: s.id });
    expect((await decidi(codice, 'annulla', direttivo)).status).toBe(200);
    expect((await chiedi(s.id)).testo).not.toContain('rubrica@esempio.it');
  });

  it('degli iscritti escono nome, email e telefono, non il contatto di emergenza', async () => {
    const id = await evento();
    await env.DB.prepare(
      "UPDATE utenti SET emergenza_nome = 'Parente Prova', emergenza_telefono = '333 9999999', zona_partenza = 'Zona Prova'",
    ).run();
    const { codice } = await prepara('contatti', { evento_id: id });
    expect((await conferma(codice)).status).toBe(200);
    const r = await strumento(token, 'contatti', { evento_id: id });
    expect(r.testo).toContain('iscritto-0@esempio.it');
    for (const no of ['Parente Prova', '333 9999999', 'Zona Prova']) expect(r.testo).not.toContain(no);
  });

  it('senza dire di chi, o per un socio che non c’è, niente link', async () => {
    for (const args of [{}, { socio_id: 99999 }]) {
      const r = await strumento(token, 'contatti', args);
      expect(r.errore).toBe(true);
      expect(codiceLink(r.testo)).toBe('');
    }
  });
});

describe('Riepiloghi', () => {
  it('se i dati cambiano dopo il riepilogo la conferma non fa nulla', async () => {
    const id = await evento({}, []);
    const p = await prepara('elimina_evento', { id });
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite')").bind(id).run();
    const r = await conferma(p.codice);
    expect(r.status).toBe(409);
    expect((await r.json<{ errore: string }>()).errore).toContain('i dati sono cambiati');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi WHERE id = ?').bind(id).first('n')).toBe(1);
    // il link è chiuso: si riparte da una richiesta nuova
    expect((await conferma(p.codice)).status).toBe(410);
  });

  it("l'anteprima di un'adesione non contiene l'email di chi la chiede", async () => {
    const id = await env.DB.prepare(
      "INSERT INTO richieste (nome, cognome, email, privacy, stato) VALUES ('Sara', 'Prova', 'sara@esempio.it', 1, 'nuova') RETURNING id",
    ).first<number>('id');
    const r = await strumento(token, 'approva_adesione', { id });
    expect(r.testo).toContain('Sara Prova');
    expect(r.testo).not.toContain('sara@esempio.it');
  });
});
