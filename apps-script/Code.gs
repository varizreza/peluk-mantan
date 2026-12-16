/**
 * PELUK MANTAN — Backend Apps Script v1.0
 * NIK disimpan terenkripsi; kuncinya ada di Script Properties, bukan di spreadsheet.
 * Jangan bagikan spreadsheet maupun akses editor project ini.
 *
 * Jalankan setupDatabase() dari editor (juga setelah memperbarui kode). Akun superadmin dan sandi
 * sementaranya tampil di Execution log.
 */

const APP_NAME = "PELUK MANTAN";
const APP_VERSION = "1.0.0";
const PROP_DB_ID = "PELUK_MANTAN_DEMO_SPREADSHEET_ID";
const SHEET_CASES = "Cases";
const SHEET_USERS = "Users";
const SHEET_AUDIT = "Audit";
const AUDIT_HEADERS = ["at", "username", "action", "target", "result"];
const PROP_KEY = "PELUK_MANTAN_SECRET";

// Kolom baru ditambahkan di belakang agar data v0.3 tetap terbaca.
const CASE_HEADERS = ["id", "name", "category", "region", "need", "status", "companion", "reporter", "date", "notes", "updatedAt",
  "priority", "dueDate", "visitDate", "companionUser", "createdBy", "rev", "history", "nikEnc", "nikLast4"];
const USER_HEADERS = ["username", "name", "role", "region", "active", "salt", "hash", "mustChange", "pinSalt", "pinHash"];

const STATUSES = ["Baru", "Diverifikasi", "Menunggu petugas", "Dijadwalkan", "Pendampingan", "Dalam proses Dukcapil", "Selesai", "Terkendala"];
const PRIORITIES = ["Normal", "Tinggi", "Mendesak"];
const REGIONS = ["Kota Tanjungpinang", "Kota Batam", "Kabupaten Bintan", "Kabupaten Karimun", "Kabupaten Natuna", "Kabupaten Lingga", "Kabupaten Kepulauan Anambas"];
const ROLES = ["admin_provinsi", "admin_kabkota", "petugas", "desa"];

const SESSION_SECONDS = 21600; // batas maksimum CacheService: 6 jam
const HASH_ROUNDS = 1000;
const MAX_LOGIN_FAILS = 5;
const MAX_HISTORY = 40;

function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(PROP_DB_ID);
  let ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create("PELUK MANTAN — DATABASE (RAHASIA)");
    props.setProperty(PROP_DB_ID, ss.getId());
  }
  ensureSheet_(ss, SHEET_CASES, CASE_HEADERS);
  const users = ensureSheet_(ss, SHEET_USERS, USER_HEADERS);

  ensureSheet_(ss, SHEET_AUDIT, AUDIT_HEADERS);
  // Kunci dibuat sekali. Bila hilang, seluruh NIK dan PIN tidak dapat dibaca lagi.
  if (!props.getProperty(PROP_KEY)) props.setProperty(PROP_KEY, Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid());

  if (users.getLastRow() < 2) {
    const password = randomPassword_();
    writeUser_({ username: "superadmin", name: "Superadmin", role: "admin_provinsi", region: "", active: "ya", mustChange: "ya" }, password);
    Logger.log("AKUN AWAL  ->  nama pengguna: superadmin   sandi sementara: " + password);
    Logger.log("Segera ganti sandi setelah masuk pertama kali.");
  }
  Logger.log("Database siap: " + ss.getUrl());
  return { ok: true, app: APP_NAME, version: APP_VERSION };
}

/** Jalankan dari editor bila sandi superadmin terlupa. */
function resetSuperadminPassword() {
  const user = findUser_("superadmin");
  if (!user) throw new Error("Akun superadmin tidak ditemukan. Jalankan setupDatabase().");
  const password = randomPassword_();
  user.active = "ya";
  user.mustChange = "ya";
  writeUser_(user, password);
  Logger.log("Sandi sementara superadmin yang baru: " + password);
}

/* ---------- HTTP ---------- */

