import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_CHIAMATE, MAX_MODIFICHE_ORA } from '../../src/worker/mcp/esecuzione';
import {
  accendi,
  autorizza,
  codiceLink,
  collega,
  decidi,
  pkce,
  REDIRECT,
  registra,
  strumento,
} from './connettore-aiuti';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Limiti, contatti nei testi e annullamenti del connettore (change connettore-limiti-e-contatti). Solo dati inventati.

let direttivo = '';
let token = '';
let io = 0;
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
  token = (await collega(direttivo, 'modifiche')).token;
  io = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;
});

const giaFatte = (n: number) =>
  env.DB.prepare(
    `INSERT INTO registro_connettore (utente_id, client, strumento, livello, parametri, esito)
     SELECT ?, 'Claude', 'scheda_socio', 'scrittura', '{}', 'ok' FROM json_each(?)`,
  )
    .bind(io, JSON.stringify(Array(n).fill(0)))
    .run();
const riusciteDi = (nome: string) =>
  env.DB.prepare("SELECT COUNT(*) AS n FROM registro_connettore WHERE strumento = ? AND esito = 'ok'")
    .bind(nome)
    .first<number>('n');
const codiceDa = (t: string) => /codice "([A-Z0-9]{6})"/.exec(t)?.[1] ?? '';

async function uscita(campi: Record<string, unknown> = {}, nome = 'iscritto') {
  const id = await nuovoEvento({ titolo: 'Anello di prova', data: traGiorni(5), ora: '08:00', bozza: 0, ...campi });
  const s = await creaSocio(direttivo, `${nome}@esempio.it`, { cambia: false });
  await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, s.id).run();
  return id;
}

describe('Tetti', () => {
  it('modifiche mandate insieme non superano il tetto dell’ora', async () => {
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    await giaFatte(MAX_MODIFICHE_ORA - 2);
    const r = await Promise.all(
      Array.from({ length: 6 }, (_, i) => strumento(token, 'scheda_socio', { id: s.id, nota: `nota ${i}` })),
    );
    expect(r.filter((x) => !x.errore)).toHaveLength(2);
    expect(await riusciteDi('scheda_socio')).toBe(MAX_MODIFICHE_ORA);
  });

  it('una modifica non riuscita non occupa un posto', async () => {
    await giaFatte(MAX_MODIFICHE_ORA - 1);
    expect((await strumento(token, 'stato_proposta', { id: 999, stato: 'chiusa' })).errore).toBe(true);
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    expect((await strumento(token, 'scheda_socio', { id: s.id, nota: 'x' })).errore).toBe(false);
  });

  it('i cambi di un evento con email contano tra gli invii a un gruppo, anche se confermati insieme', async () => {
    const [a, b] = [await uscita(), await uscita({ titolo: 'Altra' }, 'altro')];
    const uno = codiceLink((await strumento(token, 'modifica_evento', { id: a, ora: '09:00' })).testo);
    const due = codiceLink((await strumento(token, 'stato_evento', { id: b, stato: 'rimandata' })).testo);
    const stati = (await Promise.all([decidi(uno, 'conferma', direttivo), decidi(due, 'conferma', direttivo)])).map(
      (r) => r.status,
    );
    expect(stati.sort()).toEqual([200, 429]);
    const no = await strumento(token, 'annulla_evento', { id: a });
    expect(no.errore).toBe(true);
    expect(no.testo).toContain('gruppo di persone');
    // senza email non è un invio a un gruppo
    const senza = await strumento(token, 'modifica_evento', { id: a, km: 7 });
    expect(codiceDa(senza.testo)).toHaveLength(6);
  });

  it('annulla_modifica ed esito_conferma hanno gli stessi limiti', async () => {
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    await strumento(token, 'scheda_socio', { id: s.id, nota: 'x' });
    await giaFatte(MAX_MODIFICHE_ORA);
    const r = await strumento(token, 'annulla_modifica');
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('limite di modifiche');
    await env.DB.prepare('UPDATE tentativi_login SET conteggio = ? WHERE chiave = ?')
      .bind(MAX_CHIAMATE, `connettore:${io}`)
      .run();
    for (const nome of ['annulla_modifica', 'esito_conferma'])
      expect((await strumento(token, nome)).testo).toContain('Troppe richieste');
  });
});

