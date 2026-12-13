# Functiekaart

Met Functiekaart breng je met de hand in kaart wat een applicatie doet en waar dat gedrag in de code zit. Verbind functies, stel vragen over afhankelijkheden en leg besluiten vast. Je bewaart elk ontwerp als één leesbaar JSON-bestand naast je code.

[Download de zelfstandige app](https://github.com/Baqiwaqi/functiekaart/raw/refs/heads/main/index.html) en open het gedownloade bestand in je browser. Je hebt geen installatie, server of account nodig. Als je deze repository al op je computer hebt, kun je ook direct [index.html](index.html) openen.

## Zelf de code doorlopen

1. Kies **Openen** en selecteer [ontwerpen/functiekaart.json](ontwerpen/functiekaart.json). Dit ontwerp beschrijft de app zelf. [ontwerpen/crm.json](ontwerpen/crm.json) is een fictief CRM met klanten, offertes en facturen.
2. Selecteer **JSON-opslag**. Lees eerst het gebruikersdoel en schakel dan naar **Technisch**. Zoek in de code naar `writeProject` in [src/files.ts](src/files.ts). Volg de aanroep vanuit [src/documents.ts](src/documents.ts).
3. Leg met het potlood in je eigen woorden vast wat er gebeurt als het bestand intussen is gewijzigd. Zet bij **Bronverwijzingen** één pad per regel, eventueel met een functie achter een hekje. Zo vindt **Ctrl K** of **⌘ K** ook functies als je op `src/files.ts` zoekt.
4. Via **Ontwerpvragen** kun je een vraag stellen over een functie of een specifieke koppeling. Noteer wat nog onduidelijk is. Onderbouw je antwoord zodra je het in de code hebt nagegaan. Een koppeling verandert alleen als je dat zelf aangeeft.
5. Bevestig het formulier met **Toepassen** en kies bovenaan **Opslaan** of druk op **Ctrl S** of **⌘ S** om het JSON-bestand bij te werken.

Het projectmenu bevat ook ingebouwde voorbeelden. Bij die voorbeelden werk je met een kopie uit de HTML. Open het JSON-bestand zelf om aan hetzelfde bestand te werken als je editor.

## Een eigen ontwerp maken

Kies **Nieuw project** in het menu naast de projectnaam. Begin met één handeling die een gebruiker uitvoert. Beschrijf per functie het doel, de betrokken gegevens en de module. Onder **Technisch ontwerp en broncode** leg je vast waar de logica staat en hoe die werkt.

- Kies het kettingpictogram en klik op twee functies. Klik op een lijn om de richting, de beschrijving en de mate van koppeling te bewerken. De pijl loopt van de eerste naar de tweede functie.
- Een doorgetrokken lijn betekent dat beide stappen direct op elkaar aansluiten. Een stippellijn betekent dat de volgende stap los of later kan plaatsvinden. Per paar is één koppeling mogelijk.
- Sleep een kaartje om het te verplaatsen. Sleep de achtergrond om rond te kijken. Zoom met het muiswiel, twee vingers of de knoppen. Met **0** past de kaart weer in beeld. Het filter **Selectie en koppelingen** toont één functie en haar buren.
- Nieuwe projecten starten met alleen je eigen vragen. Onder **Ontwerpvragen** kun je extra controlevragen aanzetten over gedeelde gegevens, losse functies en directe koppelingen tussen modules. De app vergelijkt per gegeven met de eerste functie die dezelfde term gebruikt. De suggesties worden lokaal berekend. Alleen vastgelegde vragen en besluiten komen in de JSON.
- **Functies plakken** in het projectmenu leest ook regels uit een spreadsheet. De kolommen zijn naam, module, beschrijving en gegevens. Alleen de naam is verplicht.
- **Exporteren → Ontwerp als Markdown** maakt een leesbaar document inclusief je uitleg van de code, bronverwijzingen en besluiten.

## Bestanden en wijzigingen

Bewaar je eigen ontwerpen bij voorkeur bij de code die je beschrijft. In deze repository negeert Git nieuwe bestanden onder `ontwerpen/` en `exports/`. De twee voorbeeldbestanden `ontwerpen/crm.json` en `ontwerpen/functiekaart.json` staan wel onder versiebeheer. Hun inhoud komt bij het bouwen ook in `index.html`. Kies voor privégegevens **Opslaan als…** en gebruik een andere bestandsnaam.

**Opslaan** vraagt bij een nieuw ontwerp waar je de JSON wilt bewaren. Daarna werkt de app hetzelfde bestand bij. De projectnaam en bestandsnaam zijn onafhankelijk. Een stip naast de bestandsnaam betekent dat de kaart nog wijzigingen bevat. Het projectmenu toont alle kaarten in de huidige sessie. Na het sluiten van de app open je je JSON opnieuw. Undo en redo gelden voor de huidige bewerksessie.

Als de browser geen directe bestandstoegang biedt, opent de app een kopie en downloadt **Opslaan** een nieuw JSON-bestand. Eerdere ontwerpen uit de oude browseropslag blijven in hetzelfde browserprofiel bereikbaar onder **Vorige versie**. Sla ze eenmalig als JSON op.

Als een editor of een agent het bestand wijzigt, vergelijkt de app de bestandstekst bij terugkeer naar het venster en bij het opslaan. Bij een verschil blokkeert de app de schrijfactie. Kies **Opnieuw inlezen** om de versie op schijf te zien. Bewaar eigen wijzigingen eerst met **Opslaan als…** onder een andere naam. Er is geen automatische samenvoeging van twee versies.

## JSON controleren met Codex of Claude Code

Het [JSON-schema](functiekaart.schema.json) beschrijft alle velden. Houd de id’s van functies, koppelingen en vragen stabiel. Laat onbekende implementatiedetails leeg. De velden `sources` en `implementation` zijn optioneel. Gebruik bij bronverwijzingen paden vanaf de root van de codebase, bijvoorbeeld `src/model.ts#questionsFor`.

Om alleen de bestanden te controleren volstaat Node.js 24 of hoger. Voer de opdrachten uit in de map van Functiekaart.

```sh
npm run check
npm run check -- ontwerpen/functiekaart.json --root .
npm run check -- ../mijn-app/docs/ontwerp.json --root ../mijn-app
```

Zonder pad controleert het commando de ontwerpen in `ontwerpen/`. De controle meldt onder andere dubbele id’s, ongeldige koppelingen en verwijzingen naar ontbrekende functies. Met `--root` controleert het ook of de genoemde bronbestanden bestaan. De werking van de code en de symbolen achter een hekje controleer je zelf.

### Voorbeeldopdracht voor een tweede lezer

> Vergelijk de bronverwijzingen bij JSON-opslag in ontwerpen/functiekaart.json met de huidige code. Laat mijn beschrijvingen en besluiten staan. Rapporteer per afwijking het bestand, de functie en één vraag die ik zelf kan onderzoeken.

## Ontwikkeling

```sh
npm ci
npm run build
npm test
npm run test:ui
```

De build bundelt code, lettertype, pictogrammen en de twee voorbeelden in het zelfstandige HTML-bestand. Geopende JSON-bestanden kunnen direct worden bewerkt zonder opnieuw te bouwen. De interactietest gebruikt Google Chrome met een tijdelijk browserprofiel en testbestanden. Het bestandskeuzevenster wordt in die test vervangen door een vaste keuze.

## Licentie

Functiekaart is beschikbaar onder de [MIT-licentie](LICENSE). De licentieteksten van de gebundelde bibliotheken, pictogrammen en het lettertype staan in het HTML-bestand.