// GET hanya untuk ping. Data dan sandi tidak pernah dikirim lewat URL.
function doGet() {
  return json_(ping_());
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw || raw.length > 20000) throw new Error("Permintaan kosong atau terlalu besar.");
    const body = JSON.parse(raw);
    const action = String(body.action || "");

    if (action === "ping") return json_(ping_());
    if (action === "login") return json_(ok_(login_(body)));

    const user = requireUser_(body.token);
    if (user.mustChange === "ya" && ["logout", "me", "changePassword"].indexOf(action) === -1) {
      throw error_("MUST_CHANGE", "Ganti sandi awal terlebih dahulu.");
    }
    switch (action) {
      case "logout":
        CacheService.getScriptCache().remove("s:" + body.token);
        return json_(ok_({}));
      case "me": return json_(ok_({ user: publicUser_(user) }));
      case "changePassword": return json_(ok_(changePassword_(user, body)));
      case "listCases": return json_(ok_({ cases: listCases_(user), officers: listOfficers_(user) }));
      case "createCase": return json_(ok_({ case: withLock_(function () { return createCase_(user, body.case); }) }));
      case "updateCase": return json_(ok_({ case: withLock_(function () { return updateCase_(user, body); }) }));
      case "setPin": return json_(ok_(withLock_(function () { return setPin_(user, body); })));
      case "setNik": return json_(ok_({ case: withLock_(function () { return setNik_(user, body); }) }));
      case "revealNik": return json_(ok_(revealNik_(user, body)));
      case "listAudit": return json_(ok_({ audit: listAudit_(user) }));
      case "listUsers": return json_(ok_({ users: listUsers_(user) }));
      case "saveUser": return json_(ok_(withLock_(function () { return saveUser_(user, body.user || {}); })));
      default: throw new Error("Aksi tidak dikenal.");
    }
  } catch (err) {
    return json_({ ok: false, code: err && err.code ? err.code : "ERROR", error: String(err && err.message || "Terjadi kesalahan.").slice(0, 300) });
  }
}

function ping_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_DB_ID);
  let ready = false;
  if (id) {
    try {
      const ss = SpreadsheetApp.openById(id);
      ready = !!(ss.getSheetByName(SHEET_CASES) && ss.getSheetByName(SHEET_USERS) && ss.getSheetByName(SHEET_AUDIT)
        && PropertiesService.getScriptProperties().getProperty(PROP_KEY));
    } catch (ignored) { ready = false; }
  }
  return { ok: true, app: APP_NAME, version: APP_VERSION, databaseReady: ready };
}

/* ---------- Akun dan sesi ---------- */

function login_(body) {
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  const cache = CacheService.getScriptCache();
  const failKey = "f:" + username;
  const fails = Number(cache.get(failKey) || 0);
  if (fails >= MAX_LOGIN_FAILS) throw error_("LOCKED", "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.");

  const user = findUser_(username);
  if (!user || user.active !== "ya" || hash_(password, user.salt) !== user.hash) {
    cache.put(failKey, String(fails + 1), 900);
    if (user) audit_(username, "masuk", "", "gagal");
    throw error_("AUTH", "Nama pengguna atau sandi salah.");
  }
  cache.remove(failKey);
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  // Sidik sandi disimpan di sesi: ganti/reset sandi otomatis mengakhiri sesi lama.
  cache.put("s:" + token, JSON.stringify({ u: user.username, h: user.hash.slice(0, 12) }), SESSION_SECONDS);
  audit_(user.username, "masuk", "", "berhasil");
  return { token: token, user: publicUser_(user) };
}

function requireUser_(token) {
  const raw = token ? CacheService.getScriptCache().get("s:" + String(token)) : null;
  if (raw) {
    const session = JSON.parse(raw);
    const user = findUser_(session.u);
    if (user && user.active === "ya" && user.hash.slice(0, 12) === session.h) return user;
  }
  throw error_("AUTH", "Sesi berakhir. Silakan masuk kembali.");
}

function changePassword_(user, body) {
  if (hash_(String(body.oldPassword || ""), user.salt) !== user.hash) throw new Error("Sandi lama salah.");
  checkPassword_(body.newPassword);
  if (body.newPassword === body.oldPassword) throw new Error("Sandi baru harus berbeda.");
  user.mustChange = "";
  writeUser_(user, String(body.newPassword));
  return { relogin: true };
}

function listUsers_(actor) {
  requireRole_(actor, ["admin_provinsi"]);
  return readUsers_().map(function (u) {
    const out = publicUser_(u);
    out.active = u.active === "ya";
    return out;
  });
}

