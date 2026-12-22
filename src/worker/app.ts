import { Hono } from 'hono';
import type { Context } from 'hono';
import type { z } from 'zod';
import { corpoZ } from '../shared/schemi';
import type { Utente } from '../shared/tipi';
import { CorpoTroppoGrande, leggiJson, MAX_JSON, MAX_JSON_GESTIONE } from './lib/corpo';

export type AppEnv = { Bindings: Env; Variables: { io: Utente } };
export type App = Hono<AppEnv>;
export type Ctx = Context<AppEnv>;

export const nuovaApp = (): App => new Hono<AppEnv>();

/**
 * Corpo JSON grezzo: se manca o non è un oggetto vale {}. Oltre `massimo` byte la risposta è 413; il limite è più alto
 * dopo il controllo del direttivo, che mette l'utente in c.var.io (change limiti-moduli-pubblici).
 */
export async function corpoGrezzo(
  c: Ctx,
  massimo = c.var.io?.ruolo === 'direttivo' ? MAX_JSON_GESTIONE : MAX_JSON,
): Promise<Record<string, unknown>> {
  let dati: unknown = {};
  try {
    dati = await leggiJson(c.req.raw, massimo);
  } catch (e) {
    if (e instanceof CorpoTroppoGrande) throw e;
    // corpo assente o non JSON: come il Worker storico, si prosegue con un oggetto vuoto
  }
  return corpoZ.parse(dati);
}

/** Corpo JSON validato con uno schema di src/shared/schemi.ts. */
export async function leggi<S extends z.ZodType>(c: Ctx, schema: S, massimo?: number): Promise<z.output<S>> {
  return schema.parse(await corpoGrezzo(c, massimo));
}

/** Parametro numerico della rotta (le rotte lo vincolano già a sole cifre). */
export const idDa = (c: Ctx, nome = 'id'): number => Number(c.req.param(nome));
