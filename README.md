# Sporen Zoeken

Oefen met het doorzoeken van een plaats delict: vind de sporen in een getekende kamer, geef ze een nummer, leg hun plaats vast en stel ze veilig. Elk antwoord wordt meteen nagekeken, met uitleg en bron.

*English: practise searching a crime scene. Find the traces in a drawn room, number them, measure their position and secure them, with an explanation and a source for every answer. Use the English button at the top right.*

![De lamp boven een vlek die alleen in forensisch licht te zien is](docs/zoeken.png)

**Alle zaken zijn verzonnen en alle kamers zijn getekend. Er zit geen echt zaakmateriaal in.**

## Gebruiken

1. Download `Scene-Search-Practice.html` bij [Releases](../../releases/latest).
2. Dubbelklik op het bestand. Het opent in je browser.
3. Kies bovenaan een kamer en een niveau.

Installeren is niet nodig.

## De vijf stappen

1. **Zoeken:** beweeg een lamp over de kamer en zet een nummer bij elk spoor. Sommige sporen zie je alleen in strijklicht of forensisch licht. Een zoekpatroon (stroken, raster, zones of spiraal) kun je als hulplijn aanzetten.
2. **Inmeten:** kies twee punten waarvandaan je een spoor inmeet. Het programma tekent de meetlijnen.
3. **Volgorde:** zet de sporen in de volgorde waarin je ze veiligstelt.
4. **Veiligstellen:** kies per spoor een methode en een verpakking.
5. **Verslag:** zie wat je miste en waarom: niet gekeken, verkeerd licht, of wel gekeken maar niet gezien.

Er zijn vier kamers (woonkamer, keuken, hotelkamer en garage), 21 soorten sporen en drie niveaus. Een code zoals `W2-4821` geeft altijd dezelfde plaats, zodat je die kunt delen.

![Een spoor veiligstellen, met uitleg](docs/veiligstellen.png)

## Waar je op moet letten

- Dit is oefenmateriaal. Het vervangt geen opleiding of werkinstructie.
- De regels komen vooral uit Amerikaanse en internationale handleidingen. Nederlandse voorschriften van politie en NFI kunnen afwijken en gaan voor.
- Eigen keuzes van dit programma: de indeling in drie groepen bij *Volgorde*, en bij *Inmeten* de grens van 30° tot 150° tussen de meetlijnen.
- Voor de fles is geen aparte regel gevonden. Dat antwoord volgt uit de algemene regels voor breekbare voorwerpen.
- Kleine sporen zijn groter getekend dan in het echt. Onder of achter meubels kijken kan niet.
- Getest in Chromium, op computerformaat en telefoonformaat. Niet getest in Firefox en Safari, en niet beoordeeld door een forensisch onderzoeker.

## Internet en updates

Alles gebeurt op je eigen apparaat; ook je resultaten blijven daar. Het programma kijkt hoogstens één keer per dag bij GitHub of er een nieuwe versie is; uitzetten kan bij *Uitleg*. Met *Bijwerken* vervangt het zichzelf in Chrome en Edge. In andere browsers download je zo het nieuwe bestand.

## Bronnen

- [NFSTC/NIST: Crime Scene Investigation, A Guide for Law Enforcement (2013)](https://www.nist.gov/system/files/documents/forensics/Crime-Scene-Investigation.pdf), voor zoekpatronen, inmeten en vastleggen
- [NIJ: Crime Scene Investigation, NCJ 200160 (2004)](https://www.ojp.gov/pdffiles1/nij/200160.pdf), voor biologische sporen vóór poeder, en vingerafdrukken
- [FBI: Handbook of Forensic Services](https://www.fbi.gov/file-repository/handbook-of-forensic-services-pdf.pdf), voor verzamelen en verpakken per soort spoor
- [California Department of Justice: Evidence Collection](https://www.oag.ca.gov/sites/all/files/agweb/pdfs/cci/reference/evidence_collection.pdf), voor bloed, messen en drugs
- [Ohio BCI: Packaging Suggestions](https://ohioattorneygeneral.gov/Files/Law-Enforcement/BCI/Laboratory-Division/TE-Packaging-Suggestions), voor vezels, glas en schoensporen
- [OSAC: Trace Materials Crime Scene Investigation Guide (concept, 2020)](https://www.nist.gov/document/trace-materials-crime-scene-investigation-guideaug-2020), voor haren, grond, gereedschap en brandresten
- [OSAC 2021-N-0018: On-Scene Collection and Preservation of Physical Evidence (concept, 2021)](https://www.nist.gov/system/files/documents/2021/04/01/2021-N-0018_Standard%20for%20On-Scene%20Collection%20and%20Preservation%20of%20Physical%20Evidence_DRAFT%20OSAC%20PROPOSED.pdf), voor algemene regels
- [NIJ Firearms Examiner Training](https://nij.ojp.gov/nij-hosted-online-training-courses/firearms-examiner-training/module-06/preservation-and-packaging), voor hulzen
- [Virginia Department of Forensic Science](https://dfs.virginia.gov/question__answer/how-should-mobile-devices-be-packaged-to-prevent-loss-of-evidence-data/), voor telefoons

## Voor ontwikkelaars

JavaScript in één HTML-bestand, omdat je er dan zonder installatie mee kunt oefenen, ook op een telefoon. Er zijn geen dependencies. `scene.js` maakt een plaats uit een code en kijkt antwoorden na, `art.js` bevat de tekeningen, `draw.js` zet ze in elkaar en `app.js` doet de rest van het scherm. De bestanden die met `kit` beginnen komen uit [tool-starter](https://github.com/svgbml/tool-starter). Het lettertype is [Overpass](https://github.com/RedHatOfficial/Overpass) (SIL Open Font License, zie `overpass-LICENSE.txt`).

```
node --test       # tests
node build.js     # maakt dist/Scene-Search-Practice.html
node look.js      # speelt acht plaatsen in een browser en bewaart schermafbeeldingen (heeft Playwright nodig)
```

Een wijziging in de kamers of sporen in `scene.js` kan bestaande codes een andere plaats geven.

Nieuwe versie uitbrengen: verhoog `version` in `tool.js`, pas `release-notes.md` aan en start bij *Actions* de workflow *Release*. Die maakt de release en zet het programma op de branch `program`, waar de updater kijkt.
