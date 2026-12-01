const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function setup(options = {}) {
  const rows = [];
  let fetches = 0;
  const properties = {
    SPREADSHEET_ID: "sheet-id",
    TURNSTILE_SECRET: "secret",
    TURNSTILE_HOSTNAME: "example.github.io",
    ...options.properties
  };
  const sheet = {
    getLastRow: () => rows.length + 1,
    getRange: (row, column, count, width) => ({
      getValues: () => rows.map(item => [item[1].slice(1)]),
      setValues: values => rows.push(...values)
    })
  };
  const context = {
    console: { error() {} },
    Utilities: { newBlob: text => ({ getBytes: () => Buffer.from(text) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties[key] }) },
    UrlFetchApp: { fetch: (url, request) => {
      fetches++;
      assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
      assert.equal(request.payload.secret, "secret");
      return {
        getResponseCode: () => options.httpStatus || 200,
        getContentText: () => JSON.stringify(options.verification || {
          success: true, hostname: "example.github.io", action: "quiz_submit"
        })
      };
    } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }) },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: text => ({ setMimeType: () => text })
    }
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync("Code.gs", "utf8"), context);
  return {
    rows,
    get fetches() { return fetches; },
    post(data) {
      const contents = JSON.stringify(data);
      return JSON.parse(context.doPost({ postData: { contents, length: Buffer.byteLength(contents) } }));
    }
  };
}

function attempt() {
  return {
    forsokId: "12345678-1234-4234-8234-123456789abc",
    quizId: "quiz-1",
    epost: "person@example.se",
    token: "verified-token",
    svar: [{ fragId: "one", fraga: "Fråga?", svar: "=1+1", ratt: false }]
  };
}

test("valid submissions are verified, escaped and deduplicated after fresh verification", () => {
  const server = setup();
  assert.equal(server.post(attempt()).status, "ok");
  assert.equal(server.rows.length, 1);
  assert.equal(server.rows[0][6], "'=1+1");
  assert.equal(server.post({ ...attempt(), token: "new-token" }).status, "ok");
  assert.equal(server.rows.length, 1);
  assert.equal(server.fetches, 2);
});

test("invalid verification, hostname, action and unavailable verification never write", () => {
  for (const options of [
    { verification: { success: false } },
    { verification: { success: true, hostname: "other.example", action: "quiz_submit" } },
    { verification: { success: true, hostname: "example.github.io", action: "other" } },
    { httpStatus: 500 },
    { properties: { TURNSTILE_SECRET: "" } }
  ]) {
    const server = setup(options);
    assert.equal(server.post(attempt()).status, "error");
    assert.equal(server.rows.length, 0);
  }
});

test("invalid and oversized submissions are rejected before verification", () => {
  for (const data of [
    { ...attempt(), token: "" },
    { ...attempt(), epost: "not-an-email" },
    { ...attempt(), forsokId: "bad" },
    { ...attempt(), svar: [attempt().svar[0], attempt().svar[0]] },
    { ...attempt(), svar: Array.from({ length: 51 }, (_, i) => ({ ...attempt().svar[0], fragId: `q${i}` })) },
    { ...attempt(), svar: [{ ...attempt().svar[0], fraga: "å".repeat(16000) }] }
  ]) {
    const server = setup();
    assert.equal(server.post(data).status, "error");
    assert.equal(server.fetches, 0);
    assert.equal(server.rows.length, 0);
  }
});
