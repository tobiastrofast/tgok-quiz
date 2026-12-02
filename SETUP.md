# Publicera TGOK Quiz

## Publicera webbplatsen

1. Lägg webbplatsens filer på publiceringsbranchen, normalt `main`. I GitHub-repositoryt öppnar du **Settings > Pages**, väljer **Deploy from a branch**, publiceringsbranchen och `/ (root)` och sparar.
2. Vänta på publiceringen och öppna HTTPS-adressen som GitHub visar. Om en egen domän används, kontrollera även den.
3. Genomför quizet, prova både rätt och fel svar samt knappen **Prova igen**. Kontrollera länken till integritetsinformationen och att inga e-postfält eller inskick finns.

Inga Google- eller Cloudflare-konton behövs för denna version av appen. Github Pages eller annan webbserver kan fortfarande logga tekniska uppgifter, exempelvis IP-adresser. Granska [integritetsinformationen](intergrity.html) mot den faktiska driftsmiljön innan publicering.

## Stäng den tidigare insamlingen

Att ta bort inskick från den nya webbplatsen stänger **inte** en tidigare publicerad Apps Script-webbapp. Dess gamla URL kan fortfarande anropas direkt.

1. Öppna det tidigare Apps Script-projektet och ta bort `TURNSTILE_SECRET` under **Projektinställningar > Script Properties**. Arkivera också alla aktiva webbappsdistributioner under **Deploy > Manage deployments**. Gör samma sak för eventuella separata testprojekt. Invänta pågående exekveringar och kontrollera att inga nya rader kan skapas.
2. Ta ställning till tidigare insamlade uppgifter i Google Sheets och eventuella kopior enligt föreningens integritets- och gallringsrutiner. De raderas inte automatiskt när appen ändras.
3. När den nya versionen publicerats, testa den publicerade adressen igen. En gammal version kan ligga kvar i en öppen webbläsare eller cache.