function saveUser_(actor, input) {
  requireRole_(actor, ["admin_provinsi"]);
  const username = String(input.username || "").trim().toLowerCase();
  if (!/^[a-z][a-z0-9._-]{2,29}$/.test(username)) throw new Error("Nama pengguna 3–30 karakter: huruf kecil, angka, titik, strip.");
  const name = text_(input.name, 80, "Nama akun");
  if (!name) throw new Error("Nama akun wajib diisi.");
  const role = String(input.role || "");
  if (ROLES.indexOf(role) === -1) throw new Error("Peran tidak dikenal.");
  const region = role === "admin_provinsi" ? "" : String(input.region || "");
  if (role !== "admin_provinsi" && REGIONS.indexOf(region) === -1) throw new Error("Pilih kabupaten/kota untuk peran ini.");
  const active = input.active === false ? "tidak" : "ya";
  if (username === actor.username && (active !== "ya" || role !== "admin_provinsi")) {
    throw new Error("Anda tidak dapat menonaktifkan atau menurunkan akun sendiri.");
  }

  const existing = findUser_(username);
  if (input.isNew && existing) throw new Error("Nama pengguna sudah dipakai.");
  const password = String(input.password || "");
  if (!existing && !password) throw new Error("Sandi awal wajib diisi.");
  if (password) checkPassword_(password);
  writeUser_({ username: username, name: name, role: role, region: region, active: active,
    salt: existing ? existing.salt : "", hash: existing ? existing.hash : "",
    pinSalt: existing ? existing.pinSalt : "", pinHash: existing ? existing.pinHash : "",
    // Sandi yang ditetapkan admin wajib diganti pemiliknya.
    mustChange: password && username !== actor.username ? "ya" : (existing ? existing.mustChange : "") }, password);
  audit_(actor.username, "simpan akun", username, "berhasil");
  return {};
}

function checkPassword_(password) {
  if (String(password || "").length < 8) throw new Error("Sandi minimal 8 karakter.");
}

function publicUser_(u) {
  return { username: u.username, name: u.name, role: u.role, region: u.region, mustChange: u.mustChange === "ya", hasPin: !!u.pinHash };
}

function readUsers_() { return readRows_(sheet_(SHEET_USERS), USER_HEADERS); }

function findUser_(username) {
  return readUsers_().filter(function (u) { return u.username === username; })[0] || null;
}

function writeUser_(user, newPassword) {
  if (newPassword) {
    user.salt = Utilities.getUuid().replace(/-/g, "");
    user.hash = hash_(newPassword, user.salt);
  }
  writeRow_(sheet_(SHEET_USERS), USER_HEADERS, "username", user);
}

function hash_(password, salt) {
  let value = String(password);
  for (let i = 0; i < HASH_ROUNDS; i++) {
    value = Utilities.base64Encode(Utilities.computeHmacSha256Signature(value, salt));
  }
  return value;
}

function randomPassword_() {
  return Utilities.getUuid().replace(/-/g, "").slice(0, 12);
}

/* ---------- Kasus ---------- */

// Cakupan akses per peran. Semua baca dan tulis melewati fungsi ini.
function canSee_(user, c) {
  if (user.role === "admin_provinsi") return true;
  if (user.role === "admin_kabkota") return c.region === user.region;
  if (user.role === "petugas") return c.companionUser === user.username;
  if (user.role === "desa") return c.createdBy === user.username;
  return false;
}

function listCases_(user) {
  return readRows_(sheet_(SHEET_CASES), CASE_HEADERS)
    .filter(function (c) { return canSee_(user, c); })
    .map(toClient_);
}

// Daftar petugas untuk penugasan (hanya untuk admin, sesuai wilayahnya).
function listOfficers_(user) {
  if (user.role !== "admin_provinsi" && user.role !== "admin_kabkota") return [];
  return readUsers_().filter(function (u) {
    return u.role === "petugas" && u.active === "ya" && (user.role === "admin_provinsi" || u.region === user.region);
  }).map(publicUser_);
}

