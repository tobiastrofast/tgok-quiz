# TGOK Quiz

Ett svenskt, mobilanpassat orienteringsquiz för GitHub Pages. Deltagaren börjar på startsidan, får omedelbar återkoppling och kan prova igen. Frågor och startsidetexter ligger i JSON.

Quizet frågar inte efter e-post och skickar eller sparar inte svar eller resultat. Resultatet beräknas i webbläsaren. Webbhotellet kan däremot behandla tekniska uppgifter som IP-adresser; se [integritetsinformationen](intergrity.html).

## Prova och publicera

Kör `python3 -m http.server 8000` och öppna `http://localhost:8000/`. Öppna inte HTML-filen direkt eftersom JSON-filerna hämtas via HTTP. Kör testerna med `node --test tests/*.test.js`.

Publicera filerna från repositoryts rot med GitHub Pages. Se [SETUP.md](SETUP.md) för publicering och hur den tidigare insamlingslösningen stängs av.

## Ändra quiz och texter

Redigera `quiz/aktuellt.json`. Använd ett nytt, stabilt quiz-ID för varje nytt quiz och unika fråge-ID:n inom quizet. ID:n får innehålla bokstäverna A–Z, siffror, bindestreck och understreck, högst 100 tecken. `rattSvar` är indexet för rätt alternativ med början på 0. Det får finnas 1–50 frågor, 2–26 alternativ per fråga och högst 500 tecken i varje fråga eller alternativ. Kontrollera innehållet och rättigheterna innan publicering; de medföljande frågorna är exempel.

En valfri bild anges exempelvis som `"bild": { "src": "bilder/karttecken.png", "alt": "Beskrivning av bilden" }`. Lägg filen i `bilder`; sökvägen använder bokstäver, siffror, punkt, understreck, bindestreck och snedstreck. Alternativtexten ska beskriva bilden utan att avslöja svaret. Publicera endast bilder ni har rätt att använda.

Ändra startsidans texter i `startside-text.json` och behåll fältnamnen. `{antal}` i `quizInfo` ersätts med antalet frågor. Quizets titel och beskrivning finns i quizfilen. Texterna under frågorna och på resultatsidan finns i `app.js`. Ett nytt quiz publiceras genom att ändra filerna och publicera om webbplatsen; det finns ingen automatisk veckoschemaläggning.

## Omdömen

Djurnamnen är inspirerade av [Svensk Orienterings utvecklingsmärken](https://www.orientering.se/forening/foreningen/barn-ungdom/klubbaktiviteter-material/utvecklingsmarken/). Quizets egna gränser är 0–under 20 % Kotten, 20–under 40 % Igelkotten, 40–under 60 % Ugglan, 60–under 80 % Räven, 80–under 100 % Björnen och exakt 100 % Älgen. Gränserna baseras på den exakta andelen rätt, inte den avrundade procentsatsen som visas.

Detta är lekfulla quizomdömen, inte förbundets märken: utvecklingsmärkena bygger på orienteringsfärdigheter och övningar, inte på resultatet i detta quiz.
