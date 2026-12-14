## 1. Database e Worker

- [x] 1.1 Migrazione `0017_sessioni_attivita.sql` e `schema.sql`
- [x] 1.2 `utenteCorrente` con inattività e rinnovo; `direttivo()` lo usa; etichetta del dispositivo in `creaSessione`
- [x] 1.3 Rotte `GET /api/sessioni`, `POST /api/sessioni/:id/esci`, `POST /api/sessioni/esci-altre`
- [x] 1.4 Password di 14 caratteri per il direttivo (cambio, primo avvio, primo accesso) e cambio obbligatorio al login
- [x] 1.5 `/api/me` con `sessione.metodo`, `utente.password_minima` e cookie rinnovato
- [x] 1.6 CSP con `base-uri`, `form-action`, `object-src`, `frame-ancestors`

## 2. Frontend

- [x] 2.1 "Dispositivi collegati" nel Profilo
- [x] 2.2 Avviso Google per il direttivo entrato con la password
- [x] 2.3 Lunghezza minima della password secondo il ruolo nei moduli e motivo del cambio obbligatorio
- [x] 2.4 Server finto dell'anteprima e informativa privacy

## 3. Verifica e documenti

- [x] 3.1 Test API dagli scenari; test e2e del Profilo
- [x] 3.2 README e `docs/punti-aperti.md`
- [x] 3.3 Revisione di design con Impeccable su Profilo e area del direttivo

## 4. Dopo la pubblicazione

- [ ] 4.1 Avvisare il direttivo: chi ha una password più corta di 14 caratteri dovrà sceglierne una nuova al primo accesso
