import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { STRUMENTI, type Annulla, type Lettore } from '../../src/worker/mcp/catalogo';
import { chiama } from './helpers';
import { accendi, collega, strumento } from './connettore-aiuti';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenario "Ogni modifica annullabile torna com'era" della spec connettore-mcp (change connettore-piu-stretto): per
// ogni scrittura con Annulla, lo stato letto come lo legge l'annulla prima della modifica, dopo la modifica (deve
// essere cambiato) e dopo annulla_modifica (deve essere di nuovo quello di prima). Solo dati inventati.

/** annullabili già provate in connettore-scritture.test.ts, con l'iscrizione, la proposta o il documento che servono */
const PROVATE_ALTROVE = [
  'crea_evento',
  'aggiorna_iscritto',
  'tutti_presenti',
  'scheda_socio',
  'documento',
  'stato_proposta',
  'obiettivi_del_gioco',
];

let direttivo = '';
let token = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
  token = (await collega(direttivo, 'modifiche')).token;
});

/** legge con il cookie del direttivo, come fa l'annulla con l'identità della persona collegata */
const lettore: Lettore = async <T>(percorso: string) => {
  const r = await chiama(percorso, { cookie: direttivo });
  expect(r.status, percorso).toBe(200);
  return r.json<T>();
};

/** fa, controlla che qualcosa sia cambiato, annulla, controlla che tutto sia com'era */
async function andataRitorno(nome: string, args: Record<string, unknown>) {
  const s = STRUMENTI.find((x) => x.nome === nome);
  const annulla = s?.annulla as Annulla<Record<string, unknown>> | undefined;
  if (!annulla || 'no' in annulla) throw new Error(`${nome} non è annullabile`);
  const prima = await annulla.leggi(args, lettore);
  const r = await strumento(token, nome, args);
  expect(r.errore, r.testo).toBe(false);
  expect(await annulla.leggi(args, lettore), `${nome} non ha cambiato nulla`).not.toEqual(prima);
  const a = await strumento(token, 'annulla_modifica');
  expect(a.errore, a.testo).toBe(false);
  expect(await annulla.leggi(args, lettore)).toEqual(prima);
}

