# CRM-platform

## Functioneel ontwerp

### Contacten · Relatiebeheer

Leg per klant de contactpersonen, hun rol en hun bereikbaarheid vast.

### Producten · Verkoop

Beheer het aanbod en de actuele verkoopprijzen voor nieuwe offertes.

- Producten → Offertes · productprijzen (direct) — Neem de productprijs over op het moment van toevoegen.

### Betalingen · Financiën

Verwerk volledige en gedeeltelijke betalingen en bereken het openstaande bedrag.

### Klanten · Relatiebeheer

Beheer bedrijfsgegevens en bekijk alle contacten en activiteiten van een klant.

- Klanten → Offertes · klantgegevens (direct) — Neem de klantgegevens over bij het opstellen van de offerte.
- Klanten → Contacten · contactlijst (direct) — Toon de contactpersonen die bij deze klant horen.
- Klanten → Taken · opvolging (los) — Bij een nieuwe klant kan een opvolgtaak worden ingepland.

### Offertes · Verkoop

Maak en verstuur offertes en volg per klant of de offerte is geaccepteerd of afgewezen.

- Offertes → Facturen · na akkoord (direct) — Maak bij acceptatie van de offerte een conceptfactuur aan.
- Offertes → E-mail · verzending (los) — Zet de offerte klaar als bijlage. Verzending mag later plaatsvinden.

### Facturen · Financiën

Maak facturen aan vanuit geaccepteerde offertes en houd vervaldata en openstaande bedragen bij.

- Facturen → Betalingen · boeking (direct) — Boek een ontvangen betaling op een bestaande factuur.
- Facturen → Herinneringen · na vervaldatum (los) — Plan een controle na de vervaldatum.

### Taken · Planning

Plan een opvolgactie bij een klant en wijs deze toe aan een medewerker.

### E-mail · Communicatie

Verstuur berichten met bijlagen en bewaar per bericht of het is afgeleverd.

### Herinneringen · Financiën

Stuur een herinnering voor een vervallen factuur waarvan het saldo nog openstaat.

- Herinneringen → E-mail · verzending (los) — Verstuur de herinnering naar het factuuradres van de klant.

## Open ontwerpvragen

- **Offertes** · Moet een geaccepteerde offerte direct een factuur aanmaken?
  - Toelichting · Soms wil je pas factureren na levering. Mag de klant de offerte ook accepteren als facturatie tijdelijk niet beschikbaar is?
- **Offertes** · Wat gebeurt er met een verstuurde offerte als de productprijs wijzigt?
  - Toelichting · Bepaal of de prijs op een offerteregel vaststaat en wanneer een nieuwe versie nodig is.
- **Klanten** · Moet een adreswijziging ook zichtbaar worden op bestaande offertes?
  - Toelichting · Klanten en Offertes delen klantgegevens. Bepaal welke gegevens de offerte zelf bewaart.
- **Facturen** · Mag een factuur als betaald gelden na een deelbetaling?
  - Toelichting · Leg vast wanneer het openstaande bedrag opnieuw wordt berekend.
- **Contacten** · Moeten Contacten en E-mail gegevens over ‘e-mailadres’ uitwisselen?
  - Toelichting · Beide functies noemen hetzelfde gegeven, maar er is geen koppeling. Waar wordt een wijziging vastgelegd?

## Ontwerpbesluiten

Geen.

## Technisch ontwerp (concept)

Directe koppelingen vereisen verwerking in dezelfde stap. Losse koppelingen kunnen apart worden verwerkt.

### Contacten → Adresboek

- Gegevens · contactpersoon, e-mailadres
- Interface · GET /klanten/{id}/contacten

### Producten → Catalogus

- Gegevens · product, prijs, btw-tarief
- Interface · GET /producten/{id}
- Direct → Offerteservice · productprijzen (bepaal de respons en het gedrag bij uitval)

### Betalingen → Betaalregister

- Gegevens · betaling, factuurnummer, restbedrag
- Interface · POST /betalingen

### Klanten → Klantregister

- Gegevens · klant, factuuradres, klantnummer
- Interface · GET /klanten/{id}
- Direct → Offerteservice · klantgegevens (bepaal de respons en het gedrag bij uitval)
- Direct → Adresboek · contactlijst (bepaal de respons en het gedrag bij uitval)
- Los → Takenbeheer · opvolging (bepaal het bericht en de afhandeling bij fouten)

### Offertes → Offerteservice

- Gegevens · klant, product, offerte, offertebedrag
- Interface · POST /offertes/{id}/accepteren
- Direct → Facturatie · na akkoord (bepaal de respons en het gedrag bij uitval)
- Los → Mailservice · verzending (bepaal het bericht en de afhandeling bij fouten)

### Facturen → Facturatie

- Gegevens · offerte, factuurnummer, vervaldatum
- Interface · POST /facturen
- Direct → Betaalregister · boeking (bepaal de respons en het gedrag bij uitval)
- Los → Planning · na vervaldatum (bepaal het bericht en de afhandeling bij fouten)

### Taken → Takenbeheer

- Gegevens · taak, medewerker, deadline
- Interface · POST /taken

### E-mail → Mailservice

- Gegevens · e-mailadres, bericht, bijlage
- Interface · BerichtKlaargezet

### Herinneringen → Planning

- Gegevens · vervaldatum, bericht, herinneringsdatum
- Interface · FactuurVervallen
- Los → Mailservice · verzending (bepaal het bericht en de afhandeling bij fouten)