describe('Contatti nei testi', () => {
  it('foglio soci, registro e riepiloghi', async () => {
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO modifiche_foglio (utente_id, campo, valore, precedente, stato) VALUES (?, 'telefono', '333 7654321', '333 1234567', 'in_attesa')",
      ).bind(s.id),
      env.DB.prepare(
        "INSERT INTO registro_direttivo (autore_id, azione, oggetto, dettaglio) VALUES (?, 'vecchia_app', 'x@esempio.it', 'di y@esempio.it')",
      ).bind(io),
    ]);
    const f = await strumento(token, 'foglio_soci', { vista: 'sincronizzazione' });
    expect(f.testo).toContain('"campo":"telefono"');
    expect(f.testo).not.toMatch(/7654321|1234567/);
    const reg = await strumento(token, 'registro_e_novita', { vista: 'registro' });
    expect(reg.testo).toContain('[email nascosta]');
    expect(reg.testo).not.toContain('y@esempio.it');
  });

  it('un testo con un contatto nascosto non si risalva', async () => {
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    const r = await strumento(token, 'scheda_socio', { id: s.id, nota: 'chiama [telefono nascosto]' });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('contatti nascosti');
  });

  it('il contatto del giorno di prima non esce nell’anteprima, quello nuovo sì', async () => {
    const id = await nuovoEvento({ titolo: 'Anello', data: traGiorni(5), contatto_giorno: 'Anna 333 1234567' });
    const r = await strumento(token, 'modifica_evento', { id, contatto_giorno: 'Luca 347 7654321' });
    expect(r.testo).toContain('Anna [telefono nascosto] → Luca 347 7654321');
  });
});

describe('Anteprima e annullamento con i dati di adesso', () => {
  it('se i dati cambiano dopo l’anteprima il codice non vale più', async () => {
    const id = await nuovoEvento({ titolo: 'Anello', data: traGiorni(5), km: 5 });
    const a = await strumento(token, 'modifica_evento', { id, km: 8 });
    await env.DB.prepare('UPDATE eventi SET km = 6 WHERE id = ?').bind(id).run();
    const r = await strumento(token, 'modifica_evento', { id, km: 8, codice: codiceDa(a.testo) });
    expect(r.errore).toBe(true);
    expect(await env.DB.prepare('SELECT km FROM eventi WHERE id = ?').bind(id).first('km')).toBe(6);
  });

  it('non annulla un badge già dato a qualcuno né un evento con la pagina scritta da altri', async () => {
    const s = await creaSocio(direttivo, 'socio@esempio.it', { cambia: false });
    const b = await strumento(token, 'badge_speciale', { nome: 'Prova', descrizione: '', icona: 'stella' });
    expect(b.errore, b.testo).toBe(false);
    const badge = await env.DB.prepare('SELECT id FROM badge_speciali').first<number>('id');
    await env.DB.prepare(
      "INSERT INTO riconoscimenti (utente_id, badge_id, motivo, creato_da) VALUES (?, ?, 'bravo', ?)",
    )
      .bind(s.id, badge, io)
      .run();
    expect((await strumento(token, 'annulla_modifica')).testo).toContain('Nel frattempo');
    const elimina = await strumento(token, 'elimina_badge_speciale', { id: badge });
    expect(elimina.testo).toContain('1 persona');

    expect((await strumento(token, 'crea_evento', { titolo: 'Nuovo', data: traGiorni(9) })).errore).toBe(false);
    const e = await env.DB.prepare("SELECT id FROM eventi WHERE titolo = 'Nuovo'").first<number>('id');
    const { versione } = await (
      await chiama(`/api/admin/eventi/${e}/bozza`, { cookie: direttivo })
    ).json<{ versione: string }>();
    const p = await chiama(`/api/admin/eventi/${e}/pagina/bozza`, {
      method: 'PUT',
      cookie: direttivo,
      body: { versione, blocchi: [{ tipo: 'testo', testo: 'Ciao' }] },
    });
    expect(p.status, await p.clone().text()).toBe(200);
    expect((await strumento(token, 'annulla_modifica')).testo).toContain('Nel frattempo');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi WHERE id = ?').bind(e).first('n')).toBe(1);
  });
});

describe('Collegamento e importazioni', () => {
  it('i collegamenti iniziati dalla stessa rete hanno un limite', async () => {
    const app = await (await registra()).json<{ client_id: string }>();
    const { challenge } = await pkce();
    await autorizza(app.client_id, challenge);
    await env.DB.prepare("UPDATE tentativi_login SET conteggio = 20 WHERE chiave LIKE 'autorizza:%'").run();
    expect((await chiama('/oauth/autorizza?client_id=x')).status).toBe(429);
  });

  it('una richiesta sbagliata mostra la pagina del sito e non rimanda all’indirizzo dell’app', async () => {
    const app = await (await registra()).json<{ client_id: string }>();
    const q = new URLSearchParams({ response_type: 'code', client_id: app.client_id, redirect_uri: REDIRECT });
    for (const altri of ['', '&scope=inventato', '&code_challenge_method=plain&code_challenge=x']) {
      const r = await chiama(`/oauth/autorizza?${q}${altri}`);
      expect(r.status).toBe(400);
      expect(r.headers.get('location')).toBeNull();
    }
  });

  it('dall’assistente si leggono solo i fogli già collegati, dal pannello qualsiasi', async () => {
    const link = 'https://docs.google.com/spreadsheets/d/FoglioDiUnAltroQualsiasi123/edit';
    const r = await strumento(token, 'anteprima_importazioni', { link });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('già collegati');
    const p = await chiama('/api/admin/storico-presenze/anteprima', {
      method: 'POST',
      cookie: direttivo,
      body: { link },
    });
    // non è il controllo del connettore a fermarlo: qui mancano solo i segreti di Google
    expect(p.status).toBe(502);
  });
});
