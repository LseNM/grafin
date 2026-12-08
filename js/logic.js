/* Lõi tính toán — dùng chung cho trang app và service worker (thông báo 21:00). Không có DOM ở đây. */
(function (G) {
  const CT = {};
  CT.VERSION = '2.1.0';

  /* ---------- Cấu hình mặc định (chốt trong phỏng vấn 06/12/2026) ---------- */
  CT.GROUPS = [
    { id: 'fixed', name: 'Khoản cố định hằng tháng', color: 'var(--s1)', hex: '#257de0' },
    { id: 'food', name: 'Ăn uống & đi chợ', color: 'var(--s2)', hex: '#f47230' },
    { id: 'sub', name: 'Subscription (trả tự động)', short: 'Subscription', color: 'var(--s3)', hex: '#00b894' },
    { id: 'shop', name: 'Đi lại & mua sắm', color: 'var(--s4)', hex: '#f2a600' },
    { id: 'fund', name: 'Quỹ', color: 'var(--s5)', hex: '#ee7fac' }
  ];
  /** Nhóm kèm mô tả "gồm những khoản nào" lấy từ chính ngân sách (mọi nhóm phải ghi rõ gồm khoản nào). */
  CT.groups = st => CT.GROUPS.map(g => { const cs = st.cfg.cats.filter(c => c.group === g.id);
    return Object.assign({}, g, { desc: cs.map(c => c.name).join(' · '), leg: cs.length > 3 ? (g.short || g.name) : cs.map(c => c.short).join(', ') }); }).filter(g => st.cfg.cats.some(c => c.group === g.id));
  CT.DEFAULT_CFG = {
    v: 1, name: '', income: 0, cap: 0, start: (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })(), paydayFrom: 25, paydayTo: 5,
    acc: { card: 'Thẻ tín dụng', cardShort: 'thẻ', deb: 'Tài khoản chi tiêu', phu: 'Tài khoản dự phòng', sea: 'Tài khoản lương', save: 'Sổ tiết kiệm' },
    cats: [
      { id: 'nha', icon: '🏠', name: 'Nhà + điện nước', short: 'Nhà', group: 'fixed', budget: 0, src: 'Tài khoản chi tiêu', cb: 0, tick: true },
      { id: 'anngoai', icon: '🍜', name: 'Ăn ngoài & cà phê', short: 'Ăn ngoài', group: 'food', budget: 0, weekly: 0, src: 'Thẻ tín dụng', cb: 0 },
      { id: 'bhx', icon: '🥬', name: 'Đi chợ', short: 'Đi chợ', group: 'food', budget: 0, weekly: 0, src: 'Thẻ tín dụng', cb: 0 },
      { id: 'sub', icon: '🔁', name: 'Subscription', short: 'Subscription', group: 'sub', budget: 0, src: 'Thẻ tín dụng', cb: 0, tick: true },
      { id: 'xang', icon: '⛽', name: 'Xăng', short: 'Xăng', group: 'shop', budget: 0, src: 'Tài khoản chi tiêu', cb: 0 },
      { id: 'grabxe', icon: '🛵', name: 'Xe công nghệ', short: 'Xe', group: 'shop', budget: 0, src: 'Thẻ tín dụng', cb: 0 },
      { id: 'shopee', icon: '🛒', name: 'Mua sắm cá nhân', short: 'Mua sắm', group: 'shop', budget: 0, src: 'Tài khoản chi tiêu', cb: 0 },
      { id: 'khac', icon: '📦', name: 'Chi tiêu khác', short: 'Khác', group: 'shop', budget: 0, src: 'Tài khoản chi tiêu', cb: 0, pool: true },
      { id: 'anchoi', icon: '🎉', name: 'Ăn chơi / tự thưởng', short: 'Ăn chơi', group: 'fund', budget: 0, src: 'Tài khoản lương', cb: 0, roll: true },
      { id: 'sinking', icon: '🛟', name: 'Dự phòng (Sinking Fund)', short: 'Dự phòng', group: 'fund', budget: 0, src: 'Tài khoản dự phòng', cb: 0, roll: true }
    ],
    quick: ['anngoai', 'bhx', 'grabxe', 'shopee', 'anchoi', 'xang', 'khac'],
    adj: [],
    kw: ['ăn=anngoai', 'cơm=anngoai', 'phở=anngoai', 'bún=anngoai', 'cafe=anngoai', 'cà phê=anngoai', 'trà sữa=anngoai', 'grab=grabxe', 'grabfood=anngoai', 'dine out=anngoai',
      'shopee=shopee', 'lazada=shopee', 'đi chợ=bhx', 'rau=bhx', 'trứng=bhx', 'sữa=bhx', 'trà sữa=anngoai', 'điện=nha', 'nước=nha', 'tiền nhà=nha', 'xăng=xang',
      'đi chơi=anchoi', 'tiệc=anchoi', 'du lịch=anchoi', 'cưới=sinking', 'khám=sinking', 'thuốc=sinking', 'sửa xe=sinking'].join('\n')
  };
  CT.A = st => Object.assign({}, CT.DEFAULT_CFG.acc, st.cfg.acc || {});
  CT.name = st => st.cfg.name || 'bạn';
  /** Các nguồn tiền để chọn "Trả bằng" (tên lấy từ ngân sách cá nhân) — thứ tự cố định = màu cố định trên biểu đồ. */
  CT.pays = st => { const A = CT.A(st); return [
    { k: 'card', icon: '💳', name: A.card, short: A.cardShort || A.card, hex: '#257de0', color: 'var(--s1)' },
    { k: 'deb', icon: '🏧', name: A.deb, short: A.deb, hex: '#f47230', color: 'var(--s2)' },
    { k: 'phu', icon: '🏦', name: A.phu, short: A.phu, hex: '#00b894', color: 'var(--s3)' },
    { k: 'sea', icon: '🏦', name: A.sea, short: A.sea, hex: '#f2a600', color: 'var(--s4)' },
    { k: 'cash', icon: '💵', name: 'Tiền mặt', short: 'Tiền mặt', hex: '#ee7fac', color: 'var(--s5)' }]; };
  CT.payOf = (st, name) => CT.pays(st).find(p => p.name === name);
  /** Khoản chi trả bằng gì: ghi trên từng khoản (t.pay); khoản cũ chưa ghi thì lấy nguồn quen của danh mục. */
  CT.srcOf = (st, t) => t.pay || ((CT.cat(st, t.cat) || {}).src) || '';
  /** Thay {n}/{N} trong câu thông báo bằng tên người dùng (lưu trong ngân sách cá nhân, không nằm trong code). */
  const nm = (st, o) => { if (!o) return o; const n = CT.name(st); ['title', 'body'].forEach(k => { o[k] = o[k].replace(/\{N\}/g, n.toUpperCase()).replace(/\{n\}/g, n); }); return o; };
  CT._nm = nm;

  /* ---------- Tiện ích ---------- */
  const nf = new Intl.NumberFormat('vi-VN');
  CT.vnd = n => nf.format(Math.round(n)) + ' đ';
  CT.num = n => nf.format(Math.round(n));
  CT.short = n => { const a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + 'tr'; if (a >= 1e3) return Math.round(n / 1e3) + 'k'; return Math.round(n) + ''; };
  const pad = n => String(n).padStart(2, '0');
  CT.iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  CT.today = () => CT.iso(new Date());
  CT.ym = s => s.slice(0, 7);
  CT.addM = (ym, k) => { let [y, m] = ym.split('-').map(Number); m += k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${pad(m)}`; };
  CT.mDiff = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  CT.mLabel = ym => { const [y, m] = ym.split('-'); return `Tháng ${Number(m)}/${y}`; };
  CT.mN = ym => 'Tháng ' + Number(ym.slice(5, 7));
  CT.mShort = ym => { const [y, m] = ym.split('-'); return `T${Number(m)}/${y.slice(2)}`; };
  CT.ddmm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
  CT.daysInMonth = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  CT.esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  CT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  CT.parseAmount = s => {
    s = String(s).trim().toLowerCase().replace(/\s/g, ''); if (!s) return 0;
    let mult = 1;
    if (/(tr|m)$/.test(s)) { mult = 1e6; s = s.replace(/(tr|m)$/, ''); } else if (/k$/.test(s)) { mult = 1e3; s = s.slice(0, -1); }
    s = mult > 1 ? s.replace(',', '.') : s.replace(/[.,]/g, '');
    const n = parseFloat(s); return isNaN(n) ? 0 : Math.round(n * mult);
  };
  CT.weekRange = dateStr => { const d = new Date(dateStr + 'T12:00:00'); const wd = (d.getDay() + 6) % 7; const s = new Date(d); s.setDate(d.getDate() - wd); const e = new Date(s); e.setDate(s.getDate() + 6); return [CT.iso(s), CT.iso(e)]; };

  /* ---------- Tính toán ngân sách ---------- */
  CT.cat = (st, id) => st.cfg.cats.find(c => c.id === id);
  CT.grp = id => CT.GROUPS.find(g => g.id === id);
  CT.live = st => st.tx.filter(t => !t.deleted);
  CT.budgetOf = (st, c, m) => {
    const a = (st.cfg.adj || []).find(x => x.month === m && x.cat === c.id); if (a) return a.amount;
    if (c.from && m < c.from) return 0; if (c.to && m > c.to) return 0; return c.budget;
  };
  CT.spends = (st, m) => CT.live(st).filter(t => t.type !== 'thu' && CT.ym(t.date) === m);
  CT.spentOf = (st, id, m) => CT.spends(st, m).filter(t => t.cat === id).reduce((s, t) => s + t.amount, 0);
  CT.totals = (st, m) => {
    const budget = st.cfg.cats.reduce((s, c) => s + CT.budgetOf(st, c, m), 0);
    const sp = CT.spends(st, m), spent = sp.reduce((s, t) => s + t.amount, 0);
    let cardSpent = 0, cash = 0;
    const card = CT.A(st).card;
    sp.forEach(t => { if (CT.srcOf(st, t) !== card) return; const c = CT.cat(st, t.cat); cardSpent += t.amount; cash += t.amount * (c ? c.cb || 0 : 0); });
    const inn = CT.live(st).filter(t => t.type === 'thu' && CT.ym(t.date) === m).reduce((s, t) => s + t.amount, 0);
    return { budget, spent, save: st.cfg.income - budget, cardSpent, cash, inn };
  };
  CT.weekSpent = (st, id, dateStr) => { const [a, b] = CT.weekRange(dateStr); return CT.live(st).filter(t => t.type !== 'thu' && t.cat === id && t.date >= a && t.date <= b).reduce((s, t) => s + t.amount, 0); };
  CT.rollBal = (st, c, m) => {
    if (m < st.cfg.start) return null;
    let b = 0; for (let i = 0; i <= CT.mDiff(st.cfg.start, m); i++) b += CT.budgetOf(st, c, CT.addM(st.cfg.start, i));
    const sp = CT.live(st).filter(t => t.type !== 'thu' && t.cat === c.id && CT.ym(t.date) >= st.cfg.start && CT.ym(t.date) <= m).reduce((s, t) => s + t.amount, 0);
    return b - sp;
  };
  /** c.pool = khoản không có hạn mức riêng (vd "Khác"): tiêu bao nhiêu thì trừ thẳng vào phần còn được tiêu của cả tháng. */
  CT.status = (sp, b, c) => {
    if (c && c.pool && !b) return null;
    if (!b && !sp) return null;
    if (sp > b) return { k: 'crit', t: '⛔ Lố' };
    if (sp === b) return { k: 'good', t: '✓ Đủ' };
    if (sp >= 0.8 * b) return { k: 'warn', t: '⚠ Sắp hết' };
    return { k: 'good', t: '✓ OK' };
  };
  CT.groupStatus = (st, g, m) => {
    const all = st.cfg.cats.filter(c => c.group === g.id), cs = all.filter(c => !(c.pool && !CT.budgetOf(st, c, m)));
    const b = cs.reduce((s, c) => s + CT.budgetOf(st, c, m), 0), sp = cs.reduce((s, c) => s + CT.spentOf(st, c.id, m), 0);
    if (cs.every(c => c.tick)) {
      const act = cs.filter(c => CT.budgetOf(st, c, m) > 0), paid = act.filter(c => CT.isTicked(st, c.id, m)).length;
      if (sp > b) return { b, sp, s: { k: 'crit', t: '⛔ Lố' } };
      return { b, sp, s: { k: paid === act.length ? 'good' : 'warn', t: paid === act.length ? '✓ Đã trả hết' : `Đã trả ${paid}/${act.length}` } };
    }
    return { b, sp, s: CT.status(sp, b) };
  };
  CT.isTicked = (st, id, m) => CT.live(st).some(t => t.cat === id && t.tick === m);
  CT.parseKw = st => String(st.cfg.kw || '').split('\n').map(l => l.split('=')).filter(p => p.length === 2)
    .map(([k, v]) => [k.trim().toLowerCase(), v.trim()]).filter(([k, v]) => k && CT.cat(st, v));
  CT.guessCat = (st, desc) => { const d = String(desc).toLowerCase(); let hit = null; if (!d) return null; for (const [k, v] of CT.parseKw(st)) if (d.includes(k)) hit = v; return hit; };
  /** Phần còn được tiêu của cả tháng mà vẫn giữ đúng tiết kiệm mục tiêu.
   *  left   = lương − tiết kiệm mục tiêu − đã tiêu  (= ngân sách − đã tiêu)
   *  unpaid = khoản cố định (có ô tick) chưa trả hết → chừa ra trước
   *  free   = left − unpaid  → chia đều cho số ngày còn lại (days). */
  CT.pool = (st, m, dateStr, countToday) => {
    const T = CT.totals(st, m);
    const unpaid = st.cfg.cats.filter(c => c.tick).reduce((s, c) => s + Math.max(0, CT.budgetOf(st, c, m) - CT.spentOf(st, c.id, m)), 0);
    const left = T.budget - T.spent, free = left - unpaid;
    const days = CT.ym(dateStr) === m ? CT.daysInMonth(m) - Number(dateStr.slice(8)) + (countToday ? 1 : 0) : 0;
    return { spent: T.spent, target: T.save, left, unpaid, free, days, perDay: days > 0 ? free / days : 0 };
  };
  CT.poolLine = P => P.free < 0
    ? `Đã lố ${CT.short(-P.free)} so với mục tiêu: tiết kiệm tháng này còn ~${CT.short(P.target + P.free)} nếu không tiêu thêm.`
    : `Để giữ tiết kiệm ${CT.short(P.target)}: ${P.days ? `~${CT.short(P.perDay)}/ngày cho ${P.days} ngày còn lại` : 'hết tháng rồi'}${P.unpaid ? ` (đã chừa ${CT.short(P.unpaid)} cho khoản cố định chưa trả)` : ''}.`;
  CT.varIds = ['anngoai', 'bhx', 'me', 'xang', 'grabxe', 'shopee'];
  CT.varLeft = (st, m) => CT.varIds.reduce((s, id) => { const c = CT.cat(st, id); return c ? s + Math.max(0, CT.budgetOf(st, c, m) - CT.spentOf(st, id, m)) : s; }, 0);

  /** Kế hoạch chuyển tiền ngày lương cho tháng m. */
  CT.payPlan = (st, m) => {
    const by = src => st.cfg.cats.filter(c => c.src === src).map(c => ({ c, b: CT.budgetOf(st, c, m) })).filter(x => x.b > 0);
    const sum = a => a.reduce((s, x) => s + x.b, 0), T = CT.totals(st, m), A = CT.A(st);
    const card = sum(by(A.card)), phu = by(A.phu), cardLine = `Giữ để trả ${A.card} cuối kỳ: ${CT.short(card)}`, line = x => `${x.c.name}: ${CT.short(x.b)}`;
    // Không còn khoản nào dùng tài khoản phụ → gộp tiền trả thẻ vào tài khoản chi tiêu, ngày lương bớt 1 bước.
    const steps = [{ k: 'save', title: A.save, amt: T.save, hex: '#0b6b50', items: ['Mở 1 sổ mới kỳ hạn 6 tháng (~6,6%/năm)'] }];
    if (phu.length) steps.push({ k: 'phu', title: `${A.phu}: trả thẻ + dự phòng`, amt: card + sum(phu), hex: '#ee7fac', items: [cardLine, ...phu.map(line)] });
    steps.push({ k: 'deb', title: phu.length ? `${A.deb}: khoản trả bằng tài khoản` : `${A.deb}: trả thẻ + khoản cố định`, amt: sum(by(A.deb)) + (phu.length ? 0 : card), hex: '#257de0', items: [...(phu.length ? [] : [cardLine]), ...by(A.deb).map(line)] });
    steps.push({ k: 'sea', title: `Giữ lại ${A.sea}`, amt: sum(by(A.sea)), hex: '#f2a600', items: by(A.sea).map(line) });
    return steps.map((p, i) => Object.assign(p, { n: i + 1 }));
  };
  /** Tháng mà thẻ "ngày lương" đang nói tới (lương về trước ngày 1 → từ ngày 25 là kế hoạch tháng sau). Trả null nếu không phải mùa lương. */
  CT.paydayMonth = (st, dateStr) => {
    const d = Number(dateStr.slice(8, 10)), m = CT.ym(dateStr);
    if (d >= (st.cfg.paydayFrom || 25)) return CT.addM(m, 1);
    if (d <= (st.cfg.paydayTo || 5)) return m;
    return null;
  };

  /* ---------- Thông báo (giọng hype, gọi {n}) ---------- */
  const pick = (arr, seed) => arr[Math.abs(seed == null ? Math.floor(Math.random() * 1e6) : seed) % arr.length];
  const H = {
    cheer: ['Good job {n}! 💪', '{n} đỉnh quá! 🔥', 'Chuẩn bài luôn {n} ơi! ✨', 'You\'re doing great, {n}! 🙌', 'Quá xịn {n} ơi! 💯'],
    soft: ['No worries, mình gỡ lại nha 🫶', 'Không sao, tuần sau mình cân lại nè 🤍', 'Chill thôi, mai mình tiết chế xíu là ổn 😌'],
    big: ['OMG {N}!!! 🚀', 'GOOD JOB {N}!!! 🔥🔥', 'YOU DID IT, {N}!!! 🏆', 'Đỉnh của chóp luôn {n} ơi!!! 🎉']
  };
  CT.leftDaysInWeek = dateStr => { const [, e] = CT.weekRange(dateStr); return Math.round((new Date(e + 'T12:00:00') - new Date(dateStr + 'T12:00:00')) / 864e5) + 1; };

  /** Thông báo ngay sau khi nhập 1 khoản (loại 1–3). Trả null nếu không cần báo. */
  CT.afterEntry = (st, t) => {
    if (t.type === 'thu' || t.tick) return null;
    const c = CT.cat(st, t.cat); if (!c) return null;
    const m = CT.ym(t.date);
    let lim, used, scope;
    if (c.weekly) { lim = c.weekly; used = CT.weekSpent(st, c.id, t.date); scope = 'tuần này'; }
    else { lim = CT.budgetOf(st, c, m); used = CT.spentOf(st, c.id, m); scope = 'tháng này';
      if (!lim && c.pool) { const P = CT.pool(st, m, t.date, true); return nm(st, { tag: 'pool', title: `${c.icon} ${c.short} ${CT.short(t.amount)} · tháng này còn được tiêu ${CT.short(Math.max(0, P.free))}`, body: CT.poolLine(P) }); }
      if (!lim) return null; }
    const left = lim - used, before = used - t.amount, seed = Number(String(t.amount).slice(-3)) + used;
    if (used > lim) return nm(st, { tag: 'over-' + c.id, title: `⛔ ${c.short} ${scope} lố ${CT.short(-left)} rồi {n} ơi`, body: `${CT.short(used)} / ${CT.short(lim)}. ${pick(H.soft, seed)}` });
    if (used >= 0.8 * lim && before < 0.8 * lim) return nm(st, { tag: 'warn-' + c.id, title: `⚠️ Heads up {n}! ${c.short} ${scope} còn ${CT.short(left)} thôi`, body: `Đã dùng ${CT.short(used)} / ${CT.short(lim)} 👀 Mình tiết chế xíu nha!` });
    if (c.weekly) {
      const days = CT.leftDaysInWeek(t.date), per = left / days;
      return nm(st, { tag: 'left-' + c.id, title: `${c.icon} {n} ơi, ${c.short.toLowerCase()} tuần này còn ${CT.short(left)} nha`, body: `~${CT.short(per)}/ngày cho ${days} ngày còn lại. ${pick(H.cheer, seed)}` });
    }
    return nm(st, { tag: 'left-' + c.id, title: `${c.icon} ${c.short} tháng này còn ${CT.short(left)}`, body: `Đã dùng ${CT.short(used)} / ${CT.short(lim)}. ${pick(H.cheer, seed)}` });
  };

  /** Thông báo 21:00. Chủ nhật = tổng kết tuần; ngày cuối tháng = báo cáo tháng; còn lại = tóm tắt ngày. */
  CT.nightly = (st, now) => {
    const d = CT.iso(now), m = CT.ym(d), dow = now.getDay(), last = Number(d.slice(8)) === CT.daysInMonth(m), seed = now.getDate() + now.getMonth() * 31;
    if (last) return CT.monthMsg(st, m, seed);
    if (dow === 0) return CT.weekMsg(st, d, seed);
    const today = CT.live(st).filter(t => t.type !== 'thu' && t.date === d && !t.tick).reduce((s, t) => s + t.amount, 0);
    const lines = ['anngoai', 'bhx'].map(id => { const c = CT.cat(st, id); if (!c || !c.weekly) return ''; const l = c.weekly - CT.weekSpent(st, id, d); return `${c.icon} ${c.short} ${l < 0 ? 'lố ' + CT.short(-l) : 'còn ' + CT.short(l)}`; }).filter(Boolean);
    const P = CT.pool(st, m, d, false);
    const title = P.free < 0 ? `⛔ ${CT.mN(m)}: đã tiêu ${CT.short(P.spent)} · lố ${CT.short(-P.free)}` : `🌙 ${CT.mN(m)}: đã tiêu ${CT.short(P.spent)} · còn được tiêu ${CT.short(P.free)}`;
    return nm(st, { tag: 'nightly', title,
      body: `${today ? `Hôm nay chi ${CT.short(today)}.` : `Hôm nay {n} chưa tiêu đồng nào! ${pick(H.cheer, seed)}`} ${CT.poolLine(P)}${lines.length ? ` Tuần này: ${lines.join(' · ')}.` : ''}` });
  };
  CT.weekMsg = (st, d, seed) => {
    const P = CT.pool(st, CT.ym(d), d, false), mline = ` | ${CT.mN(CT.ym(d))}: đã tiêu ${CT.short(P.spent)}, ${P.free < 0 ? 'lố ' + CT.short(-P.free) : 'còn được tiêu ' + CT.short(P.free)}.`;
    const res = ['anngoai', 'bhx'].map(id => { const c = CT.cat(st, id); return c && c.weekly ? { c, sp: CT.weekSpent(st, id, d), lim: c.weekly } : null; }).filter(Boolean);
    const over = res.filter(r => r.sp > r.lim), saved = res.reduce((s, r) => s + Math.max(0, r.lim - r.sp), 0);
    if (!over.length) return nm(st, { tag: 'week', title: `🎉 ${pick(H.big, seed)} Cả tuần không lố đồng nào!`, body: `${res.map(r => `${r.c.short} ${CT.short(r.sp)}/${CT.short(r.lim)}`).join(' · ')}. Dư ${CT.short(saved)} — you're crushing it! 🙌${mline}` });
    return nm(st, { tag: 'week', title: `📊 Tổng kết tuần của {n}`, body: `${over.map(r => `${r.c.short} lố ${CT.short(r.sp - r.lim)}`).join(', ')}. ${pick(H.soft, seed)} Tuần mới mình làm lại thật đẹp nha 💪${mline}` });
  };
  CT.report = (st, m) => {
    const T = CT.totals(st, m), prev = CT.totals(st, CT.addM(m, -1));
    const rows = st.cfg.cats.map(c => ({ c, b: CT.budgetOf(st, c, m), sp: CT.spentOf(st, c.id, m) }));
    const over = rows.filter(r => r.sp > r.b && r.b > 0).sort((a, b) => (b.sp - b.b) - (a.sp - a.b));
    const left = rows.filter(r => !r.c.tick && !r.c.roll && r.b > r.sp).map(r => ({ ...r, left: r.b - r.sp })).sort((a, b) => b.left - a.left);
    const leftSum = left.reduce((s, r) => s + r.left, 0);
    const actualSave = st.cfg.income - T.spent;
    return { m, T, prev, over, left, leftSum, actualSave, pct: T.save / st.cfg.income };
  };
  CT.monthMsg = (st, m, seed) => {
    const R = CT.report(st, m), pct = Math.round(R.pct * 100);
    const ideas = R.leftSum >= 300000 ? '💰 Bỏ thêm vào sổ tiết kiệm · 🎉 Cộng vào quỹ ăn chơi · 🍣 Tự thưởng 1 bữa thật ngon' : '💰 Gom vào sổ tiết kiệm · ☕ 1 ly cà phê thưởng cho bản thân';
    if (!R.over.length) return nm(st, { tag: 'month', title: `🏆 ${pick(H.big, seed)} ${CT.mLabel(m)} tiết kiệm ${CT.short(R.T.save)} (${pct}% lương)!`,
      body: `Không lố khoản nào luôn, đỉnh thật sự! Dư thêm ${CT.short(R.leftSum)}. Khoản dư có thể: ${ideas}` });
    return nm(st, { tag: 'month', title: `📊 ${CT.mLabel(m)}: tiết kiệm ${CT.short(R.T.save)} (${pct}% lương) — ${pick(H.cheer, seed)}`,
      body: `Lố: ${R.over.slice(0, 2).map(r => `${r.c.short} ${CT.short(r.sp - r.b)}`).join(', ')}. ${R.leftSum ? `Dư ${CT.short(R.leftSum)} ở khoản khác → ${ideas}` : pick(H.soft, seed)}` });
  };

  G.CT = CT;
})(typeof self !== 'undefined' ? self : this);
