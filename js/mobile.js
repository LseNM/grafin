/* Bản điện thoại: 4 tab — Nhập (mặc định) · Tổng quan · Ngân sách · Lịch sử. */
(function () {
  const P = { tab: 'add', type: 'chi', amt: '', desc: '', cat: null, manual: false, date: null, pay: null, dv: 'cat', bview: 'cat', open: 'food', hf: 'all', hq: '', payOpen: null, M: null };
  const st = () => Store.st, I = IC.svg;
  let root;

  function header(title, opts = {}) {
    return `<div class="m-ah"><h2>${title}</h2><span class="sp"></span>${UI.syncBadge(true)}
      ${opts.month ? `<span class="mth"><button data-mm="-1" aria-label="Tháng trước">${I('left', 18)}</button>${CT.mShort(P.M)}<button data-mm="1" aria-label="Tháng sau">${I('right', 18)}</button></span>` : ''}
      <button class="icb" data-act="settings" aria-label="Cài đặt">${I('settings', 19)}</button></div>`;
  }
  function banners() {
    const out = [];
    if (!st().cfg.income) out.push(`<div class="banner">${I('upload', 18)}<span>Chưa có ngân sách. Nhập file ngân sách cá nhân (.json)</span><button data-act="importcfg">Nhập</button></div>`);
    if (!Store.connected()) out.push(`<div class="banner">${I('cloudoff', 18)}<span>Chưa kết nối Google Sheet, dữ liệu chỉ nằm trên máy này</span><button data-act="guide">Kết nối</button></div>`);
    else if (!Store.notifOn() && 'Notification' in window) out.push(`<div class="banner ok">${I('bell', 18)}<span>Bật thông báo để nhận hạn mức tuần và tổng kết 21:00</span><button data-act="settings">Bật</button></div>`);
    return out.join('');
  }

  /* ---------- NHẬP ---------- */
  function vAdd() {
    if (!P.manual) P.cat = CT.guessCat(st(), P.desc);
    const amt = +P.amt || 0, c = P.cat && CT.cat(st(), P.cat), date = P.date || CT.today(), m = CT.ym(date);
    const eff = P.pay || (c && c.src) || '', onCard = eff === CT.A(st()).card;
    let hint = 'Gõ số tiền rồi chọn danh mục', hk = '';
    if (P.type === 'thu') hint = 'Hoàn tiền thẻ, thu nhập phụ… (không tính vào chi tiêu)';
    else if (c) {
      const wk = !!c.weekly, b = wk ? c.weekly : CT.budgetOf(st(), c, m), left = b - (wk ? CT.weekSpent(st(), c.id, date) : CT.spentOf(st(), c.id, m)) - amt;
      hk = left < 0 ? 'crit' : left < b * 0.2 ? 'warn' : '';
      hint = `${CT.esc(c.short)} ${wk ? 'tuần' : 'tháng'} này ${left < 0 ? 'lố' : 'còn'} <b>${CT.short(Math.abs(left))}</b>${onCard && c.cb ? ` · hoàn ${(c.cb * 100).toLocaleString('vi-VN')}%` : ''}`;
    }
    const quick = st().cfg.quick.filter(id => CT.cat(st(), id)), other = P.cat && !quick.includes(P.cat) ? CT.cat(st(), P.cat) : null;
    const chip = id => { const k = CT.cat(st(), id); return UI.chip(k, P.cat === id ? (P.manual ? 'on' : 'on guess') : '', `data-c="${id}"`); };
    return header(P.type === 'thu' ? 'Tiền vào' : 'Nhập') + `<div class="m-body">
      ${banners()}
      <div class="seg"><button data-t="chi" class="${P.type === 'chi' ? 'on' : ''}">Khoản chi</button><button data-t="thu" class="${P.type === 'thu' ? 'on' : ''}">Tiền vào</button></div>
      <div class="amt"><div class="v ${amt ? '' : 'zero'}">${CT.num(amt)}<small>₫</small></div><div class="hint ${hk}">${hint}</div></div>
      ${P.type === 'thu' ? '' : `<div class="chips">${quick.map(chip).join('')}
        ${other ? UI.chip(other, 'on', 'data-more') : `<button class="chip" data-more><span class="cico" style="width:30px;height:30px">${I('more', 16)}</span><span class="lbl">Tất cả</span></button>`}</div>${UI.payRow(eff)}`}
      <div class="descrow"><input class="inp" id="mDesc" placeholder="Ghi chú, vd: phở" value="${CT.esc(P.desc)}" autocomplete="off">
        <label class="dbtn ${date !== CT.today() ? 'warn' : ''}" title="Đổi ngày">${I('calendar', 17)}${date === CT.today() ? 'Hôm nay' : CT.ddmm(date)}<input type="date" id="mDate" value="${date}" max="${CT.today()}"></label>
        <button class="cam" data-cam aria-label="Chụp bill">${I('camera', 20)}</button><input type="file" id="mFile" accept="image/*" capture="environment" hidden></div>
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map(k => `<button data-k="${k}" aria-label="${k === '⌫' ? 'Xoá' : k}">${k === '⌫' ? I('back', 24) : k}</button>`).join('')}
        <button class="sv" data-save ${amt && (P.type === 'thu' || P.cat) ? '' : 'disabled'}>${amt ? `${I('check', 19, 2.2)}Lưu ${CT.short(amt)}${c && P.type === 'chi' ? ' · ' + CT.esc(c.short) : ''}` : 'Lưu'}</button></div></div>`;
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
    const m = P.M, T = CT.totals(st(), m), left = T.budget - T.spent, today = CT.today(), isCur = m === CT.ym(today);
    const vl = CT.varLeft(st(), m), PL = CT.pool(st(), m, today, true);
    const pm = CT.paydayMonth(st(), today), showPay = pm && isCur;
    let pay = '';
    if (showPay) {
      const plan = CT.payPlan(st(), pm), ch = st().checks[pm] || {}, done = plan.filter(p => ch[p.k]).length;
      if (P.payOpen === null) P.payOpen = done < plan.length;
      pay = `<div class="card pay"><div class="h" data-tg>${I('wallet', 19)}Lương ${CT.mShort(pm)}: chuyển từ ${CT.esc(CT.A(st()).sea)}<span class="sp"></span><span class="st ${done === plan.length ? 'good' : 'warn'}">${done}/${plan.length}</span>${I(P.payOpen ? 'up' : 'down', 18)}</div>
        ${P.payOpen ? `<div style="margin-top:8px">${plan.map(p => `<div class="ln ${ch[p.k] ? 'done' : ''}" data-ck="${pm}|${p.k}"><div class="box">${ch[p.k] ? I('check', 15, 2.6) : ''}</div><span>${CT.esc(p.title)}</span><b>${CT.short(p.amt)}</b></div>`).join('')}</div>` : ''}</div>`;
    }
    const wk = ['anngoai', 'bhx'].map(id => CT.cat(st(), id)).filter(c => c && c.weekly);
    const [ws, we] = CT.weekRange(today), data = P.dv === 'pay' ? UI.payData(m) : UI.groupData(m);
    const lastM = CT.addM(CT.ym(today), -1), showRep = isCur && Number(today.slice(8)) <= 10 && CT.spends(st(), lastM).length;
    const wrow = (ico, name, sp, lim) => { const r = lim - sp; return `<div class="it"><div class="mrow">${ico}<div class="t">${name}</div><div class="nv">${CT.short(sp)} <span style="color:var(--ink3);font-weight:400">/ ${CT.short(lim)}</span><small class="${r < 0 ? 'crit' : ''}">${r < 0 ? 'lố ' + CT.short(-r) : 'còn ' + CT.short(r)}</small></div></div>${UI.tr(sp, lim)}</div>`; };
    const pct = T.budget ? T.spent / T.budget * 100 : 0, A = CT.A(st());
    return header('Tổng quan', { month: true }) + `<div class="m-body scroll">
      <div class="band"><div class="l">Đã chi ${CT.mLabel(m).toLowerCase()}</div><div class="v">${CT.num(T.spent)}<small>₫</small></div>
        <div class="m"><i class="${pct > 100 ? 'crit' : ''}" style="width:${Math.min(100, pct)}%"></i></div>
        <div class="r"><span>Ngân sách ${CT.short(T.budget)}</span><span>${left < 0 ? 'Lố' : 'Còn'} <b>${CT.short(Math.abs(left))}</b></span></div>
        <div class="stats"><div><span>Tiết kiệm</span><b class="gold">${CT.short(T.save)}</b></div><div><span>${isCur ? 'Mỗi ngày còn' : 'Linh hoạt còn'}</span><b class="${isCur && PL.free < 0 ? 'crit' : ''}">${CT.short(isCur ? PL.perDay : vl)}</b></div><div><span>Hoàn ${CT.esc(A.cardShort)}</span><b>${CT.short(T.cash)}</b></div></div></div>
      ${showRep ? `<button class="linkrow" data-rep="${lastM}">${I('file', 20)}Báo cáo ${CT.mLabel(lastM)} đã sẵn sàng${I('right', 18)}</button>` : ''}
      ${pay}
      <div class="card wk"><div class="ph">Hạn mức tuần này<span class="sub">${CT.ddmm(ws)} – ${CT.ddmm(we)}</span></div>
        ${wk.map(c => wrow(IC.cat(c, 32), CT.esc(c.short), CT.weekSpent(st(), c.id, today), c.weekly)).join('')}
        ${wrow(`<span class="cico" style="--c:var(--s1);width:32px;height:32px">${I('card', 16)}</span>`, `${CT.esc(A.card)}<small>trần tháng</small>`, T.cardSpent, st().cfg.cap)}</div>
      <div class="card"><div class="ph" style="margin:0">Chi theo<span class="sub"><span class="seg sm"><button data-dv="cat" class="${P.dv === 'cat' ? 'on' : ''}">Danh mục</button><button data-dv="pay" class="${P.dv === 'pay' ? 'on' : ''}">Trả bằng</button></span></span></div>
        ${data.length ? `<div class="donutrow">${UI.donutSvg(data, 104, false)}${UI.legend(data)}</div>` : '<div class="empty">Chưa có khoản chi nào tháng này</div>'}</div>
      <button class="linkrow" data-rep="${m}">${I('file', 20)}Báo cáo ${CT.mLabel(m)}${I('right', 18)}</button></div>`;
  }
  function bindDash() {
    const tg = root.querySelector('[data-tg]'); if (tg) tg.onclick = () => { P.payOpen = !P.payOpen; render(); };
    root.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const [m, k] = b.dataset.ck.split('|'); Store.toggleCheck(m, k); });
    root.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => UI.report(b.dataset.rep));
    root.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { P.dv = b.dataset.dv; render(); });
  }

  /* ---------- NGÂN SÁCH ---------- */
  const clean = t => t.replace(/^[✓⚠⛔]\s*/, '');
  function vBudget() {
    const m = P.M, T = CT.totals(st(), m);
    let inner;
    if (P.bview === 'cat') {
      inner = CT.groups(st()).map(g => {
        const cs = st().cfg.cats.filter(c => c.group === g.id), G = CT.groupStatus(st(), g, m), open = P.open === g.id;
        const showSt = G.s && (G.s.k !== 'good' || cs.every(c => c.tick));
        return `<div class="grp"><div class="gh" data-g="${g.id}"><span class="cico" style="--c:${g.color};width:34px;height:34px">${I(IC.catName({ id: '', group: g.id }) || 'more', 17)}</span>
            <span><span class="t">${g.name}${showSt ? `<span class="st ${G.s.k}">${clean(G.s.t)}</span>` : ''}</span><span class="ds">${g.desc}</span></span>
            <span class="n">${CT.short(G.sp)}<small>/ ${CT.short(G.b)}</small></span>${I(open ? 'up' : 'down', 18)}</div>
          ${open ? `<div class="items">${cs.map(c => {
            const b = CT.budgetOf(st(), c, m), s = CT.spentOf(st(), c.id, m), ss = CT.status(s, b, c), tk = c.tick && b > 0 ? CT.isTicked(st(), c.id, m) : null;
            return `<div class="itm ${tk ? 'done' : ''}">${tk !== null ? `<span class="box ${tk ? 'on' : ''}" data-tick="${c.id}">${tk ? I('check', 15, 2.6) : ''}</span>` : '<span style="width:0"></span>'}${IC.cat(c, 30)}
              <span class="nm" data-eb="${c.id}">${CT.esc(c.name)} ${!c.tick && ss && ss.k !== 'good' ? `<span class="st ${ss.k}">${clean(ss.t)}</span>` : ''}</span>
              <span class="nn" data-eb="${c.id}">${CT.short(s)} / ${b ? CT.short(b) : '—'}</span>${c.tick ? '' : UI.tr(s, b, c)}</div>`;
          }).join('')}<div class="tiny" style="padding-top:10px">${cs.some(c => c.tick) ? 'Bấm ô vuông khi đã trả. ' : ''}Bấm tên khoản để sửa ngân sách.</div></div>` : UI.tr(G.sp, G.b)}</div>`;
      }).join('');
    } else {
      const start = st().cfg.start;
      let lad = '', tt = 0;
      for (let i = 0; i < 6; i++) { const mm = CT.addM(start, i), a = CT.totals(st(), mm).save; tt += a; lad += `<tr class="${mm === m ? 'cur' : ''}"><td>Sổ ${i + 1}</td><td>${CT.mShort(mm)}</td><td>${CT.mShort(CT.addM(mm, 6))}</td><td class="r">${CT.short(a)}</td><td class="r">+${CT.short(a * 0.066 * 182 / 365)}</td></tr>`; }
      const sink = CT.rollBal(st(), CT.cat(st(), 'sinking'), m), fun = CT.rollBal(st(), CT.cat(st(), 'anchoi'), m);
      inner = `<div class="ftile"><div class="card"><div class="k">${IC.cat(CT.cat(st(), 'sinking') || { group: 'fund' }, 28)}Sinking Fund</div><div class="v">${sink == null ? '—' : CT.short(sink)}</div><div class="tiny">cưới, khám, sửa xe</div></div>
        <div class="card"><div class="k">${IC.cat(CT.cat(st(), 'anchoi') || { group: 'fund' }, 28)}Quỹ ăn chơi</div><div class="v">${fun == null ? '—' : CT.short(fun)}</div><div class="tiny">không hết thì cộng dồn</div></div></div>
        <div class="card"><div class="ph">Sổ tiết kiệm bậc thang<span class="sub">6 tháng · ~6,6%/năm</span></div>
        <table class="lad"><tr><th>Sổ</th><th>Mở</th><th>Đáo hạn</th><th class="r">Gốc</th><th class="r">Lãi</th></tr>${lad}
        <tr class="tot"><td colspan="3">Tổng 6 sổ</td><td class="r">${CT.short(tt)}</td><td class="r">+${CT.short(tt * 0.066 * 182 / 365)}</td></tr></table>
        <div class="tiny" style="margin-top:10px">Sổ đáo hạn thì gộp với lương tháng đó và mở lại. Lãi là ước tính.</div></div>`;
    }
    return header('Ngân sách', { month: true }) + `<div class="m-body scroll">
      <div class="sum3"><div>Lương<b>${CT.short(st().cfg.income)}</b></div><div>Ngân sách chi<b>${CT.short(T.budget)}</b></div><div>Tiết kiệm<b class="save">${CT.short(T.save)}</b></div></div>
      <div class="seg"><button data-v="cat" class="${P.bview === 'cat' ? 'on' : ''}">Danh mục</button><button data-v="fund" class="${P.bview === 'fund' ? 'on' : ''}">Quỹ & tiết kiệm</button></div>${inner}</div>`;
  }
  function bindBudget() {
    root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { P.bview = b.dataset.v; render(); });
    root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { P.open = P.open === b.dataset.g ? null : b.dataset.g; render(); });
    root.querySelectorAll('[data-tick]').forEach(b => b.onclick = () => { const on = Store.toggleTick(b.dataset.tick, P.M); UI.toast(on ? `Đã trả ${CT.cat(st(), b.dataset.tick).short}. Good job ${CT.name(st())}! 💪` : 'Đã bỏ tick'); });
    root.querySelectorAll('[data-eb]').forEach(b => b.onclick = () => UI.editBudget(b.dataset.eb, P.M));
  }

  /* ---------- LỊCH SỬ ---------- */
  function vHist() {
    const items = CT.live(st()).filter(t => CT.ym(t.date) === P.M && (P.hf === 'all' || (P.hf === 'thu') === (t.type === 'thu')) && (!P.hq || (t.desc || '').toLowerCase().includes(P.hq.toLowerCase())))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.updated || 0) - (a.updated || 0));
    const days = [...new Set(items.map(t => t.date))];
    return header('Lịch sử', { month: true }) + `<div class="m-body">
      <div class="srch">${I('search', 18)}<input class="inp" id="mQ" placeholder="Tìm khoản chi" value="${CT.esc(P.hq)}"></div>
      <div class="flt">${[['all', 'Tất cả'], ['chi', 'Khoản chi'], ['thu', 'Tiền vào']].map(([k, t]) => `<button data-f="${k}" class="${P.hf === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="hl">${days.map(d => { const its = items.filter(t => t.date === d), sum = its.filter(t => t.type !== 'thu').reduce((s, t) => s + t.amount, 0);
        return `<div class="dh"><span>${d === CT.today() ? 'Hôm nay' : CT.ddmm(d)}</span><span>−${CT.num(sum)}</span></div>` + its.map(t => UI.liHTML(t)).join(''); }).join('') || '<div class="empty">Chưa có giao dịch nào trong tháng này</div>'}</div>
      <div class="exp"><button class="btn" data-csv>${I('download', 17)}Xuất CSV</button><button class="btn" data-rep="${P.M}">${I('file', 17)}Báo cáo tháng</button></div></div>`;
  }
  function bindHist() {
    const q = root.querySelector('#mQ'); q.oninput = () => { P.hq = q.value; const pos = q.selectionStart; render(); const n = root.querySelector('#mQ'); n.focus(); n.setSelectionRange(pos, pos); };
    root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { P.hf = b.dataset.f; render(); });
    root.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => UI.txSheet(b.dataset.tx, t => { Object.assign(P, { tab: 'add', type: t.type, amt: String(t.amount), desc: t.desc, cat: t.type === 'thu' ? null : t.cat, manual: true, date: t.date, pay: t.pay || null }); Store.deleteTx(t.id); }));
    root.querySelector('[data-csv]').onclick = UI.exportCsv;
    root.querySelector('[data-rep]').onclick = () => UI.report(P.M);
  }

  /* ---------- khung ---------- */
  const TABS = [['add', 'plus', 'Nhập'], ['dash', 'chart', 'Tổng quan'], ['budget', 'target', 'Ngân sách'], ['hist', 'receipt', 'Lịch sử']];
  function render() {
    if (!P.M) P.M = CT.ym(CT.today());
    const view = { add: vAdd, dash: vDash, budget: vBudget, hist: vHist }[P.tab]();
    const keep = root.querySelector('.m-body.scroll'), y = keep ? keep.scrollTop : 0;
    root.innerHTML = `<div class="m-app">${view}<nav class="m-tb">${TABS.map(([k, i, t]) => `<button data-tab="${k}" class="${P.tab === k ? 'on' : ''}"><span class="pill">${I(i, 21)}</span>${t}</button>`).join('')}</nav></div>`;
    const sc = root.querySelector('.m-body.scroll'); if (sc && keep) sc.scrollTop = y;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { P.tab = b.dataset.tab; if (P.tab !== 'add') P.M = P.M || CT.ym(CT.today()); render(); });
    root.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { P.M = CT.addM(P.M, +b.dataset.mm); render(); });
    ({ add: bindAdd, dash: bindDash, budget: bindBudget, hist: bindHist })[P.tab]();
  }
  window.Mobile = { mount(el, tab) { root = el; if (tab) P.tab = tab; render(); }, render: () => root && render(), P };
})();
