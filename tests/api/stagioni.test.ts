import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Decorazioni di stagione (change tema-stagionale, spec sito-pubblico e gestione-direttivo). Il giorno è quello vero:
// i test accendono una ricorrenza a scelta che copre tutto l'anno, così il risultato non dipende dalla data.

type Imp = { stagione: string | null };
const stagione = async () => (await (await chiama('/api/impostazioni')).json<Imp>()).stagione;
const TUTTO_L_ANNO = { ricorrenza: { acceso: true, dal: '01-01', al: '12-31', nome: 'Prova' } };

describe('Decorazioni di stagione', () => {
  beforeEach(svuota);

  it('senza scelte del direttivo c’è sempre una decorazione (le stagioni coprono l’anno)', async () => {
    expect(await stagione()).toEqual(expect.any(String));
  });

  it('il direttivo salva il calendario e /api/impostazioni lo segue', async () => {
    const direttivo = await creaDirettivo();
    const r = await chiama('/api/admin/impostazioni/stagioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { calendario: TUTTO_L_ANNO },
    });
    expect(r.status).toBe(200);
    const corpo = await r.json<{ attiva: string; calendario: { chiave: string; nome: string }[] }>();
    expect(corpo.attiva).toBe('ricorrenza');
    expect(corpo.calendario.find((x) => x.chiave === 'ricorrenza')?.nome).toBe('Prova');
    expect(await stagione()).toBe('festone');
    const letto = await chiama('/api/admin/impostazioni/stagioni', { cookie: direttivo });
    expect((await letto.json<{ attiva: string }>()).attiva).toBe('ricorrenza');
  });

  it('con l’interruttore spento non c’è nessuna decorazione', async () => {
    const direttivo = await creaDirettivo();
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'stagioni', acceso: false },
    });
    expect(await stagione()).toBeNull();
  });

  it('rifiuta date non valide e ricorrenze sconosciute', async () => {
    const direttivo = await creaDirettivo();
    for (const calendario of [{ natale: { dal: '02-30', al: '03-01' } }, { halloween: { acceso: true } }]) {
      const r = await chiama('/api/admin/impostazioni/stagioni', {
        method: 'PUT',
        cookie: direttivo,
        body: { calendario },
      });
      expect(r.status).toBe(400);
    }
  });

  it('un socio non può cambiare il calendario', async () => {
    const direttivo = await creaDirettivo();
    const socio = await creaSocio(direttivo);
    const r = await chiama('/api/admin/impostazioni/stagioni', {
      method: 'PUT',
      cookie: socio.cookie,
      body: { calendario: TUTTO_L_ANNO },
    });
    expect(r.status).toBe(403);
  });
});
