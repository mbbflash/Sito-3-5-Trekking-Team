import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, svuota, traGiorni } from './utenti';

// Change uscita-dalle-box: le box del percorso si salvano e la pagina si riallinea da sola.
let direttivo: string;

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});

const salva = (corpo: Record<string, unknown>) =>
  chiama('/api/admin/eventi', { method: 'POST', cookie: direttivo, body: corpo });

const PAGINA = [
  { tipo: 'testo', nome: 'Descrizione del percorso', testo: 'vecchio' },
  { tipo: 'testo', nome: 'Auto e punti di ritrovo', testo: 'vecchio' },
  { tipo: 'pulsante', nome: 'Pulsante traccia (facoltativo)', testo: 'Apri la traccia del percorso', url: '' },
  { tipo: 'testo', nome: 'Necessario', testo: 'scarponi' },
];

describe('Box del percorso', () => {
  it('modificando le box la pagina si aggiorna, il resto resta com’era', async () => {
    const base = { titolo: 'Pania', data: traGiorni(5), ora: '08:00', ritrovo: 'Stazione di Diecimo' };
    const r = await salva({ ...base, descrizione: 'Su per la cresta.', pagina: PAGINA });
    const { id } = await r.json<{ id: number }>();
    const percorso_dati = {
      partenza: 'Piglionico',
      ora_partenza: '09:00',
      rientro: '17:30',
      traccia: 'https://example.com/t',
    };
    expect((await salva({ ...base, id, descrizione: 'Su per la cresta.', percorso_dati })).status).toBe(200);
    const e = await env.DB.prepare('SELECT pagina, percorso_dati FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ pagina: string; percorso_dati: string }>();
    expect(JSON.parse(e?.percorso_dati ?? '{}')).toEqual(percorso_dati);
    const b = JSON.parse(e?.pagina ?? '[]') as { nome: string; testo?: string; url?: string }[];
    const di = (n: string) => b.find((x) => x.nome === n);
    expect(di('Descrizione del percorso')?.testo).toBe('Partenza e arrivo: Piglionico\n\nSu per la cresta.');
    expect(di('Auto e punti di ritrovo')?.testo).toContain('ore 08:00');
    expect(di('Auto e punti di ritrovo')?.testo).toContain("Partenza dell'escursione: Piglionico, ore 09:00");
    expect(di('Auto e punti di ritrovo')?.testo).toContain('Rientro previsto: ore 17:30');
    expect(di('Auto e punti di ritrovo')?.testo).not.toContain('…');
    expect(di('Pulsante traccia (facoltativo)')?.url).toBe('https://example.com/t');
    expect(di('Necessario')?.testo).toBe('scarponi');
  });

  it('un link della traccia non http viene scartato', async () => {
    const r = await salva({
      titolo: 'Prana',
      data: traGiorni(3),
      percorso_dati: { partenza: 'Prana', traccia: 'javascript:alert(1)', ora_partenza: '9', rientro: '' },
    });
    const { id } = await r.json<{ id: number }>();
    const e = await env.DB.prepare('SELECT percorso_dati FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ percorso_dati: string }>();
    expect(JSON.parse(e?.percorso_dati ?? '{}')).toEqual({
      partenza: 'Prana',
      ora_partenza: '',
      rientro: '',
      traccia: '',
    });
  });
});
