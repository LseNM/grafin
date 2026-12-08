/* Thành phần dùng chung cho bản điện thoại và laptop: toast, sheet, tooltip, biểu đồ tròn, lưu khoản chi, đọc bill, cài đặt, báo cáo. */
(function () {
  const U = {}, $ = s => document.querySelector(s);
  const st = () => Store.st;

  /* ---------- toast / sheet / tooltip ---------- */
  U.toast = msg => { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); };
  U.sheet = html => { $('#sheet').innerHTML = html; $('#ov').classList.add('on'); return $('#sheet'); };
  U.close = () => $('#ov').classList.remove('on');
  document.addEventListener('click', e => { if (e.target.id === 'ov') U.close(); });
  const tip = () => $('#tip');
  document.addEventListener('mousemove', e => {
    const el = e.target.closest && e.target.closest('[data-tip]'), t = tip(); if (!t) return;
    if (!el) { t.style.opacity = 0; return; }
    t.innerHTML = el.dataset.tip; t.style.opacity = 1;
    const w = t.offsetWidth, h = t.offsetHeight; let x = e.clientX + 14, y = e.clientY - h - 10;
    if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y < 8) y = e.clientY + 16;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  });

  U.syncBadge = (mini) => {
    const m = mini ? ' mini' : '', I = n => IC.svg(n, 17);
    if (!Store.connected()) return `<button class="sync local${m}" data-act="settings" title="Chưa kết nối Google Sheet: dữ liệu chỉ nằm trên máy này">${I('device')}${mini ? '' : 'Chỉ trên máy này'}</button>`;
    const s = Store.syncState, pend = st().pending.length;
    if (s === 'syncing') return `<span class="sync syncing${m}" title="Đang đồng bộ">${I('refresh')}${mini ? '' : 'Đang đồng bộ…'}</span>`;
    if (s === 'offline') return `<span class="sync offline${m}" title="Offline${pend ? ' · chờ ' + pend + ' khoản' : ''}">${I('cloudoff')}${mini ? '' : 'Offline' + (pend ? ' · chờ ' + pend : '')}</span>`;
    if (s === 'error') return `<button class="sync error${m}" data-act="sync" title="${CT.esc(Store.syncMsg)} · bấm để thử lại">${I('alert')}${mini ? '' : 'Lỗi đồng bộ · thử lại'}</button>`;
    return `<span class="sync${m}" title="Đã đồng bộ Google Sheet">${I('cloudok')}${mini ? '' : 'Đã đồng bộ'}</span>`;
  };

  /* ---------- biểu đồ ---------- */
  U.tr = (sp, b, c) => { const s = CT.status(sp, b, c), p = b ? Math.min(100, sp / b * 100) : (sp && !(c && c.pool) ? 100 : 0); return `<div class="track"><i class="${s && s.k !== 'good' ? s.k : ''}" style="width:${p}%"></i></div>`; };
  U.groupData = m => { const sp = CT.spends(st(), m); return CT.groups(st()).map(g => ({ g, v: sp.filter(t => { const c = CT.cat(st(), t.cat); return c && c.group === g.id; }).reduce((s, t) => s + t.amount, 0) })).filter(d => d.v > 0); };
  /** Chia khoản chi theo nguồn tiền (Trả bằng) — cùng dạng dữ liệu với groupData để dùng chung donut + chú thích. */
  U.payData = m => { const sp = CT.spends(st(), m), ps = CT.pays(st()), out = ps.map(p => ({ g: { name: p.name, desc: p.name, leg: p.short, color: p.color }, v: 0 }));
    let other = 0; sp.forEach(t => { const i = ps.findIndex(p => p.name === CT.srcOf(st(), t)); if (i >= 0) out[i].v += t.amount; else other += t.amount; });
    if (other) out.push({ g: { name: 'Chưa rõ nguồn', desc: 'Khoản chưa ghi trả bằng gì', leg: 'Chưa rõ', color: '#9aa3b2' }, v: other });
    return out.filter(d => d.v > 0); };
  /** Hàng chọn "Trả bằng". eff = nguồn đang chọn (tên). */
  const HIDE_PAY = ['phu'];   // nguồn không dùng để quẹt khi mua (vẫn hiện nếu danh mục mặc định trả bằng nguồn này)
  U.payRow = eff => `<div class="payrow"><span class="pl">Trả bằng</span>${CT.pays(st()).filter(p => !HIDE_PAY.includes(p.k) || p.name === eff).map(p => `<button class="pchip ${eff === p.name ? 'on' : ''}" data-pay="${CT.esc(p.name)}">${IC.pay(p)}${CT.esc(p.short)}</button>`).join('')}</div>`;
  /** Nút danh mục (icon trong ô màu nhóm + tên ngắn). */
  U.chip = (c, cls, attr) => `<button class="chip ${cls || ''}" ${attr} title="${CT.esc(c.name)}">${IC.cat(c, 30)}<span class="lbl">${CT.esc(c.short)}</span></button>`;
  U.donutSvg = (data, size, center) => {
    const tot = data.reduce((s, d) => s + d.v, 0); if (!tot) return '';
    const R = size / 2, IR = R * 0.68, gap = data.length > 1 ? 0.025 : 0; let a = -Math.PI / 2, out = '';
    data.forEach(d => {
      const ang = d.v / tot * Math.PI * 2, a0 = a + gap / 2, a1 = a + ang - gap / 2; a += ang;
      const L = a1 - a0 > Math.PI ? 1 : 0, p = (r, t) => `${(R + r * Math.cos(t)).toFixed(2)} ${(R + r * Math.sin(t)).toFixed(2)}`;
      const path = data.length === 1
        ? `M ${R} 0 A ${R} ${R} 0 1 1 ${R - 0.01} 0 Z M ${R} ${R - IR} A ${IR} ${IR} 0 1 0 ${R + 0.01} ${R - IR} Z`
        : `M ${p(R, a0)} A ${R} ${R} 0 ${L} 1 ${p(R, a1)} L ${p(IR, a1)} A ${IR} ${IR} 0 ${L} 0 ${p(IR, a0)} Z`;
      out += `<path d="${path}" fill-rule="evenodd" style="fill:${d.g.color}" data-tip="<b>${d.g.name}</b><br>${d.g.desc}<br>${CT.vnd(d.v)} · ${Math.round(d.v / tot * 100)}%"/>`;
    });
    if (center) out += `<text x="${R}" y="${R - 4}" text-anchor="middle" font-size="${Math.max(11, size / 14)}" fill="#7f8984">Tổng chi</text><text x="${R}" y="${R + size / 9}" text-anchor="middle" font-size="${size / 8}" font-weight="700" fill="#111a16" style="font-variant-numeric:tabular-nums">${CT.short(tot)}</text>`;
    return `<svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px;flex:none" role="img" aria-label="Biểu đồ chi tiêu">${out}</svg>`;
  };
  U.legend = data => { const tot = data.reduce((s, d) => s + d.v, 0) || 1;
    return `<div class="legend">${data.map(d => `<div data-tip="${d.g.desc}"><i style="background:${d.g.color}"></i><span>${d.g.leg}</span><b>${CT.short(d.v)}</b><em>${Math.round(d.v / tot * 100)}%</em></div>`).join('')}</div>`; };

  U.liHTML = (t, opt = {}) => {
    const c = t.type === 'thu' ? { id: 'thu', name: 'Tiền vào', short: 'Tiền vào' } : (CT.cat(st(), t.cat) || { name: 'Chưa phân loại', short: '?' });
    const src = t.type === 'thu' ? '' : CT.srcOf(st(), t), p = src && CT.payOf(st(), src);
    return `<div class="li" data-tx="${t.id}">${IC.cat(c, 38)}<div class="d">${CT.esc(t.desc || c.name)}<small>${opt.date ? CT.ddmm(t.date) + ' · ' : ''}${CT.esc(c.short || c.name)}${src ? ` · ${IC.pay(p)}${CT.esc(p ? p.short : src)}` : ''}</small></div>
      <div class="a ${t.type === 'thu' ? 'in' : ''}">${t.type === 'thu' ? '+' : '−'}${CT.num(t.amount)}</div></div>`;
  };

  /* ---------- lưu khoản chi ---------- */
  U.saveEntry = e => {
    const t = Store.addTx({ date: e.date || CT.today(), amount: e.amount, desc: e.desc || '', cat: e.type === 'thu' ? 'thu' : e.cat, type: e.type || 'chi', pay: e.type === 'thu' ? '' : (e.pay || (CT.cat(st(), e.cat) || {}).src || '') });
    const n = CT.afterEntry(st(), t);
    const name = t.type === 'thu' ? 'Tiền vào' : CT.cat(st(), t.cat).short;
    if (n) { U.toast(`<b>${n.title}</b><br>${n.body}`); Store.notify(n); }
    else U.toast(`Đã lưu ${CT.vnd(t.amount)} → ${name}${t.pay ? ' · ' + t.pay : ''}`);
    return t;
  };

  /* ---------- sửa / xoá 1 giao dịch ---------- */
  U.txSheet = (id, onEdit) => {
    const t = st().tx.find(x => x.id === id); if (!t) return;
    const c = t.type === 'thu' ? { id: 'thu', name: 'Tiền vào' } : CT.cat(st(), t.cat) || { name: '?' };
    const sh = U.sheet(`<h3>${IC.cat(c, 36)}${CT.esc(t.desc || c.name)}</h3><p class="lead">${CT.ddmm(t.date)} · ${CT.esc(c.name)}${t.type === 'thu' ? '' : ' · ' + CT.esc(CT.srcOf(st(), t))}${t.tick ? ' · tick đã trả' : ''}</p>
      <div style="font-size:30px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums">${t.type === 'thu' ? '+' : '−'}${CT.vnd(t.amount)}</div>
      <div class="btns"><button data-x>Đóng</button>${t.tick ? '' : `<button data-e>${IC.svg('edit', 17)}Sửa</button>`}<button class="d" data-del>${IC.svg('trash', 17)}Xoá</button></div>`);
    sh.querySelector('[data-x]').onclick = U.close;
    const e = sh.querySelector('[data-e]'); if (e) e.onclick = () => { U.close(); onEdit && onEdit(t); };
    sh.querySelector('[data-del]').onclick = () => { Store.deleteTx(t.id); U.close(); U.toast('Đã xoá'); };
  };

  /* ---------- chọn danh mục ---------- */
  U.pickCat = cb => {
    const sh = U.sheet(`<h3>Chọn danh mục</h3>${CT.groups(st()).map(g => `<div class="tiny" style="margin:16px 0 8px;font-weight:600;color:var(--ink2)">${g.name}</div><div class="allc">${st().cfg.cats.filter(c => c.group === g.id).map(c => U.chip(c, '', `data-pick="${c.id}"`)).join('')}</div>`).join('')}`);
    sh.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { U.close(); cb(b.dataset.pick); });
  };

  /* ---------- đọc bill bằng Gemini ---------- */
  function compress(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, 1280 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.85)); };
      img.onerror = rej; img.src = url;
    });
  }
  async function gemini(prompt, img) {
    const key = Store.geminiKey(); if (!key) throw new Error('Chưa có Gemini key (vào Cài đặt để thêm)');
    const parts = [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: img.split(',')[1] } }];
    let last = '';
    for (const m of ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest']) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } }) }).catch(() => null);
      if (!r) { last = 'Không có mạng'; continue; }
      const j = await r.json().catch(() => ({}));
      if (r.ok) { const txt = j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || ''; return JSON.parse(txt.replace(/```json|```/g, '')); }
      last = j.error?.message || ('HTTP ' + r.status);
    }
    throw new Error(last);
  }
  U.billFlow = (file, onDone) => {
    const sh = U.sheet(`<h3>${IC.svg('camera', 22)}Đọc bill</h3><p class="lead">Gemini đọc tổng tiền, cửa hàng và đoán danh mục.</p><img class="billimg" id="bimg"><div class="scan" id="bscan"></div><div class="read" id="brd">Đang đọc bill…</div>
      <div class="btns"><button data-x>Huỷ</button><button data-fix>Sửa tay</button><button class="p" data-ok disabled>Lưu</button></div>`);
    sh.querySelector('[data-x]').onclick = U.close;
    let res = null;
    compress(file).then(img => {
      sh.querySelector('#bimg').src = img;
      const cats = st().cfg.cats.map(c => `${c.id}: ${c.name}`).join('; ');
      return gemini(`Bạn đọc hoá đơn/bill thanh toán tại Việt Nam. Trả về JSON đúng dạng {"total": số nguyên VND phải trả (sau giảm giá), "merchant": "tên cửa hàng", "date": "YYYY-MM-DD" hoặc null, "cat": "mã danh mục", "note": "mô tả các món, tối đa 6 từ"}. Chọn "cat" phù hợp nhất trong danh sách: ${cats}. Siêu thị/Bách Hóa Xanh/rau thịt trứng sữa → bhx; quán ăn, cà phê, đồ uống → anngoai; xăng → xang; Grab xe → grabxe. Nếu không đọc được tổng tiền, total = 0.`, img);
    }).then(r => {
      res = r; sh.querySelector('#bscan').remove();
      const c = CT.cat(st(), r.cat) || null;
      if (!r.total) { sh.querySelector('#brd').innerHTML = 'Không đọc được tổng tiền. Bấm "Sửa tay" để nhập.'; return; }
      sh.querySelector('#brd').innerHTML = `Đọc được <b>${CT.vnd(r.total)}</b> · ${CT.esc(r.merchant || '')}<br>${c ? `Danh mục <b>${CT.esc(c.name)}</b> · ${CT.esc(c.src)}` : 'Chưa rõ danh mục'}${r.note ? `<br><span class="tiny">${CT.esc(r.note)}</span>` : ''}`;
      sh.querySelector('[data-ok]').disabled = !c;
    }).catch(e => { const s = sh.querySelector('#bscan'); if (s) s.remove(); sh.querySelector('#brd').innerHTML = 'Lỗi: ' + CT.esc(e.message); });
    const desc = () => [res && res.merchant, res && res.note].filter(Boolean).join(' — ');
    sh.querySelector('[data-ok]').onclick = () => { U.close(); U.saveEntry({ amount: res.total, cat: res.cat, desc: desc(), date: res.date && res.date <= CT.today() ? res.date : CT.today() }); onDone && onDone(); };
    sh.querySelector('[data-fix]').onclick = () => { U.close(); onDone && onDone({ amount: res && res.total || 0, cat: res && CT.cat(st(), res.cat) ? res.cat : null, desc: desc() }); };
  };

  /* ---------- cài đặt ---------- */
  U.settings = () => {
    const s = st(), cfg = s.cfg, conn = s.conn || {};
    const sh = U.sheet(`<h3>Cài đặt</h3><p class="lead">Grafin v${CT.VERSION} · không kết nối ngân hàng, dữ liệu nằm trong Google Sheet của bạn.</p>
      <div class="sect" style="margin-top:0"><div class="h">${IC.svg('cloud', 18)}Google Sheet ${Store.connected() ? '<span class="st good">Đã kết nối</span>' : '<span class="st warn">Chưa kết nối</span>'}</div>
        <label>URL ứng dụng web (Apps Script)</label><input class="inp" id="cUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${CT.esc(conn.url || '')}">
        <label>Mã bí mật</label><input class="inp" id="cTok" placeholder="dán mã từ Nhật ký thực thi" value="${CT.esc(conn.token || '')}">
        <div class="btns" style="margin-top:10px"><button class="p" data-conn>${Store.connected() ? 'Kết nối lại' : 'Kết nối'}</button><button data-guide>Cách lấy URL & mã</button></div></div>
      <div class="sect"><div class="h">${IC.svg('bell', 18)}Thông báo ${Store.notifOn() ? '<span class="st good">Đang bật</span>' : '<span class="st warn">Đang tắt</span>'}</div>
        <div class="tiny" style="margin:6px 0">Báo ngay sau mỗi khoản chi + 21:00 mỗi tối (cần kết nối Google Sheet).</div>
        <div class="btns" style="margin-top:6px"><button class="p" data-notif>${Store.notifOn() ? 'Đăng ký lại' : 'Bật thông báo'}</button><button data-test>Gửi thử</button></div></div>
      <div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div><label>Lương tháng</label><input class="inp" id="sInc" value="${CT.num(cfg.income)}"></div>
        <div><label>Trần quẹt thẻ tín dụng / tháng</label><input class="inp" id="sCap" value="${CT.num(cfg.cap)}"></div></div>
      <label>Gemini key (đọc bill) ${Store.geminiKey() ? '— <span style="color:var(--good-ink)">đã có</span>' : ''}</label><input class="inp" id="sGem" type="password" placeholder="AIza… (để trống = giữ key hiện có)">
      <label>Từ khóa tự nhận danh mục — mỗi dòng <code>từ khóa=mã</code>, dòng dưới thắng dòng trên</label><textarea class="inp" id="sKw">${CT.esc(cfg.kw)}</textarea>
      <div class="tiny">Mã: ${cfg.cats.map(c => `<code>${c.id}</code> ${c.short}`).join(' · ')}</div>
      <div class="btns"><button data-csv>${IC.svg('download', 17)}Xuất CSV</button><button data-bak>${IC.svg('download', 17)}Sao lưu</button><button data-act="importcfg">${IC.svg('upload', 17)}Nhập ngân sách</button><button data-res>${IC.svg('upload', 17)}Khôi phục</button></div>
      <div class="btns"><button data-x>Đóng</button><button class="p" data-save>Lưu cài đặt</button></div>`);
    sh.querySelector('[data-x]').onclick = U.close;
    sh.querySelector('[data-guide]').onclick = () => U.guide();
    sh.querySelector('[data-conn]').onclick = async () => {
      const url = sh.querySelector('#cUrl').value, tok = sh.querySelector('#cTok').value;
      if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url.trim())) return U.toast('URL phải là link Apps Script (script.google.com/…/exec)');
      U.toast('Đang kết nối…');
      try { await Store.connect(url, tok); U.toast('Đã kết nối Google Sheet'); U.close(); }
      catch (e) { U.toast('Không kết nối được: ' + CT.esc(e.message === 'auth' ? 'sai mã bí mật' : e.message)); }
    };
    sh.querySelector('[data-notif]').onclick = async () => {
      try { const r = await Store.enableNotif(); U.toast(r === 'push' ? '🔔 Đã bật! 21:00 mỗi tối sẽ có tổng kết.' : '🔔 Đã bật thông báo trên máy này. Kết nối Google Sheet để nhận thông báo 21:00.'); U.settings(); }
      catch (e) { U.toast('⚠️ ' + e.message); }
    };
    sh.querySelector('[data-test]').onclick = async () => {
      if (!Store.notifOn()) return U.toast('Bật thông báo trước nha');
      if (Store.connected()) { try { const r = await Store.testPush(); U.toast(r.pushed ? '📨 Đã gửi thử từ Google Sheet — chờ vài giây' : '⚠️ Sheet chưa có máy nào đăng ký. Bấm "Đăng ký lại".'); } catch (e) { U.toast('⚠️ ' + e.message); } }
      else Store.notify(CT.nightly(st(), new Date()));
    };
    sh.querySelector('[data-save]').onclick = () => {
      const c = JSON.parse(JSON.stringify(cfg));
      c.income = CT.parseAmount(sh.querySelector('#sInc').value) || c.income; c.cap = CT.parseAmount(sh.querySelector('#sCap').value) || c.cap; c.kw = sh.querySelector('#sKw').value;
      const g = sh.querySelector('#sGem').value; if (g) Store.setGeminiKey(g);
      Store.setCfg(c); U.close(); U.toast('Đã lưu cài đặt');
    };
    sh.querySelector('[data-csv]').onclick = U.exportCsv;
    sh.querySelector('[data-bak]').onclick = () => U.download(`chi-tieu-backup-${CT.today()}.json`, JSON.stringify({ cfg: s.cfg, tx: s.tx, checks: s.checks }, null, 1), 'application/json');
    sh.querySelector('[data-res]').onclick = () => document.getElementById('cfgFile').click();
  };
  /** Nhập file JSON: ngân sách cá nhân (type chitieu-cfg) hoặc bản sao lưu (cfg + tx). */
  U.importFile = async f => {
    let d; try { d = JSON.parse(await f.text()); } catch (_) { return alert('File không đọc được (cần file .json)'); }
    if (d && d.cfg && !d.tx) {
      if (!confirm('Dùng ngân sách trong file này? Ngân sách hiện tại sẽ được thay (giao dịch giữ nguyên).')) return;
      Store.setCfg(Object.assign({}, CT.DEFAULT_CFG, d.cfg)); U.close(); U.toast(`📥 Đã nhập ngân sách — let's go ${CT.name(st())}! 💪`); return;
    }
    if (d && d.cfg && d.tx) {
      if (!confirm('Khôi phục ' + d.tx.length + ' giao dịch + ngân sách từ bản sao lưu?')) return;
      Store.setCfg(Object.assign({}, CT.DEFAULT_CFG, d.cfg)); d.tx.forEach(t => { if (!st().tx.find(x => x.id === t.id)) Store.addTx(t); }); U.close(); U.toast('Đã khôi phục'); return;
    }
    alert('File không đúng định dạng (ngân sách hoặc bản sao lưu của app Grafin)');
  };
  U.guide = () => {
    const sh = U.sheet(`<h3>${IC.svg('cloud', 22)}Kết nối Google Sheet</h3><p class="lead">Làm 1 lần, khoảng 10 phút.</p>
      <div class="step"><b class="n">1</b><div>Mở <b>sheets.new</b> trên laptop → đặt tên "Grafin".</div></div>
      <div class="step"><b class="n">2</b><div><b>Tiện ích mở rộng → Apps Script</b>. Xoá code mẫu, dán toàn bộ file <code>Code.gs</code> → bấm Lưu.</div></div>
      <div class="step"><b class="n">3</b><div>Chọn hàm <b>setup</b> → <b>Chạy</b> → cấp quyền (Nâng cao → Đi tới dự án). Mở <b>Nhật ký thực thi</b>, copy <b>MÃ BÍ MẬT</b>.</div></div>
      <div class="step"><b class="n">4</b><div><b>Triển khai → Tùy chọn triển khai mới</b> → Loại: <b>Ứng dụng web</b> · Thực thi: <b>Tôi</b> · Quyền truy cập: <b>Bất kỳ ai</b> → Triển khai → copy <b>URL</b>.</div></div>
      <div class="step"><b class="n">5</b><div>Dán URL + mã vào Cài đặt trên <b>cả điện thoại và laptop</b> → Kết nối. Sau đó bấm <b>Bật thông báo</b> trên điện thoại.</div></div>
      <div class="tiny">"Bất kỳ ai" nghĩa là ai có link mới gọi được, và vẫn phải đúng mã bí mật mới đọc/ghi được dữ liệu.</div>
      <div class="btns"><button class="p" data-x>Đã hiểu</button></div>`);
    sh.querySelector('[data-x]').onclick = () => U.settings();
  };
  U.download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  U.exportCsv = () => {
    const rows = [['Ngày', 'Số tiền', 'Mô tả', 'Chi/Thu', 'Danh mục', 'Nhóm', 'Trả bằng']].concat(CT.live(st()).sort((a, b) => a.date.localeCompare(b.date)).map(t => {
      const c = CT.cat(st(), t.cat); return [t.date, t.amount, t.desc, t.type === 'thu' ? 'Thu' : 'Chi', t.type === 'thu' ? 'Tiền vào' : (c ? c.name : ''), c ? CT.grp(c.group).name : '', t.type === 'thu' ? '' : CT.srcOf(st(), t)];
    }));
    U.download(`chi-tieu-${CT.today()}.csv`, '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'text/csv');
  };

  /* ---------- sửa ngân sách 1 khoản ---------- */
  U.editBudget = (id, m) => {
    const c = CT.cat(st(), id), adj = (st().cfg.adj || []).find(x => x.month === m && x.cat === id);
    const sh = U.sheet(`<h3>${IC.cat(c, 36)}${CT.esc(c.name)}</h3><p class="lead">${CT.esc(c.src)}${c.weekly ? ' · hạn mức tuần ' + CT.short(c.weekly) : ''}</p>
      <label>Ngân sách mỗi tháng</label><input class="inp" id="bB" inputmode="decimal" value="${CT.num(c.budget)}">
      ${c.weekly ? `<label>Hạn mức mỗi tuần</label><input class="inp" id="bW" inputmode="decimal" value="${CT.num(c.weekly)}">` : ''}
      <label>Chỉ riêng ${CT.mLabel(m)} (để trống = theo ngân sách tháng)</label><input class="inp" id="bA" inputmode="decimal" value="${adj ? CT.num(adj.amount) : ''}" placeholder="vd 0 nếu tháng này không chi">
      <div class="btns"><button data-x>Huỷ</button><button class="p" data-ok>Lưu</button></div>`);
    sh.querySelector('[data-x]').onclick = U.close;
    sh.querySelector('[data-ok]').onclick = () => {
      const cfg = JSON.parse(JSON.stringify(st().cfg)), cc = cfg.cats.find(x => x.id === id);
      cc.budget = CT.parseAmount(sh.querySelector('#bB').value);
      const w = sh.querySelector('#bW'); if (w) cc.weekly = CT.parseAmount(w.value);
      const av = sh.querySelector('#bA').value.trim();
      cfg.adj = (cfg.adj || []).filter(x => !(x.month === m && x.cat === id));
      if (av !== '') cfg.adj.push({ month: m, cat: id, amount: CT.parseAmount(av) || 0, note: 'Điều chỉnh riêng ' + CT.mLabel(m) });
      Store.setCfg(cfg); U.close(); U.toast('Đã lưu ngân sách ' + c.short);
    };
  };

  /* ---------- báo cáo tháng ---------- */
  U.report = m => {
    const R = CT.report(st(), m), T = R.T, pct = Math.round(R.pct * 100), msg = CT.monthMsg(st(), m, 1);
    const sh = U.sheet(`<div class="rep"><h3>${IC.svg('file', 22)}Báo cáo ${CT.mLabel(m)}</h3><p class="lead">${m === CT.ym(CT.today()) ? 'Tháng chưa kết thúc, số liệu tính đến hôm nay.' : 'Đã chốt tháng.'}</p>
      <div class="read"><b>${msg.title}</b><br>${msg.body}</div>
      <h4>Tổng quan</h4>
      <div class="row"><span>Lương</span><b>${CT.vnd(st().cfg.income)}</b></div>
      <div class="row"><span>Ngân sách chi</span><b>${CT.vnd(T.budget)}</b></div>
      <div class="row"><span>Đã chi thực tế</span><b>${CT.vnd(T.spent)}</b></div>
      <div class="row"><span>Tiết kiệm theo kế hoạch</span><b style="color:var(--good-ink)">${CT.vnd(T.save)} (${pct}%)</b></div>
      <div class="row"><span>So tháng trước (đã chi)</span><b>${R.prev.spent ? (T.spent >= R.prev.spent ? '+' : '−') + CT.short(Math.abs(T.spent - R.prev.spent)) : '—'}</b></div>
      <div class="row"><span>Hoàn tiền thẻ ước tính</span><b>${CT.vnd(T.cash)}</b></div>
      <h4>${R.over.length ? 'Khoản lố' : 'Không lố khoản nào'}</h4>
      ${R.over.map(r => `<div class="row"><span>${CT.esc(r.c.name)}</span><b style="color:var(--crit-ink)">+${CT.short(r.sp - r.b)}</b></div>`).join('')}
      <h4>Khoản còn dư · ${CT.short(R.leftSum)}</h4>
      ${R.left.slice(0, 6).map(r => `<div class="row"><span>${CT.esc(r.c.name)}</span><b>${CT.short(r.left)}</b></div>`).join('') || '<div class="tiny">Không có</div>'}
      </div><div class="btns"><button class="p" data-x>Đóng</button></div>`);
    sh.querySelector('[data-x]').onclick = U.close;
  };

  window.UI = U;
})();
