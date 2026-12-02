const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("app.js", "utf8");
const context = vm.createContext({});
vm.runInContext(source.slice(source.indexOf("function validQuiz("), source.indexOf("function validStaticText(")), context);
vm.runInContext(source.slice(source.indexOf("function matchingQuestions("), source.indexOf("function updateSelection(")), context);
const bank = JSON.parse(fs.readFileSync("quiz/fragor.json", "utf8"));

test("frågebanken har giltiga nivåer, unika ID:n och giltiga bildsökvägar", () => {
  assert.ok(context.validQuiz(bank));
  for (const question of bank.fragor) {
    if (question.bild) assert.ok(fs.existsSync(question.bild), `Bilden för ${question.id} saknas: ${question.bild}`);
  }
  const { bild, bildAlt, ...question } = bank.fragor[0];
  assert.ok(!context.validQuiz({ ...bank, fragor: [question, question] }));
  assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, niva: "Blå" }] }));
  assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, bild: "bilder/../hemligt.png", bildAlt: "Bild" }] }));
  assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, bild: "bilder/karta.png" }] }));
  assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, bildAlt: "En karta" }] }));
  assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, bild: "https://example.com/karta.png", bildAlt: "Bild" }] }));
  assert.ok(context.validQuiz({ ...bank, fragor: [{ ...question, bild: "./bilder/isom-417.svg", bildAlt: "En grön cirkel med vit mitt.", kalla: "https://example.com" }] }));
  assert.ok(context.validQuiz({ ...bank, fragor: [{ ...question, bild: "bilder/karta.png", bildAlt: "En karta" }] }));
  assert.ok(context.validQuiz({ ...bank, fragor: [{ ...question, support: "Tänk på kartans färger." }] }));
  for (const support of ["", "  ", null, 3, "a".repeat(501)]) {
    assert.ok(!context.validQuiz({ ...bank, fragor: [{ ...question, support }] }));
  }
});

test("urvalet drar högst fem utan dubbletter och begränsas till kategori och nivå", () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ id: i, kategori: "Kartan", niva: i === 9 ? "Orange" : "Grön" }));
  const selected = context.selectQuestions(items, "Kartan", "Grön", () => 0);
  assert.equal(selected.length, 5);
  assert.equal(new Set(selected.map(q => q.id)).size, 5);
  assert.ok(selected.every(q => q.kategori === "Kartan" && q.niva === "Grön"));
  assert.equal(items[0].id, 0);
  assert.equal(context.selectQuestions(items, "Kartan", "Orange").length, 1);
  assert.equal(context.selectQuestions(items, "Kartan", "Violett").length, 0);
});

test("support visas bara vid fel svar och saknad support ger standardtext", () => {
  function answer(question, choice) {
    const buttons = Array.from({ length: 2 }, () => ({ disabled: false, classList: { add() {} } }));
    const elements = {
      answers: { querySelectorAll: () => buttons },
      feedback: { classList: { toggle() {} }, hidden: true },
      "next-button": { hidden: true }
    };
    const c = vm.createContext({ question, elements });
    vm.runInContext(`
      const $ = id => elements[id];
      let selected = null, questions = [question], index = 0, correctAnswers = 0;
      const staticText = { rattSvar: "Rätt! {forklaring}", felSvar: "Standardfel", seResultat: "Resultat" };
      function formatText(template, values) { return template.replace("{forklaring}", values.forklaring); }
      ${source.slice(source.indexOf("function selectAnswer("), source.indexOf('$("start-form").addEventListener'))}
    `, c);
    c.selectAnswer(choice);
    return elements.feedback.textContent;
  }

  const question = { rattSvar: 0, forklaring: "Förklaring", support: "En ledtråd" };
  assert.equal(answer(question, 1), "En ledtråd");
  assert.equal(answer({ rattSvar: 0, forklaring: "Förklaring" }, 1), "Standardfel");
  assert.equal(answer(question, 0), "Rätt! Förklaring");
});
