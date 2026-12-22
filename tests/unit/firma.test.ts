import { describe, expect, it } from 'vitest';
import {
  CHIAVE_VECCHIA_FINO,
  chiaveFirma,
  chiaviVerifica,
  chiaviVerificaLunghe,
  firma,
  verifica,
} from '../../src/worker/lib/firma';

// Passaggio delle firme a SESSION_SECRET (change firme-con-chiave-propria): si firma con la chiave propria e, per un
// periodo, si accettano anche i valori firmati prima con il client secret di Google.

const env = (v: { SESSION_SECRET?: string; GOOGLE_CLIENT_SECRET?: string }, AMBIENTE = 'produzione') =>
  ({ ...v, AMBIENTE }) as unknown as Env;

describe('chiavi di firma', () => {
  it('senza SESSION_SECRET resta il client secret di Google', () => {
    const e = env({ GOOGLE_CLIENT_SECRET: 'vecchia' });
    expect(chiaveFirma(e)).toBe('produzione:vecchia');
    expect(chiaviVerifica(e)).toEqual(['produzione:vecchia']);
    expect(chiaviVerifica(env({}))).toEqual([]);
  });

  it('con SESSION_SECRET si firma con quella e la vecchia vale fino alla data di passaggio', () => {
    const e = env({ SESSION_SECRET: 'nuova', GOOGLE_CLIENT_SECRET: 'vecchia' });
    expect(chiaveFirma(e)).toBe('produzione:nuova');
    expect(chiaviVerifica(e, CHIAVE_VECCHIA_FINO - 1)).toEqual(['produzione:nuova', 'produzione:vecchia']);
    expect(chiaviVerifica(e, CHIAVE_VECCHIA_FINO)).toEqual(['produzione:nuova']);
  });

  it('un valore firmato con la vecchia chiave si legge ancora, uno con una chiave estranea no', async () => {
    const e = env({ SESSION_SECRET: 'nuova', GOOGLE_CLIENT_SECRET: 'vecchia' });
    const vecchio = await firma('produzione:vecchia', 'disdici', { i: 1 }, 3600);
    const estraneo = await firma('altra', 'disdici', { i: 1 }, 3600);
    expect(await verifica(chiaviVerifica(e, CHIAVE_VECCHIA_FINO - 1), 'disdici', vecchio)).toEqual(
      expect.objectContaining({ i: 1 }),
    );
    expect(await verifica(chiaviVerifica(e, CHIAVE_VECCHIA_FINO), 'disdici', vecchio)).toBeNull();
    expect(await verifica(chiaviVerifica(e), 'disdici', estraneo)).toBeNull();
    expect(
      await verifica(chiaviVerifica(e), 'disdici', await firma('produzione:nuova', 'disdici', { i: 2 }, 3600)),
    ).toEqual(expect.objectContaining({ i: 2 }));
  });
  it("un valore firmato nell'anteprima non vale in produzione, con lo stesso segreto (change login-robusto)", async () => {
    const anteprima = env({ SESSION_SECRET: 'uguale' }, 'anteprima');
    const sito = env({ SESSION_SECRET: 'uguale' });
    const v = await firma(chiaveFirma(anteprima) ?? '', 'invito', { invito: 1 }, 60);
    expect(await verifica(chiaviVerifica(anteprima), 'invito', v)).toEqual(expect.objectContaining({ invito: 1 }));
    expect(await verifica(chiaviVerifica(sito), 'invito', v)).toBeNull();
    expect(await verifica(chiaviVerificaLunghe(sito), 'invito', v)).toBeNull();
  });

  it('i link già spediti, senza ambiente, valgono fino alla data di passaggio; gli accessi no', async () => {
    const e = env({ SESSION_SECRET: 'nuova' });
    const spedito = await firma('nuova', 'disdici', { i: 1 }, 3600);
    const prima = CHIAVE_VECCHIA_FINO - 1;
    expect(await verifica(chiaviVerificaLunghe(e, prima), 'disdici', spedito)).not.toBeNull();
    expect(await verifica(chiaviVerifica(e, prima), 'disdici', spedito)).toBeNull();
    expect(await verifica(chiaviVerificaLunghe(e, CHIAVE_VECCHIA_FINO), 'disdici', spedito)).toBeNull();
  });
});