function createCase_(user, input) {
  requireRole_(user, ["admin_provinsi", "admin_kabkota", "desa"]);
  if (!input || typeof input !== "object") throw new Error("Data kasus tidak valid.");

  const c = {
    id: String(input.id || ""),
    name: text_(input.name, 70, "Nama"),
    category: text_(input.category, 80, "Kategori"),
    region: String(input.region || ""),
    need: text_(input.need, 80, "Kebutuhan"),
    status: "Baru",
    companion: "Belum ditugaskan",
    companionUser: "",
    reporter: text_(input.reporter, 80, "Pelapor") || user.name,
    date: date_(input.date) || today_(),
    notes: text_(input.notes, 500, "Catatan"),
    priority: PRIORITIES.indexOf(input.priority) === -1 ? "Normal" : input.priority,
    dueDate: date_(input.dueDate),
    visitDate: "",
    createdBy: user.username,
    rev: "1"
  };
  if (!/^PM-\d{4}-[A-Z0-9-]{3,15}$/i.test(c.id)) throw new Error("Nomor kasus tidak sesuai format.");
  if (!c.name) throw new Error("Nama wajib diisi.");
  const nik = input.nik ? checkNik_(input.nik) : "";
  if (REGIONS.indexOf(c.region) === -1) throw new Error("Wilayah tidak dikenal.");
  if (user.role !== "admin_provinsi" && c.region !== user.region) throw error_("FORBIDDEN", "Anda hanya dapat membuat kasus di " + user.region + ".");
  if (!c.category || !c.need) throw new Error("Kategori dan kebutuhan wajib diisi.");

  const sheet = sheet_(SHEET_CASES);
  const existing = readRows_(sheet, CASE_HEADERS).filter(function (x) { return x.id === c.id; })[0];
  if (existing) {
    // Pengiriman ulang dari antrean offline: jangan buat ganda.
    if (existing.createdBy === user.username && existing.name === c.name) return toClient_(existing);
    throw error_("CONFLICT", "Nomor kasus " + c.id + " sudah dipakai.");
  }
  if (nik) sealNik_(c, nik);
  c.history = JSON.stringify([entry_(user, "Laporan dibuat", "", "")]);
  c.updatedAt = new Date().toISOString();
  writeRow_(sheet, CASE_HEADERS, "id", c);
  if (nik) audit_(user.username, "isi NIK", c.id, "berhasil");
  return toClient_(c);
}

function updateCase_(user, body) {
  requireRole_(user, ["admin_provinsi", "admin_kabkota", "petugas"]);
  const sheet = sheet_(SHEET_CASES);
  const c = readRows_(sheet, CASE_HEADERS).filter(function (x) { return x.id === String(body.id || ""); })[0];
  if (!c || !canSee_(user, c)) throw error_("FORBIDDEN", "Kasus tidak ditemukan atau di luar wewenang Anda.");

  const history = parseHistory_(c.history);
  const opId = String(body.opId || "").slice(0, 40);
  if (opId && history.some(function (h) { return h.op === opId; })) return toClient_(c);
  // Catatan saja hanya menambah riwayat, jadi aman walau revisinya tertinggal.
  if (Object.keys(body.changes || {}).length && String(body.baseRev || "") !== String(c.rev || "")) {
    throw error_("CONFLICT", "Kasus " + c.id + " sudah diubah pengguna lain. Muat ulang lalu ulangi perubahan.");
  }

  const changes = body.changes || {};
  const isAdmin = user.role !== "petugas";
  const allowed = isAdmin ? ["status", "priority", "dueDate", "visitDate", "companionUser"] : ["status", "visitDate"];
  const summary = [];

  Object.keys(changes).forEach(function (key) {
    if (allowed.indexOf(key) === -1) throw error_("FORBIDDEN", "Peran Anda tidak boleh mengubah: " + key);
    let value = String(changes[key] || "");
    if (key === "status" && STATUSES.indexOf(value) === -1) throw new Error("Status tidak dikenal.");
    if (key === "priority" && PRIORITIES.indexOf(value) === -1) throw new Error("Prioritas tidak dikenal.");
    if (key === "dueDate" || key === "visitDate") value = date_(value);
    if (value === String(c[key] || "")) return;

    if (key === "companionUser") {
      let officer = null;
      if (value) {
        officer = findUser_(value);
        if (!officer || officer.role !== "petugas" || officer.active !== "ya" || officer.region !== c.region) {
          throw new Error("Petugas harus aktif dan bertugas di " + c.region + ".");
        }
      }
      c.companion = officer ? officer.name : "Belum ditugaskan";
      summary.push("Pendamping: " + c.companion);
    } else {
      const label = { status: "Status", priority: "Prioritas", dueDate: "Tenggat", visitDate: "Jadwal kunjungan" }[key];
      summary.push(label + ": " + (value || "dikosongkan"));
    }
    c[key] = value;
  });

  const note = text_(body.note, 300, "Catatan tindak lanjut");
  if (!summary.length && !note) return toClient_(c);

  history.push(entry_(user, summary.join("; ") || "Catatan tindak lanjut", note, opId));
  c.history = JSON.stringify(history.slice(-MAX_HISTORY));
  c.rev = String(Number(c.rev || 0) + 1);
  c.updatedAt = new Date().toISOString();
  writeRow_(sheet, CASE_HEADERS, "id", c);
  return toClient_(c);
}

