import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { codiceFiscaleValido, controllaRichiesta, eta } from '../../src/worker/iscrizione';
import {
  copiaRichiesta,
  dataOraFoglio,
  INTESTAZIONE_ATTESA,
  rigaFoglio,
  scriviNelFoglio,
} from '../../src/worker/foglio';
import { BASE, chiama } from './helpers';
import { hashToken } from '../../src/worker/lib/sessione';

// Scenari dalle spec adesione-soci e foglio-iscrizioni (change modulo-iscrizione-integrato).
// Solo dati inventati: il codice fiscale è l'esempio pubblico "Mario Rossi".

const anniFa = (n: number) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - n);
  return d.toISOString().slice(0, 10);
};

const valida = () => ({
  email: 'mario.rossi@example.com',
  tessera: 'partecipante',
  maggiorenne: true,
  nome: 'Mario',
  cognome: 'Rossi',
  luogo_nascita: 'Lucca',
  data_nascita: '1985-12-10',
  indirizzo: 'Via Roma 1',
  cap: '55100',
  comune: 'Lucca',
  provincia: 'lu',
  codice_fiscale: 'rssmra85t10a562s',
  telefono: '333 123 4567',
  accetta_condizioni: true,
  foto_riprese: 'si',
  pubblicazione: 'no',
  bonifico_confermato: true,
});

const conta = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first<{ n: number }>())?.n;

beforeEach(async () => {
  await env.DB.exec('DELETE FROM richieste; DELETE FROM sessioni; DELETE FROM utenti; DELETE FROM tentativi_login;');
});

describe('controlli sui dati', () => {
  it('riconosce un codice fiscale valido e uno con il carattere di controllo sbagliato', () => {
    expect(codiceFiscaleValido('RSSMRA85T10A562S')).toBe(true);
    expect(codiceFiscaleValido('RSSMRA85T10A562X')).toBe(false);
    expect(codiceFiscaleValido('RSSMRA85T10A562')).toBe(false);
  });

  it("calcola l'età compiuta", () => {
    expect(eta('2008-12-10', '2026-12-09')).toBe(17);
    expect(eta('2008-12-09', '2026-12-09')).toBe(18);
  });

  it('indica il campo da correggere', () => {
    expect(controllaRichiesta({ ...valida(), cap: '5510' }).campo).toBe('cap');
    expect(controllaRichiesta({ ...valida(), provincia: 'Lucca' }).campo).toBe('provincia');
    expect(controllaRichiesta({ ...valida(), foto_riprese: undefined }).campo).toBe('foto_riprese');
  });
});

