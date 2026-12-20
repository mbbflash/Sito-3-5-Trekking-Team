## ADDED Requirements

### Requirement: Menu a tendina sopra a tutto
I menu a tendina del sito (account, "Altro" dell'editor, "Azioni" dell'elenco soci) SHALL aprirsi come popover dal loro
pulsante dove il browser lo permette: sopra a ogni altro elemento e sotto al pulsante, chiusi da un tocco fuori o da Esc,
con il focus che torna sul pulsante. SHALL essere elenchi di link e pulsanti senza `role="menu"`; senza `popover` SHALL
funzionare come prima.

#### Scenario: Esc chiude il menu dell'account
- **WHEN** un socio apre il menu dell'account e preme Esc
- **THEN** il menu si chiude e il focus torna sul pulsante dell'account

#### Scenario: Menu Azioni fuori dalla tabella
- **WHEN** il direttivo apre "Azioni" su una riga dell'elenco soci
- **THEN** il menu compare sotto al pulsante, sopra alla tabella, e si chiude toccando fuori

### Requirement: Scelta della sezione come navigazione
La scelta tra "Area soci" e "Direttivo" in cima all'area riservata SHALL essere una navigazione (`<nav>` chiamata
"Sezione") di due link, con `aria-current="page"` su quello della pagina aperta, e non un gruppo di schede.

#### Scenario: Link attivo
- **WHEN** un membro del direttivo apre il pannello del direttivo
- **THEN** nella navigazione "Sezione" il link "Direttivo" ha `aria-current="page"` e "Area soci" no