function entry_(user, action, note, opId) {
  return { at: new Date().toISOString(), by: user.name, action: action, note: note, op: opId };
}

function parseHistory_(raw) {
  try { const h = JSON.parse(raw || "[]"); return Array.isArray(h) ? h : []; } catch (err) { return []; }
}

function toClient_(c) {
  const out = {};
  CASE_HEADERS.forEach(function (h) { if (h !== "nikEnc") out[h] = c[h] || ""; });
  out.history = parseHistory_(c.history);
  return out;
}

/* ---------- NIK, PIN, audit ---------- */

function checkNik_(value) {
  const nik = String(value || "").trim();
  if (!/^\d{16}$/.test(nik)) throw new Error("NIK harus 16 angka.");
  return nik;
}

function secret_() {
  const key = PropertiesService.getScriptProperties().getProperty(PROP_KEY);
  if (!key) throw new Error("Kunci belum dibuat. Jalankan setupDatabase().");
  return key;
}

// Aliran kunci HMAC-SHA256 per IV, lalu tanda HMAC (encrypt-then-MAC).
// NIK hanya 16 byte, cukup satu blok. Tanda terikat ke nomor kasus.
function mac_(label, data) {
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature(data, secret_() + "|" + label));
}

function sealNik_(c, nik) {
  const iv = Utilities.getUuid();
  const stream = Utilities.computeHmacSha256Signature(iv, secret_() + "|enc");
  const cipher = nik.split("").map(function (ch, i) {
    return ("0" + ((ch.charCodeAt(0) ^ (stream[i] & 255)) & 255).toString(16)).slice(-2);
  }).join("");
  c.nikEnc = "v1:" + iv + ":" + cipher + ":" + mac_("mac", c.id + "|" + iv + "|" + cipher);
  c.nikLast4 = nik.slice(-4);
}

function openNik_(c) {
  const p = String(c.nikEnc || "").split(":");
  if (p.length !== 4 || mac_("mac", c.id + "|" + p[1] + "|" + p[2]) !== p[3]) throw new Error("Data NIK rusak atau kunci tidak cocok.");
  const stream = Utilities.computeHmacSha256Signature(p[1], secret_() + "|enc");
  return p[2].match(/../g).map(function (hex, i) { return String.fromCharCode(parseInt(hex, 16) ^ (stream[i] & 255)); }).join("");
}

function setPin_(user, body) {
  if (hash_(String(body.password || ""), user.salt) !== user.hash) throw new Error("Sandi salah.");
  const pin = String(body.pin || "");
  if (!/^\d{6}$/.test(pin) || /^(\d)\1{5}$/.test(pin) || pin === "123456" || pin === "654321") {
    throw new Error("PIN harus 6 angka dan tidak mudah ditebak.");
  }
  user.pinSalt = Utilities.getUuid().replace(/-/g, "");
  // Kunci rahasia ikut di-hash agar PIN tidak bisa ditebak dari spreadsheet saja.
  user.pinHash = hash_(pin + "|" + secret_(), user.pinSalt);
  writeUser_(user);
  audit_(user.username, "atur PIN", "", "berhasil");
  return { user: publicUser_(user) };
}

function caseForNik_(user, id) {
  const c = readRows_(sheet_(SHEET_CASES), CASE_HEADERS).filter(function (x) { return x.id === String(id || ""); })[0];
  if (!c || !canSee_(user, c)) throw error_("FORBIDDEN", "Kasus tidak ditemukan atau di luar wewenang Anda.");
  return c;
}

function setNik_(user, body) {
  const c = caseForNik_(user, body.id);
  if (user.role === "desa" && c.nikEnc) throw error_("FORBIDDEN", "NIK sudah terisi. Minta admin untuk memperbaikinya.");
  sealNik_(c, checkNik_(body.nik));
  const history = parseHistory_(c.history);
  history.push(entry_(user, "NIK diisi/diperbarui", "", ""));
  c.history = JSON.stringify(history.slice(-MAX_HISTORY));
  c.rev = String(Number(c.rev || 0) + 1);
  c.updatedAt = new Date().toISOString();
  writeRow_(sheet_(SHEET_CASES), CASE_HEADERS, "id", c);
  audit_(user.username, "isi NIK", c.id, "berhasil");
  return toClient_(c);
}

