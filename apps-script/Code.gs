/**
 * PELUK MANTAN — Apps Script backend prototype v0.3
 * DEMO ONLY. Do not store actual population identifiers or sensitive data.
 * First run setupDemoDatabase() from the Apps Script editor.
 */

const APP_NAME = "PELUK MANTAN";
const APP_VERSION = "0.3.3";
const PROP_DB_ID = "PELUK_MANTAN_DEMO_SPREADSHEET_ID";
const SHEET_CASES = "Cases";
const HEADERS = ["id", "name", "category", "region", "need", "status", "companion", "reporter", "date", "notes", "updatedAt"];
const STATUSES = ["Baru", "Diverifikasi", "Menunggu petugas", "Dijadwalkan", "Pendampingan", "Dalam proses Dukcapil", "Selesai", "Terkendala"];
const REGIONS = ["Kota Tanjungpinang", "Kota Batam", "Kabupaten Bintan", "Kabupaten Karimun", "Kabupaten Natuna", "Kabupaten Lingga", "Kabupaten Kepulauan Anambas"];

/**
 * Run once manually from the editor to create a spreadsheet for dummy data.
 * The returned spreadsheet URL is visible only in the Apps Script execution.
 */
function setupDemoDatabase() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(PROP_DB_ID);
  let ss;

  if (id) {
    try { ss = SpreadsheetApp.openById(id); }
    catch (err) { id = ""; }
  }

  if (!id) {
    ss = SpreadsheetApp.create("PELUK MANTAN — DATABASE SIMULASI");
    props.setProperty(PROP_DB_ID, ss.getId());
  }

  let sheet = ss.getSheetByName(SHEET_CASES);
  if (!sheet) sheet = ss.insertSheet(SHEET_CASES);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#0d6b52").setFontColor("#ffffff");
  }

  Logger.log("Database simulasi siap: " + ss.getUrl());
  return { ok: true, app: APP_NAME, version: APP_VERSION, spreadsheetUrl: ss.getUrl() };
}

/**
 * GET endpoints:
 *   ?action=ping&callback=...
 *   ?action=listCases&callback=...
 * JSONP is used by the static GitHub Pages frontend for GET requests.
 */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = String(params.action || "ping");
  let result;

  try {
    if (action === "ping") {
      const id = PropertiesService.getScriptProperties().getProperty(PROP_DB_ID);
      let ready = false;
      if (id) {
        try {
          const ss = SpreadsheetApp.openById(id);
          ready = !!ss.getSheetByName(SHEET_CASES);
        } catch (ignored) { ready = false; }
      }
      result = {
        ok: true, app: APP_NAME, version: APP_VERSION, mode: "SIMULATION_ONLY",
        databaseReady: ready,
        message: ready ? "Database simulasi siap." : "Jalankan setupDemoDatabase() pada Apps Script."
      };
    } else if (action === "upsertCase") {
      // JSONP GET dipakai oleh frontend statis agar hasil simpan dapat dibaca browser.
      // Endpoint ini hanya untuk data sintetis pada prototipe.
      const rawPayload = String(params.payload || "");
      if (!rawPayload || rawPayload.length > 20000) throw new Error("Payload kosong atau terlalu besar.");
      const body = JSON.parse(rawPayload);
      if (!body || !body.case) throw new Error("Data kasus tidak ditemukan pada payload.");
      const record = validateDemoCase_(body.case);
      const saved = upsertCase_(record);
      result = { ok: true, app: APP_NAME, version: APP_VERSION, caseId: saved.id, message: "Kasus simulasi tersimpan." };
    } else if (action === "listCases") {
      result = { ok: true, app: APP_NAME, version: APP_VERSION, cases: listCases_() };
    } else {
      result = { ok: false, error: "Aksi GET tidak dikenal." };
    }
  } catch (err) {
    result = { ok: false, error: safeError_(err) };
  }

  const callback = String(params.callback || "");
  if (callback) {
    if (!/^[A-Za-z_$][0-9A-Za-z_$\.]{0,80}$/.test(callback)) {
      return ContentService.createTextOutput("/* Invalid callback */").setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    const json = JSON.stringify(result).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    return ContentService.createTextOutput(callback + "(" + json + ");").setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return jsonOutput_(result);
}

/**
 * POST endpoint. The PWA sends JSON as text/plain to avoid a browser preflight.
 * Only synthetic demo-shaped records are accepted.
 */
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw || raw.length > 20000) throw new Error("Payload kosong atau terlalu besar.");
    const body = JSON.parse(raw);
    if (body.action !== "upsertCase") throw new Error("Aksi POST tidak dikenal.");

    const record = validateDemoCase_(body.case);
    const saved = upsertCase_(record);
    return jsonOutput_({ ok: true, app: APP_NAME, version: APP_VERSION, caseId: saved.id, message: "Kasus simulasi tersimpan." });
  } catch (err) {
    return jsonOutput_({ ok: false, error: safeError_(err) });
  }
}

