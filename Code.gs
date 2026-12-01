// Ange SPREADSHEET_ID, TURNSTILE_SECRET och TURNSTILE_HOSTNAME i Script Properties.
const SHEET_NAME = "Svar";
const MAX_BODY_BYTES = 30000;
const TURNSTILE_ACTION = "quiz_submit";

function doPost(e) {
  try {
    if (!e || !e.postData || typeof e.postData.contents !== "string" ||
        e.postData.length > MAX_BODY_BYTES ||
        Utilities.newBlob(e.postData.contents).getBytes().length > MAX_BODY_BYTES) {
      throw new Error("Ogiltig förfrågan.");
    }
    const data = JSON.parse(e.postData.contents);
    validateSubmission(data);
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty("TURNSTILE_SECRET");
    const hostname = properties.getProperty("TURNSTILE_HOSTNAME");
    const spreadsheetId = properties.getProperty("SPREADSHEET_ID");
    if (!secret || !hostname || !spreadsheetId) throw new Error("Servern är inte konfigurerad.");

    const verification = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "post",
      payload: { secret: secret, response: data.token },
      muteHttpExceptions: true
    });
    if (verification.getResponseCode() !== 200) throw new Error("Verifieringen är inte tillgänglig.");
    const result = JSON.parse(verification.getContentText());
    if (result.success !== true || result.hostname !== hostname || result.action !== TURNSTILE_ACTION) {
      throw new Error("Verifieringen misslyckades.");
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(SHEET_NAME);
      if (!sheet) throw new Error("Svarbladet saknas.");
      const ids = sheet.getLastRow() > 1 ? sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues().flat() : [];
      if (ids.includes(data.forsokId)) return json({ status: "ok" });
      // Text kan annars tolkas som en formel av kalkylarket.
      const safe = value => "'" + value;
      const now = new Date();
      const rows = data.svar.map(s => [now, safe(data.forsokId), safe(data.quizId), safe(data.epost),
        safe(s.fragId), safe(s.fraga), safe(s.svar), s.ratt]);
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      return json({ status: "ok" });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error("Inskick avvisades eller kunde inte sparas.");
    return json({ status: "error", message: "Det gick inte att verifiera eller spara försöket." });
  }
}

function validateSubmission(data) {
  const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  const id = value => text(value, 100) && /^[a-zA-Z0-9_-]+$/.test(value);
  if (!data || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.forsokId) ||
      !id(data.quizId) || !text(data.epost, 254) || !/^[^\s@]+@[^\s@]+$/.test(data.epost) ||
      !text(data.token, 2048) || !Array.isArray(data.svar) || data.svar.length < 1 || data.svar.length > 50 ||
      !data.svar.every(s => s && id(s.fragId) && text(s.fraga, 500) && text(s.svar, 500) && typeof s.ratt === "boolean") ||
      new Set(data.svar.map(s => s.fragId)).size !== data.svar.length) {
    throw new Error("Ogiltiga svar.");
  }
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
