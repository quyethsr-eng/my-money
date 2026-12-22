/* MY MONEY – màn hình "Báo cáo": theo tháng, theo năm, xem giao dịch từng danh mục. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM, { BD } = UI;
  let kieu = 'thang', chonThang = null, chonNam = null; // null = tháng này, năm nay
  const coDau = (n) => (n > 0 ? '+' : '') + MM.tien(n);
  const tenThang = (t) => `Tháng ${+t.slice(5)}`;
  const kep = (x, dau, cuoi) => (x && x >= dau && x <= cuoi ? x : cuoi);
  const kyThang = () => kep(chonThang, MM.D.thietLap.ngayBatDau.slice(0, 7), MM.homNayISO().slice(0, 7));
  const kyNam = () => kep(chonNam, MM.D.thietLap.ngayBatDau.slice(0, 4), MM.homNayISO().slice(0, 4));
  UI.kyBaoCao = () => (kieu === 'thang' ? kyThang() : kyNam());

  const the = (ten, ruot, id = '') => `<section class="the"${id ? ` id="${id}"` : ''}><div class="dau-the"><h2>${ten}</h2></div>${ruot}</section>`;
  const dong = (ten, gt) => `<div class="dong"><span>${ten}</span><b class="tien">${gt}</b></div>`;
  const baO = (b) => `<div class="ba-o">${UI.oSo('la', 'len', 'Tổng thu', MM.tien(b.thu), 'bcThu')}${UI.oSo('cam', 'xuong', 'Tổng chi', MM.tien(b.chi), 'bcChi')}${UI.oSo('xanh', 'lop', 'Chênh lệch', coDau(b.lech), 'bcLech')}</div>`;
  const theNhomChi = (b) => the('Các nhóm chi', dong('Chi cố định (cà phê, ăn sáng, xăng)', MM.tien(b.coDinh)) + dong('Chi phát sinh', MM.tien(b.phatSinh)) + dong('Trong đó chi cho con', MM.tien(b.choCon)), 'bcNhom');
  function theCoCau(b) {
    const hang = (d, tong, loai) => `<button type="button" class="hang" data-lam="xemDanhMuc" data-id="${MM.thoat(d.id)}"${d.so ? '' : ' disabled'}>${loai === 'chi' ? `<i class="cham" style="background:var(${BD.mauDm(d.id)})"></i>` : ''}<span>${MM.thoat(d.ten)}<small>${d.so} giao dịch${loai === 'chi' ? `, ${UI.phanTram(d.tong, tong)}` : ''}</small></span><span class="tien">${MM.tien(d.tong)}</span>${UI.bt('phai')}</button>`;
    const xep = (ds) => [...ds].sort((x, y) => y.tong - x.tong);
    return the('Chi theo danh mục', (b.chi ? UI.oBieuDo('Tỷ lệ chi theo danh mục, số liệu ở danh sách bên dưới', 210, BD.vanh(b.chiDm, b.chi)) : '') + xep(b.chiDm).map((d) => hang(d, b.chi, 'chi')).join(''), 'bcDanhMuc')
      + (b.thuDm.length ? the('Thu theo danh mục', xep(b.thuDm).map((d) => hang(d, b.thu, 'thu')).join('')) : '');
  }
  const nutXuat = () => `<section class="the"><p><button type="button" class="nut chinh rong" data-lam="xuatExcel">${UI.bt('tai')} Xuất Excel</button></p><button type="button" class="nut rong" data-lam="inBaoCao">${UI.bt('mo')} In hoặc lưu PDF</button>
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

  function veThang(ky) {
    const b = NV.baoCao(ky);
    if (!b.ds.length) return `<p class="the giua">Tháng này chưa có giao dịch nào.</p>${theDieuChinh(b)}`;
    const ngay = NV.chiTheoNgay(ky);
    return `${baO(b)}${theDieuChinh(b)}${theNhomChi(b)}${theSoSanh(ky)}${b.chi ? the('Chi theo ngày', UI.oBieuDo(`Chi từng ngày trong ${MM.thangHienThi(ky)}`, 190, BD.cotChi(ngay.map((_, i) => String(i + 1)), ngay, (i) => `Ngày ${i + 1}/${ky.slice(5)}`))) : ''}${theCoCau(b)}${nutXuat()}`;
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
    if (!b.ds.length) return `<p class="the giua">Năm này chưa có giao dịch nào.</p>${theDieuChinh(b)}`;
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

  UI.man.baoCao = () => {
    const ky = UI.kyBaoCao(), laThang = kieu === 'thang', nay = MM.homNayISO(), dau = MM.D.thietLap.ngayBatDau;
    const cac = [];
    if (laThang) for (let t = nay.slice(0, 7); t >= dau.slice(0, 7); t = MM.congThang(t, -1)) cac.push([t, MM.thangHienThi(t)]);
    else NV.cacNam().reverse().forEach((n) => cac.push([n, `Năm ${n}`]));
    const donVi = laThang ? 'Tháng' : 'Năm';
    return `${UI.tieuDe('Báo cáo')}${UI.haiCheDo('kieuBaoCao', [['thang', 'Theo tháng'], ['nam', 'Theo năm']], kieu)}
      ${UI.chonKy([`${donVi} trước`, ky === cac[cac.length - 1][0]], `<select id="chonKyBaoCao" class="chon-gon" aria-label="Chọn ${donVi.toLowerCase()}">${cac.map(([v, t]) => `<option value="${v}"${v === ky ? ' selected' : ''}>${t}</option>`).join('')}</select>`, [`${donVi} sau`, ky === cac[0][0]], 'doiKyBaoCao')}
      ${laThang ? veThang(ky) : veNam(ky)}`;
  };
  const dat = (ky) => { if (kieu === 'thang') chonThang = ky; else chonNam = ky; UI.ve(); };
  UI.lam.kieuBaoCao = (nut) => { kieu = nut.dataset.v; UI.ve(); };
  UI.lam.doiKyBaoCao = (nut) => dat(kieu === 'thang' ? MM.congThang(kyThang(), +nut.dataset.n) : String(+kyNam() + +nut.dataset.n));
  document.addEventListener('change', (e) => { if (e.target.id === 'chonKyBaoCao') dat(e.target.value); });

  UI.lam.xemDanhMuc = (nut) => {
    const ky = UI.kyBaoCao(), ds = NV.baoCao(ky).ds.filter((g) => g.danhMucId === nut.dataset.id), t = NV.tong(ds);
    UI.moTo(`<h2 id="toTen">${MM.thoat(NV.danhMuc(nut.dataset.id).ten)}, ${ky.length > 4 ? MM.thangHienThi(ky).toLowerCase() : `năm ${ky}`}</h2><p class="phu">${ds.length} giao dịch, tổng ${MM.tien(t.thu + t.chi)}. Bấm một dòng để sửa.</p>
      ${ds.map((g) => UI.hangGiaoDich(g, true)).join('')}<p></p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);
  };
})();
