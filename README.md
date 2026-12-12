# TP Romskanner (NTNU)

Viser **alle ledige rom for en hel dag i ett rutenett** i TP Rombestilling, så du slipper å klikke deg gjennom ett rom om gangen.


## Hvordan det virker

Skriptet kjører inne i TP-siden mens du er logget inn med Feide, og bruker den samme økten som siden selv. Du trenger ikke tokens eller passord.
For hver time i intervallet du velger, kaller det TP sitt eget endepunkt `ws/rombestilling/possible.php`, som returnerer status for alle rom (~1150) i det tidsvinduet. Resultatet settes sammen til et rutenett.

- Én skanning av 08–22 = 14 kall, med en liten pause mellom hvert kall
- Filtrering (campus, romtype, plasser, søk, min. sammenhengende timer) skjer lokalt uten nye kall
- Kvoten din (antall bestillinger og timer igjen) vises øverst
- Skriptet **booker ingenting**. Du booker rommet du vil ha i TP som vanlig

## Installering

### Alternativ A – Tampermonkey (anbefalt)
1. Installer [Tampermonkey](https://www.tampermonkey.net/) i nettleseren.
2. Tampermonkey → *Create a new script* → lim inn hele `tp-romskanner.user.js` → lagre.
3. Gå til <https://tp.educloud.no/ntnu/app/rombestilling/> og logg inn. Da dukker knappen **🔍 Romskanner** opp nede til høyre.

### Alternativ B – Lim inn i konsollen
1. Åpne rombestillingen og logg inn.
2. Trykk F12 → *Console* → lim inn innholdet i `tp-romskanner.user.js` → Enter.

## Bruk
1. Velg dato, tidsrom, campus, romtype og minimum antall plasser.
2. Trykk **Skann**. Det tar 5–10 sekunder.
3. Grønne ruter er ledige og bookbare for deg. Rommene sorteres etter lengste sammenhengende ledige periode.
4. Klikk på romnavnet for å åpne det i MazeMap, og book rommet i TP.

## Merk
- Dette er et uoffisielt verktøy. API-et er internt og kan endre seg uten varsel.
- Studentkvoten (per desember 2026): 8 aktive rombestillinger, maks 4 t per bestilling og 32 t totalt, opptil 14 dager frem.
- Hold deg til NTNUs regler for rombruk. Ikke bruk skriptet til å skanne aggressivt eller hamstre rom.
