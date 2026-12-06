/* Bản điện thoại: 4 tab — Nhập (mặc định) · Tổng quan · Ngân sách · Lịch sử. */
(function () {
  const P = { tab: 'add', type: 'chi', amt: '', desc: '', cat: null, manual: false, date: null, pay: null, dv: 'cat', bview: 'cat', open: 'food', hf: 'all', hq: '', payOpen: null, M: null };
  const st = () => Store.st, $ = s => document.querySelector(s);
  let root;

  function header(title, opts = {}) {
    return `<div class="m-ah"><h2>${title}</h2><span class="sp"></span>${UI.syncBadge(true)}
      ${opts.month ? `<span class="mth"><button data-mm="-1">‹</button>${CT.mShort(P.M)}<button data-mm="1">›</button></span>` : ''}
      <button class="gear" data-act="settings" aria-label="Cài đặt">⚙️</button></div>`;
  }
  function banners() {
    const out = [];
    if (!st().cfg.income) out.push(`<div class="banner">📥 Chưa có ngân sách — nhập file ngân sách cá nhân (.json)<button data-act="importcfg">Nhập</button></div>`);
    if (!Store.connected()) out.push(`<div class="banner">☁️ Chưa kết nối Google Sheet — dữ liệu chỉ nằm trên máy này<button data-act="guide">Kết nối</button></div>`);
    else if (!Store.notifOn() && 'Notification' in window) out.push(`<div class="banner">🔔 Bật thông báo để nhận "còn bao nhiêu tiền tuần này" + tổng kết 21:00<button data-act="settings">Bật</button></div>`);
    return out.join('');
  }

  /* ---------- NHẬP ---------- */
  function vAdd() {
    if (!P.manual) P.cat = CT.guessCat(st(), P.desc);
    const amt = +P.amt || 0, c = P.cat && CT.cat(st(), P.cat), date = P.date || CT.today(), m = CT.ym(date);
    const eff = P.pay || (c && c.src) || '', onCard = eff === CT.A(st()).card;
    let hint = 'Gõ số tiền rồi chọn danh mục';
    if (P.type === 'thu') hint = '💰 Hoàn tiền thẻ, thu nhập phụ…';
    else if (c) {
      if (c.weekly) { const left = c.weekly - CT.weekSpent(st(), c.id, date) - amt; hint = `${c.icon} ${c.short} tuần này còn <b>${CT.short(left)}</b>${left < 0 ? ' ⛔' : ''}`; }
      else { const b = CT.budgetOf(st(), c, m), left = b - CT.spentOf(st(), c.id, m) - amt; hint = `${c.icon} ${c.short} tháng này còn <b>${CT.short(left)}</b>${onCard && c.cb ? ` · hoàn ${(c.cb * 100).toLocaleString('vi-VN')}%` : ''}`; }
    }
    const quick = st().cfg.quick.filter(id => CT.cat(st(), id)), other = P.cat && !quick.includes(P.cat) ? CT.cat(st(), P.cat) : null;
    return header(P.type === 'thu' ? 'Tiền vào' : 'Nhập') + `<div class="m-body">
      ${banners()}
      <div class="seg"><button data-t="chi" class="${P.type === 'chi' ? 'on' : ''}">Chi</button><button data-t="thu" class="${P.type === 'thu' ? 'on' : ''}">Tiền vào</button></div>
      <div class="amt"><div class="v ${amt ? '' : 'zero'}">${CT.num(amt)} đ</div><div class="hint">${hint}</div></div>
      ${P.type === 'thu' ? '' : `<div class="chips">${quick.map(id => { const k = CT.cat(st(), id); return `<button class="chip ${P.cat === id ? (P.manual ? 'on' : 'on guess') : ''}" data-c="${id}"><b>${k.icon}</b>${k.short}</button>`; }).join('')}
        <button class="chip ${other ? 'on' : ''}" data-more><b>${other ? other.icon : '⋯'}</b>${other ? other.short : 'Khác'}</button></div>${UI.payRow(eff)}`}
      <div class="descrow"><input class="inp" id="mDesc" placeholder="Ghi chú — vd: phở" value="${CT.esc(P.desc)}" autocomplete="off">
        <label class="dbtn ${date !== CT.today() ? 'warn' : ''}" title="Đổi ngày">📅 ${date === CT.today() ? 'Hôm nay' : CT.ddmm(date)}<input type="date" id="mDate" value="${date}" max="${CT.today()}"></label>
        <button class="cam" data-cam>📷 Bill</button><input type="file" id="mFile" accept="image/*" capture="environment" hidden></div>
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map(k => `<button data-k="${k}">${k}</button>`).join('')}
        <button class="sv" data-save ${amt && (P.type === 'thu' || P.cat) ? '' : 'disabled'}>${amt ? `Lưu ${CT.short(amt)}${c && P.type === 'chi' ? ' → ' + c.short : ''}` : 'Lưu'}</button></div></div>`;
  }
  function bindAdd() {
    root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { P.type = b.dataset.t; render(); });
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { P.cat = b.dataset.c; P.manual = true; render(); });
    root.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { P.pay = b.dataset.pay; render(); });
    const mo = root.querySelector('[data-more]'); if (mo) mo.onclick = () => UI.pickCat(id => { P.cat = id; P.manual = true; render(); });
    const inp = root.querySelector('#mDesc');
    inp.oninput = () => { P.desc = inp.value; P.manual = false; const pos = inp.selectionStart; render(); const n = root.querySelector('#mDesc'); n.focus(); n.setSelectionRange(pos, pos); };
    root.querySelector('#mDate').onchange = e => { P.date = e.target.value || null; render(); };
    root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === '⌫') P.amt = P.amt.slice(0, -1); else if ((P.amt + k).length <= 10 && !(P.amt === '' && k.startsWith('0'))) P.amt += k;
      render();
    });
    root.querySelector('[data-save]').onclick = () => {
      const c = P.cat && CT.cat(st(), P.cat), e = { amount: +P.amt, desc: P.desc, cat: P.cat, type: P.type, date: P.date || CT.today(), pay: P.pay || (c && c.src) || '' };
      Object.assign(P, { amt: '', desc: '', cat: null, manual: false, date: null, pay: null });   // xoá form trước, để màn hình vẽ lại sạch
      UI.saveEntry(e);
    };
    root.querySelector('[data-cam]').onclick = () => root.querySelector('#mFile').click();
    root.querySelector('#mFile').onchange = e => { const f = e.target.files[0]; if (f) UI.billFlow(f, pre => { if (pre) { Object.assign(P, { type: 'chi', amt: pre.amount ? String(pre.amount) : '', cat: pre.cat, manual: !!pre.cat, desc: pre.desc || '' }); render(); } }); };
  }

  /* ---------- TỔNG QUAN ---------- */
  function vDash() {
    const m = P.M, T = CT.totals(st(), m), left = T.budget - T.spent, today = CT.today();
    const pm = CT.paydayMonth(st(), today), showPay = pm && m === CT.ym(today);
    let pay = '';
    if (showPay) {
      const plan = CT.payPlan(st(), pm), ch = st().checks[pm] || {}, done = plan.filter(p => ch[p.k]).length;
      if (P.payOpen === null) P.payOpen = done < 4;
      pay = `<div class="card pay"><div class="h" data-tg>💸 Lương ${CT.mShort(pm)}: chuyển từ ${CT.A(st()).sea}<span class="sp"></span><span class="tiny">${done}/4 ${P.payOpen ? '▲' : '▼'}</span></div>
        ${P.payOpen ? plan.map(p => `<div class="ln ${ch[p.k] ? 'done' : ''}" data-ck="${pm}|${p.k}"><div class="box">${ch[p.k] ? '✓' : ''}</div><span>${p.title}</span><b>${CT.short(p.amt)}</b></div>`).join('') : ''}</div>`;
    }
    const wk = ['anngoai', 'bhx'].map(id => CT.cat(st(), id)).filter(c => c && c.weekly);
    const [ws, we] = CT.weekRange(today), data = P.dv === 'pay' ? UI.payData(m) : UI.groupData(m);
    const lastM = CT.addM(CT.ym(today), -1), showRep = m === CT.ym(today) && Number(today.slice(8)) <= 10 && CT.spends(st(), lastM).length;
    return header('Tổng quan', { month: true }) + `<div class="m-body scroll">
      <div class="hero"><div class="l">💳 Đã chi ${CT.mLabel(m).toLowerCase()}</div><div class="v">${CT.vnd(T.spent)}</div>
        <div class="m"><i style="width:${T.budget ? Math.min(100, T.spent / T.budget * 100) : 0}%"></i></div>
        <div class="r"><span>Ngân sách ${CT.short(T.budget)}</span><span>Còn <b>${CT.short(left)}</b></span></div></div>
      ${showRep ? `<div class="banner" style="background:#e5f7e8;color:var(--good-ink)">📄 Báo cáo ${CT.mLabel(lastM)} đã sẵn sàng<button data-rep="${lastM}" style="color:var(--good-ink)">Xem</button></div>` : ''}
      ${pay}
      <div class="card wk"><div style="display:flex;justify-content:space-between;font-weight:700;font-size:14.5px">Hạn mức tuần này<span class="tiny">${CT.ddmm(ws)} – ${CT.ddmm(we)}</span></div>
        ${wk.map(c => { const s = CT.weekSpent(st(), c.id, today); return `<div class="it"><div class="t"><span>${c.icon} ${c.short}</span><b>${CT.short(s)} / ${CT.short(c.weekly)}</b></div>${UI.tr(s, c.weekly)}</div>`; }).join('')}
        <div class="it"><div class="t"><span>💳 ${CT.A(st()).card} (tháng)</span><b>${CT.short(T.uob)} / ${CT.short(st().cfg.cap)}</b></div>${UI.tr(T.uob, st().cfg.cap)}</div></div>
      <div class="tiles"><div class="card tile save"><div class="tiny">🐷 Tiết kiệm tháng này</div><div class="v">${CT.short(T.save)}</div><div class="tiny">${Math.round(T.save / st().cfg.income * 100)}% lương</div></div>
        <div class="card tile"><div class="tiny">🎁 Hoàn ${CT.A(st()).cardShort} ước tính</div><div class="v">${CT.short(T.cash)}</div><div class="tiny">quẹt ${CT.short(T.uob)}</div></div></div>
      <div class="card"><div class="seg sm"><button data-dv="cat" class="${P.dv === 'cat' ? 'on' : ''}">Theo danh mục</button><button data-dv="pay" class="${P.dv === 'pay' ? 'on' : ''}">Theo trả bằng</button></div>
        ${data.length ? `<div class="donutrow">${UI.donutSvg(data, 96, false)}${UI.legend(data)}</div>` : '<div class="empty">Chưa có khoản chi nào tháng này</div>'}</div>
      <button class="btn" data-rep="${m}">📄 Báo cáo ${CT.mLabel(m)}</button></div>`;
  }
  function bindDash() {
    const tg = root.querySelector('[data-tg]'); if (tg) tg.onclick = () => { P.payOpen = !P.payOpen; render(); };
    root.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const [m, k] = b.dataset.ck.split('|'); Store.toggleCheck(m, k); });
    root.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => UI.report(b.dataset.rep));
    root.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { P.dv = b.dataset.dv; render(); });
  }

  /* ---------- NGÂN SÁCH ---------- */
  function vBudget() {
    const m = P.M, T = CT.totals(st(), m);
    let inner;
    if (P.bview === 'cat') {
      inner = CT.groups(st()).map(g => {
        const cs = st().cfg.cats.filter(c => c.group === g.id), G = CT.groupStatus(st(), g, m), open = P.open === g.id;
        return `<div class="grp"><div class="gh" data-g="${g.id}"><span class="dot" style="background:${g.color}"></span><span>${g.name} ${G.s && (G.s.k !== 'good' || cs.every(c => c.tick)) ? `<span class="st ${G.s.k}">${G.s.t}</span>` : ''}<span class="ds">${g.desc}</span></span><span class="n">${CT.short(G.sp)} / ${CT.short(G.b)}</span><span>${open ? '▴' : '▾'}</span></div>
          ${open ? `<div class="items">${cs.map(c => {
            const b = CT.budgetOf(st(), c, m), s = CT.spentOf(st(), c.id, m), ss = CT.status(s, b), tk = c.tick && b > 0 ? CT.isTicked(st(), c.id, m) : null;
            return `<div class="itm ${tk ? 'done' : ''}">${tk !== null ? `<span class="box" data-tick="${c.id}">${tk ? '✓' : ''}</span>` : '<span></span>'}
              <span class="nm" data-eb="${c.id}">${c.icon} ${c.name} ${!c.tick && ss && ss.k !== 'good' ? `<span class="st ${ss.k}">${ss.t}</span>` : ''}</span>
              <span class="nn" data-eb="${c.id}">${CT.short(s)} / ${b ? CT.short(b) : '—'}</span>${c.tick ? '' : UI.tr(s, b)}</div>`;
          }).join('')}<div class="tiny" style="padding-top:4px">${cs.some(c => c.tick) ? 'Bấm ô vuông khi đã trả. ' : ''}Bấm tên khoản để sửa ngân sách.</div></div>` : UI.tr(G.sp, G.b)}</div>`;
      }).join('');
    } else {
      const start = st().cfg.start;
      let lad = '', tt = 0;
      for (let i = 0; i < 6; i++) { const mm = CT.addM(start, i), a = CT.totals(st(), mm).save; tt += a; lad += `<tr${mm === m ? ' style="background:var(--accent-soft)"' : ''}><td>Sổ #${i + 1}</td><td>${CT.mShort(mm)}</td><td>${CT.mShort(CT.addM(mm, 6))}</td><td class="r">${CT.short(a)}</td><td class="r">+${CT.short(a * 0.066 * 182 / 365)}</td></tr>`; }
      const sink = CT.rollBal(st(), CT.cat(st(), 'sinking'), m), fun = CT.rollBal(st(), CT.cat(st(), 'anchoi'), m);
      inner = `<div class="tiles"><div class="card tile"><div class="tiny">🛟 Sinking Fund còn</div><div class="v">${sink == null ? '—' : CT.short(sink)}</div><div class="tiny">+1tr/tháng · cưới, khám, sửa xe</div></div>
        <div class="card tile"><div class="tiny">🎉 Quỹ ăn chơi còn</div><div class="v">${fun == null ? '—' : CT.short(fun)}</div><div class="tiny">tiêu không hết cộng dồn</div></div></div>
        <div class="card"><div style="font-weight:700;font-size:14.5px;margin-bottom:4px">🐷 6 sổ tiết kiệm bậc thang <span class="tiny">· kỳ hạn 6 tháng · ~6,6%/năm</span></div>
        <table class="lad"><tr><th>Sổ</th><th>Mở</th><th>Đáo hạn</th><th class="r">Gốc</th><th class="r">Lãi</th></tr>${lad}
        <tr><td colspan="3"><b>Tổng 6 sổ</b></td><td class="r"><b>${CT.short(tt)}</b></td><td class="r"><b>+${CT.short(tt * 0.066 * 182 / 365)}</b></td></tr></table>
        <div class="tiny" style="margin-top:6px">Sổ đáo hạn → gộp với tiền lương tháng đó, mở lại. Lãi là ước tính.</div></div>`;
    }
    return header('Ngân sách', { month: true }) + `<div class="m-body scroll">
      <div class="sum3"><div class="tiny">Lương<b>${CT.short(st().cfg.income)}</b></div><div class="tiny">Ngân sách chi<b>${CT.short(T.budget)}</b></div><div class="tiny">Tiết kiệm<b style="color:var(--good-ink)">${CT.short(T.save)}</b></div></div>
      <div class="seg"><button data-v="cat" class="${P.bview === 'cat' ? 'on' : ''}">Danh mục</button><button data-v="fund" class="${P.bview === 'fund' ? 'on' : ''}">Quỹ & tiết kiệm</button></div>${inner}</div>`;
  }
  function bindBudget() {
    root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { P.bview = b.dataset.v; render(); });
    root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { P.open = P.open === b.dataset.g ? null : b.dataset.g; render(); });
    root.querySelectorAll('[data-tick]').forEach(b => b.onclick = () => { const on = Store.toggleTick(b.dataset.tick, P.M); UI.toast(on ? `✓ Đã trả ${CT.cat(st(), b.dataset.tick).short} — good job ${CT.name(st())}! 💪` : 'Đã bỏ tick'); });
    root.querySelectorAll('[data-eb]').forEach(b => b.onclick = () => UI.editBudget(b.dataset.eb, P.M));
  }

  /* ---------- LỊCH SỬ ---------- */
  function vHist() {
    const items = CT.live(st()).filter(t => CT.ym(t.date) === P.M && (P.hf === 'all' || (P.hf === 'thu') === (t.type === 'thu')) && (!P.hq || (t.desc || '').toLowerCase().includes(P.hq.toLowerCase())))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.updated || 0) - (a.updated || 0));
    const days = [...new Set(items.map(t => t.date))];
    return header('Lịch sử', { month: true }) + `<div class="m-body">
      <input class="srch" id="mQ" placeholder="🔍 Tìm…" value="${CT.esc(P.hq)}">
      <div class="flt">${[['all', 'Tất cả'], ['chi', 'Chi'], ['thu', 'Tiền vào']].map(([k, t]) => `<button data-f="${k}" class="${P.hf === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="hl">${days.map(d => { const its = items.filter(t => t.date === d), sum = its.filter(t => t.type !== 'thu').reduce((s, t) => s + t.amount, 0);
        return `<div class="dh"><span>${d === CT.today() ? 'Hôm nay' : CT.ddmm(d)}</span><span>−${CT.short(sum)}</span></div>` + its.map(t => UI.liHTML(t)).join(''); }).join('') || '<div class="empty">Chưa có giao dịch nào trong tháng này</div>'}</div>
      <div class="exp"><button class="btn" data-csv>⬇ Xuất CSV</button><button class="btn" data-rep="${P.M}">📄 Báo cáo tháng</button></div></div>`;
  }
  function bindHist() {
    const q = root.querySelector('#mQ'); q.oninput = () => { P.hq = q.value; const pos = q.selectionStart; render(); const n = root.querySelector('#mQ'); n.focus(); n.setSelectionRange(pos, pos); };
    root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { P.hf = b.dataset.f; render(); });
    root.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => UI.txSheet(b.dataset.tx, t => { Object.assign(P, { tab: 'add', type: t.type, amt: String(t.amount), desc: t.desc, cat: t.type === 'thu' ? null : t.cat, manual: true, date: t.date, pay: t.pay || null }); Store.deleteTx(t.id); }));
    root.querySelector('[data-csv]').onclick = UI.exportCsv;
    root.querySelector('[data-rep]').onclick = () => UI.report(P.M);
  }

  /* ---------- khung ---------- */
  function render() {
    if (!P.M) P.M = CT.ym(CT.today());
    const view = { add: vAdd, dash: vDash, budget: vBudget, hist: vHist }[P.tab]();
    const keep = root.querySelector('.m-body.scroll'), y = keep ? keep.scrollTop : 0;
    root.innerHTML = `<div class="m-app">${view}<nav class="m-tb">${[['add', '➕', 'Nhập'], ['dash', '📊', 'Tổng quan'], ['budget', '🎯', 'Ngân sách'], ['hist', '🧾', 'Lịch sử']].map(([k, i, t]) => `<button data-tab="${k}" class="${P.tab === k ? 'on' : ''}"><span class="i">${i}</span>${t}</button>`).join('')}</nav></div>`;
    const sc = root.querySelector('.m-body.scroll'); if (sc && keep) sc.scrollTop = y;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { P.tab = b.dataset.tab; if (P.tab !== 'add') P.M = P.M || CT.ym(CT.today()); render(); });
    root.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { P.M = CT.addM(P.M, +b.dataset.mm); render(); });
    ({ add: bindAdd, dash: bindDash, budget: bindBudget, hist: bindHist })[P.tab]();
  }
  window.Mobile = { mount(el, tab) { root = el; if (tab) P.tab = tab; render(); }, render: () => root && render(), P };
})();
