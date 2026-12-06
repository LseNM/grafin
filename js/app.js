/* Khởi động: chọn bản điện thoại (< 900px) hay laptop, gắn nút chung, đăng ký service worker. */
(function () {
  const root = document.getElementById('root');
  let mode = null;
  const pick = () => (innerWidth < 900 ? 'mob' : 'desk');
  const q = new URLSearchParams(location.search);
  function mount() {
    const m = q.get('ui') || pick();
    if (m === mode) return;
    mode = m; document.body.className = m;
    const tab = q.get('tab') || (location.hash || '').slice(1) || null;
    if (m === 'mob') Mobile.mount(root, tab && ['add', 'dash', 'budget', 'hist'].includes(tab) ? tab : 'add');
    else Desktop.mount(root, tab && ['dash', 'add', 'budget', 'pay', 'fund', 'hist'].includes(tab) ? tab : 'dash');
  }
  const rerender = () => (mode === 'mob' ? Mobile.render() : Desktop.render());
  Store.on(rerender);
  addEventListener('resize', () => { clearTimeout(window._mrz); window._mrz = setTimeout(mount, 150); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'settings') UI.settings();
    else if (a.dataset.act === 'guide') UI.guide();
    else if (a.dataset.act === 'sync') Store.sync();
    else if (a.dataset.act === 'importcfg') document.getElementById('cfgFile').click();
  });
  document.getElementById('cfgFile').onchange = e => { const f = e.target.files[0]; if (f) UI.importFile(f); e.target.value = ''; };
  // Ngày đổi (mở app qua đêm) → vẽ lại
  let day = CT.today(); setInterval(() => { if (CT.today() !== day) { day = CT.today(); rerender(); } }, 60000);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { });
    // App đổi địa chỉ (đổi tên repo): gỡ bản cài ở địa chỉ cũ cùng máy, để 21:00 không nhận 2 thông báo trùng.
    // Chỉ gỡ đúng địa chỉ cũ /chi-tieu/; các app khác cùng tên miền (vd Tết Body) giữ nguyên.
    const OLD = new URL('../chi-tieu/', location.href).href;
    navigator.serviceWorker.getRegistrations().then(rs => rs.filter(r => r.scope === OLD).forEach(async r => {
      try { const s = r.pushManager && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { }
      r.unregister();
    })).catch(() => { });
  }
  mount();
  Store.sync();
})();
