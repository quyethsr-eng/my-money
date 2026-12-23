/* MY MONEY – màn hình "Tổng quan": số liệu tháng, việc cần xác nhận hôm nay, giao dịch gần đây. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  let thangChon = null; // null = tháng này

  UI.dauTrang = () => `<header class="dau-trang"><span class="logo">${UI.bt('vi')}</span><span><b>MY MONEY</b><small>Quản lý tài chính cá nhân đơn giản, hiệu quả</small></span>${MM.D.thietLap.ngayBatDau ? UI.chuong() : ''}</header>`;
  UI.hinhBang = `<svg class="bang" viewBox="0 0 96 96" aria-hidden="true"><g transform="rotate(7 48 50)"><rect x="18" y="16" width="60" height="70" rx="9" fill="#8db8ff"/><rect x="24" y="24" width="48" height="56" rx="5" fill="#fff"/><rect x="36" y="10" width="24" height="14" rx="5" fill="#cfe0ff"/>
    ${[36, 51, 66].map((y) => `<rect x="30" y="${y - 5}" width="10" height="10" rx="3" fill="#2563eb"/><path d="M32.5 ${y}l2 2 3.5-4" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M45 ${y}h20" stroke="#a9c5f7" stroke-width="4" stroke-linecap="round"/>`).join('')}</g>
    <path d="M82 14l4-7M88 22l7-3" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/></svg>`;
  UI.nhacSaoLuu = () => {
    const n = NV.ngayChuaSaoLuu();
    return n !== null && n > 7 ? `<section class="the nhac" id="nhacSaoLuu"><p><b>Đã ${n} ngày chưa sao lưu.</b> Dữ liệu chỉ nằm trên máy này.</p><button type="button" class="nut" data-lam="saoLuu">Sao lưu ngay</button></section>` : '';
  };

  const thanh = UI.thanhMuc = (ten, x) => {
    const vuot = x.con < 0;
    return `<div class="ngan-sach${vuot ? ' vuot' : ''}"><div class="dong"><span>${ten}</span><span><b class="tien">${MM.tien(x.daChi)}</b> / <span class="tien">${MM.tien(x.muc)}</span></span></div>
      <div class="thanh" aria-hidden="true"><i style="width:${x.muc ? Math.min(100, (x.daChi / x.muc) * 100) : 0}%"></i></div><small>${vuot ? `Vượt ${MM.tien(-x.con)}` : `Còn ${MM.tien(x.con)}`}</small></div>`;
  };
  // Thanh mức tháng của các danh mục phát sinh đã đặt mức.
  UI.thanhMucThang = (thang) => NV.dmPhatSinh().map((d) => [d, NV.chiMucThang(d.id, thang)]).filter(([, x]) => x.muc).map(([d, x]) => thanh(MM.thoat(d.ten), x)).join('');
  // Chủ nhật: đặt nút sao lưu ngay cạnh câu hỏi đổ xăng.
  UI.saoLuuChuNhat = (ngay) => (ngay === MM.homNayISO() && MM.thu(ngay) === 7 ? UI.nhacSaoLuu() : '');
  function tuanTruoc(nay) {
    const t2 = MM.congNgay(MM.dauTuan(nay), -7), x = NV.tongKetTuan(t2);
    return `${x.cn >= MM.D.thietLap.ngayBatDau && x.muc ? `<div class="dong" id="tuanTruoc"><span>Tuần trước</span><b class="${x.con < 0 ? 'vuot' : 'thu'}">${x.con < 0 ? 'Vượt' : 'Dư'} ${MM.tien(Math.abs(x.con))}</b></div>` : ''}<button type="button" class="hang lien-ket" data-lam="moTongKetTuan">Xem tổng kết tuần</button>`;
  }
  function theNganSach(thang, nay) {
    const dangXem = thang === nay.slice(0, 7), x = NV.nganSachThang(thang);
    if (!x.muc && !NV.mucNganSach(nay).soTien) return '';
    return `<section class="the" id="theNganSach"><div class="dau-the"><h2>Chi hằng tuần</h2></div>${dangXem ? thanh('Hôm nay', NV.nganSach(nay, nay)) + thanh('Tuần này', NV.nganSachTuan(nay)) : ''}${thanh(MM.thangHienThi(thang), x)}${dangXem ? tuanTruoc(nay) : ''}</section>`;
  }
  function theChiPhi(thang) {
    const ds = NV.trongThang(thang).filter((g) => g.loai === 'chi'), tong = NV.tong(ds).chi;
    const cong = (id) => NV.tong(ds.filter((g) => g.danhMucId === id)).chi, phatSinh = NV.tong(ds.filter(NV.laPhatSinh)).chi;
    const hang = (id, ten, n) => `<div class="hang">${UI.hinh(id, 'chi')}<span>${ten}<small>${tong ? Math.round((n / tong) * 100) : 0}% tổng chi</small></span><span class="tien chi">${MM.tien(n)}</span></div>`;
    const dau = (ten, n, id) => `<div class="dau-the"><h2>${ten}</h2><b class="tien chi" id="${id}">${MM.tien(n)}</b></div>`;
    return `<section class="the" id="theChiPhi">${dau('Chi cố định trong tháng', tong - phatSinh, 'tqCoDinh')}${hang('caPhe', 'Cà phê', cong('caPhe'))}${hang('anSang', 'Ăn sáng', cong('anSang'))}${hang('xang', 'Xăng', cong('xang'))}</section>
      <section class="the" id="thePhatSinh">${dau('Chi phát sinh trong tháng', phatSinh, 'tqPhatSinh')}${NV.phatSinhTheoDm(ds).map((d) => hang(d.id, MM.thoat(d.ten), d.tong)).join('') || '<p class="phu">Chưa có khoản nào.</p>'}${UI.thanhMucThang(thang) ? `<h3>Mức tháng</h3>${UI.thanhMucThang(thang)}` : ''}<button type="button" class="hang lien-ket" data-lam="moHomNay" data-muc="phatSinh">Ghi khoản phát sinh</button></section>`;
  }
  function theSapNhan(nay) {
    const ds = NV.sapNhan();
    return ds.length ? `<section class="the" id="theSapNhan"><div class="dau-the"><h2>Khoản thu sắp nhận</h2></div>${ds.map((x) => `<div class="hang">${UI.hinh('', 'thu')}<span>${MM.thoat(x.khoan.ten)}<small>${x.ngay <= nay ? 'Đã đến ngày nhận, ' : ''}${MM.TEN_THU[MM.thu(x.ngay)]} ${MM.ngayHienThi(x.ngay)}</small></span><span class="tien thu">${x.soTien ? MM.tien(x.soTien) : 'Chưa đặt mức'}</span></div>`).join('')}</section>` : '';
  }

  // Sáu tháng gần nhất tính đến tháng đang xem, bỏ các tháng trước khi dùng app.
  function theBieuDo(thang, dau) {
    const cac = [];
    for (let i = 5; i >= 0; i--) { const x = MM.congThang(thang, -i); if (x >= dau) cac.push({ x, ...NV.tong(NV.trongThang(x)) }); }
    if (!cac.some((c) => c.thu || c.chi)) return '';
    return `<section class="the" id="theBieuDo"><div class="dau-the"><h2>Thu chi theo tháng</h2><button type="button" class="lien-ket" data-lam="chuyen" data-man="baoCao">Báo cáo</button></div>${UI.oBieuDo(`Thu chi ${cac.map((c) => `${MM.thangHienThi(c.x)}: thu ${MM.tien(c.thu)}, chi ${MM.tien(c.chi)}`).join('; ')}`, 190, UI.BD.thuChi(cac.map((c) => `T${+c.x.slice(5)}`), cac.map((c) => c.thu), cac.map((c) => c.chi)))}</section>`;
  }

  UI.man.tongQuan = () => {
    const nay = MM.homNayISO(), thangNay = nay.slice(0, 7), dau = MM.D.thietLap.ngayBatDau.slice(0, 7);
    const thang = thangChon && thangChon >= dau && thangChon <= thangNay ? thangChon : thangNay;
    const cacThang = [];
    for (let t = thangNay; t >= dau; t = MM.congThang(t, -1)) cacThang.push(t);
    const t = NV.tong(NV.trongThang(thang));
    const cuoi = thang === thangNay ? nay : MM.congNgay(`${MM.congThang(thang, 1)}-01`, -1);
    const dauKy = thang === dau ? MM.D.thietLap.soDuBanDau : NV.soDuDauThang(thang);
    const dieuChinh = NV.dieuChinhKy(thang);
    const cho = NV.khoanTrongNgay(nay).filter((k) => { const ky = NV.ky(k, nay); return !NV.traLoi(k.id, ky) && NV.denHan(k, ky); });
    const chuaChiKhac = !NV.chiKhac(nay).length && !NV.traLoi(NV.CHI_KHAC.id, nay), soViec = cho.length + chuaChiKhac;
    const viec = (hinh, ten, phu, lop, muc = 'hangTuan') => `<button type="button" class="hang" data-lam="moHomNay" data-muc="${muc}">${hinh}<span>${ten}</span><span class="${lop}">${phu}</span>${UI.bt('phai')}</button>`;
    return `${UI.dauTrang()}${UI.canhBaoNoi()}
      <div class="dau-the"><h1>Tổng quan</h1><select id="chonThang" aria-label="Chọn tháng">${cacThang.map((x) => `<option value="${x}"${x === thang ? ' selected' : ''}>${MM.thangHienThi(x)}</option>`).join('')}</select></div>
      <div class="ba-o">${UI.oSo('la', 'len', 'Thu tháng', MM.tien(t.thu), 'tqThu')}${UI.oSo('cam', 'xuong', 'Chi tháng', MM.tien(t.chi), 'tqChi')}${UI.oSo('xanh', 'lop', thang === thangNay ? 'Số dư' : 'Số dư cuối tháng', MM.tien(NV.soDu(cuoi)), 'soDu')}</div>
      <div class="phu"><div class="dong"><span>Chênh lệch thu chi</span><b class="tien" id="chenhLech">${t.thu > t.chi ? '+' : ''}${MM.tien(t.thu - t.chi)}</b></div><div class="dong"><span>Số dư đầu tháng ${thang.slice(5)}</span><b class="tien" id="dauThang">${MM.tien(dauKy)}</b></div>${dieuChinh ? `<div class="dong"><span>Điều chỉnh số dư</span><b class="tien" id="dieuChinhThang">${dieuChinh > 0 ? '+' : ''}${MM.tien(dieuChinh)}</b></div>` : ''}
        ${thang === thangNay ? `<button type="button" class="nut rong" id="nutDoiChieu" data-lam="doiChieu">${UI.bt('lop')} Đối chiếu với tiền thật</button>` : ''}</div>
      <section class="the" id="canXacNhan"><div class="dau-the"><h2>${UI.bt('lich')} Cần xác nhận hôm nay</h2>${soViec ? `<span class="so-viec">${soViec}</span>` : ''}</div>
        ${soViec ? cho.map((k) => { const m = NV.muc(k, NV.ky(k, nay)); return viec(UI.hinh(k.danhMucId, k.loai), MM.thoat(k.ten), m.soTien ? MM.tien(m.soTien) : 'Chưa xác nhận', m.soTien ? `tien ${k.loai}` : 'phu', k.chuKy === 'thang' ? 'phatSinh' : 'hangTuan'); }).join('')
          + (chuaChiKhac ? viec(UI.hinh('', 'chi'), 'Khoản chi khác', 'Chưa xác nhận', 'phu') : '') : '<p class="thu"><b>✓ Đã xác nhận đủ.</b></p>'}</section>
      ${thang === thangNay ? UI.theDuBao() : ''}${theNganSach(thang, nay)}${theChiPhi(thang)}${theBieuDo(thang, dau)}${theSapNhan(nay)}
      <section class="the"><div class="dau-the"><h2>Giao dịch gần đây</h2>${MM.D.giaoDich.length ? '<button type="button" class="lien-ket" data-lam="chuyen" data-man="lichSu">Xem tất cả</button>' : ''}</div>
        ${MM.D.giaoDich.slice(0, 5).map((g) => UI.hangGiaoDich(g, true)).join('') || '<p class="phu">Chưa có giao dịch nào.</p>'}</section>
      ${UI.nhacSaoLuu()}`;
  };
  UI.lam.moHomNay = (nut) => { UI.mucGhi = nut.dataset.muc || 'hangTuan'; UI.ngayXem = null; UI.hienTai = 'homNay'; UI.ve(); scrollTo(0, 0); };
  document.addEventListener('change', (e) => { if (e.target.id === 'chonThang') { thangChon = e.target.value; UI.ve(); } });

  document.querySelectorAll('nav button').forEach((b) => { b.innerHTML = UI.bt(b.dataset.bt) + b.textContent; });
  UI.$('#nutThem').innerHTML = UI.bt('them');
})();
