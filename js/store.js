/* Dữ liệu trên máy + đồng bộ với Google Sheet (Apps Script) + ảnh chụp dữ liệu cho service worker. */
(function () {
  const LS = 'chitieu.v1', KEYGEM = ['chitieu.gemini', 'tetbody.gemini'];
  const S = {};
  let st = null;
  try { st = JSON.parse(localStorage.getItem(LS)); } catch (e) { }
  if (!st || !st.cfg) st = { cfg: JSON.parse(JSON.stringify(CT.DEFAULT_CFG)), tx: [], checks: {}, pending: [], conn: null, lastSync: 0, cfgDirty: true };
  st.pending = st.pending || []; st.checks = st.checks || {};
  S.st = st;
  const listeners = [];
  S.on = fn => listeners.push(fn);
  const emit = () => listeners.forEach(f => f());

  function persist() {
    localStorage.setItem(LS, JSON.stringify(st));
    if ('caches' in window) caches.open('chitieu-data').then(c => c.put('./__state.json', new Response(JSON.stringify({ cfg: st.cfg, tx: st.tx, checks: st.checks, conn: st.conn }), { headers: { 'Content-Type': 'application/json' } }))).catch(() => { });
  }
  S.save = () => { persist(); emit(); };

  /* ---------- thao tác dữ liệu ---------- */
  function queueTx(t) { st.pending = st.pending.filter(p => !(p.op === 'tx' && p.tx.id === t.id)); st.pending.push({ op: 'tx', tx: t }); }
  S.addTx = t => { t.id = t.id || CT.uid(); t.updated = Date.now(); st.tx.push(t); queueTx(t); S.save(); S.sync(); return t; };
  S.updateTx = (id, patch) => { const t = st.tx.find(x => x.id === id); if (!t) return; Object.assign(t, patch, { updated: Date.now() }); queueTx(t); S.save(); S.sync(); };
  S.deleteTx = id => S.updateTx(id, { deleted: true });
  S.setCfg = cfg => { st.cfg = cfg; st.cfgDirty = true; st.pending = st.pending.filter(p => p.op !== 'cfg'); st.pending.push({ op: 'cfg', cfg }); S.save(); S.sync(); };
  S.toggleCheck = (m, k) => { st.checks[m] = st.checks[m] || {}; st.checks[m][k] = !st.checks[m][k]; st.pending = st.pending.filter(p => p.op !== 'checks'); st.pending.push({ op: 'checks', checks: st.checks }); S.save(); S.sync(); };
  /** Tick "đã trả" cho khoản cố định/subscription: tạo hoặc xoá 1 giao dịch đúng bằng ngân sách tháng. */
  S.toggleTick = (catId, m) => {
    const c = CT.cat(st, catId), ex = st.tx.find(t => !t.deleted && t.cat === catId && t.tick === m);
    if (ex) { S.deleteTx(ex.id); return false; }
    const today = CT.today(), date = CT.ym(today) === m ? today : m + '-01';
    S.addTx({ date, amount: CT.budgetOf(st, c, m), desc: 'Đã trả ' + c.name, cat: catId, type: 'chi', tick: m });
    return true;
  };

  /* ---------- kết nối Google Sheet ---------- */
  S.connected = () => !!(st.conn && st.conn.url && st.conn.token);
  S.syncState = 'idle';   // idle | syncing | ok | offline | error
  S.syncMsg = '';
  let busy = false, again = false;
  async function call(body) {
    const r = await fetch(st.conn.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ k: st.conn.token }, body)) });
    const j = await r.json(); if (!j.ok) throw new Error(j.err || 'lỗi máy chủ'); return j;
  }
  function merge(j) {
    const pend = new Set(st.pending.filter(p => p.op === 'tx').map(p => p.tx.id));
    const local = new Map(st.tx.map(t => [t.id, t]));
    const out = j.tx.map(t => { if (pend.has(t.id)) return local.get(t.id); const l = local.get(t.id); if (!t.pay && l && l.pay) t.pay = l.pay; if (!t.pay) delete t.pay; return t; });  // Code.gs cũ chưa có cột "Trả bằng": giữ nguồn tiền trên máy
    st.tx.forEach(t => { if (pend.has(t.id) && !out.find(x => x.id === t.id)) out.push(t); });
    st.tx = out.map(t => { if (!t.tick) delete t.tick; return t; });
    if (j.cfg && !st.pending.some(p => p.op === 'cfg')) { st.cfg = Object.assign({}, CT.DEFAULT_CFG, j.cfg); st.cfgDirty = false; }
    if (j.checks && !st.pending.some(p => p.op === 'checks')) st.checks = j.checks;
    if (j.vapid) st.vapid = j.vapid;
  }
  S.sync = async () => {
    if (!S.connected()) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) { S.syncState = 'offline'; emit(); return; }
    busy = true; S.syncState = 'syncing'; emit();
    try {
      const sending = st.pending.slice();
      const j = await call({ ops: sending });
      st.pending = st.pending.filter(p => !sending.includes(p));
      if (!j.cfg) { st.pending.push({ op: 'cfg', cfg: st.cfg }); again = true; }  // Sheet mới: đẩy ngân sách lên
      merge(j); st.lastSync = Date.now(); S.syncState = 'ok'; S.syncMsg = '';
      persist();
    } catch (e) { S.syncState = navigator.onLine ? 'error' : 'offline'; S.syncMsg = e.message; }
    busy = false; emit();
    if (again) { again = false; setTimeout(S.sync, 300); }
  };
  S.connect = async (url, token) => {
    st.conn = { url: url.trim(), token: token.trim() };
    const j = await call({ ops: [] });        // ném lỗi nếu sai
    if (!j.cfg) st.pending.push({ op: 'cfg', cfg: st.cfg });
    st.tx.forEach(t => queueTx(t));           // đẩy giao dịch đã nhập trước khi kết nối
    S.save(); await S.sync(); return j;
  };
  S.disconnect = () => { st.conn = null; S.save(); };
  S.testPush = () => call({ ops: [{ op: 'test' }] });

  /* ---------- thông báo ---------- */
  S.notifOn = () => 'Notification' in window && Notification.permission === 'granted';
  const b64ToU8 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  S.enableNotif = async () => {
    if (!('Notification' in window)) throw new Error('Trình duyệt này không hỗ trợ thông báo');
    const p = await Notification.requestPermission(); if (p !== 'granted') throw new Error('Bạn chưa cho phép thông báo');
    const reg = await navigator.serviceWorker.ready;
    if (S.connected() && st.vapid && 'PushManager' in window) {
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(st.vapid) });
      st.pending.push({ op: 'sub', sub: { endpoint: sub.endpoint, device: navigator.userAgent.includes('Mobile') ? 'điện thoại' : 'máy tính' } });
      S.save(); await S.sync();
      return 'push';
    }
    return 'local';
  };
  S.notify = async n => {
    if (!n || !S.notifOn()) return;
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    const opt = { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', renotify: true };
    if (reg) reg.showNotification(n.title, opt); else new Notification(n.title, opt);
  };

  /* ---------- Gemini (đọc bill) ---------- */
  S.geminiKey = () => KEYGEM.map(k => localStorage.getItem(k)).find(Boolean) || '';
  S.setGeminiKey = k => { if (k) localStorage.setItem('chitieu.gemini', k.trim()); else localStorage.removeItem('chitieu.gemini'); };

  addEventListener('online', () => S.sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') S.sync(); });
  window.Store = S;
  persist();
})();
