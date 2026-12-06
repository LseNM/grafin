/* Bản laptop: 6 tab — Tổng quan · Thêm chi tiêu · Ngân sách · Ngày lương · Quỹ & tiết kiệm · Lịch sử. Không cuộn trang. */
(function () {
  const D = { tab: 'dash', M: null, type: 'chi', cat: null, manual: false, pay: null, dv: 'cat', editId: null, hPage: 0, hq: '', hc: '' };
  const st = () => Store.st;
  let root;
  const TABS = [['dash', '📊', 'Tổng quan'], ['add', '➕', 'Thêm chi tiêu'], ['budget', '🎯', 'Ngân sách'], ['pay', '💸', 'Ngày lương'], ['fund', '🐷', 'Quỹ & tiết kiệm'], ['hist', '🧾', 'Lịch sử']];

  function shell() {
    root.innerHTML = `<div class="d-app"><nav class="d-nav"><div class="d-brand"><img class="logo" src="icons/logo.svg" alt="">Grafin</div>
      ${TABS.map(([k, i, t]) => `<button data-tab="${k}"><span class="ic">${i}</span>${t}</button>`).join('')}
      <div class="foot">🔒 Không kết nối ngân hàng. Dữ liệu nằm trong Google Sheet của bạn.<br><span id="dVer"></span></div></nav>
      <main class="d-main"><header class="d-top"><h1 id="dTitle"></h1><div class="month"><button data-mm="-1">‹</button><span id="dMonth"></span><button data-mm="1">›</button></div>
      <span class="sp"></span><span id="dSync"></span><button class="iconbtn" data-act="settings" title="Cài đặt">⚙️</button></header><section class="d-tab" id="dTab"></section></main></div>`;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { D.tab = b.dataset.tab; render(); });
    root.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { D.M = CT.addM(D.M, +b.dataset.mm); D.hPage = 0; render(); });
    root.querySelector('#dVer').textContent = 'v' + CT.VERSION;
    new ResizeObserver(() => { clearTimeout(D._rz); D._rz = setTimeout(draw, 60); }).observe(root.querySelector('#dTab'));
  }

  /* ---------- TỔNG QUAN ---------- */
  function vDash() {
    const m = D.M, T = CT.totals(st(), m), left = T.budget - T.spent, isCur = m === CT.ym(CT.today());
    const vl = CT.varLeft(st(), m), dl = isCur ? CT.daysInMonth(m) - Number(CT.today().slice(8)) + 1 : 0;
    const pm = CT.paydayMonth(st(), CT.today()), payNote = isCur && pm ? `<div class="sub" style="margin-top:4px">💸 Mùa lương: xem tab <a href="#" data-go="pay">Ngày lương</a></div>` : '';
    return { cls: 'dash', html: `
      <div class="card kpi hero2" style="grid-column:span 3"><div class="lab">💳 Đã chi tháng này</div><div class="val">${CT.vnd(T.spent)}</div><div class="sub">ngân sách ${CT.vnd(T.budget)} · ${T.budget ? Math.round(T.spent / T.budget * 100) : 0}%</div><div class="meter"><i style="width:${T.budget ? Math.min(100, T.spent / T.budget * 100) : 0}%"></i></div></div>
      <div class="card kpi" style="grid-column:span 3"><div class="lab">🧮 Còn được chi</div><div class="val" style="${left < 0 ? 'color:var(--crit)' : ''}">${CT.vnd(left)}</div><div class="sub">${isCur ? `Chi linh hoạt còn ~${CT.short(vl / dl)}/ngày (${dl} ngày)` : `Chi linh hoạt còn ${CT.short(vl)}`}</div>${payNote}</div>
      <div class="card kpi save2" style="grid-column:span 3"><div class="lab">🐷 Tiết kiệm tháng này</div><div class="val">${CT.vnd(T.save)}</div><div class="sub">${Math.round(T.save / st().cfg.income * 100)}% lương → ${CT.A(st()).save}</div></div>
      <div class="card kpi" style="grid-column:span 3"><div class="lab">🎁 Hoàn tiền ${CT.A(st()).cardShort} ước tính</div><div class="val">${CT.vnd(T.cash)}</div><div class="sub">Đã quẹt ${CT.A(st()).cardShort} ${CT.short(T.uob)} / trần ${CT.short(st().cfg.cap)}${T.inn ? ' · tiền vào ' + CT.short(T.inn) : ''}</div></div>
      <div class="card" style="grid-column:span 4"><h3>Chi theo <span class="seg sm inl"><button data-dv="cat" class="${D.dv === 'cat' ? 'on' : ''}">nhóm</button><button data-dv="pay" class="${D.dv === 'pay' ? 'on' : ''}">trả bằng</button></span></h3><div class="grow" id="gDonut"></div></div>
      <div class="card" style="grid-column:span 5"><h3>Khoản dễ lố <small>đã chi / ngân sách tháng</small></h3><div class="grow"><div class="rows">${['anngoai', 'bhx', 'me', 'xang', 'shopee', 'grabxe', 'anchoi', 'sinking'].map(id => barRow(id, m)).join('')}</div></div></div>
      <div class="card" style="grid-column:span 3"><h3>Hạn mức tuần này <small>${CT.weekRange(CT.today()).map(CT.ddmm).join(' – ')}</small></h3><div class="grow">${weekBlock()}</div></div>
      <div class="card" style="grid-column:span 7"><h3>6 tháng gần nhất <small>cột = đã chi · vạch = ngân sách</small></h3><div class="grow" id="gTrend"></div></div>
      <div class="card" style="grid-column:span 5"><h3>Gần đây <small><a href="#" data-go="hist">xem tất cả →</a> · <a href="#" data-rep="${m}">📄 báo cáo</a></small></h3><div class="grow" id="gRecent"></div></div>` };
  }
  function barRow(id, m) {
    const c = CT.cat(st(), id); if (!c) return '';
    const b = CT.budgetOf(st(), c, m), sp = CT.spentOf(st(), id, m), s = CT.status(sp, b);
    return `<div class="brow" data-tip="<b>${c.name}</b><br>Đã chi ${CT.vnd(sp)}<br>Ngân sách ${CT.vnd(b)}<br>Còn ${CT.vnd(b - sp)}"><div class="nm">${c.icon} ${c.name}</div>${UI.tr(sp, b)}<div class="v">${CT.short(sp)} / ${CT.short(b)} ${s && s.k !== 'good' ? `<span class="st ${s.k}">${s.t}</span>` : ''}</div></div>`;
  }
  function weekBlock() {
    const today = CT.today(), T = CT.totals(st(), CT.ym(today));
    const item = (lab, sp, lim) => `<div data-tip="${lab}: ${CT.vnd(sp)} / ${CT.vnd(lim)}"><div class="t"><span>${lab}</span><b>${CT.short(sp)} / ${CT.short(lim)}</b></div>${UI.tr(sp, lim)}<div class="tiny" style="margin-top:3px">${sp > lim ? '⛔ Lố ' + CT.short(sp - lim) : 'Còn ' + CT.short(lim - sp)}</div></div>`;
    return `<div class="wkd">${['anngoai', 'bhx'].map(id => { const c = CT.cat(st(), id); return c && c.weekly ? item(c.icon + ' ' + c.short, CT.weekSpent(st(), id, today), c.weekly) : ''; }).join('')}${item('💳 ' + CT.A(st()).card + ' (tháng)', T.uob, st().cfg.cap)}</div>`;
  }

  /* ---------- THÊM ---------- */
  function vAdd() {
    const cats = st().cfg.cats;
    return { cls: 'add', html: `<div class="d-add"><div class="card" style="display:flex;flex-direction:column">
      <div style="display:flex;align-items:center;gap:12px"><div class="seg" style="width:240px"><button data-t="chi" class="${D.type === 'chi' ? 'on' : ''}">Chi</button><button data-t="thu" class="${D.type === 'thu' ? 'on' : ''}">Tiền vào</button></div>
        <span class="tiny">Gõ "85k", "1,5tr" cũng được · Enter để lưu</span><span style="flex:1"></span><button class="btn" data-cam>📷 Đọc bill</button><input type="file" id="dFile" accept="image/*" hidden></div>
      <div class="amount"><input id="dAmt" inputmode="decimal" placeholder="0" autocomplete="off"><span>đ</span></div>
      <div class="quick">${[20000, 50000, 100000, 200000, 500000].map(v => `<button data-q="${v}">+${CT.short(v)}</button>`).join('')}<button data-q="0">Xoá</button></div>
      <div style="display:grid;grid-template-columns:1fr 170px;gap:12px;margin-top:12px"><input class="inp" id="dDesc" placeholder="Mô tả — vd: grab dine out phở, bhx rau trứng, xăng" autocomplete="off"><input class="inp" id="dDate" type="date" value="${CT.today()}" max="${CT.today()}"></div>
      <div class="guess" id="dGuess"></div>
      <div class="dchips" id="dChips" style="${D.type === 'thu' ? 'display:none' : ''}">${cats.map(c => `<button class="chip" data-c="${c.id}" title="${c.name}"><b>${c.icon}</b>${c.short}</button>`).join('')}</div>
      <div id="dPay" style="margin-top:10px;${D.type === 'thu' ? 'display:none' : ''}"></div>
      <button class="savebtn" id="dSave">${D.editId ? 'Lưu thay đổi' : D.type === 'thu' ? 'Lưu tiền vào' : 'Lưu khoản chi'}</button></div>
      <div class="card" style="display:flex;flex-direction:column"><h3>Gần đây <small id="dToday"></small></h3><div class="grow" id="gList" style="overflow:auto"></div></div></div>` };
  }
  function bindAdd() {
    const amt = root.querySelector('#dAmt'), desc = root.querySelector('#dDesc');
    const upd = () => {
      if (!D.manual) D.cat = CT.guessCat(st(), desc.value);
      const g = root.querySelector('#dGuess'), c = D.cat && CT.cat(st(), D.cat), eff = D.pay || (c && c.src) || '';
      const pr = root.querySelector('#dPay'); pr.innerHTML = UI.payRow(eff); pr.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { D.pay = b.dataset.pay; upd(); });
      if (D.type === 'thu') { g.className = 'guess'; g.textContent = '💰 Tiền vào (hoàn tiền thẻ, thu nhập phụ…) — không tính vào chi tiêu.'; }
      else if (c) { const left = c.weekly ? c.weekly - CT.weekSpent(st(), c.id, CT.today()) : CT.budgetOf(st(), c, CT.ym(CT.today())) - CT.spentOf(st(), c.id, CT.ym(CT.today()));
        g.className = 'guess'; g.innerHTML = `${D.manual ? '✋ Bạn chọn' : '🤖 Tự nhận'}: <b>&nbsp;${c.icon} ${c.name}</b>&nbsp;· ${eff} · ${c.weekly ? 'tuần' : 'tháng'} này còn <b>&nbsp;${CT.short(left)}</b>`; }
      else { g.className = 'guess unk'; g.textContent = desc.value ? '❓ Chưa nhận ra — chọn danh mục bên dưới' : 'Gõ mô tả, app tự đoán danh mục.'; }
      root.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === D.cat));
    };
    root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { D.type = b.dataset.t; render(); });
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { D.cat = b.dataset.c; D.manual = true; upd(); });
    root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const v = +b.dataset.q; amt.value = v ? CT.num(CT.parseAmount(amt.value) + v) : ''; amt.focus(); });
    amt.onblur = () => { const v = CT.parseAmount(amt.value); if (v) amt.value = CT.num(v); };
    desc.oninput = () => { D.manual = false; upd(); };
    const save = () => {
      const a = CT.parseAmount(amt.value); if (!a) { UI.toast('Nhập số tiền trước nhé'); amt.focus(); return; }
      if (D.type === 'chi' && !D.cat) { UI.toast('Chọn danh mục cho khoản này'); return; }
      const date = root.querySelector('#dDate').value || CT.today();
      const c = D.cat && CT.cat(st(), D.cat), pay = D.type === 'thu' ? '' : (D.pay || (c && c.src) || '');
      if (D.editId) { Store.updateTx(D.editId, { amount: a, desc: desc.value.trim(), date, cat: D.type === 'thu' ? 'thu' : D.cat, type: D.type, pay }); UI.toast('Đã sửa ' + CT.vnd(a)); D.editId = null; }
      else UI.saveEntry({ amount: a, desc: desc.value.trim(), cat: D.cat, type: D.type, date, pay });
      D.cat = null; D.manual = false; D.pay = null; render(); setTimeout(() => root.querySelector('#dAmt') && root.querySelector('#dAmt').focus(), 30);
    };
    root.querySelector('#dSave').onclick = save;
    [amt, desc, root.querySelector('#dDate')].forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') save(); }));
    root.querySelector('[data-cam]').onclick = () => root.querySelector('#dFile').click();
    root.querySelector('#dFile').onchange = e => { const f = e.target.files[0]; if (f) UI.billFlow(f, pre => { if (pre) { D.type = 'chi'; D.cat = pre.cat; D.manual = !!pre.cat; render(); root.querySelector('#dAmt').value = pre.amount ? CT.num(pre.amount) : ''; root.querySelector('#dDesc').value = pre.desc || ''; } }); };
    if (D.pre) { amt.value = CT.num(D.pre.amount); desc.value = D.pre.desc || ''; root.querySelector('#dDate').value = D.pre.date; D.pre = null; }
    upd(); setTimeout(() => amt.focus(), 30);
  }

  /* ---------- NGÂN SÁCH ---------- */
  function vBudget() {
    const m = D.M, T = CT.totals(st(), m);
    const cards = st().cfg.cats.map(c => {
      const b = CT.budgetOf(st(), c, m), sp = CT.spentOf(st(), c.id, m), s = CT.status(sp, b), adj = (st().cfg.adj || []).find(x => x.month === m && x.cat === c.id);
      const tk = c.tick && b > 0 ? CT.isTicked(st(), c.id, m) : null, g = CT.grp(c.group);
      return `<div class="card bc" data-tip="${g.name}<br>${c.src}${c.cb ? ' · hoàn ' + (c.cb * 100).toLocaleString('vi-VN') + '%' : ''}${c.weekly ? '<br>Hạn mức tuần ' + CT.vnd(c.weekly) : ''}${adj ? '<br>✎ ' + CT.esc(adj.note || 'điều chỉnh riêng tháng này') : ''}${c.roll ? '<br>Quỹ cộng dồn còn ' + CT.vnd(CT.rollBal(st(), c, m) || 0) : ''}">
        <div class="hd"><span class="gdot" style="background:${g.color}"></span><span class="nm">${c.icon} ${c.name}</span>${tk !== null ? `<span class="st ${tk ? 'good' : 'warn'}">${tk ? '✓ Đã trả' : 'Chưa trả'}</span>` : s ? `<span class="st ${s.k}">${s.t}</span>` : ''}</div>
        <div class="nums"><span>Đã chi <b>${CT.short(sp)}</b></span><span>${b ? 'Ngân sách ' + CT.short(b) : 'Không áp dụng'}${adj ? ' ✎' : ''}</span></div>
        ${UI.tr(sp, b)}
        <div class="meta">${tk !== null ? `<button class="tk ${tk ? 'done' : ''}" data-tick="${c.id}"><span class="box">${tk ? '✓' : ''}</span>${tk ? 'Đã trả' : 'Tick khi đã trả'}</button>` : `<span>${c.src} · ${b - sp >= 0 ? 'còn ' + CT.short(b - sp) : 'lố ' + CT.short(sp - b)}</span>`}<button data-eb="${c.id}">✎ Sửa</button></div></div>`;
    }).join('');
    return { cls: 'budget', html: `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      <div class="card"><div class="tiny">Lương</div><div style="font-size:21px;font-weight:750">${CT.vnd(st().cfg.income)}</div></div>
      <div class="card"><div class="tiny">Tổng ngân sách chi</div><div style="font-size:21px;font-weight:750">${CT.vnd(T.budget)}</div></div>
      <div class="card"><div class="tiny">Đã chi</div><div style="font-size:21px;font-weight:750">${CT.vnd(T.spent)}</div></div>
      <div class="card"><div class="tiny">→ Tiết kiệm (= lương − ngân sách)</div><div style="font-size:21px;font-weight:750;color:var(--good-ink)">${CT.vnd(T.save)}</div></div></div>
      <div class="bgrid">${cards}</div>` };
  }

  /* ---------- NGÀY LƯƠNG ---------- */
  function vPay() {
    const m = D.M, plan = CT.payPlan(st(), m), ch = st().checks[m] || {}, inc = st().cfg.income;
    const fixed = st().cfg.cats.filter(c => c.tick && CT.budgetOf(st(), c, m) > 0);
    return { cls: 'pay', html: `
      <div class="card" style="grid-column:1 / -1"><h3>Lương ${CT.vnd(inc)} cho ${CT.mLabel(m).toLowerCase()} chia ra sao <small>lương về trước ngày 1 → làm 4 bước này khi lương vừa về</small></h3>
        <div class="splitbar">${plan.filter(p => p.amt > 0).map(p => `<div style="flex:${p.amt};background:${p.hex}" data-tip="<b>${p.title}</b><br>${CT.vnd(p.amt)}">${p.amt / inc > 0.08 ? CT.short(p.amt) + ' · ' + Math.round(p.amt / inc * 100) + '%' : ''}</div>`).join('')}</div>
        <div class="splitleg">${plan.map(p => `<span><i style="background:${p.hex}"></i>${p.title} · <b>${CT.short(p.amt)}</b></span>`).join('')}</div></div>
      <div class="card"><h3>4 bước chuyển từ ${CT.A(st()).sea} <small>${plan.filter(p => ch[p.k]).length}/4 xong · bấm thẻ để đánh dấu</small></h3><div class="steps">${plan.map(p => `<div class="stepc ${ch[p.k] ? 'done' : ''}" data-ck="${m}|${p.k}"><div class="h"><div class="n">${ch[p.k] ? '✓' : p.n}</div><b>${p.title}</b></div><div class="amt2">${CT.vnd(p.amt)}</div><ul>${p.items.map(i => `<li>${CT.esc(i)}</li>`).join('')}</ul></div>`).join('')}</div></div>
      <div class="card"><h3>Khoản cố định & subscription <small>tick = đã trả</small></h3><div class="grow" style="overflow:auto">${fixed.map(c => { const tk = CT.isTicked(st(), c.id, m);
        return `<div class="chk ${tk ? 'done' : ''}" data-tick="${c.id}"><div class="box">${tk ? '✓' : ''}</div><span>${c.icon} ${c.name}</span><b>${CT.short(CT.budgetOf(st(), c, m))}</b></div>`; }).join('')}</div></div>` };
  }

  /* ---------- QUỸ ---------- */
  function vFund() {
    const m = D.M, sink = CT.rollBal(st(), CT.cat(st(), 'sinking'), m), fun = CT.rollBal(st(), CT.cat(st(), 'anchoi'), m), start = st().cfg.start;
    const n = Math.max(0, CT.mDiff(start, m) + 1); let cum = 0; for (let i = 0; i < n; i++) cum += CT.totals(st(), CT.addM(start, i)).save;
    let lad = '', tt = 0, ti = 0;
    for (let i = 0; i < 6; i++) { const mm = CT.addM(start, i), a = CT.totals(st(), mm).save, it = a * 0.066 * 182 / 365; tt += a; ti += it; lad += `<tr${mm === m ? ' style="background:var(--accent-soft)"' : ''}><td>Sổ #${i + 1}</td><td>${CT.mShort(mm)}</td><td>${CT.mShort(CT.addM(mm, 6))}</td><td class="r">${CT.short(a)}</td><td class="r">+${CT.short(it)}</td></tr>`; }
    return { cls: 'fund', html: `
      <div class="card kpi"><div class="lab">🛟 Sinking Fund còn</div><div class="val">${sink == null ? '—' : CT.vnd(sink)}</div><div class="sub">Cưới, khám bệnh, sửa xe · +1tr/tháng, cộng dồn</div></div>
      <div class="card kpi"><div class="lab">🎉 Quỹ ăn chơi còn</div><div class="val">${fun == null ? '—' : CT.vnd(fun)}</div><div class="sub">+1tr/tháng · tiêu không hết cộng dồn</div></div>
      <div class="card kpi save2"><div class="lab">🐷 Tiết kiệm lũy kế (theo kế hoạch)</div><div class="val">${CT.vnd(cum)}</div><div class="sub">${CT.mLabel(start)} → ${CT.mLabel(m)} (${n} tháng)</div></div>
      <div class="card" style="grid-column:span 2"><h3>Tiết kiệm lũy kế 12 tháng <small>theo ngân sách, chưa tính lãi</small></h3><div class="grow" id="gProj"></div></div>
      <div class="card"><h3>6 sổ tiết kiệm bậc thang <small>kỳ hạn 6 tháng · ~6,6%/năm</small></h3><table class="lad"><tr><th>Sổ</th><th>Mở</th><th>Đáo hạn</th><th class="r">Gốc</th><th class="r">Lãi</th></tr>${lad}<tr><td colspan="3"><b>Tổng 6 sổ</b></td><td class="r"><b>${CT.short(tt)}</b></td><td class="r"><b>+${CT.short(ti)}</b></td></tr></table>
        <div class="tiny" style="margin-top:8px">Sổ #1 đáo hạn → gộp với tiền lương tháng đó, mở lại. Lãi là ước tính; số thật xem app ngân hàng.</div></div>` };
  }

  /* ---------- LỊCH SỬ ---------- */
  function vHist() {
    return { cls: 'hist', html: `<div style="display:flex;gap:10px;align-items:center"><input class="inp" id="hQ" placeholder="🔍 Tìm mô tả…" style="width:260px" value="${CT.esc(D.hq)}">
      <select class="inp" id="hC" style="width:auto"><option value="">Tất cả danh mục</option>${st().cfg.cats.map(c => `<option value="${c.id}" ${D.hc === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}<option value="thu" ${D.hc === 'thu' ? 'selected' : ''}>💰 Tiền vào</option></select>
      <span style="flex:1"></span><button class="btn" data-csv>⬇ Xuất CSV (Excel)</button><button class="btn" data-rep="${D.M}">📄 Báo cáo tháng</button></div>
      <div class="card"><div class="grow" id="gHist"></div><div class="pager" id="gPager"></div></div>` };
  }
  function drawHist() {
    const el = root.querySelector('#gHist'); if (!el) return;
    const items = CT.live(st()).filter(t => CT.ym(t.date) === D.M && (!D.hq || (t.desc || '').toLowerCase().includes(D.hq.toLowerCase())) && (!D.hc || t.cat === D.hc)).sort((a, b) => b.date.localeCompare(a.date) || (b.updated || 0) - (a.updated || 0));
    const per = Math.max(5, Math.floor((el.clientHeight - 36) / 40)), pages = Math.max(1, Math.ceil(items.length / per)); D.hPage = Math.min(D.hPage, pages - 1);
    el.innerHTML = items.length ? `<table class="tx"><tr><th>Ngày</th><th>Mô tả</th><th>Danh mục</th><th>Trả bằng</th><th class="r">Số tiền</th><th></th></tr>${items.slice(D.hPage * per, D.hPage * per + per).map(t => {
      const c = t.type === 'thu' ? { icon: '💰', name: 'Tiền vào' } : CT.cat(st(), t.cat) || { icon: '❓', name: '?' };
      return `<tr><td>${CT.ddmm(t.date)}</td><td class="d">${CT.esc(t.desc)}</td><td>${c.icon} ${c.name}</td><td class="muted">${t.type === 'thu' ? '—' : CT.esc(CT.srcOf(st(), t))}</td><td class="r" style="font-weight:650;${t.type === 'thu' ? 'color:var(--good-ink)' : ''}">${t.type === 'thu' ? '+' : ''}${CT.vnd(t.amount)}</td>
        <td class="r">${t.tick ? '' : `<button class="x" data-edit="${t.id}" title="Sửa">✎</button>`}<button class="x" data-del="${t.id}" title="Xoá">✕</button></td></tr>`; }).join('')}</table>` : '<div class="empty">Không có giao dịch nào trong tháng này</div>';
    const sum = items.filter(t => t.type !== 'thu').reduce((s, t) => s + t.amount, 0);
    root.querySelector('#gPager').innerHTML = `<span>${items.length} giao dịch · chi ${CT.vnd(sum)}</span><span style="flex:1"></span><button class="btn" data-pg="-1" ${D.hPage ? '' : 'disabled'}>‹</button><span>Trang ${D.hPage + 1}/${pages}</span><button class="btn" data-pg="1" ${D.hPage < pages - 1 ? '' : 'disabled'}>›</button>`;
    root.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { D.hPage += +b.dataset.pg; drawHist(); });
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const t = st().tx.find(x => x.id === b.dataset.del); if (t && confirm(`Xoá "${t.desc}" ${CT.vnd(t.amount)}?`)) { Store.deleteTx(t.id); UI.toast('Đã xoá'); } });
    root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const t = st().tx.find(x => x.id === b.dataset.edit); Object.assign(D, { tab: 'add', editId: t.id, type: t.type, cat: t.type === 'thu' ? null : t.cat, manual: true, pay: t.pay || null, pre: t }); render(); });
  }

  /* ---------- biểu đồ (vẽ theo kích thước thật) ---------- */
  function draw() {
    const m = D.M;
    const dn = root.querySelector('#gDonut');
    if (dn) { const data = D.dv === 'pay' ? UI.payData(m) : UI.groupData(m); const size = Math.max(90, Math.min(dn.clientHeight - 4, dn.clientWidth * 0.42));
      dn.innerHTML = data.length ? `<div class="donutwrap">${UI.donutSvg(data, size, true)}${UI.legend(data)}</div>` : '<div class="empty">Chưa có khoản chi nào tháng này</div>'; }
    const tr = root.querySelector('#gTrend'); if (tr) drawTrend(tr, m);
    const pj = root.querySelector('#gProj'); if (pj) drawProj(pj, m);
    const rc = root.querySelector('#gRecent');
    if (rc) { const items = CT.live(st()).filter(t => CT.ym(t.date) === m).sort((a, b) => b.date.localeCompare(a.date) || (b.updated || 0) - (a.updated || 0)); const n = Math.max(1, Math.floor(rc.clientHeight / 53));
      rc.innerHTML = items.slice(0, n).map(t => UI.liHTML(t, { date: true })).join('') || '<div class="empty">Chưa có giao dịch</div>';
      rc.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => UI.txSheet(b.dataset.tx, t => { Object.assign(D, { tab: 'add', editId: t.id, type: t.type, cat: t.type === 'thu' ? null : t.cat, manual: true, pay: t.pay || null, pre: t }); render(); })); }
    const gl = root.querySelector('#gList');
    if (gl) { gl.innerHTML = CT.live(st()).sort((a, b) => b.date.localeCompare(a.date) || (b.updated || 0) - (a.updated || 0)).slice(0, 30).map(t => UI.liHTML(t, { date: true })).join('') || '<div class="empty">Chưa có giao dịch</div>';
      gl.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => UI.txSheet(b.dataset.tx, t => { Object.assign(D, { editId: t.id, type: t.type, cat: t.type === 'thu' ? null : t.cat, manual: true, pay: t.pay || null, pre: t }); render(); }));
      const td = root.querySelector('#dToday'); const ts = CT.live(st()).filter(t => t.date === CT.today() && t.type !== 'thu').reduce((s, t) => s + t.amount, 0); if (td) td.textContent = 'hôm nay chi ' + CT.short(ts); }
    drawHist();
  }
  function drawTrend(el, M) {
    const W = el.clientWidth, H = el.clientHeight; if (W < 50 || H < 50) return;
    const ms = [...Array(6)].map((_, i) => CT.addM(M, i - 5)), first = CT.live(st()).reduce((a, t) => t.date < a ? t.date : a, '9999');
    const d = ms.map(m => ({ m, sp: CT.spends(st(), m).reduce((s, t) => s + t.amount, 0), b: st().cfg.cats.reduce((s, c) => s + CT.budgetOf(st(), c, m), 0), has: m >= CT.ym(first) || m >= st().cfg.start }));
    const max = Math.max(1, ...d.filter(x => x.has).map(x => Math.max(x.sp, x.b))) * 1.12, L = 46, R = 10, Tp = 12, B = 24, pw = W - L - R, ph = H - Tp - B, bw = Math.min(46, pw / 6 * 0.5), y = v => Tp + ph - v / max * ph;
    const step = max > 20e6 ? 5e6 : max > 8e6 ? 4e6 : max > 3e6 ? 1e6 : 5e5;
    let g = ''; for (let v = 0; v <= max; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#eceff4"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#8a91a0">${CT.short(v)}</text>`;
    d.forEach((x, i) => {
      const cx = L + pw / 6 * (i + 0.5), top = y(x.sp), sel = x.m === M, over = x.sp > x.b;
      if (x.sp > 0) g += `<path d="M ${cx - bw / 2} ${Tp + ph} V ${top + 4} Q ${cx - bw / 2} ${top} ${cx - bw / 2 + 4} ${top} H ${cx + bw / 2 - 4} Q ${cx + bw / 2} ${top} ${cx + bw / 2} ${top + 4} V ${Tp + ph} Z" style="fill:${over ? 'var(--crit)' : 'var(--s1)'};opacity:${sel ? 1 : 0.55}"/>`;
      if (x.has) g += `<line x1="${cx - bw / 2 - 6}" x2="${cx + bw / 2 + 6}" y1="${y(x.b)}" y2="${y(x.b)}" stroke="#191919" stroke-width="2" stroke-linecap="round"/>`;
      if (sel && x.sp) g += `<text x="${cx}" y="${top - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#191919">${CT.short(x.sp)}</text>`;
      g += `<text x="${cx}" y="${H - 6}" text-anchor="middle" font-size="12" fill="${sel ? '#191919' : '#8a91a0'}" font-weight="${sel ? 700 : 400}">${CT.mShort(x.m)}</text>`;
      g += `<rect x="${cx - pw / 12}" y="${Tp}" width="${pw / 6}" height="${ph}" fill="transparent" data-tip="<b>${CT.mLabel(x.m)}</b><br>Đã chi ${CT.vnd(x.sp)}${x.has ? '<br>Ngân sách ' + CT.vnd(x.b) : ''}${over && x.has ? '<br>⛔ Lố ' + CT.vnd(x.sp - x.b) : ''}"/>`;
    });
    el.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chi tiêu 6 tháng">${g}</svg>`;
  }
  function drawProj(el, M) {
    const W = el.clientWidth, H = el.clientHeight; if (W < 50 || H < 50) return;
    const ms = [...Array(12)].map((_, i) => CT.addM(st().cfg.start, i)); let c = 0;
    const d = ms.map(m => { const s = CT.totals(st(), m).save; c += s; return { m, s, c }; });
    const max = d[11].c * 1.1 || 1, L = 50, R = 18, Tp = 16, B = 24, pw = W - L - R, ph = H - Tp - B, x = i => L + pw * i / 11, y = v => Tp + ph - v / max * ph;
    const step = max > 120e6 ? 40e6 : 20e6; let g = '';
    for (let v = 0; v <= max; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#eceff4"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#8a91a0">${CT.short(v)}</text>`;
    const pts = d.map((p, i) => `${x(i).toFixed(1)},${y(p.c).toFixed(1)}`);
    g += `<path d="M ${x(0)} ${Tp + ph} L ${pts.join(' L ')} L ${x(11)} ${Tp + ph} Z" fill="#00b894" opacity=".12"/><polyline points="${pts.join(' ')}" fill="none" stroke="#00a07f" stroke-width="2" stroke-linejoin="round"/>`;
    d.forEach((p, i) => {
      const sel = p.m === M;
      if (sel || i === 11) g += `<circle cx="${x(i)}" cy="${y(p.c)}" r="5" fill="#00a07f" stroke="#fff" stroke-width="2"/><text x="${x(i)}" y="${y(p.c) - 12}" text-anchor="${i === 11 ? 'end' : 'middle'}" font-size="12" font-weight="700" fill="#191919">${CT.short(p.c)}</text>`;
      g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="${sel ? '#191919' : '#8a91a0'}">${CT.mShort(p.m)}</text>`;
      g += `<rect x="${x(i) - pw / 22}" y="${Tp}" width="${pw / 11}" height="${ph}" fill="transparent" data-tip="<b>${CT.mLabel(p.m)}</b><br>Gửi thêm ${CT.vnd(p.s)}<br>Lũy kế ${CT.vnd(p.c)}"/>`;
    });
    el.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tiết kiệm lũy kế">${g}</svg>`;
  }

  const GRID = { dash: 'grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto minmax(0,1fr) minmax(0,1fr)', add: 'grid-template-rows:minmax(0,1fr)', budget: 'grid-template-rows:auto minmax(0,1fr)', pay: 'grid-template-columns:8fr 4fr;grid-template-rows:auto minmax(0,1fr)', fund: 'grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto minmax(0,1fr)', hist: 'grid-template-rows:auto minmax(0,1fr)' };
  function render(soft) {
    if (!D.M) D.M = CT.ym(CT.today());
    if (!root.querySelector('.d-app')) shell();
    root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === D.tab));
    root.querySelector('#dTitle').textContent = TABS.find(t => t[0] === D.tab)[2];
    root.querySelector('#dMonth').textContent = CT.mLabel(D.M);
    root.querySelector('#dSync').innerHTML = (st().cfg.income ? '' : '<button class="btn primary" data-act="importcfg">📥 Nhập ngân sách</button> ') + UI.syncBadge();
    if (soft && D.tab === 'add' && root.querySelector('#dAmt') && document.activeElement && root.contains(document.activeElement) && D._lastTab === 'add') { draw(); return; }  // đang gõ: không vẽ lại form
    const v = { dash: vDash, add: vAdd, budget: vBudget, pay: vPay, fund: vFund, hist: vHist }[D.tab]();
    const tab = root.querySelector('#dTab'); tab.style.cssText = GRID[D.tab]; tab.innerHTML = v.html; D._lastTab = D.tab;
    tab.querySelectorAll('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); D.tab = a.dataset.go; render(); });
    tab.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { D.dv = b.dataset.dv; render(); });
    tab.querySelectorAll('[data-rep]').forEach(a => a.onclick = e => { e.preventDefault(); UI.report(a.dataset.rep); });
    tab.querySelectorAll('[data-eb]').forEach(b => b.onclick = () => UI.editBudget(b.dataset.eb, D.M));
    tab.querySelectorAll('[data-tick]').forEach(b => b.onclick = () => { const on = Store.toggleTick(b.dataset.tick, D.M); UI.toast(on ? `✓ Đã trả ${CT.cat(st(), b.dataset.tick).short} — good job ${CT.name(st())}! 💪` : 'Đã bỏ tick'); });
    tab.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const [m, k] = b.dataset.ck.split('|'); Store.toggleCheck(m, k); });
    const csv = tab.querySelector('[data-csv]'); if (csv) csv.onclick = UI.exportCsv;
    if (D.tab === 'add') bindAdd();
    if (D.tab === 'hist') { const q = tab.querySelector('#hQ'); q.oninput = () => { D.hq = q.value; D.hPage = 0; drawHist(); }; tab.querySelector('#hC').onchange = e => { D.hc = e.target.value; D.hPage = 0; drawHist(); }; }
    draw();
  }
  window.Desktop = { mount(el, tab) { root = el; root.innerHTML = ''; if (tab) D.tab = tab; render(); }, render: () => root && render(true), D };
})();
