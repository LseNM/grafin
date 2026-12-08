/* Bộ icon nét mảnh (24×24, stroke = currentColor) thay cho emoji ở giao diện. IC.svg(tên, cỡ) → chuỗi <svg>. */
(function () {
  const P = {
    plus: 'M12 5v14M5 12h14',
    chart: 'M4 20V11M10 20V5M16 20v-7M3 20h18',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    cloud: 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.3 4.4 4.4 0 0 0 7 18z',
    cloudok: 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.3 4.4 4.4 0 0 0 7 18zM9.5 13.5l2 2 3.5-3.5',
    cloudoff: 'M7 18h10a4 4 0 0 0 1.4-.25M19.9 15.2A4 4 0 0 0 17.6 10a6 6 0 0 0-8.3-4.6M6.2 9.3A4.4 4.4 0 0 0 7 18M3 3l18 18',
    device: 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
    refresh: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5',
    alert: 'M12 9v4M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
    camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    calendar: 'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 3v4M16 3v4M4 10h16',
    left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6',
    check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6 6 18',
    back: 'M9 5h11v14H9l-6-7zM13 9.5l5 5M18 9.5l-5 5',
    card: 'M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10h18M7 15h4',
    bank: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
    cash: 'M5 7h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    wallet: 'M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l12-3v3M16 13.5h.01',
    gift: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8c-1.5-3-5-4-5-1.5S10 8 12 8c2 0 5 .5 5-1.5S13.5 5 12 8',
    file: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14', upload: 'M12 16V5M7 10l5-5 5 5M5 20h14',
    bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
    sprout: 'M12 21v-9M12 12c-4.5 0-7-3-7-7.5 4.5 0 7 3 7 7.5zM12 10c0-4 3-6.5 7.5-6.5 0 4-3 6.5-7.5 6.5z',
    trend: 'M3 17l6-6 4 4 8-8M15 7h6v6', piggy: 'M5 11a7 6 0 0 1 12-2h2v3l-1.5 1A7 6 0 0 1 15 17v2h-2.5v-1.5h-3V19H7v-2.5A6 6 0 0 1 5 11zM15 10h.01M2.5 10c0 1 .8 1.5 2.5 1.5',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    spark: 'M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
    home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
    phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
    food: 'M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.5 1-3.5 4-3.5 8H17',
    basket: 'M3 9h18l-2 11H5zM8 9l3.5-6M16 9l-3.5-6M9.5 13v4M14.5 13v4',
    heart: 'M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.5 12 20 12 20z',
    repeat: 'M17 3l3 3-3 3M4 12V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 12v3a3 3 0 0 1-3 3H4',
    fuel: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M7 8h4M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3',
    car: 'M5 17h14M6 17v2M18 17v2M4 17v-5l2-5h12l2 5v5M4 12h16M7.5 14.5h.01M16.5 14.5h.01',
    bag: 'M6 8h12l1 13H5zM9 8V7a3 3 0 0 1 6 0v1',
    coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    arrowR: 'M5 12h14M13 6l6 6-6 6',
    signal: 'M5 20v-3M10 20v-7M15 20V9M20 20V5',
    box: 'M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12l8.5-4.5M12 12v9'
  };
  const IC = {};
  IC.svg = (n, s = 20, sw = 1.8) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.more}"/></svg>`;
  /* icon cho từng danh mục: theo mã, rồi theo nhóm; mã lạ dùng chữ cái đầu */
  const BY_CAT = { nha: 'home', tragop: 'phone', anngoai: 'food', bhx: 'basket', me: 'heart', xang: 'fuel', grabxe: 'car', shopee: 'bag', anchoi: 'spark', sinking: 'shield', khac: 'box', data4g: 'signal', sub: 'repeat', thu: 'coin' };
  const BY_GROUP = { sub: 'repeat', fixed: 'home', food: 'food', shop: 'bag', fund: 'piggy' };
  IC.catName = c => !c ? 'more' : BY_CAT[c.id] || BY_GROUP[c.group] || null;
  /** Ô icon danh mục: nền nhạt theo màu nhóm, nét theo màu nhóm. */
  IC.cat = (c, s = 36) => {
    if (c && c.id === 'thu') return `<span class="cico" style="--c:var(--good);width:${s}px;height:${s}px">${IC.svg('coin', s * 0.5)}</span>`;
    const g = c && CT.grp(c.group), col = g ? g.color : 'var(--ink3)', n = IC.catName(c);
    return `<span class="cico" style="--c:${col};width:${s}px;height:${s}px">${n ? IC.svg(n, s * 0.5) : `<b style="font-size:${s * 0.4}px">${CT.esc((c.short || c.name || '?')[0])}</b>`}</span>`;
  };
  const BY_PAY = { card: 'card', deb: 'bank', phu: 'bank', sea: 'bank', cash: 'cash' };
  IC.pay = p => IC.svg(p ? BY_PAY[p.k] || 'wallet' : 'wallet', 16);
  window.IC = IC;
})();
