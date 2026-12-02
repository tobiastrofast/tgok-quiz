const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("app.js", "utf8");
const start = source.indexOf("function resultRating(");
const end = source.indexOf('$("start-form")', start);
const context = vm.createContext({});
vm.runInContext(source.slice(start, end), context);

test("quizomdömet följer den exakta andelen rätt vid varje gräns", () => {
  for (const [correct, expected] of [
    [0, "Kotten"], [19, "Kotten"], [20, "Igelkotten"], [39, "Igelkotten"],
    [40, "Ugglan"], [59, "Ugglan"], [60, "Räven"], [79, "Räven"],
    [80, "Björnen"], [99, "Björnen"], [100, "Älgen"]
  ]) {
    assert.equal(context.resultRating(correct, 100).animal, expected);
  }
  assert.equal(context.resultRating(1, 3).animal, "Igelkotten");
  assert.equal(context.resultRating(2, 3).animal, "Räven");
  assert.equal(context.resultRating(199, 200).animal, "Björnen");
});
