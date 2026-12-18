## ADDED Requirements

### Requirement: Etichette con un colore per significato

Le etichette del sito (`.tag`) SHALL usare cinque famiglie di colore secondo il significato, uguali in tutte le
pagine: dato (senza fondo), informazione (rosa tenue), attenzione (ocra), positivo (verde lichene) ed errore (rosso).
I fondi verde e rosso MUST venire dalle variabili del tema.

#### Scenario: Dati di un evento neutri

- **WHEN** un visitatore guarda la scheda di un evento con km, dislivello e prezzo
- **THEN** quelle etichette non hanno fondo colorato e "posti liberi" è verde

#### Scenario: Lista d'attesa come avviso

- **WHEN** un socio è in lista d'attesa o deve confermare il posto entro una scadenza
- **THEN** l'etichetta è ocra, mentre "sei iscritto" e "posto confermato" sono verdi

#### Scenario: Errore nel tema scuro

- **WHEN** un'uscita è annullata e il tema è scuro
- **THEN** l'etichetta "Annullata" ha il fondo rosso scuro del tema e il testo resta leggibile (almeno 4,5:1)
