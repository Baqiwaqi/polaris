---
name: polaris-design
description: Maak, wijzig of beoordeel een visueel ontwerp in Polaris JSON. Gebruik deze skill ook om een drukke Polaris-kaart terug te brengen tot een leesbaar procesoverzicht.
---

# Een leesbaar Polaris-ontwerp maken

## Kies de vraag die de kaart beantwoordt

Lees de opdracht en het relevante bronmateriaal. Formuleer één vraag met een begin en een uitkomst, bijvoorbeeld “Hoe wordt een offerte een geplande boeking?” Volg de taal en begrippen van de gebruiker. Benoem aannames en open vragen in je antwoord.

Schrijf de hoofdroute eerst in één regel. Begin voor een overzicht met drie tot zeven herkenbare stappen. Kies per stap een functie die iemand uitvoert of herkent. Gebruik de projectnaam als titel. Groepeer functies in herkenbare modules via `group`. Zo wordt “Sales → Operations” bijvoorbeeld “Offerte → Boeking → Planning”, met Sales en Operations onder de functienamen.

Kies één detailniveau. Bewaar gedeelde techniek zoals authenticatie, API's en opslag voor een technisch ontwerp als de lezer daarom vraagt. Volg daarin één concrete gegevensstroom. Is de opdracht breder dan één leesbare kaart, maak dan een overzicht en alleen de gevraagde deelontwerpen als afzonderlijke projecten met herkenbare namen.

## Vereenvoudig een bestaande kaart

Lees eerst de beschrijvingen en afspraken. Sorteer de inhoud in processtappen, modules en technische voorzieningen. Volg één echte overdracht van bron naar ontvanger. Als twee modules allebei e-mail gebruiken, bewijst dat nog geen overdracht tussen die modules. Maak alleen een stap van e-mail als het bericht zelf een uitkomst is, zoals een boekingsbevestiging.

Controleer of de bron de volgorde en uitkomst onderbouwt. Als je alleen een lijst technische onderdelen hebt, benoem dan wat ontbreekt en vraag gericht naar de belangrijkste overdracht. Neem geen stappen uit het fictieve voorbeeld over als feiten over het project.

## Kies de verbindingen

Lees elke pijl als een zin. Welke functie levert welk resultaat aan welke volgende functie? Zet het resultaat in `label` en de voorwaarde of afspraak in `note`. Schrap een voorgestelde pijl als je alleen “gebruikt” kunt zeggen of als dezelfde overdracht al via een tussenstap zichtbaar is. Houd een echte onafhankelijke overdracht zichtbaar.

- `direct` betekent dat beide stappen samen moeten slagen. Polaris tekent een doorgetrokken lijn.
- `loose` betekent dat de volgende stap later mag plaatsvinden. Polaris tekent een stippellijn.
- Laat onbevestigde verbindingen weg en vermeld in je antwoord wat nog moet worden uitgezocht. Kies het type op basis van gedrag. De lijnstijl geeft geen prioriteit aan.

## Leg de kaart neer

De velden `x` en `y` geven het middelpunt van elke functie aan. Plaats de centrale stap op (0, 0). Zet de hoofdstappen op dezelfde rij met ongeveer 340 eenheden tussen de kolommen. Plaats een uitzondering of zijtak direct boven of onder de bijbehorende stap, ongeveer 170 eenheden verder. Houd de route compact zodat de namen leesbaar blijven wanneer alles in beeld staat.

Controleer elk paar. Bij minder dan 254 eenheden horizontaal én minder dan 124 verticaal staan de functies te dicht bij elkaar. Wissel zijtakken van plek om kruisingen weg te nemen. Controleer bij meer dan drie aansluitingen op één functie of de functie meerdere verantwoordelijkheden verbergt. Geef een gedeeld technisch detail een plek in de uitleg als het geen processtap is.

## Schrijf één JSON-object per project

Gebruik een unieke, korte bestandsnaam met de extensie `.json`. Werk bij een wijziging vanuit de nieuwste versie. Behoud bestaande ID's, beschrijvingen, tags, vragen en besluiten. Wijzig bij een verzoek om alleen de indeling aan te passen uitsluitend `x` en `y`. Als een samenvatting details weglaat, maak een eigen overzichtsbestand met een eigen project-ID en laat de bron intact.

Onderstaand fictief voorbeeld veronderstelt dat acceptatie en boeken samen slagen. Planning kan daarna volgen.

```json
{
  "id": "boekingsproces",
  "name": "Van offerte tot planning",
  "features": [
    {
      "id": "offerte",
      "name": "Offerte",
      "group": "Sales",
      "icon": "quote",
      "x": -340,
      "y": 0,
      "purpose": "De klant accepteert een offerte voor de zending.",
      "data": "klant, tarief"
    },
    {
      "id": "boeking",
      "name": "Boeking",
      "group": "Sales",
      "icon": "receipt",
      "x": 0,
      "y": 0,
      "purpose": "Sales legt de opdracht vast en kent een boekingsnummer toe.",
      "data": "opdracht, boekingsnummer"
    },
    {
      "id": "planning",
      "name": "Planning",
      "group": "Operations",
      "icon": "calendar",
      "x": 340,
      "y": 0,
      "purpose": "Operations plant de zending op basis van de bevestigde boeking.",
      "data": "zending, capaciteit"
    }
  ],
  "links": [
    {
      "id": "acceptatie",
      "from": "offerte",
      "to": "boeking",
      "kind": "direct",
      "label": "Akkoord",
      "note": "Acceptatie slaagt alleen als de boeking is vastgelegd."
    },
    {
      "id": "inplannen",
      "from": "boeking",
      "to": "planning",
      "kind": "loose",
      "label": "Boekingsnummer",
      "note": "De boeking blijft geldig als Operations de zending later inplant."
    }
  ]
}
```

## Controleer vóór oplevering

1. Lees de JSON terug. Gebruik alle velden uit het voorbeeld voor projecten, functies en verbindingen. Gebruik `"links": []` als er geen verbindingen zijn. ID's zijn unieke, niet-lege tekenreeksen per lijst. Coördinaten zijn getallen met een absolute waarde kleiner dan 1.000.000. Zet kommagescheiden tags in de tekenreeks `data`.
2. Kies een geldig pictogram uit `quote`, `people`, `receipt`, `box`, `contact`, `payment`, `bell`, `mail`, `task`, `folder`, `building`, `calendar`, `chart`, `gear`, `shield`, `cloud`, `tag` en `globe`.
3. Controleer dat elke verbinding twee bestaande, verschillende functies koppelt. Per paar is één verbinding mogelijk, ook als je de richting omdraait. Behoud bij bestaande ontwerpen de oude velden `questions` en `suggestions` als ze aanwezig zijn, inclusief verwijzingen naar functies en verbindingen.
4. Volg de route met alleen de functienamen en modules. Polaris toont lijnlabels alleen bij selectie en kort ze na 18 tekens af. Controleer op afgekorte namen, botsingen, kruisende lijnen en onnodige lege ruimte. Open waar mogelijk de kaart in Polaris en druk op `0` om alles te tonen. Meld welke controles je hebt uitgevoerd, waar het bestand staat en welke vragen openstaan.