describe('POST /api/richiesta', () => {
  it('salva la richiesta, restituisce i dati di pagamento e la segna da copiare se il foglio non è configurato', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: valida() });
    expect(r.status).toBe(200);
    const d = await r.json<{ ok: boolean; causale: string; iban: string }>();
    expect(d.causale).toBe('Partecipante - Mario Rossi');
    expect(d.iban).toBe('IT28D0503470110000000001860');
    const riga = await env.DB.prepare('SELECT * FROM richieste').first<Record<string, unknown>>();
    expect(riga).toMatchObject({
      stato: 'nuova',
      codice_fiscale: 'RSSMRA85T10A562S',
      provincia: 'LU',
      telefono: '3331234567',
      foto_riprese: 1,
      pubblicazione: 0,
      foglio_stato: 'errore',
      foglio_errore: 'foglio non configurato',
    });
  });

  it('Privacy non accettata: errore e nulla salvato', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: { ...valida(), accetta_condizioni: false } });
    expect(r.status).toBe(400);
    expect(await conta()).toBe(0);
  });

  it('Bot che compila il campo trappola: ok ma nulla salvato', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: { ...valida(), sito: 'spam' } });
    expect(r.status).toBe(200);
    expect(await conta()).toBe(0);
  });

  it('Codice fiscale non valido: errore sul campo', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: { ...valida(), codice_fiscale: 'ABC' } });
    expect(r.status).toBe(400);
    expect((await r.json<{ campo: string }>()).campo).toBe('codice_fiscale');
  });

  it("Minorenne: richiesta rifiutata con l'invito a scrivere all'associazione", async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: { ...valida(), data_nascita: anniFa(16) } });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('trequintitrekking@gmail.com');
    expect(await conta()).toBe(0);
  });

  it('ignora una seconda richiesta con la stessa email ancora nuova', async () => {
    await chiama('/api/richiesta', { method: 'POST', body: valida() });
    const r = await chiama('/api/richiesta', { method: 'POST', body: valida() });
    expect(r.status).toBe(200);
    expect(await conta()).toBe(1);
  });

  it('salva la ricevuta caricata con il modulo in uno spazio non pubblico', async () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(valida())) fd.set(k, String(v));
    fd.set('ricevuta', new File(['%PDF-1.4 prova'], 'ricevuta.pdf', { type: 'application/pdf' }));
    const r = await exports.default.fetch(new Request(BASE + '/api/richiesta', { method: 'POST', body: fd }));
    expect(r.status).toBe(200);
    const riga = await env.DB.prepare('SELECT ricevuta FROM richieste').first<{ ricevuta: string }>();
    expect(riga?.ricevuta).toMatch(/^ricevute\/.+\.pdf$/);
    const chiave = riga?.ricevuta ?? '';
    expect(await env.FOTO.get(chiave)).not.toBeNull();
    expect((await chiama('/' + chiave)).status).not.toBe(200);
  });

  // change limiti-moduli-pubblici: l'email da sola non basta per toccare la domanda di un'altra persona
  it('altra domanda con la stessa email: riga nuova, la prima non cambia e la risposta è la stessa', async () => {
    const invia = async (dati: Record<string, unknown>, contenuto?: string) => {
      const fd = new FormData();
      for (const [k, v] of Object.entries({ ...valida(), ...dati })) fd.set(k, String(v));
      if (contenuto) fd.set('ricevuta', new File([contenuto], 'ricevuta.pdf', { type: 'application/pdf' }));
      return (await exports.default.fetch(new Request(BASE + '/api/richiesta', { method: 'POST', body: fd }))).json<
        Record<string, unknown>
      >();
    };
    const prima = await invia({});
    const riga = () => env.DB.prepare('SELECT * FROM richieste ORDER BY id LIMIT 1').first();
    const com = await riga();
    const senza = await invia({ telefono: '3339999999' });
    expect(senza).toEqual(prima);
    expect(await invia({ telefono: '3339999999' }, '%PDF-1.4 altra')).toEqual({ ...prima, ricevuta_caricata: true });
    expect(await conta()).toBe(3);
    expect(await riga()).toEqual(com);
  });

  it('nome con un indirizzo web o cifre: errore sul campo', async () => {
    for (const nome of ['Vai su esempio.it/x', 'Mario 2'])
      expect(controllaRichiesta({ ...valida(), nome }).campo).toBe('nome');
    expect(controllaRichiesta({ ...valida(), nome: "Nicolò D'Àngelo", cognome: 'De Rossi-Blu' }).dati).toBeTruthy();
  });

  it('rifiuta richieste da un altro sito', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: valida(), origin: 'https://altro.example' });
    expect(r.status).toBe(403);
  });
});

describe('rotte del direttivo', () => {
  async function accedi(ruolo: string): Promise<string> {
    await env.DB.prepare(
      "INSERT INTO utenti (email, nome, cognome, hash, salt, ruolo, cambio_password) VALUES (?, 'A', 'B', 'x', 'x', ?, 0)",
    )
      .bind(ruolo + '@example.com', ruolo)
      .run();
    const u = await env.DB.prepare('SELECT id FROM utenti WHERE email = ?')
      .bind(ruolo + '@example.com')
      .first<{ id: number }>();
    await env.DB.prepare('INSERT INTO sessioni (token, utente_id, scadenza) VALUES (?, ?, ?)')
      .bind(await hashToken('tok-' + ruolo), u?.id, Date.now() + 864e5)
      .run();
    return '__Host-tq_sessione=tok-' + ruolo;
  }

  it('Accesso alla ricevuta da un socio: 403', async () => {
    await chiama('/api/richiesta', { method: 'POST', body: valida() });
    const cookie = await accedi('socio');
    expect((await chiama('/api/admin/richieste/1/ricevuta', { cookie })).status).toBe(403);
    expect((await chiama('/api/admin/richieste/1/foglio', { method: 'POST', cookie })).status).toBe(403);
  });

  it('il direttivo può ritentare la copia (senza configurazione resta da copiare)', async () => {
    await chiama('/api/richiesta', { method: 'POST', body: valida() });
    const id = (await env.DB.prepare('SELECT id FROM richieste').first<{ id: number }>())?.id ?? 0;
    const cookie = await accedi('direttivo');
    const r = await chiama(`/api/admin/richieste/${id}/foglio`, { method: 'POST', cookie });
    expect(await r.json()).toEqual({ ok: false, errore: 'foglio non configurato' });
  });
});

