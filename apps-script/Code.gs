/**
 * Chi tiêu — Google Sheet backend (Apps Script, gắn với Google Sheet của bạn).
 *
 * Cài 1 lần:
 *  1. Mở Google Sheet mới → Tiện ích mở rộng → Apps Script → xoá code mẫu, dán toàn bộ file này → Lưu.
 *  2. Chọn hàm `setup` → Chạy → cấp quyền. Xem "Nhật ký thực thi" để lấy MÃ BÍ MẬT.
 *  3. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web → Thực thi với tư cách: Tôi → Người có quyền truy cập: Bất kỳ ai → Triển khai → copy URL.
 *  4. Trong app: ⚙️ → Kết nối Google Sheet → dán URL + MÃ BÍ MẬT.
 *
 * Không có số liệu cá nhân hay khoá bí mật nào trong file này: mã bí mật và khoá thông báo
 * được tạo khi chạy setup() và chỉ nằm trong Script Properties của bạn.
 */
var TZ = 'Asia/Ho_Chi_Minh';
var TX_SHEET = 'Giao dịch', CFG_SHEET = 'Cài đặt';
var TX_HEAD = ['id', 'Ngày', 'Số tiền', 'Mô tả', 'Danh mục', 'Mã danh mục', 'Chi/Thu', 'Tick tháng', 'Cập nhật', 'Đã xoá', 'Trả bằng'];
var APP_URL = 'https://lsenm.github.io/chi-tieu/';

/* ======================= SETUP ======================= */
function setup() {
  var ss = SpreadsheetApp.getActive();
  var tx = ss.getSheetByName(TX_SHEET) || ss.insertSheet(TX_SHEET);
  if (tx.getLastRow() === 0) {
    tx.appendRow(TX_HEAD);
    tx.setFrozenRows(1);
    tx.getRange('1:1').setFontWeight('bold');
    tx.getRange('B:B').setNumberFormat('@');
    tx.getRange('C:C').setNumberFormat('#,##0');
  }
  var cf = ss.getSheetByName(CFG_SHEET) || ss.insertSheet(CFG_SHEET);
  if (cf.getLastRow() === 0) { cf.appendRow(['Khoá', 'Giá trị (app tự ghi, đừng sửa tay)']); cf.setFrozenRows(1); }
  var first = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (first && ss.getSheets().length > 2 && first.getLastRow() === 0) ss.deleteSheet(first);

  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('TOKEN')) P.setProperty('TOKEN', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40));
  if (!P.getProperty('VAPID_D')) {
    var kp = EC.generate(gasRandomBytes);
    P.setProperty('VAPID_D', kp.d);
    P.setProperty('VAPID_PUB', kp.pub);
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightly') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightly').timeBased().atHour(21).nearMinute(0).everyDays(1).inTimezone(TZ).create();
  Logger.log('✅ Xong. MÃ BÍ MẬT (dán vào app): ' + P.getProperty('TOKEN'));
  Logger.log('Thông báo 21:00 mỗi tối đã được hẹn giờ. Bước tiếp: Triển khai → Ứng dụng web.');
}

/* ======================= WEB API ======================= */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!auth_(p.k)) return json_({ ok: false, err: 'auth' });
  if (p.a === 'pull') return json_(pull_());
  if (p.a === 'ping') return json_({ ok: true });
  return json_({ ok: false, err: 'unknown action' });
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, err: 'bad json' }); }
  if (!auth_(body.k)) return json_({ ok: false, err: 'auth' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ops = body.ops || [], txs = [], sent = null;
    ops.forEach(function (op) {
      if (op.op === 'tx') txs.push(op.tx);
      else if (op.op === 'cfg') setKV_('cfg', op.cfg);
      else if (op.op === 'checks') setKV_('checks', op.checks);
      else if (op.op === 'sub') addSub_(op.sub);
      else if (op.op === 'test') sent = pushAll_();
    });
    if (txs.length) upsertTx_(txs);
    var out = pull_(); if (sent !== null) out.pushed = sent;
    return json_(out);
  } finally { lock.releaseLock(); }
}

