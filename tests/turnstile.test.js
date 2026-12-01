const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loader(initialTurnstile) {
  const source = fs.readFileSync("app.js", "utf8");
  const loadFunction = source.slice(source.indexOf("function loadTurnstile()"), source.indexOf("async function beginVerification()"));
  const scripts = [];
  const context = {
    window: { turnstile: initialTurnstile },
    document: {
      createElement: () => ({ remove() {} }),
      head: { append: script => scripts.push(script) }
    },
    setTimeout,
    clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(`let turnstileLoading = null;\n${loadFunction}`, context);
  return { context, scripts };
}

test("loads the API instead of treating a named DOM element as the Turnstile API", async () => {
  const { context, scripts } = loader({});
  const result = context.loadTurnstile();
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  context.window.turnstile = { render() {} };
  scripts[0].onload();
  await result;
});

test("rejects when the script loads without the Turnstile render API", async () => {
  const { context, scripts } = loader({});
  const result = context.loadTurnstile();
  scripts[0].onload();
  await assert.rejects(result, /Verifieringen kunde inte laddas/);
});