describe('foglio Google delle iscrizioni', () => {
  it("scrive l'ora italiana nel formato del modulo Google", () => {
    expect(dataOraFoglio('2026-12-09 08:05:03')).toBe('09/12/2026 9.05.03');
    expect(dataOraFoglio('2026-07-01 12:00:00')).toBe('01/07/2026 14.00.00');
  });

  it('prepara 18 valori per le colonne F–W con gli stessi testi del modulo', () => {
    const riga = rigaFoglio({
      creato: '2026-12-09 08:05:03',
      email: 'a@example.com',
      tessera: 'sostenitore',
      nome: 'Mario',
      cognome: 'Rossi',
      luogo_nascita: 'Lucca',
      data_nascita: '1985-12-10',
      indirizzo: 'Via Roma 1',
      cap: '00100',
      comune: 'Roma',
      provincia: 'RM',
      codice_fiscale: 'RSSMRA85T10A562S',
      telefono: '=1+1',
      foto_riprese: 0,
      pubblicazione: 1,
    });
    expect(riga).toHaveLength(INTESTAZIONE_ATTESA.length);
    expect(riga[2]).toBe('Tessera Sostenitore (per sostenerci)');
    expect(riga[6]).toBe('10/12/1985');
    expect(riga[8]).toBe("'00100");
    expect(riga[12]).toBe("'=1+1");
    expect(riga[14]).toBe('Non autorizzo');
    expect(riga[15]).toBe('Autorizzo');
  });

  async function chiaveDiProva(): Promise<string> {
    const k = (await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair;
    const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
    let s = '';
    for (const x of der) s += String.fromCharCode(x);
    return `-----BEGIN PRIVATE KEY-----\n${btoa(s)}\n-----END PRIVATE KEY-----\n`;
  }

  function googleFinto(intestazione: string[], gia: string[][] = []) {
    const scritte: unknown[] = [];
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      if (url.includes('?fields=sheets'))
        return Response.json({ sheets: [{ properties: { sheetId: 789, title: 'Risposte' } }] });
      if (url.includes('F1%3AW1')) return Response.json({ values: [intestazione] });
      if (url.includes('F%3AG')) return Response.json({ values: gia });
      if (url.includes(':append')) {
        scritte.push(JSON.parse(String(init?.body)));
        return Response.json({});
      }
      return new Response('?', { status: 404 });
    });
    return { f: f as unknown as typeof fetch, scritte };
  }

  const intestazioneVera = [
    'Informazioni cronologiche',
    'Indirizzo email',
    'Quale tipo di tessera vuoi richiedere?',
    'Nome',
    'Cognome',
    'Città di Nascita',
    'Data di Nascita',
    'Indirizzo di residenza (via, n°civico)',
    'CAP',
    'Comune di residenza ',
    'Provincia di residenza (Sigla)',
    'Codice Fiscale',
    'Numero di Telefono',
    'DICHIARA ● di aver preso visione…',
    'La fotografia e/o la ripresa…',
    'Il trattamento e la pubblicazione…',
    'FONDAMENTALE: Contestualmente…',
    'Sei Maggiorenne? (In caso tu fossi ancora Minorenne…',
  ];

  const richiesta = {
    creato: '2026-12-09 08:05:03',
    email: 'a@example.com',
    tessera: 'partecipante',
    nome: 'Mario',
    cognome: 'Rossi',
    luogo_nascita: 'Lucca',
    data_nascita: '1985-12-10',
    indirizzo: 'Via Roma 1',
    cap: '55100',
    comune: 'Lucca',
    provincia: 'LU',
    codice_fiscale: 'RSSMRA85T10A562S',
    telefono: '3331234567',
    foto_riprese: 1,
    pubblicazione: 1,
  };

  it('Copia riuscita: aggiunge una riga solo nelle colonne delle risposte', async () => {
    const cfg = {
      email: 'sa@example.iam.gserviceaccount.com',
      chiave: await chiaveDiProva(),
      foglioId: 'ID',
      gid: '789',
    };
    const g = googleFinto(intestazioneVera);
    await scriviNelFoglio(cfg, richiesta, g.f);
    expect(g.scritte).toHaveLength(1);
    const chiamate = (g.f as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0]));
    expect(
      chiamate.some((u) => u.includes("'Risposte'!F%3AW:append") || u.includes('%27Risposte%27!F%3AW:append')),
    ).toBe(true);
  });

  it('Intestazione cambiata: non scrive nulla', async () => {
    const cfg = {
      email: 'sa@example.iam.gserviceaccount.com',
      chiave: await chiaveDiProva(),
      foglioId: 'ID',
      gid: '789',
    };
    const spostata = [
      ...intestazioneVera.slice(0, 3),
      intestazioneVera[4] ?? '',
      intestazioneVera[3] ?? '',
      ...intestazioneVera.slice(5),
    ];
    const g = googleFinto(spostata);
    await expect(scriviNelFoglio(cfg, richiesta, g.f)).rejects.toThrow('intestazione del foglio cambiata');
    expect(g.scritte).toHaveLength(0);
  });

  // change scritture-fogli-sicure
  describe('copia senza doppioni', () => {
    const segreti = env as unknown as Record<string, string | undefined>;
    beforeEach(async () => {
      segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
      segreti.GOOGLE_SA_KEY = await chiaveDiProva();
      segreti.FOGLIO_ISCRIZIONI_ID = 'ID';
      segreti.FOGLIO_ISCRIZIONI_GID = '789';
    });
    afterEach(() => {
      delete segreti.GOOGLE_SA_EMAIL;
      delete segreti.GOOGLE_SA_KEY;
      delete segreti.FOGLIO_ISCRIZIONI_ID;
      delete segreti.FOGLIO_ISCRIZIONI_GID;
    });
    const nuova = async (stato: string) => {
      const r = await env.DB.prepare(
        `INSERT INTO richieste (nome, cognome, email, privacy, creato, foglio_stato, maggiorenne, accetta_condizioni)
         VALUES ('Mario', 'Rossi', 'a@example.com', 1, '2026-12-09 08:05:03', ?, 1, 1) RETURNING id`,
      )
        .bind(stato)
        .first<{ id: number }>();
      return r?.id ?? 0;
    };

    it('una copia già in corso non parte una seconda volta', async () => {
      const id = await nuova(`in_corso:${Date.now() + 60_000}`);
      const g = googleFinto(intestazioneVera);
      expect(await copiaRichiesta(env, id, g.f)).toEqual({ ok: false, errore: 'copia nel foglio già in corso' });
      expect(g.scritte).toHaveLength(0);
    });

    it('una copia rimasta a metà da più di due minuti si può ritentare', async () => {
      const id = await nuova(`in_corso:${Date.now() - 1000}`);
      const g = googleFinto(intestazioneVera);
      expect(await copiaRichiesta(env, id, g.f)).toEqual({ ok: true });
      expect(g.scritte).toHaveLength(1);
    });

    it('dopo un errore, se la riga è già nel foglio non la riscrive', async () => {
      const id = await nuova('errore');
      const g = googleFinto(intestazioneVera, [
        ['Informazioni cronologiche', 'Indirizzo email'],
        [dataOraFoglio('2026-12-09 08:05:03'), 'A@example.com'],
      ]);
      expect(await copiaRichiesta(env, id, g.f)).toEqual({ ok: true });
      expect(g.scritte).toHaveLength(0);
      expect(
        await env.DB.prepare('SELECT foglio_stato FROM richieste WHERE id = ?').bind(id).first('foglio_stato'),
      ).toBe('ok');
    });

    it('dopo un errore, se la riga non c è la scrive', async () => {
      const id = await nuova('errore');
      const g = googleFinto(intestazioneVera, [['Informazioni cronologiche', 'Indirizzo email']]);
      expect(await copiaRichiesta(env, id, g.f)).toEqual({ ok: true });
      expect(g.scritte).toHaveLength(1);
    });
  });

  it('Richiesta già copiata: nessuna nuova riga', async () => {
    await chiama('/api/richiesta', { method: 'POST', body: valida() });
    await env.DB.exec("UPDATE richieste SET foglio_stato = 'ok'");
    const id = (await env.DB.prepare('SELECT id FROM richieste').first<{ id: number }>())?.id ?? 0;
    const f = vi.fn();
    expect(await copiaRichiesta(env, id, f as unknown as typeof fetch)).toEqual({ ok: true });
    expect(f).not.toHaveBeenCalled();
  });
});