function auth_(k) { var t = PropertiesService.getScriptProperties().getProperty('TOKEN'); return !!t && k === t; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function pull_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(TX_SHEET), tx = [];
  var n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, TX_HEAD.length).getValues().forEach(function (r) {
    if (!r[0]) return;
    tx.push({ id: String(r[0]), date: ymd_(r[1]), amount: Number(r[2]) || 0, desc: String(r[3]), cat: String(r[5]),
      type: r[6] === 'Thu' ? 'thu' : 'chi', tick: r[7] ? String(r[7]) : undefined, updated: Number(new Date(r[8])) || 0, deleted: r[9] === 'x', pay: r[10] ? String(r[10]) : undefined });
  });
  return { ok: true, tx: tx, cfg: getKV_('cfg'), checks: getKV_('checks') || {}, vapid: PropertiesService.getScriptProperties().getProperty('VAPID_PUB') };
}

function upsertTx_(list) {
  var sh = SpreadsheetApp.getActive().getSheetByName(TX_SHEET);
  if (sh.getRange(1, TX_HEAD.length).getValue() !== TX_HEAD[TX_HEAD.length - 1]) sh.getRange(1, 1, 1, TX_HEAD.length).setValues([TX_HEAD]).setFontWeight('bold');  // Sheet cũ: thêm cột mới
  var n = sh.getLastRow(), ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  var cfg = getKV_('cfg') || {}, names = {};
  (cfg.cats || []).forEach(function (c) { names[c.id] = c.name; });
  var add = [];
  list.forEach(function (t) {
    var row = [t.id, t.date, t.amount, t.desc || '', t.type === 'thu' ? 'Tiền vào' : (names[t.cat] || t.cat), t.cat, t.type === 'thu' ? 'Thu' : 'Chi',
      t.tick || '', new Date(t.updated || Date.now()), t.deleted ? 'x' : '', t.pay || ''];
    var i = ids.indexOf(String(t.id));
    if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else { add.push(row); ids.push(String(t.id)); }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, TX_HEAD.length).setValues(add);
}

function ymd_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v); }

function getKV_(key) {
  var sh = SpreadsheetApp.getActive().getSheetByName(CFG_SHEET), n = sh.getLastRow();
  if (n < 2) return null;
  var rows = sh.getRange(2, 1, n - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === key) { try { return JSON.parse(rows[i][1]); } catch (e) { return null; } }
  return null;
}
function setKV_(key, val) {
  var sh = SpreadsheetApp.getActive().getSheetByName(CFG_SHEET), n = sh.getLastRow(), s = JSON.stringify(val);
  if (n > 1) {
    var keys = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) if (keys[i][0] === key) { sh.getRange(i + 2, 2).setValue(s); return; }
  }
  sh.appendRow([key, s]);
}
function addSub_(sub) {
  if (!sub || !sub.endpoint) return;
  var subs = (getKV_('subs') || []).filter(function (s) { return s.endpoint !== sub.endpoint; });
  subs.push({ endpoint: sub.endpoint, device: sub.device || '', added: new Date().toISOString() });
  setKV_('subs', subs);
}

/* ======================= THÔNG BÁO 21:00 ======================= */
/** Chạy mỗi tối ~21:00 (trigger tạo trong setup). Gửi tín hiệu rỗng; app trên máy tự soạn nội dung từ dữ liệu. */
function nightly() { pushAll_(); }

function pushAll_() {
  var subs = getKV_('subs') || [], keep = [], ok = 0;
  subs.forEach(function (s) {
    var code = sendPush_(s.endpoint);
    if (code === 404 || code === 410) return;      // máy đã gỡ app / tắt thông báo
    keep.push(s); if (code >= 200 && code < 300) ok++;
  });
  if (keep.length !== subs.length) setKV_('subs', keep);
  return ok;
}

function sendPush_(endpoint) {
  var P = PropertiesService.getScriptProperties();
  var aud = endpoint.match(/^https:\/\/[^\/]+/)[0];
  var jwt = EC.vapidJwt(P.getProperty('VAPID_D'), aud, APP_URL, Math.floor(Date.now() / 1000) + 12 * 3600, gasSha256, gasHmac, gasB64u);
  var res = UrlFetchApp.fetch(endpoint, {
    method: 'post', muteHttpExceptions: true, payload: '',
    headers: { TTL: '43200', Urgency: 'high', Authorization: 'vapid t=' + jwt + ', k=' + P.getProperty('VAPID_PUB') }
  });
  return res.getResponseCode();
}