describe("Ogni modifica annullabile torna com'era", () => {
  // change dati-soci-coerenti: un errore farebbe ripetere la modifica all'assistente
  it("se l'annulla non si salva la risposta dice comunque che la modifica è fatta", async () => {
    await env.DB.prepare(
      "CREATE TRIGGER guasto BEFORE INSERT ON modifiche_connettore BEGIN SELECT RAISE(ABORT, 'guasto'); END",
    ).run();
    try {
      const r = await strumento(token, 'nuova_pagina_sito', { titolo: 'Una prova', slug: 'una-prova' });
      expect(r.errore, r.testo).toBe(false);
      expect(r.testo).toContain('non si può annullare dal connettore');
    } finally {
      await env.DB.prepare('DROP TRIGGER guasto').run();
    }
  });

  // change errori-chiari: prima il secondo tentativo rispondeva "già annullata" con il dato ancora cambiato
  it('se la rotta non riesce, annulla_modifica si può ripetere', async () => {
    const pagina = { titolo: 'Una prova', slug: 'una-prova' };
    expect((await strumento(token, 'nuova_pagina_sito', pagina)).errore).toBe(false);
    await env.DB.prepare(
      "CREATE TRIGGER guasto BEFORE DELETE ON pagine BEGIN SELECT RAISE(ABORT, 'guasto'); END",
    ).run();
    try {
      const r = await strumento(token, 'annulla_modifica');
      expect(r.errore, r.testo).toBe(true);
      expect(r.testo).toContain('non riuscito');
    } finally {
      await env.DB.prepare('DROP TRIGGER guasto').run();
    }
    const r = await strumento(token, 'annulla_modifica');
    expect(r.errore, r.testo).toBe(false);
    expect(await env.DB.prepare("SELECT 1 FROM pagine WHERE slug = 'una-prova'").first()).toBeNull();
  });

  it('ogni scrittura con Annulla ha la sua prova di andata e ritorno', () => {
    const annullabili = STRUMENTI.filter((s) => s.livello === 'scrittura' && s.annulla && !('no' in s.annulla))
      .map((s) => s.nome)
      .sort();
    expect(annullabili).toEqual([...PROVATE_ALTROVE, ...Object.keys(PROVE)].sort());
  });

  const PROVE: Record<string, () => Promise<void>> = {
    modifica_bozza_evento: async () => {
      const id = await nuovoEvento({ titolo: 'Uscita con pagina', data: traGiorni(10) });
      await andataRitorno('modifica_bozza_evento', {
        id,
        blocchi: [{ tipo: 'testo', testo: 'Ritrovo al parcheggio, porta la frontale.' }],
      });
    },
    riconoscimento: async () => {
      const socio = await creaSocio(direttivo, 'premiato@esempio.it', { cambia: false });
      await andataRitorno('riconoscimento', { id: socio.id, punti: 20, motivo: 'Aiuto alla segreteria' });
    },
    adesione_su_aics: async () => {
      const id = await env.DB.prepare(
        `INSERT INTO richieste (nome, cognome, email, privacy, stato, tessera, codice_fiscale)
         VALUES ('Lucia', 'Prova', 'adesione-aics@esempio.it', 1, 'approvata', 'partecipante', 'PRVLCU90A41E715X')
         RETURNING id`,
      ).first<number>('id');
      await andataRitorno('adesione_su_aics', { id, azione: 'fatto' });
    },
    nuova_pagina_sito: async () => {
      await andataRitorno('nuova_pagina_sito', { titolo: 'Sentieri curati', slug: 'sentieri-curati' });
    },
    modifica_pagina_sito: async () => {
      const p = await chiama('/api/admin/pagine-sito', {
        method: 'POST',
        cookie: direttivo,
        body: { titolo: 'Rifugi amici', slug: 'rifugi-amici' },
      });
      expect(p.status).toBe(200);
      await andataRitorno('modifica_pagina_sito', { slug: 'rifugi-amici', titolo: 'Rifugi convenzionati' });
      await andataRitorno('modifica_pagina_sito', {
        slug: 'rifugi-amici',
        blocchi: [{ tipo: 'testo', testo: 'Sconto ai soci con la tessera.' }],
      });
    },
    guida_e_zaino: async () => {
      const { liste } = await lettore<{ liste: Record<string, string[]> }>('/api/admin/zaino');
      await andataRitorno('guida_e_zaino', {
        cosa: 'zaino',
        valore: { liste: { ...liste, estate: [...(liste.estate ?? []), 'Cappello da sole'] } },
      });
      const { impostazioni } = await lettore<{ impostazioni: { modo: string } }>('/api/admin/guida');
      await andataRitorno('guida_e_zaino', {
        cosa: 'guida',
        valore: { ...impostazioni, modo: impostazioni.modo === 'fissa' ? 'stagioni' : 'fissa' },
      });
    },
    impostazioni_varie: async () => {
      const { quizPulsante } = await lettore<{ quizPulsante: boolean }>('/api/impostazioni');
      await andataRitorno('impostazioni_varie', { cosa: 'quiz', acceso: !quizPulsante });
      const { calendario } = await lettore<{ calendario: { chiave: string; acceso: boolean }[] }>(
        '/api/admin/impostazioni/stagioni',
      );
      await andataRitorno('impostazioni_varie', {
        cosa: 'stagioni',
        calendario: calendario.map((r, i) => (i === 0 ? { ...r, acceso: !r.acceso } : r)),
      });
    },
    badge_speciale: async () => {
      await andataRitorno('badge_speciale', { nome: 'Spalaneve', descrizione: 'Ha battuto la traccia', icona: 'neve' });
      const r = await chiama('/api/admin/badge-speciali', {
        method: 'POST',
        cookie: direttivo,
        body: { nome: 'Cuoco', descrizione: 'Polenta per tutti', icona: 'stella' },
      });
      expect(r.status).toBe(200);
      const { badge } = await lettore<{ badge: { id: number; nome: string }[] }>('/api/admin/gioco');
      const id = badge.find((b) => b.nome === 'Cuoco')?.id;
      await andataRitorno('badge_speciale', {
        id,
        nome: 'Cuoco provetto',
        descrizione: 'Polenta per tutti',
        icona: 'stella',
      });
    },
  };

  for (const [nome, prova] of Object.entries(PROVE)) it(nome, prova);
});
