// Entry point del Worker (fase 0 della change OpenSpec "migrazione-stack").
// Strategia "strangler": le rotte vengono portate in Hono un gruppo alla volta;
// tutto ciò che non è ancora stato portato passa al Worker storico in src/index.js.
import { Hono } from 'hono';
import legacy from '../index.js';
import { iscrizione } from './iscrizione';

export type AppEnv = { Bindings: Env };

const app = new Hono<AppEnv>();

// Rotte portate in Hono (change modulo-iscrizione-integrato).
app.route('/', iscrizione);

// Fallback: Worker storico, finché le rotte non vengono portate (fase 1).
app.all('*', (c) => legacy.fetch(c.req.raw, c.env));

export default app satisfies ExportedHandler<Env>;
