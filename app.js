"use strict";

const $ = id => document.getElementById(id);
let quiz;
let questions = [];
let staticText;
let index = 0;
let correctAnswers = 0;
let selected = null;

function show(section) {
  for (const id of ["start", "game", "result"]) $(id).hidden = id !== section;
}

function validQuiz(data) {
  const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  const id = value => text(value, 100) && /^[a-zA-Z0-9_-]+$/.test(value);
  return data && text(data.beskrivning, 500) && Array.isArray(data.fragor) && data.fragor.length > 0 &&
    new Set(data.fragor.map(q => q && q.id)).size === data.fragor.length &&
    data.fragor.every(q => q && id(q.id) && text(q.kategori, 100) &&
      q.kategori === q.kategori.trim() && ["Grön", "Orange", "Violett"].includes(q.niva) &&
      text(q.fraga, 500) && text(q.forklaring, 500) &&
      (q.support === undefined || text(q.support, 500)) &&
      Array.isArray(q.alternativ) && q.alternativ.length >= 2 && q.alternativ.length <= 26 &&
      q.alternativ.every(a => text(a, 500)) &&
      Number.isInteger(q.rattSvar) && q.rattSvar >= 0 && q.rattSvar < q.alternativ.length &&
      ((q.bild === undefined && q.bildAlt === undefined) ||
        (text(q.bild, 500) && text(q.bildAlt, 500) &&
          /^(?:\.\/)?bilder\/[a-zA-Z0-9_./-]+$/.test(q.bild) && !q.bild.split("/").includes(".."))));
}

function validStaticText(data) {
  const fields = ["sidtitel", "logotypAlt", "namnForstaDel", "namnAndraDel", "slogan",
    "rubrik", "rubrikBetoning", "introduktion", "quizEtikett",
    "integritet",
    "startknapp", "sidfotNamn", "sidfotText",
    "framstegEtikett", "fragaFramsteg", "rattSvar", "felSvar", "nastaFraga", "seResultat",
    "resultatEtikett", "resultatRubrik", "resultatSammanfattning", "provaIgen",
    "kategoriEtikett", "nivaEtikett", "ingaFragor"];
  return data && fields.every(field => typeof data[field] === "string") &&
    Array.isArray(data.fordelar) &&
    data.fordelar.every(item => item && typeof item.symbol === "string" && typeof item.text === "string");
}

function formatText(template, values) {
  return template.replace(/\{([a-z]+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match);
}

function renderStaticText(data) {
  document.title = data.sidtitel;
  $("logo").alt = data.logotypAlt;
  const fields = {
    "brand-first": "namnForstaDel", "brand-second": "namnAndraDel", tagline: "slogan",
    "intro-heading": "rubrik", "intro-highlight": "rubrikBetoning",
    "intro-text": "introduktion", "quiz-label": "quizEtikett", "privacy-text": "integritet",
    "start-button-text": "startknapp",
    "footer-name": "sidfotNamn", "footer-text": "sidfotText",
    "result-label": "resultatEtikett", "result-title": "resultatRubrik",
    restart: "provaIgen", "category-label": "kategoriEtikett", "level-label": "nivaEtikett"
  };
  for (const [id, field] of Object.entries(fields)) $(id).textContent = data[field];
  document.querySelector(".progress-track").setAttribute("aria-label", data.framstegEtikett);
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
    const [quizData, textData] = await Promise.all([
      loadJson("quiz/fragor.json"), loadJson("statisk-text.json")
    ]);
    if (!validQuiz(quizData)) throw new Error("Quizfilen har ett ogiltigt format.");
    if (!validStaticText(textData)) throw new Error("statisk-text.json har ett ogiltigt format.");
    quiz = quizData;
    staticText = textData;
    renderStaticText(staticText);
    $("quiz-description").textContent = quiz.beskrivning;
    setOptions("category", [...new Set(quiz.fragor.map(q => q.kategori))]);
    setOptions("level", ["Grön", "Orange", "Violett"]);
    updateSelection();
  } catch (error) {
    $("error").textContent = `Sidan kunde inte laddas: ${error.message} Öppna sidan via en webbserver, inte direkt som en fil.`;
    $("error").hidden = false;
  }
}

function setOptions(id, values) {
  $(id).replaceChildren(...values.map(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    return option;
  }));
}

function matchingQuestions(bank, category, level) {
  return bank.filter(q => q.kategori === category && q.niva === level);
}

function selectQuestions(bank, category, level, random = Math.random) {
  const selectedQuestions = matchingQuestions(bank, category, level);
  for (let i = selectedQuestions.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [selectedQuestions[i], selectedQuestions[j]] = [selectedQuestions[j], selectedQuestions[i]];
  }
  return selectedQuestions.slice(0, 5);
}

function updateSelection() {
  const hasQuestions = matchingQuestions(quiz.fragor, $("category").value, $("level").value).length > 0;
  $("selection-status").textContent = hasQuestions ? "" : staticText.ingaFragor;
  $("selection-status").hidden = hasQuestions;
  $("start-button").disabled = !hasQuestions;
}

$("category").addEventListener("change", updateSelection);
$("level").addEventListener("change", updateSelection);

function renderQuestion() {
  const q = questions[index];
  const percent = Math.round(index / questions.length * 100);
  $("progress-text").textContent = formatText(staticText.fragaFramsteg, { nummer: index + 1, antal: questions.length });
  $("progress-percent").textContent = `${percent} %`;
  $("progress-fill").style.width = `${percent}%`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", percent);
  $("question-theme").textContent = `${q.kategori} · ${q.niva}`;
  $("question-text").textContent = q.fraga;
  const image = $("question-image");
  image.hidden = !q.bild;
  if (q.bild) {
    image.src = q.bild;
    image.alt = q.bildAlt;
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
  const q = questions[index];
  selected = answerIndex;
  if (answerIndex === q.rattSvar) correctAnswers++;
  const buttons = $("answers").querySelectorAll("button");
  buttons.forEach(button => { button.disabled = true; });
  buttons[answerIndex].classList.add(answerIndex === q.rattSvar ? "selected" : "wrong");
  const correct = answerIndex === q.rattSvar;
  $("feedback").textContent = correct ? formatText(staticText.rattSvar, { forklaring: q.forklaring }) : (q.support ?? staticText.felSvar);
  $("feedback").classList.toggle("incorrect", !correct);
  $("feedback").hidden = false;
  $("next-button").textContent = index === questions.length - 1 ? staticText.seResultat : staticText.nastaFraga;
  $("next-button").hidden = false;
}

$("start-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!quiz) return;
  questions = selectQuestions(quiz.fragor, $("category").value, $("level").value);
  if (!questions.length) {
    updateSelection();
    return;
  }
  index = 0;
  correctAnswers = 0;
  show("game");
  renderQuestion();
});

$("next-button").addEventListener("click", () => {
  if (selected === null) return;
  index++;
  if (index < questions.length) return renderQuestion();
  show("result");
  const percent = Math.round(correctAnswers / questions.length * 100);
  $("result-summary").textContent = formatText(staticText.resultatSammanfattning, {
    ratt: correctAnswers, antal: questions.length, procent: percent
  });
  $("result-title").focus();
});
$("restart").addEventListener("click", () => {
  show("start");
  $("start-button").focus();
});
loadStart();