function revealNik_(user, body) {
  requireRole_(user, ["admin_provinsi", "admin_kabkota", "petugas"]);
  const c = caseForNik_(user, body.id);
  if (!c.nikEnc) throw new Error("Kasus ini belum memiliki NIK.");
  if (!user.pinHash) throw error_("NO_PIN", "Buat PIN terlebih dahulu.");
  const cache = CacheService.getScriptCache();
  const failKey = "p:" + user.username;
  const fails = withLock_(function () { return Number(cache.get(failKey) || 0); });
  if (fails >= MAX_LOGIN_FAILS) throw error_("LOCKED", "PIN terkunci. Coba lagi dalam 15 menit.");
  // Hitung percobaan sebelum memeriksa agar tidak bisa diakali dengan permintaan serentak.
  withLock_(function () { cache.put(failKey, String(Number(cache.get(failKey) || 0) + 1), 900); });
  if (hash_(String(body.pin || "") + "|" + secret_(), user.pinSalt) !== user.pinHash) {
    audit_(user.username, "lihat NIK", c.id, "PIN salah");
    throw error_("PIN", "PIN salah.");
  }
  cache.remove(failKey);
  audit_(user.username, "lihat NIK", c.id, "berhasil");
  return { nik: openNik_(c) };
}

function audit_(username, action, target, result) {
  const sheet = sheet_(SHEET_AUDIT);
  sheet.appendRow([new Date().toISOString(), username, action, target, result]);
}

function listAudit_(user) {
  requireRole_(user, ["admin_provinsi"]);
  return readRows_(sheet_(SHEET_AUDIT), AUDIT_HEADERS).slice(-100).reverse();
}

/* ---------- Validasi ---------- */

function text_(value, max, label) {
  const s = String(value == null ? "" : value).trim();
  if (s.length > max) throw new Error(label + " melebihi " + max + " karakter.");
  if (/\b(NIK|NOMOR\s*KK|NO\.?\s*KK|ALAMAT\s*LENGKAP|DIAGNOSIS|REKAM\s*MEDIS)\b/i.test(s) || /\d{8,}/.test(s)) {
    throw new Error(label + ": jangan masukkan identitas kependudukan, alamat rinci, nomor panjang, atau informasi kesehatan.");
  }
  return s;
}

function date_(value) {
  const s = String(value || "");
  if (!s) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("Format tanggal harus YYYY-MM-DD.");
  return s;
}

function today_() {
  return Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
}

function requireRole_(user, roles) {
  if (roles.indexOf(user.role) === -1) throw error_("FORBIDDEN", "Peran Anda tidak diizinkan melakukan tindakan ini.");
}

function error_(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

/* ---------- Spreadsheet ---------- */

function ensureSheet_(ss, name, headers) {
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#0d6b52").setFontColor("#ffffff");
  sheet.setFrozenRows(1);
  return sheet;
}

function sheet_(name) {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_DB_ID);
  const sheet = id ? SpreadsheetApp.openById(id).getSheetByName(name) : null;
  if (!sheet) throw new Error("Database belum disiapkan. Jalankan setupDatabase().");
  return sheet;
}

function readRows_(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, headers.length).getValues()
    .filter(function (row) { return String(row[0] || "") !== ""; })
    .map(function (row) {
      const record = {};
      headers.forEach(function (h, i) {
        const v = row[i];
        record[h] = v instanceof Date ? Utilities.formatDate(v, "Asia/Jakarta", "yyyy-MM-dd") : String(v == null ? "" : v);
      });
      return record;
    });
}

function writeRow_(sheet, headers, key, record) {
  const lastRow = sheet.getLastRow();
  let rowNumber = lastRow + 1;
  if (lastRow >= 2) {
    const column = headers.indexOf(key) + 1;
    const keys = sheet.getRange(2, column, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i][0] === record[key]) { rowNumber = i + 2; break; }
    }
  }
  const row = headers.map(function (h) {
    const s = String(record[h] == null ? "" : record[h]);
    // Cegah teks pengguna dijalankan sebagai rumus spreadsheet.
    return /^[=+\-@]/.test(s) ? "'" + s : s;
  });
  if (rowNumber > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 1);
  sheet.getRange(rowNumber, 1, 1, headers.length).setNumberFormat("@").setValues([row]);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function ok_(extra) {
  const out = { ok: true, app: APP_NAME, version: APP_VERSION };
  Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
  return out;
}
