/* MY MONEY – màn hình "Báo cáo": theo tuần, tháng, năm, xem giao dịch từng danh mục. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM, { BD } = UI;
  let kieu = 'thang', chonTuan = null, chonThang = null, chonNam = null; // null = tuần này, tháng này, năm nay
  const coDau = (n) => (n > 0 ? '+' : '') + MM.tien(n);
  const tenThang = (t) => `Tháng ${+t.slice(5)}`;
  const kep = (x, dau, cuoi) => (x && x >= dau && x <= cuoi ? x : cuoi);
  const kyThang = () => kep(chonThang, MM.D.thietLap.ngayBatDau.slice(0, 7), MM.homNayISO().slice(0, 7));
  const kyNam = () => kep(chonNam, MM.D.thietLap.ngayBatDau.slice(0, 4), MM.homNayISO().slice(0, 4));
  const kyTuan = () => kep(chonTuan, MM.dauTuan(MM.D.thietLap.ngayBatDau), MM.dauTuan(MM.homNayISO())); // ngày thứ Hai
  UI.kyBaoCao = () => (kieu === 'thang' ? kyThang() : kyNam());
  // Khoảng ngày của kỳ đang xem, không quá hôm nay: điền sẵn khi xuất Excel theo khoảng.
  UI.khoangBaoCao = () => {
    const nay = MM.homNayISO(), [tu, den] = kieu === 'tuan' ? [kyTuan(), MM.congNgay(kyTuan(), 6)]
      : kieu === 'thang' ? [`${kyThang()}-01`, MM.congNgay(`${MM.congThang(kyThang(), 1)}-01`, -1)] : [`${kyNam()}-01-01`, `${kyNam()}-12-31`];
    return [tu, den > nay ? nay : den];
  };

  const the = (ten, ruot, id = '') => `<section class="the"${id ? ` id="${id}"` : ''}><div class="dau-the"><h2>${ten}</h2></div>${ruot}</section>`;
  const dong = (ten, gt) => `<div class="dong"><span>${ten}</span><b class="tien">${gt}</b></div>`;
  const baO = (b) => `<div class="ba-o">${UI.oSo('la', 'len', 'Tổng thu', MM.tien(b.thu), 'bcThu')}${UI.oSo('cam', 'xuong', 'Tổng chi', MM.tien(b.chi), 'bcChi')}${UI.oSo('xanh', 'lop', 'Chênh lệch', coDau(b.lech), 'bcLech')}</div>`;
  const theNhomChi = (b) => the('Các nhóm chi', dong('Chi cố định (cà phê, ăn sáng, xăng)', MM.tien(b.coDinh)) + dong('Chi phát sinh', MM.tien(b.phatSinh)) + dong('Trong đó chi cho con', MM.tien(b.choCon)), 'bcNhom');
  function theCoCau(b) {
    const hang = (d, tong, loai) => `<button type="button" class="hang" data-lam="xemDanhMuc" data-id="${MM.thoat(d.id)}"${d.so ? '' : ' disabled'}>${loai === 'chi' ? `<i class="cham" style="background:var(${BD.mauDm(d.id)})"></i>` : ''}<span>${MM.thoat(d.ten)}<small>${d.so} giao dịch${loai === 'chi' ? `, ${UI.phanTram(d.tong, tong)}` : ''}</small></span><span class="tien">${MM.tien(d.tong)}</span>${UI.bt('phai')}</button>`;
    const nhom = (ten, tong, ds) => `<h3 class="dong"><span>${ten}</span><b class="tien chi">${MM.tien(tong)}</b></h3>${ds.map((d) => hang(d, b.chi, 'chi')).join('')}`;
    const xep = (ds) => [...ds].sort((x, y) => y.tong - x.tong);
    return the('Chi theo danh mục', (b.chi ? UI.oBieuDo('Tỷ lệ chi theo danh mục, số liệu ở danh sách bên dưới', 210, BD.vanh(b.chiDm, b.chi)) : '') + nhom('Chi cố định', b.coDinh, xep(b.chiDm).filter((d) => d.nhom === 'coDinh')) + nhom('Chi phát sinh', b.phatSinh, xep(b.chiDm).filter((d) => d.nhom !== 'coDinh')), 'bcDanhMuc')
      + (b.thuDm.length ? the('Thu theo danh mục', xep(b.thuDm).map((d) => hang(d, b.thu, 'thu')).join('')) : '');
  }
  const nutKhoang = '<p></p><button type="button" class="nut rong" data-lam="moXuatKhoang">Xuất Excel theo khoảng ngày</button>';
  const nutXuat = () => `<section class="the"><p><button type="button" class="nut chinh rong" data-lam="xuatExcel">${UI.bt('tai')} Xuất Excel</button></p><button type="button" class="nut rong" data-lam="inBaoCao">${UI.bt('mo')} In hoặc lưu PDF</button>${nutKhoang}
    <p class="phu" style="margin:10px 0 0">Tệp có số liệu thu chi của bạn, cân nhắc trước khi gửi cho người khác.</p></section>`;

  const theDieuChinh = (b) => (b.dieuChinh ? `<section class="the" id="bcDieuChinh">${dong('Điều chỉnh số dư', coDau(b.dieuChinh))}<p class="phu" style="margin:0">Không tính vào tổng thu, tổng chi.</p></section>` : '');

  // Tăng chi màu cam, giảm chi màu xanh; thu thì ngược lại. Luôn có chữ đi kèm màu.
  function theSoSanh(ky) {
    const x = NV.soSanhThang(ky), tenTruoc = MM.thangHienThi(x.truoc).toLowerCase(), dau = MM.D.thietLap.ngayBatDau;
    if (!x.co) return the('So với tháng trước', `<p class="phu">${MM.thangHienThi(x.truoc)} chưa có dữ liệu${x.cung ? ` đến ngày ${x.den.slice(8)}` : ''} để so sánh.</p>`, 'bcSoSanh');
    const lech = (loai, n, truoc) => {
      const chu = !n ? 'Bằng nhau' : `${n > 0 ? 'Tăng' : 'Giảm'} ${MM.tien(Math.abs(n))}`;
      return `<span class="tien ${!n ? '' : (n > 0) === (loai === 'thu') ? 'thu' : 'chi'}">${chu}${n && truoc ? `<small>${UI.phanTram(Math.abs(n), truoc)}</small>` : ''}</span>`;
    };
    const hang = (ten, loai, nay, truoc, dam) => `<div class="hang ss"><span>${dam ? `<b>${ten}</b>` : ten}<small>${MM.tien(truoc)} → ${MM.tien(nay)}</small></span>${lech(loai, nay - truoc, truoc)}</div>`;
    return the('So với tháng trước', `<p class="phu">${x.cung ? `Đến hôm nay so với 01–${MM.ngayNgan(x.den)}` : `So với cả ${tenTruoc}`}${dau.slice(0, 7) === x.truoc && dau.slice(8) !== '01' ? `, dữ liệu có từ ${MM.ngayNgan(dau)}` : ''}.</p>
      ${hang('Tổng chi', 'chi', x.tongNay.chi, x.tongTruoc.chi, true)}${hang('Tổng thu', 'thu', x.tongNay.thu, x.tongTruoc.thu, true)}${x.ds.filter((d) => d.loai === 'chi').map((d) => hang(MM.thoat(d.ten), 'chi', d.nay, d.truoc)).join('')}`, 'bcSoSanh');
  }

  // Tháng này: thêm mức bình quân 4 tuần gần nhất. Tháng cũ: chỉ hai số đếm của tháng đó.
  function theThoiQuen(ky) {
    const t = NV.thoiQuenThang(ky), dem = dong('Ngày không uống cà phê', `${t.khongCaPhe} ngày`) + dong('Ngày quên ghi', `${t.quen} ngày`);
    if (ky !== MM.homNayISO().slice(0, 7)) return the('Thói quen', dem, 'bcThoiQuen');
    const x = NV.thoiQuen();
    if (!x.du) return the('Thói quen', `<p class="phu">Cần ít nhất ${NV.SO_NGAY_THOI_QUEN} ngày có ghi để tính, hiện có ${x.so} ngày.</p>${dem}`, 'bcThoiQuen');
    const max = x.cao ? x.cao.tb : 0;
    return the('Thói quen', `${x.cao ? `<p>Chi nhiều nhất vào <b id="tqCao">${MM.TEN_THU[x.cao.thu]}</b>, bình quân ${MM.tien(x.cao.tb)}.</p>` : ''}
      ${dong('Chi bình quân mỗi ngày', MM.tien(x.tb))}${dong('Cà phê, ăn sáng, xăng', MM.tien(x.tbCoDinh))}${dong('Phát sinh', MM.tien(x.tbPhatSinh))}
      <h3>Bình quân theo thứ</h3><div class="theo-thu">${x.ngayTuan.map((n) => `<div class="${x.cao && n.thu === x.cao.thu ? 'cao' : ''}"><span>${n.thu === 7 ? 'CN' : `T${n.thu + 1}`}</span><i aria-hidden="true"><u style="width:${max && n.tb ? (n.tb / max) * 100 : 0}%"></u></i><b class="tien">${n.tb === null ? 'Chưa có' : MM.tien(n.tb)}</b></div>`).join('')}</div>
      <p class="phu">Tính từ ${MM.ngayNgan(x.tu)} đến ${MM.ngayNgan(x.den)}, chia cho ${x.so} ngày có ghi.</p><h3>${MM.thangHienThi(ky)}</h3>${dem}`, 'bcThoiQuen');
  }

  function veThang(ky) {
    const b = NV.baoCao(ky);
    if (!b.ds.length) return `<p class="the giua">Tháng này chưa có giao dịch nào.</p>${UI.theChuyenSang(ky)}${theDieuChinh(b)}${theThoiQuen(ky)}<section class="the">${nutKhoang}</section>`;
    const ngay = NV.chiTheoNgay(ky);
    return `${baO(b)}${UI.theChuyenSang(ky)}${theDieuChinh(b)}${theNhomChi(b)}${theThoiQuen(ky)}${theSoSanh(ky)}${b.chi ? the('Chi theo ngày', UI.oBieuDo(`Chi từng ngày trong ${MM.thangHienThi(ky)}`, 190, BD.cotChi(ngay.map((_, i) => String(i + 1)), ngay, (i) => `Ngày ${i + 1}/${ky.slice(5)}`))) : ''}${theCoCau(b)}${nutXuat()}`;
  }

  // Bảng hẹp trên iPhone: bỏ chữ "đ"; số từ 100 triệu ghi gọn để không cuộn ngang.
  const bangTien = (dau, hang, chan) => {
    const gon = [...hang, ...(chan ? [chan] : [])].some((h) => h.slice(1).some((n) => Math.abs(n) >= 1e8));
    const so = (n) => (n === null ? '–' : gon ? BD.ngan(n) : (n < 0 ? '−' : '') + MM.so(n));
    const tr = (h, o) => `<tr><th scope="row">${h[0]}</th>${h.slice(1).map((n) => `<${o}>${so(n)}</${o}>`).join('')}</tr>`;
    return `<table class="bang-so"><thead><tr>${dau.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${hang.map((h) => tr(h, 'td')).join('')}</tbody>${chan ? `<tfoot>${tr(chan, 'td')}</tfoot>` : ''}</table><p class="phu">Đơn vị: đồng${gon ? '. Số lớn ghi gọn (tr là triệu), số đầy đủ có trong tệp Excel' : ''}.</p>`;
  };
  function veNam(nam) {
    const b = NV.baoCao(nam);
    if (!b.ds.length) return `<p class="the giua">Năm này chưa có giao dịch nào.</p>${theDieuChinh(b)}<section class="the">${nutKhoang}</section>`;
    const m = NV.muoiHaiThang(nam), nay = MM.homNayISO().slice(0, 7), chua = (t) => (t.thang === nay ? ' (chưa hết tháng)' : '');
    const cacNam = NV.cacNam().map((n) => ({ nam: n, ...NV.baoCao(n) }));
    const soSanh = cacNam.length > 1
      ? UI.oBieuDo('Tổng chi từng năm', 170, BD.cotChi(cacNam.map((x) => x.nam), cacNam.map((x) => x.chi), (i) => `Năm ${cacNam[i].nam}`)) + bangTien(['Năm', 'Thu', 'Chi', 'Chênh lệch'], cacNam.map((x) => [x.nam, x.thu, x.chi, x.lech]))
      : '<p class="phu">Cần dữ liệu từ hai năm trở lên để so sánh.</p>';
    return `${baO(b)}${theDieuChinh(b)}
      ${the('Thu chi 12 tháng', UI.oBieuDo(`Thu và chi 12 tháng năm ${nam}, số liệu ở bảng bên dưới`, 220, BD.thuChi(m.thang.map((t) => `T${+t.thang.slice(5)}`), m.thang.map((t) => t.thu), m.thang.map((t) => t.chi)))
        + dong('Tháng chi cao nhất', `${tenThang(m.cao.thang)}: ${MM.tien(m.cao.chi)}`) + dong(`Tháng chi thấp nhất${m.soThang > 1 ? chua(m.thap) : ''}`, m.soThang > 1 ? `${tenThang(m.thap.thang)}: ${MM.tien(m.thap.chi)}` : 'Cần từ 2 tháng'), 'bc12')}
      ${the('Bảng 12 tháng', bangTien(['Tháng', 'Thu', 'Chi', 'Chênh lệch'], m.thang.map((t) => [`T${+t.thang.slice(5)}`, ...(t.so ? [t.thu, t.chi, t.lech] : [null, null, null])]), ['Cả năm', b.thu, b.chi, b.lech]), 'bcBang')}
      ${theNhomChi(b)}${theCoCau(b)}${the('So sánh các năm', soSanh, 'bcNam')}${nutXuat()}`;
  }

  // ----- Tổng kết tuần -----
  const tenTuan = (t2) => `${MM.ngayNgan(t2)} – ${MM.ngayNgan(MM.congNgay(t2, 6))}`;
  function veTuan(t2) {
    const x = NV.tongKetTuan(t2), dangChay = x.cn >= MM.homNayISO(), dau = MM.D.thietLap.ngayBatDau;
    const ketQua = (y, chay) => `${y.con < 0 ? 'Vượt' : chay ? 'Còn' : 'Dư'} ${MM.tien(Math.abs(y.con))}`;
    const nganSach = x.muc ? `<div class="ngan-sach${x.con < 0 ? ' vuot' : ''}"><div class="dong lon"><span>${dangChay ? 'Tính đến hôm nay' : 'Kết quả tuần'}</span><b class="tien ${x.con < 0 ? '' : 'thu'}" id="tkKetQua">${ketQua(x, dangChay)}</b></div>
      <div class="thanh" aria-hidden="true"><i style="width:${Math.min(100, (x.daChi / x.muc) * 100)}%"></i></div></div>${dong('Đã chi ngày thường', MM.tien(x.daChi))}${dong('Mức tối đa', MM.tien(x.muc))}`
      : '<p class="phu">Chưa đặt mức chi. Đặt trong Cài đặt, mục Ngân sách chi ngày thường.</p>';
    const truoc = [];
    for (let i = 1, t = MM.congNgay(t2, -7); i <= 6 && t >= MM.dauTuan(dau); i++, t = MM.congNgay(t, -7)) truoc.push(NV.tongKetTuan(t));
    const ps = NV.phatSinhTheoDm(x.ds), tongPs = ps.reduce((n, d) => n + d.tong, 0), xangNgoai = x.ngoai - tongPs;
    return `${baO(x)}
      ${the('So với mức chi tối đa', `${nganSach}${xangNgoai ? dong('Xăng, không tính vào mức', MM.tien(xangNgoai)) : ''}<p class="phu" style="margin:6px 0 0">Mức chi chỉ tính ${NV.mucNganSach(x.cn).tinhXang ? 'cà phê, ăn sáng và xăng' : 'cà phê và ăn sáng'}. Dư hay vượt không cộng sang tuần sau.${t2 < dau ? ` Tuần đầu tính từ ngày ${MM.ngayNgan(dau)}.` : ''}</p>`, 'tkTuan')}
      ${the('Chi phát sinh trong tuần', ps.map((d) => dong(MM.thoat(d.ten), MM.tien(d.tong))).join('') + dong('Tổng phát sinh', MM.tien(tongPs)), 'tkPhatSinh')}
      ${the('Từng ngày', bangTien(['Ngày', 'Ngày thường', 'Chi khác', 'Thu'], x.ngay.map((n) => [`${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][MM.thu(n.ngay) - 1]} ${MM.ngayNgan(n.ngay)}`, ...(n.ngay > MM.homNayISO() || n.ngay < dau ? [null, null, null] : [n.thuong, n.khac, n.thu])]), ['Cả tuần', x.chi - x.ngoai, x.ngoai, x.thu]), 'tkNgay')}
      ${truoc.length ? the('Các tuần trước', truoc.map((y) => `<button type="button" class="hang" data-lam="chonTuan" data-t2="${y.t2}"><span>${tenTuan(y.t2)}<small>Chi ${MM.tien(y.daChi)}${y.muc ? ` / ${MM.tien(y.muc)}` : ''}</small></span><b class="tien ${y.con < 0 ? 'vuot' : 'thu'}">${y.muc ? ketQua(y) : ''}</b>${UI.bt('phai')}</button>`).join(''), 'tkTruoc') : ''}
      <section class="the">${nutKhoang}</section>`;
  }

  UI.man.baoCao = () => {
    const dauBao = `${UI.tieuDe('Báo cáo')}${UI.haiCheDo('kieuBaoCao', [['tuan', 'Theo tuần'], ['thang', 'Theo tháng'], ['nam', 'Theo năm']], kieu)}`;
    if (kieu === 'tuan') {
      const t2 = kyTuan(), nayT2 = MM.dauTuan(MM.homNayISO());
      return `${dauBao}${UI.chonKy(['Tuần trước', t2 <= MM.dauTuan(MM.D.thietLap.ngayBatDau)], `<b>${t2 === nayT2 ? 'Tuần này' : 'Tuần'}</b> ${tenTuan(t2)}`, ['Tuần sau', t2 >= nayT2], 'doiKyBaoCao')}${veTuan(t2)}`;
    }
    const ky = UI.kyBaoCao(), laThang = kieu === 'thang', nay = MM.homNayISO(), dau = MM.D.thietLap.ngayBatDau;
    const cac = [];
    if (laThang) for (let t = nay.slice(0, 7); t >= dau.slice(0, 7); t = MM.congThang(t, -1)) cac.push([t, MM.thangHienThi(t)]);
    else NV.cacNam().reverse().forEach((n) => cac.push([n, `Năm ${n}`]));
    const donVi = laThang ? 'Tháng' : 'Năm';
    return `${dauBao}
      ${UI.chonKy([`${donVi} trước`, ky === cac[cac.length - 1][0]], `<select id="chonKyBaoCao" class="chon-gon" aria-label="Chọn ${donVi.toLowerCase()}">${cac.map(([v, t]) => `<option value="${v}"${v === ky ? ' selected' : ''}>${t}</option>`).join('')}</select>`, [`${donVi} sau`, ky === cac[0][0]], 'doiKyBaoCao')}
      ${laThang ? veThang(ky) : veNam(ky)}`;
  };
  const dat = (ky) => { if (kieu === 'tuan') chonTuan = ky; else if (kieu === 'thang') chonThang = ky; else chonNam = ky; UI.ve(); };
  UI.lam.kieuBaoCao = (nut) => { kieu = nut.dataset.v; UI.ve(); };
  UI.lam.chonTuan = (nut) => { dat(nut.dataset.t2); scrollTo(0, 0); };
  UI.lam.moTongKetTuan = () => { kieu = 'tuan'; chonTuan = null; UI.hienTai = 'baoCao'; UI.ve(); scrollTo(0, 0); };
  UI.lam.doiKyBaoCao = (nut) => dat(kieu === 'tuan' ? MM.congNgay(kyTuan(), 7 * nut.dataset.n) : kieu === 'thang' ? MM.congThang(kyThang(), +nut.dataset.n) : String(+kyNam() + +nut.dataset.n));
  document.addEventListener('change', (e) => { if (e.target.id === 'chonKyBaoCao') dat(e.target.value); });

  UI.lam.xemDanhMuc = (nut) => {
    const ky = UI.kyBaoCao(), ds = NV.baoCao(ky).ds.filter((g) => g.danhMucId === nut.dataset.id), t = NV.tong(ds);
    UI.moTo(`<h2 id="toTen">${MM.thoat(NV.danhMuc(nut.dataset.id).ten)}, ${ky.length > 4 ? MM.thangHienThi(ky).toLowerCase() : `năm ${ky}`}</h2><p class="phu">${ds.length} giao dịch, tổng ${MM.tien(t.thu + t.chi)}. Bấm một dòng để sửa.</p>
      ${ds.map((g) => UI.hangGiaoDich(g, true)).join('')}<p></p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);
  };
})();
