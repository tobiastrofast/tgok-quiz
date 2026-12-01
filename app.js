"use strict";

const $ = id => document.getElementById(id);
let quiz;
let config;
let email = "";
let index = 0;
let responses = [];
let selected = null;
let submission;
let saving = false;
let widgetId = null;
let turnstileLoading = null;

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

function validConfig(data) {
  if (!data || typeof data.insamlingAktiv !== "boolean") return false;
  if (!data.insamlingAktiv) return true;
  try {
    const save = new URL(data.saveUrl);
    const privacy = new URL(data.integritetsUrl, location.href);
    return save.protocol === "https:" && save.hostname === "script.google.com" &&
      /^\/macros\/s\/[^/]+\/exec$/.test(save.pathname) && !save.search && !save.hash &&
      typeof data.turnstileSiteKey === "string" && data.turnstileSiteKey.trim().length > 0 &&
      typeof data.integritetsUrl === "string" && data.integritetsUrl.trim().length > 0 &&
      (privacy.protocol === "https:" || (privacy.origin === location.origin && privacy.protocol === "http:"));
  } catch {
    return false;
  }
}

function validStartText(data) {
  const fields = ["sidtitel", "logotypAlt", "namnForstaDel", "namnAndraDel", "slogan",
    "klubbnamn", "rubrik", "rubrikBetoning", "introduktion", "quizEtikett", "quizInfo",
    "epostEtikett", "epostExempel", "integritetPrototyp", "integritetAktiv",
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
    "intro-text": "introduktion", "quiz-label": "quizEtikett", "email-label": "epostEtikett",
    "start-button-text": "startknapp", "start-note": "startnotis",
    "footer-name": "sidfotNamn", "footer-text": "sidfotText"
  };
  for (const [id, field] of Object.entries(fields)) $(id).textContent = data[field];
  $("email").placeholder = data.epostExempel;
  $("privacy-text").textContent = config.insamlingAktiv ? data.integritetAktiv : data.integritetPrototyp;
  $("privacy-link-container").hidden = !config.insamlingAktiv;
  if (config.insamlingAktiv) $("privacy-link").href = config.integritetsUrl;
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
    const [quizData, startText, configData] = await Promise.all([
      loadJson("quiz/aktuellt.json"), loadJson("startside-text.json"), loadJson("config.json")
    ]);
    if (!validQuiz(quizData)) throw new Error("Quizfilen har ett ogiltigt format.");
    if (!validStartText(startText)) throw new Error("startside-text.json har ett ogiltigt format.");
    if (!validConfig(configData)) throw new Error("config.json har en ogiltig konfiguration.");
    if (configData.insamlingAktiv && !globalThis.crypto?.randomUUID) throw new Error("Webbläsaren kan inte skapa säkra försöks-ID:n.");
    quiz = quizData;
    config = configData;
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
  responses.push({ fragId: q.id, fraga: q.fraga, svar: q.alternativ[answerIndex], ratt: answerIndex === q.rattSvar });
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

function loadTurnstile() {
  if (typeof window.turnstile?.render === "function") return Promise.resolve();
  if (turnstileLoading) return turnstileLoading;
  turnstileLoading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = setTimeout(() => {
      script.remove();
      reject(new Error("Verifieringen tog för lång tid."));
    }, 15000);
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => {
      clearTimeout(timeout);
      if (typeof window.turnstile?.render === "function") resolve();
      else reject(new Error("Verifieringen kunde inte laddas."));
    };
    script.onerror = () => {
      clearTimeout(timeout);
      script.remove();
      reject(new Error("Verifieringen kunde inte laddas."));
    };
    document.head.append(script);
  }).catch(error => {
    turnstileLoading = null;
    throw error;
  });
  return turnstileLoading;
}

async function beginVerification() {
  if (saving) return;
  const attempt = submission;
  $("retry-save").hidden = true;
  $("save-status").textContent = "Kontrollerar att du inte är en robot …";
  try {
    await loadTurnstile();
    if (submission !== attempt) return;
    if (widgetId !== null) window.turnstile.remove(widgetId);
    widgetId = window.turnstile.render("#turnstile-widget", {
      sitekey: config.turnstileSiteKey,
      action: "quiz_submit",
      callback: token => { if (submission === attempt) saveResult(token); },
      "error-callback": () => { if (submission === attempt && !saving) verificationError(); },
      "expired-callback": () => { if (submission === attempt && !saving) verificationError(); }
    });
  } catch {
    if (submission === attempt) verificationError();
  }
}

function verificationError() {
  $("save-status").textContent = "Verifieringen misslyckades. Försök igen.";
  $("retry-save").hidden = false;
}

async function saveResult(token) {
  if (saving) return;
  saving = true;
  $("retry-save").hidden = true;
  $("save-status").textContent = "Sparar ditt deltagande …";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(config.saveUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...submission, token }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (result.status !== "ok") throw new Error(result.message || "Okänt serverfel");
    $("save-status").textContent = "Ditt deltagande har sparats. Tack!";
    if (widgetId !== null) window.turnstile.remove(widgetId);
    widgetId = null;
  } catch (error) {
    $("save-status").textContent = "Det gick inte att bekräfta att svaret sparades. Du kan försöka igen.";
    $("retry-save").hidden = false;
  } finally {
    clearTimeout(timeout);
    saving = false;
  }
}

$("start-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!quiz) return;
  email = $("email").value.trim();
  index = 0;
  responses = [];
  show("game");
  renderQuestion();
});

$("next-button").addEventListener("click", () => {
  if (selected === null) return;
  index++;
  if (index < quiz.fragor.length) return renderQuestion();
  show("result");
  const correct = responses.filter(response => response.ratt).length;
  $("result-summary").textContent = `Du klarade ${correct} av ${quiz.fragor.length} frågor. Varje försök räknas!`;
  $("result-title").focus();
  $("retry-save").hidden = true;
  if (!config.insamlingAktiv) {
    $("save-status").textContent = "Prototypläge: ditt försök har inte sparats.";
    return;
  }
  submission = { forsokId: crypto.randomUUID(), quizId: quiz.id, epost: email, svar: responses };
  beginVerification();
});
$("retry-save").addEventListener("click", beginVerification);
$("restart").addEventListener("click", () => {
  if (saving) return;
  if (widgetId !== null) {
    window.turnstile.remove(widgetId);
    widgetId = null;
  }
  submission = null;
  $("turnstile-widget").replaceChildren();
  show("start");
  $("start-button").focus();
});
loadStart();
