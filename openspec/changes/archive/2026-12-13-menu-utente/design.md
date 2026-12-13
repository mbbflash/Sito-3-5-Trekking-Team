## Context

La barra (`Layout.tsx`) ha logo, pulsante ☰ per il telefono e `nav` con le voci. Sotto i 760px il `nav` si chiude nel ☰.
Profilo ed Esci stanno nella testata di `Area.tsx`, che conosce l'utente con `useMe()`.

## Goals / Non-Goals

**Goals:** Area soci e pulsante profilo in alto a destra; accesso e uscita raggiungibili da ogni pagina, anche da
telefono senza aprire il ☰.

**Non-Goals:** foto profilo caricate dai soci (servirebbero R2 e un campo nuovo nel database); cambiare login o
pagina Profilo; nascondere "Diventa socio" a chi è già socio.

## Decisions

- **Pulsante fuori dal `nav`**, dentro `.barra`: così da telefono resta visibile accanto al ☰. Con CSS `order` il
  pulsante tondo sta sempre ultimo a destra.
- **Iniziali invece di foto**: nome e cognome ci sono già in `/api/me`; nessun dato nuovo. Senza accesso si vede
  un'icona a tratto (DESIGN.md: niente emoji).
- **Menu a tendina accessibile**: `button` con `aria-haspopup="menu"` e `aria-expanded`; si chiude con Esc, clic
  fuori e cambio pagina.
- **Uscita in un solo posto**: la logica di Esci (logout, `dimenticaSocio`, svuotare la cache) passa da `Area.tsx` al
  nuovo componente `MenuUtente.tsx`.
- **`useMe()` anche nelle pagine pubbliche**: stessa query `['me']` dell'area soci, quindi una sola richiesta per
  visita e stato condiviso: dopo l'accesso o l'uscita il pulsante si aggiorna da solo.

## Risks / Trade-offs

- Una richiesta `/api/me` in più per chi visita solo le pagine pubbliche → costo trascurabile nel piano gratuito.
- Offline senza copia salvata `/api/me` fallisce → il pulsante mostra la sagoma e "Accedi", come un utente non
  entrato.