/* Tiện ích byte cho Apps Script (byte của Apps Script là số có dấu -128..127) */
function u8_(b) { return b.map(function (x) { return x < 0 ? x + 256 : x; }); }
function s8_(b) { return b.map(function (x) { return x > 127 ? x - 256 : x; }); }
function gasSha256(bytes) { return u8_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s8_(bytes))); }
function gasHmac(keyBytes, dataBytes) { return u8_(Utilities.computeHmacSha256Signature(s8_(dataBytes), s8_(keyBytes))); }
function gasB64u(bytes) { return Utilities.base64EncodeWebSafe(s8_(bytes)).replace(/=+$/, ''); }
function gasRandomBytes() {
  var seed = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now() + Math.random();
  return gasSha256(u8_(Utilities.newBlob(seed).getBytes()));
}

/* ======================= ECDSA P-256 (ES256) — thuần JS, dùng BigInt ======================= */
var EC = (function () {
  function B(h) { return BigInt('0x' + h); }
  var Z = BigInt(0), O = BigInt(1), T = BigInt(2), R3 = BigInt(3);
  var p = B('FFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF');
  var n = B('FFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551');
  var a = p - R3;
  var G = [B('6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296'), B('4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5')];
  function mod(x, m) { var r = x % m; return r < Z ? r + m : r; }
  function inv(x, m) { var a0 = mod(x, m), b0 = m, x0 = O, x1 = Z; while (b0 !== Z) { var q = a0 / b0, t = a0 - q * b0; a0 = b0; b0 = t; t = x0 - q * x1; x0 = x1; x1 = t; } return mod(x0, m); }
  function add(P, Q) {
    if (!P) return Q; if (!Q) return P;
    var l;
    if (P[0] === Q[0]) { if (mod(P[1] + Q[1], p) === Z) return null; l = mod((R3 * P[0] * P[0] + a) * inv(T * P[1], p), p); }
    else l = mod((Q[1] - P[1]) * inv(Q[0] - P[0], p), p);
    var x = mod(l * l - P[0] - Q[0], p);
    return [x, mod(l * (P[0] - x) - P[1], p)];
  }
  function mul(k, P) { var R = null, A = P; while (k > Z) { if ((k & O) === O) R = add(R, A); A = add(A, A); k = k >> O; } return R; }
  function hex(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16); return s; }
  function big(bytes) { return B(hex(bytes) || '0'); }
  function bytes32(x) { var h = x.toString(16); while (h.length < 64) h = '0' + h; var o = []; for (var i = 0; i < 64; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; }
  function utf8(s) { var o = [], e = unescape(encodeURIComponent(s)); for (var i = 0; i < e.length; i++) o.push(e.charCodeAt(i)); return o; }

  function generate(randomBytes) {
    var d = Z; while (d === Z || d >= n) d = mod(big(randomBytes()), n);
    var Q = mul(d, G);
    return { d: hex(bytes32(d)), pubBytes: [4].concat(bytes32(Q[0]), bytes32(Q[1])) };
  }
  function sign(dHex, msgBytes, sha256, hmac) {
    var d = B(dHex), h = sha256(msgBytes), e = big(h), ctr = 0;
    while (true) {
      var k = mod(big(hmac(bytes32(d), h.concat([ctr]))), n - O) + O;
      var R = mul(k, G), r = mod(R[0], n);
      var s = mod(inv(k, n) * (e + r * d), n);
      if (r !== Z && s !== Z) return bytes32(r).concat(bytes32(s));
      ctr++;
    }
  }
  function vapidJwt(dHex, aud, sub, exp, sha256, hmac, b64u) {
    var head = b64u(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    var body = b64u(utf8(JSON.stringify({ aud: aud, exp: exp, sub: sub })));
    var sig = sign(dHex, utf8(head + '.' + body), sha256, hmac);
    return head + '.' + body + '.' + b64u(sig);
  }
  return {
    generate: function (rnd) { var k = generate(rnd); return { d: k.d, pub: gasB64u(k.pubBytes), pubBytes: k.pubBytes }; },
    _generateRaw: generate, sign: sign, vapidJwt: vapidJwt, utf8: utf8
  };
})();
