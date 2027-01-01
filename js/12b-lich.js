/* MY MONEY – màn hình "Lịch": thu chi từng ngày trong tháng, bấm một ngày để xem chi tiết. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  UI.ngayLich = null; // ngày đang chọn; null = xem cả tháng

  // Ô lịch hẹp: từ 1 triệu trở lên ghi gọn (cắt, không làm tròn lên). Số đầy đủ nằm ở danh sách bên dưới.
  const gon = (n) => {
    if (n < 1e6) return MM.so(n);
    const [chia, donVi] = n < 1e9 ? [1e6, 'tr'] : [1e9, 'tỷ'];
    return `${String(Math.floor(n / (chia / 100)) / 100).replace('.', ',')}${donVi}`;
  };
  const coDau = (n) => (n > 0 ? '+' : '') + MM.tien(n);

  UI.man.lich = () => {
    const nay = MM.homNayISO(), batDau = MM.D.thietLap.ngayBatDau, thangNay = nay.slice(0, 7);
    const thang = UI.thangLichSu && UI.thangLichSu >= batDau.slice(0, 7) && UI.thangLichSu <= thangNay ? UI.thangLichSu : thangNay;
    if (UI.ngayLich && UI.ngayLich.slice(0, 7) !== thang) UI.ngayLich = null;
    const chon = UI.ngayLich;
    const cuoi = MM.congNgay(`${MM.congThang(thang, 1)}-01`, -1), o1 = MM.dauTuan(`${thang}-01`), oCuoi = MM.congNgay(MM.dauTuan(cuoi), 6);
    const theoNgay = new Map();
    MM.D.giaoDich.forEach((g) => { if (g.ngay >= o1 && g.ngay <= oCuoi) theoNgay.set(g.ngay, [...(theoNgay.get(g.ngay) || []), g]); });

    let o = '';
    for (let n = o1; n <= oCuoi; n = MM.congNgay(n, 1)) {
      const t = NV.tong(theoNgay.get(n) || []), thu = MM.thu(n);
      const lop = ['o-ngay', n.slice(0, 7) !== thang && 'ngoai', n === nay && 'nay', n < batDau && 'truoc', thu === 6 && 't7', thu === 7 && 'cn'].filter(Boolean).join(' ');
      const doc = `${MM.TEN_THU[thu]} ${MM.ngayHienThi(n)}${t.thu ? `, thu ${MM.tien(t.thu)}` : ''}${t.chi ? `, chi ${MM.tien(t.chi)}` : ''}`;
      o += `<button type="button" class="${lop}" data-lam="chonNgayLich" data-ngay="${n}" aria-label="${doc}" aria-pressed="${n === chon}"${n > nay ? ' disabled' : ''}><b>${+n.slice(8)}</b><span class="thu">${t.thu ? gon(t.thu) : ''}</span><span class="chi">${t.chi ? gon(t.chi) : ''}</span></button>`;
    }
    const ngayCo = [...theoNgay.keys()].filter((n) => (chon ? n === chon : n.slice(0, 7) === thang)).sort().reverse();
    const t = NV.tong(ngayCo.flatMap((n) => theoNgay.get(n)));
    const ds = ngayCo.map((n) => {
      const x = theoNgay.get(n), c = NV.tong(x);
      return `<section class="the ngay-lich"><div class="dau-the"><h2>${MM.TEN_THU[MM.thu(n)]}, ${MM.ngayHienThi(n)}</h2><span class="tien ${c.thu >= c.chi ? 'thu' : 'chi'}">${coDau(c.thu - c.chi)}</span></div>${x.map((g) => UI.hangGiaoDich(g)).join('')}</section>`;
    }).join('');
    return `${UI.tieuDe('Lịch')}${UI.haiCheDo('chuyen', [['lich', 'Lịch tháng'], ['lichSu', 'Danh sách']], 'lich')}
      ${UI.chonKy(['Tháng trước', thang <= batDau.slice(0, 7)], `<b>${MM.thangHienThi(thang)}</b>`, ['Tháng sau', thang >= thangNay], 'doiThangLich')}
      <section class="lich"><div class="ten-thu" aria-hidden="true">${['T2', 'T3', 'T4', 'T5', 'T6', '<i class="t7">T7</i>', '<i class="cn">CN</i>'].map((x) => `<span>${x}</span>`).join('')}</div><div class="cac-ngay">${o}</div></section>
      ${UI.hangChuyenSang(thang, chon)}
      <div class="dau-the"><h2>${chon ? `Ngày ${MM.ngayHienThi(chon)}` : 'Cả tháng'}</h2>${chon ? '<button type="button" class="lien-ket" data-lam="boChonNgay">Xem cả tháng</button>' : ''}</div>
      <div class="ba-o">${UI.oSo('la', 'len', 'Thu', MM.tien(t.thu), 'lichThu')}${UI.oSo('cam', 'xuong', 'Chi', MM.tien(t.chi), 'lichChi')}${UI.oSo('xanh', 'lop', 'Chênh lệch', coDau(t.thu - t.chi), 'lichLech')}</div>
      ${chon ? `<p><button type="button" class="nut rong" data-lam="ghiNgayLich">${UI.bt('but')} Mở bảng ghi của ngày này</button></p>` : ''}
      ${ds || `<p class="the giua phu">${chon ? 'Ngày này' : 'Tháng này'} chưa có giao dịch nào.</p>`}`;
  };

  UI.lam.doiThangLich = (nut) => {
    const nay = MM.homNayISO().slice(0, 7), m = MM.congThang(UI.thangLichSu || nay, +nut.dataset.n);
    UI.thangLichSu = m >= nay ? null : m; UI.ngayLich = null; UI.ve();
  };
  // Bấm lại ngày đang chọn thì trở về xem cả tháng. Bấm ngày của tháng liền kề thì chuyển sang tháng đó.
  UI.lam.chonNgayLich = (nut) => {
    const n = nut.dataset.ngay, nay = MM.homNayISO().slice(0, 7);
    if (NV.truocBatDau(n)) { UI.moGhiLui(n); return; }
    UI.ngayLich = UI.ngayLich === n ? null : n;
    if (n.slice(0, 7) <= nay) UI.thangLichSu = n.slice(0, 7) === nay ? null : n.slice(0, 7);
    UI.ve();
    UI.$(`.o-ngay[data-ngay="${n}"]`).focus({ preventScroll: true });
  };
  UI.lam.boChonNgay = () => { UI.ngayLich = null; UI.ve(); };
  UI.lam.ghiNgayLich = () => { UI.ngayXem = UI.ngayLich === MM.homNayISO() ? null : UI.ngayLich; UI.hienTai = 'homNay'; UI.ve(); scrollTo(0, 0); };
})();