function listCases_() {
  const sheet = getCasesSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values.filter(row => String(row[0] || "").trim() !== "").map(row => {
    const record = {};
    HEADERS.forEach((header, index) => {
      if (header !== "updatedAt") record[header] = String(row[index] == null ? "" : row[index]);
    });
    return record;
  });
}

function upsertCase_(record) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getCasesSheet_();
    const lastRow = sheet.getLastRow();
    let targetRow = -1;
    if (lastRow >= 2) {
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
      for (let i = 0; i < ids.length; i++) {
        if (ids[i][0] === record.id) { targetRow = i + 2; break; }
      }
    }
    const row = HEADERS.map(header => header === "updatedAt" ? new Date().toISOString() : (record[header] || ""));
    if (targetRow > 0) sheet.getRange(targetRow, 1, 1, HEADERS.length).setValues([row]);
    else sheet.appendRow(row);
    return record;
  } finally {
    lock.releaseLock();
  }
}

function validateDemoCase_(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Data kasus tidak valid.");
  const allowed = HEADERS.filter(key => key !== "updatedAt");
  Object.keys(input).forEach(key => {
    if (allowed.indexOf(key) === -1) throw new Error("Kolom tidak diizinkan pada prototipe: " + key);
  });

  const record = {};
  allowed.forEach(key => {
    const value = input[key] == null ? "" : String(input[key]).trim();
    if (value.length > (key === "notes" ? 500 : 160)) throw new Error("Panjang kolom melebihi batas: " + key);
    record[key] = value;
  });

  if (!/^PM-\d{4}-[A-Z0-9-]{3,15}$/i.test(record.id)) throw new Error("Nomor kasus tidak sesuai format simulasi.");
  if (!/^(Warga|Anak|Inisial|Contoh|Test|Simulasi)\b/i.test(record.name)) {
    throw new Error("Gunakan nama samaran seperti Warga A atau Inisial B. Nama asli tidak diizinkan pada prototipe.");
  }
  if (REGIONS.indexOf(record.region) === -1) throw new Error("Wilayah tidak ada dalam daftar contoh Kepulauan Riau.");
  if (STATUSES.indexOf(record.status) === -1) throw new Error("Status kasus tidak dikenal.");
  if (!record.category || !record.need) throw new Error("Kategori dan kebutuhan layanan wajib diisi.");

  const combined = [record.name, record.reporter, record.companion, record.notes].join(" ");
  if (/\b(NIK|NOMOR\s*KK|NO\.?\s*KK|ALAMAT\s*LENGKAP|DIAGNOSIS|REKAM\s*MEDIS)\b/i.test(combined)) {
    throw new Error("Jangan masukkan identitas kependudukan, alamat rinci, atau informasi kesehatan.");
  }
  if (/\d{8,}/.test(combined)) throw new Error("Deretan angka panjang terdeteksi. Jangan masukkan NIK, nomor KK, nomor telepon, atau identitas.");
  return record;
}

function getCasesSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_DB_ID);
  if (!id) throw new Error("Database belum disiapkan. Jalankan setupDemoDatabase() terlebih dahulu.");
  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(SHEET_CASES);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_CASES);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function safeError_(err) {
  const message = err && err.message ? String(err.message) : "Terjadi kesalahan.";
  return message.slice(0, 300);
}
