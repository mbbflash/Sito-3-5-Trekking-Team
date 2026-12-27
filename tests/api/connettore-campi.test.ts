import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { STRUMENTI } from '../../src/worker/mcp/catalogo';
import { chiama } from './helpers';
import { accendi, codiceLink, collega, decidi, strumento } from './connettore-aiuti';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenario "Campi ammessi nelle risposte" della spec connettore-mcp (change connettore-piu-stretto): ogni lettura del
// catalogo, in ogni sua vista, restituisce solo campi classificati in src/worker/mcp/filtro.ts. Lo controlla
// strumento() di connettore-aiuti, che fallisce se la risposta dice che dei campi sono stati omessi. Solo dati
// inventati.

let direttivo = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
});

describe('Campi ammessi nelle risposte', () => {
  it('ogni lettura, in ogni vista, ha solo campi classificati', async () => {
    const socio = await creaSocio(direttivo, 'socio-campi@esempio.it');
    const ev = await nuovoEvento({ titolo: 'Uscita dei campi', data: traGiorni(0), ritrovo: 'Piazza' });
    const passato = await nuovoEvento({ titolo: 'Uscita passata', data: traGiorni(-3) });
    for (const e of [ev, passato]) {
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, note) VALUES (?, ?, ?)')
        .bind(e, socio.id, 'porto i bastoncini')
        .run();
      await env.DB.prepare(
        "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite) VALUES (?, 'Ospite Campi', 'ospite-campi@esempio.it', '3330000001')",
      )
        .bind(e)
        .run();
    }
    expect((await chiama('/api/admin/pagine-sito', { cookie: direttivo })).status).toBe(200);
    // una ricevuta annullata, con l'interruttore acceso (change ricevute-direttivo)
    await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:ricevute', '1')").run();
    await env.DB.prepare(
      `INSERT INTO ricevute (tipo, anno, numero, emessa, versamento, importo_cent, mezzo, nome, cognome, codice_fiscale,
        presidente, annullata, motivo) VALUES ('donazione', 2026, 1, '2026-12-01', '2026-11-30', 5000, 'bonifico',
        'Donatrice', 'Campi', 'RSSMRA80A01H501U', 'Presidente di Prova', '2026-12-02 10:00:00', 'Prova')`,
    ).run();
    const { token } = await collega(direttivo);

    const prove: [string, Record<string, unknown>][] = [
      ['eventi_elenco', {}],
      ['eventi_elenco', { passate: true }],
      ...['iscritti', 'presenze', 'bozza', 'avvisi', 'avvisi_email', 'comunicazioni', 'versioni'].map(
        (vista): [string, Record<string, unknown>] => ['evento_dettaglio', { id: ev, vista }],
      ),
      ['evento_dettaglio', { id: passato, vista: 'presenze' }],
      ['presenze_del_giorno', { vista: 'oggi' }],
      ['presenze_del_giorno', { vista: 'da_segnare' }],
      ['soci_elenco', {}],
      ['socio_dettaglio', { id: socio.id, vista: 'curriculum' }],
      ['socio_dettaglio', { id: socio.id, vista: 'riconoscimenti' }],
      ...['adesioni', 'rinnovi', 'richieste_dati'].map((vista): [string, Record<string, unknown>] => [
        'adesioni_e_rinnovi',
        { vista },
      ]),
      ['inviti_primo_accesso', { vista: 'riepilogo' }],
      ['inviti_primo_accesso', { vista: 'tutti' }],
      ['foglio_soci', { vista: 'sincronizzazione' }],
      ['foglio_soci', { vista: 'doppioni_scartati' }],
      ['pagine_sito', { vista: 'elenco' }],
      ['pagine_sito', { vista: 'bozza', slug: 'chi-siamo' }],
      ['pagine_sito', { vista: 'versioni', slug: 'chi-siamo' }],
      ...['pagine', 'guida', 'zaino', 'paypal', 'stagioni', 'foto_non_usate', 'proposte', 'documenti', 'avvisi'].map(
        (vista): [string, Record<string, unknown>] => ['impostazioni', { vista }],
      ),
      ['impostazioni', { vista: 'funzioni' }],
      ...['sito', 'gradimento', 'gioco', 'wrapped_differenze', 'wrapped_avviso', 'assistente'].map(
        (vista): [string, Record<string, unknown>] => ['statistiche', { vista }],
      ),
      ...['cloudflare', 'github', 'copie_database', 'copia_fogli'].map((vista): [string, Record<string, unknown>] => [
        'consumi_e_copie',
        { vista },
      ]),
      ['registro_e_novita', { vista: 'registro' }],
      ['registro_e_novita', { vista: 'novita' }],
      ['anteprima_importazioni', { link: 'https://docs.google.com/spreadsheets/d/FoglioDiProva123/edit' }],
      ['ricevute_elenco', {}],
      ['ricevute_elenco', { anno: 2026 }],
    ];
    // tutte le letture attive del catalogo sono provate (contatti ha la sua prova qui sotto, versione una a parte)
    const provate = new Set(prove.map(([n]) => n));
    const letture = STRUMENTI.filter((s) => s.livello === 'lettura' && s.richiesta).map((s) => s.nome);
    expect(letture.filter((n) => !provate.has(n) && n !== 'contatti' && n !== 'versione')).toEqual([]);

    for (const [nome, args] of prove) await strumento(token, nome, args);

    // contatti: dopo la conferma nel sito escono i contatti, che sono classificati anche loro
    for (const args of [{ socio_id: socio.id }, { evento_id: ev }]) {
      const a = await strumento(token, 'contatti', args);
      expect((await decidi(codiceLink(a.testo), 'conferma', direttivo)).status).toBe(200);
      const c = await strumento(token, 'contatti', args);
      expect(c.errore).toBe(false);
      expect(c.testo).toContain('esempio.it');
    }
  });
});
