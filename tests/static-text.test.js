const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("app.js", "utf8");
const start = source.indexOf("function validStaticText(");
const end = source.indexOf("function renderStaticText(", start);
const context = vm.createContext({});
vm.runInContext(source.slice(start, end), context);

test("statisk text kräver etiketter för kategori och nivå", () => {
  const data = JSON.parse(fs.readFileSync("statisk-text.json", "utf8"));
  assert.ok(context.validStaticText(data));
  delete data.nivaEtikett;
  assert.ok(!context.validStaticText(data));
});

test("platshållare ersätts med värden utan att tolka text som ersättningsuttryck", () => {
  assert.equal(context.formatText("{ratt}/{antal}: {procent} % - {forklaring}", {
    ratt: 2, antal: 3, procent: "66,7", forklaring: "$&"
  }), "2/3: 66,7 % - $&");
  assert.equal(context.formatText("{saknas}", {}), "{saknas}");
});
