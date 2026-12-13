# tp-romskanner

lagde denne fordi det er så knotete å finne ledig grupperom i TP rombestilling (ntnu), man må klikke seg gjennom ett rom om gangen.
denne viser alle rom for en hel dag i en tabell. grønt = ledig

den booker ingenting selv, du booker som vanlig i TP

## sånn får du den til å funke i chrome

1. installer Tampermonkey fra chrome web store
2. trykk på tampermonkey ikonet oppe til høyre -> "Opprett et nytt skript..."
3. slett alt som står der, lim inn hele tp-romskanner.user.js, ctrl+s
4. gå til chrome://extensions
   - slå på "Utviklermodus" oppe til høyre
   - trykk "Detaljer" på Tampermonkey og slå på "Tillat brukerskript" (allow user scripts)
5. gå til https://tp.educloud.no/ntnu/app/rombestilling/ og logg inn med feide
6. trykk F5
7. nå skal det dukke opp en blå knapp "🔍 Romskanner" nede i høyre hjørne

hvis skriptnavnet er grått i tampermonkey menyen har det ikke kjørt, sjekk steg 4 og trykk F5 igjen

## på mobil

chrome på mobil har ikke tampermonkey, så bruk bokmerke-trikset:

1. kopier hele innholdet i bookmarklet.txt (starter med javascript:)
2. lag et bokmerke av hvilken som helst side, rediger det:
   - navn: romskanner
   - url: lim inn det du kopierte
3. gå til tp rombestilling og logg inn
4. android chrome: trykk på adressefeltet, skriv "romskanner" og trykk på bokmerket i lista
   iphone safari: åpne bokmerker og trykk på romskanner

på mobil vises det som en liste med ledige tidsrom i stedet for tabell

## bruk

velg dato, klokkeslett, campus, romtype osv og trykk Skann. tar noen sekunder

tips:
- leter du etter et bestemt bygg, velg campusen og skriv byggnavnet i søkefeltet
  (f.eks Helgasetr ligger under Øya)
- mange grupperom har bare 5 plasser, så sett min. plasser lavt hvis du ikke finner noe
- klikk på romnavnet for å se det i mazemap

## obs

uoffisielt, kan slutte å funke hvis TP endrer seg. ikke bruk den til å hamstre rom
