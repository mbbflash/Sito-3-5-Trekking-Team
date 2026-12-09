import { Hono } from 'hono';
import type { Context } from 'hono';
import type { z } from 'zod';
import { corpoZ } from '../shared/schemi';
import type { Utente } from '../shared/tipi';

export type AppEnv = { Bindings: Env; Variables: { io: Utente } };
export type App = Hono<AppEnv>;
export type Ctx = Context<AppEnv>;

export const nuovaApp = (): App => new Hono<AppEnv>();

/** Corpo JSON grezzo: se manca o non è un oggetto vale {}. */
export async function corpoGrezzo(c: Ctx): Promise<Record<string, unknown>> {
  let dati: unknown = {};
  try {
    dati = await c.req.json();
  } catch {
    // corpo assente o non JSON: come il Worker storico, si prosegue con un oggetto vuoto
  }
  return corpoZ.parse(dati);
}

/** Corpo JSON validato con uno schema di src/shared/schemi.ts. */
export async function leggi<S extends z.ZodType>(c: Ctx, schema: S): Promise<z.output<S>> {
  return schema.parse(await corpoGrezzo(c));
}

/** Parametro numerico della rotta (le rotte lo vincolano già a sole cifre). */
export const idDa = (c: Ctx, nome = 'id'): number => Number(c.req.param(nome));
