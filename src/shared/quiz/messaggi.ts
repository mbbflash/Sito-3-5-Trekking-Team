// Messaggi WebSocket del quiz, validati con Zod (design "Messaggi").
import { z } from 'zod';
import { testo } from '../testo';
import type { Vista } from './viste';
import { META_MAX, NOME_MAX } from './tipi';

const intero = z.number().int().min(0).max(1000);
/** Id del giocatore come lo crea il server: nessun'altra stringa arriva a cercare tra i giocatori (change quiz-robusto). */
const giocatoreZ = z.string().regex(/^[0-9a-f]{12}$/);
const testoMax = (max: number) => z.unknown().transform((v) => testo(v, max));

export const daGiocatoreZ = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('entra'),
    nome: testoMax(NOME_MAX),
    avatar: testoMax(120),
    gettone: z
      .string()
      .regex(/^[0-9a-f]{32}$/)
      .optional(),
  }),
  z.object({ tipo: z.literal('rispondi'), domanda: intero, scelta: z.number().int().min(0).max(3) }),
  z.object({ tipo: z.literal('prossima') }),
  z.object({ tipo: z.literal('meta'), testo: testoMax(META_MAX) }),
]);

export const daRegiaZ = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('attesa') }),
  z.object({ tipo: z.literal('lancia'), indice: intero }),
  z.object({ tipo: z.literal('rivela') }),
  z.object({ tipo: z.literal('classifica') }),
  z.object({ tipo: z.literal('podio') }),
  z.object({ tipo: z.literal('modalita'), modalita: z.enum(['diretta', 'libera']) }),
  z.object({ tipo: z.literal('togli'), giocatore: giocatoreZ }),
  z.object({ tipo: z.literal('rinomina'), giocatore: giocatoreZ, nome: testoMax(NOME_MAX) }),
  z.object({ tipo: z.literal('azzera') }),
  z.object({ tipo: z.literal('svuota') }),
]);

export type DaGiocatore = z.infer<typeof daGiocatoreZ>;
export type DaRegia = z.infer<typeof daRegiaZ>;

export type DalServer =
  | { tipo: 'stato'; vista: Vista }
  | { tipo: 'benvenuto'; giocatore: string; gettone: string }
  | { tipo: 'errore'; testo: string };

/** Caratteri di un messaggio in arrivo. */
export const MESSAGGIO_MAX = 4000;

/** Messaggio in arrivo: JSON valido e conforme allo schema, altrimenti null. */
export function leggi<T>(schema: z.ZodType<T>, dati: unknown): T | null {
  if (typeof dati !== 'string' || dati.length > MESSAGGIO_MAX) return null;
  try {
    const r = schema.safeParse(JSON.parse(dati));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}
