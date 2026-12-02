"use strict";

const $ = id => document.getElementById(id);
let quiz;
let index = 0;
let correctAnswers = 0;
let selected = null;

function show(section) {
  for (const id of ["start", "game", "result"]) $(id).hidden = id !== section;
}

function validQuiz(data) {
  const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  const id = value => text(value, 100) && /^[a-zA-Z0-9_-]+$/.test(value);
  return data && id(data.id) && text(data.titel, 500) &&
    text(data.beskrivning, 500) && Array.isArray(data.fragor) && data.fragor.length > 0 && data.fragor.length <= 50 &&
    new Set(data.fragor.map(q => q && q.id)).size === data.fragor.length &&
    data.fragor.every(q => q && id(q.id) && text(q.tema, 500) &&
      text(q.fraga, 500) && text(q.forklaring, 500) &&
      Array.isArray(q.alternativ) && q.alternativ.length >= 2 && q.alternativ.length <= 26 &&
      q.alternativ.every(a => text(a, 500)) &&
      Number.isInteger(q.rattSvar) && q.rattSvar >= 0 && q.rattSvar < q.alternativ.length &&
      (!q.bild || (text(q.bild.src, 500) && text(q.bild.alt, 500) &&
        /^bilder\/[a-zA-Z0-9_./-]+$/.test(q.bild.src) && !q.bild.src.split("/").includes(".."))));
}

function validStartText(data) {
  const fields = ["sidtitel", "logotypAlt", "namnForstaDel", "namnAndraDel", "slogan",
    "klubbnamn", "rubrik", "rubrikBetoning", "introduktion", "quizEtikett", "quizInfo",
    "integritet",
    "startknapp", "startnotis", "sidfotNamn", "sidfotText"];
  return data && fields.every(field => typeof data[field] === "string") &&
    Array.isArray(data.fordelar) &&
    data.fordelar.every(item => item && typeof item.symbol === "string" && typeof item.text === "string");
}

function renderStartText(data) {
  document.title = data.sidtitel;
  $("logo").alt = data.logotypAlt;
  const fields = {
    "brand-first": "namnForstaDel", "brand-second": "namnAndraDel", tagline: "slogan",
    "club-name": "klubbnamn", "intro-heading": "rubrik", "intro-highlight": "rubrikBetoning",
    "intro-text": "introduktion", "quiz-label": "quizEtikett", "privacy-text": "integritet",
    "start-button-text": "startknapp", "start-note": "startnotis",
    "footer-name": "sidfotNamn", "footer-text": "sidfotText"
  };
  for (const [id, field] of Object.entries(fields)) $(id).textContent = data[field];
  $("quiz-meta").textContent = data.quizInfo.replaceAll("{antal}", quiz.fragor.length);
  $("features").replaceChildren(...data.fordelar.map(item => {
    const row = document.createElement("div");
    const symbol = document.createElement("span");
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = item.symbol;
    row.append(symbol, document.createTextNode(` ${item.text}`));
    return row;
  }));
}

async function loadStart() {
  try {
    const loadJson = async path => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`${path} kunde inte hämtas (HTTP ${response.status}).`);
      try {
        return await response.json();
      } catch {
        throw new Error(`${path} innehåller inte giltig JSON.`);
      }
    };
    const [quizData, startText] = await Promise.all([
      loadJson("quiz/aktuellt.json"), loadJson("startside-text.json")
    ]);
    if (!validQuiz(quizData)) throw new Error("Quizfilen har ett ogiltigt format.");
    if (!validStartText(startText)) throw new Error("startside-text.json har ett ogiltigt format.");
    quiz = quizData;
    renderStartText(startText);
    $("quiz-title").textContent = quiz.titel;
    $("quiz-description").textContent = quiz.beskrivning;
    $("start-button").disabled = false;
  } catch (error) {
    $("error").textContent = `Sidan kunde inte laddas: ${error.message} Öppna sidan via en webbserver, inte direkt som en fil.`;
    $("error").hidden = false;
    $("quiz-title").textContent = "Quizet är inte tillgängligt";
  }
}

function renderQuestion() {
  const q = quiz.fragor[index];
  const percent = Math.round(index / quiz.fragor.length * 100);
  $("progress-text").textContent = `Fråga ${index + 1} av ${quiz.fragor.length}`;
  $("progress-percent").textContent = `${percent} %`;
  $("progress-fill").style.width = `${percent}%`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", percent);
  $("question-theme").textContent = q.tema;
  $("question-text").textContent = q.fraga;
  const image = $("question-image");
  image.hidden = !q.bild;
  if (q.bild) {
    image.src = q.bild.src;
    image.alt = q.bild.alt;
  } else {
    image.removeAttribute("src");
    image.alt = "";
  }
  $("answers").replaceChildren();
  $("feedback").hidden = true;
  $("feedback").className = "feedback";
  $("next-button").hidden = true;
  selected = null;
  q.alternativ.forEach((answer, answerIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer";
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = String.fromCharCode(65 + answerIndex);
    button.append(letter, document.createTextNode(answer));
    button.addEventListener("click", () => selectAnswer(answerIndex));
    $("answers").append(button);
  });
  $("question-text").focus();
}

function selectAnswer(answerIndex) {
  if (selected !== null) return;
  const q = quiz.fragor[index];
  selected = answerIndex;
  if (answerIndex === q.rattSvar) correctAnswers++;
  const buttons = $("answers").querySelectorAll("button");
  buttons.forEach(button => { button.disabled = true; });
  buttons[answerIndex].classList.add(answerIndex === q.rattSvar ? "selected" : "wrong");
  const correct = answerIndex === q.rattSvar;
  $("feedback").textContent = correct ? `Rätt! ${q.forklaring}` : "Tyvärr valde du fel svar.";
  $("feedback").classList.toggle("incorrect", !correct);
  $("feedback").hidden = false;
  $("next-button").textContent = index === quiz.fragor.length - 1 ? "Se resultat →" : "Nästa fråga →";
  $("next-button").hidden = false;
}

function resultRating(correct, total) {
  const ratio = correct / total;
  if (ratio === 1) return { animal: "Älgen", message: "Alla rätt! Vilket fint quizresultat!" };
  if (ratio >= 0.8) return { animal: "Björnen", message: "Riktigt bra jobbat! Du hittade många rätt." };
  if (ratio >= 0.6) return { animal: "Räven", message: "Bra jobbat! Du hittade många rätt på vägen." };
  if (ratio >= 0.4) return { animal: "Ugglan", message: "Bra kämpat! Du har upptäckt flera saker." };
  if (ratio >= 0.2) return { animal: "Igelkotten", message: "Bra kämpat! Fortsätt upptäcka och prova igen." };
  return { animal: "Kotten", message: "Bra att du var med! Varje försök är en chans att lära sig något nytt." };
}

$("start-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!quiz) return;
  index = 0;
  correctAnswers = 0;
  show("game");
  renderQuestion();
});

$("next-button").addEventListener("click", () => {
  if (selected === null) return;
  index++;
  if (index < quiz.fragor.length) return renderQuestion();
  show("result");
  const percent = Math.round(correctAnswers / quiz.fragor.length * 1000) / 10;
  const rating = resultRating(correctAnswers, quiz.fragor.length);
  $("result-summary").textContent = `Du fick ${correctAnswers} av ${quiz.fragor.length} rätt (${percent.toLocaleString("sv-SE")} %).`;
  $("result-rating").textContent = rating.animal;
  $("result-message").textContent = rating.message;
  $("result-title").focus();
});
$("restart").addEventListener("click", () => {
  show("start");
  $("start-button").focus();
});
loadStart();
