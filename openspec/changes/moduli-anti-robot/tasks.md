## 1. Worker

- [x] 1.1 `src/worker/lib/turnstile.ts`: configurazione e verifica del token con `siteverify`
- [x] 1.2 `contaInvio` in `src/worker/lib/sessione.ts` e pulizia dei contatori dopo un'ora
- [x] 1.3 Limite per IP e Turnstile in `POST /api/richiesta` e `POST /api/eventi/:id/ospite`
- [x] 1.4 `turnstile` in `/api/me`, secret in `src/worker/segreti.d.ts`, CSP con `challenges.cloudflare.com`

## 2. Frontend

- [x] 2.1 Componente `AntiRobot` caricato solo quando serve, nel modulo di adesione e nel modulo ospite
- [x] 2.2 Riga sulla verifica anti-robot nell'informativa privacy
- [x] 2.3 Server finto dell'anteprima con `turnstile: null`

## 3. Verifica e documenti

- [x] 3.1 Test API: limite per IP, token mancante, rifiutato, `siteverify` non raggiungibile, CSP
- [x] 3.2 README, `docs/contributi-e-segreti.md` (secret Turnstile) e `docs/punti-aperti.md`
- [x] 3.3 Revisione di design con Impeccable sui due moduli
- [ ] 3.4 Dopo la pubblicazione: Matteo crea il widget Turnstile e imposta i due secret, poi prova i moduli
