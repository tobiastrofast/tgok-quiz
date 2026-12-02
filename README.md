# TGOK Quiz

Ett svenskt, mobilanpassat orienteringsquiz för GitHub Pages. Deltagaren väljer kategori och nivå på startsidan, får omedelbar återkoppling och kan prova igen. Frågor och appens texter ligger i JSON.

Quizet frågar inte efter e-post och skickar eller sparar inte svar eller resultat. Resultatet beräknas i webbläsaren. Webbhotellet kan däremot behandla tekniska uppgifter som IP-adresser; se [integritetsinformationen](intergrity.html).

## Prova och publicera

Kör `python3 -m http.server 8000` och öppna `http://localhost:8000/`. Öppna inte HTML-filen direkt eftersom JSON-filerna hämtas via HTTP. Kör testerna med `node --test tests/*.test.js`.

Publicera filerna från repositoryts rot med GitHub Pages. Se [SETUP.md](SETUP.md) för publicering och hur den tidigare insamlingslösningen stängs av.

## Ändra quiz och texter

Alla frågor finns i `quiz/fragor.json`. Lägg till frågor i listan `fragor`; nya kategorinamn dyker automatiskt upp i valmenyn. Nivån måste vara exakt `Grön`, `Orange` eller `Violett`. Varje försök drar slumpmässigt högst fem olika frågor ur den valda kombinationen; finns färre används alla, och finns inga går det inte att starta.

Så här kan en fråga se ut:

```json
{
  "id": "karta-001",
  "kategori": "Kartan",
  "niva": "Grön",
  "fraga": "Vad hjälper kompassen dig att hitta?",
  "alternativ": ["Norr", "Starttiden", "Målets öppettid"],
  "rattSvar": 0,
  "forklaring": "Kompassnålen hjälper dig att hitta norr.",
  "support": "Fundera på vilken riktning kompassnålen visar.",
  "bild": "./bilder/kompass.png",
  "bildAlt": "En kompass",
  "kalla": "https://exempel.se/kalla"
}
```

Varje `id` måste vara unikt i hela filen och bestå av högst 100 bokstäver A–Z, siffror, bindestreck eller understreck. Kategorin är en icke-tom text på högst 100 tecken utan inledande eller avslutande blanksteg; använd samma stavning för frågor i samma kategori. `rattSvar` är indexet för rätt alternativ med början på 0. Använd 2–26 alternativ och högst 500 tecken i fråga, alternativ och förklaring.

`support` är valfri, icke-tom text på högst 500 tecken som visas vid fel svar i stället för standardtexten `felSvar` i `statisk-text.json`. Formulera den utan att avslöja rätt svar.

`bild` och `bildAlt` är valfria tillsammans: utelämna båda när ingen bild används. Bildsökvägen är relativ till webbplatsens rot, ska börja med `bilder/` eller `./bilder/` och får innehålla bokstäver A–Z, siffror, punkt, understreck, bindestreck och snedstreck, men inga `..`-segment. Lägg själva bildfilen på motsvarande plats; en sökväg i JSON skapar inte en bild. `bildAlt` är alternativtexten och ska beskriva bilden utan att avslöja svaret. Kontrollera att bilderna finns och får publiceras. `kalla` är valfri källinformation i JSON-filen och visas inte i appen.

När du ber ChatGPT skapa frågor: ge den ett exempel ovan och be om objekt med samma fält, unika ID:n, giltiga nivåer och bara bildsökvägar till bilder som faktiskt levereras separat. Lägg in objekten i `fragor` utan att ta bort befintliga frågor. Granska alla fakta, rätt svar, förklaringar och bildrättigheter innan publicering. De medföljande frågorna är exempel och behöver granskas.

Ändra appens texter i `statisk-text.json` och behåll fältnamnen. Använd `{nummer}` och `{antal}` i `fragaFramsteg`; `{forklaring}` i `rattSvar`; samt `{ratt}`, `{antal}` och `{procent}` i `resultatSammanfattning`. De ersätts med aktuella värden. Integritetssidans text redigeras separat i `intergrity.html`. Feltexter för oläsbara JSON-filer finns i `app.js`.
