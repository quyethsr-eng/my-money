/* MY MONEY – xuất báo cáo: Excel (write-excel-file trong lib/) và trang in A4 để in hoặc lưu PDF. Tạo ngay trên máy, không gửi đi đâu. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM, { BD } = UI;
  const tenKy = (ky) => (ky.length > 4 ? MM.thangHienThi(ky) : `Năm ${ky}`);
  const tenThang = (t) => `Tháng ${+t.slice(5)}`;

  // iPad đời mới tự xưng là Macintosh, nên phải xem thêm có màn hình cảm ứng không.
  UI.laIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // iPhone chỉ cho mở bảng chia sẻ ngay sau một lần bấm. Chuẩn bị tệp lâu quá thì xin bấm thêm lần nữa.
  const xinBamLai = (tep) => new Promise((xong, loi) => {
    UI.moTo(`<h2 id="toTen">Tệp đã sẵn sàng</h2><p>${MM.thoat(tep.name)}</p><button type="button" class="nut chinh rong" id="nutChiaSe">Mở bảng chia sẻ</button>`);
    UI.$('#nutChiaSe').addEventListener('click', () => {
      navigator.share({ files: [tep] }).then(() => xong(true), (e) => (e.name === 'AbortError' ? xong(false) : loi(e))).then(UI.dongTo);
    });
    UI.$('#to').addEventListener('close', () => { if (!UI.$('#nutChiaSe')) xong(false); }, { once: true });
  });

  // Trao tệp cho người dùng. iPhone: bảng chia sẻ để chọn "Lưu vào Tệp". Máy tính: tải về. Trả về false nếu bấm hủy.
  UI.giaoTep = async (tep) => {
    if (UI.laIPhone() && navigator.canShare && navigator.canShare({ files: [tep] })) {
      try { await navigator.share({ files: [tep] }); } catch (e) { if (e.name === 'AbortError') return false; if (e.name === 'NotAllowedError') return xinBamLai(tep); throw e; }
      return true;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(tep); a.download = tep.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  };

  // ----- Excel: ghi số thật, không ghi công thức, để xem trước trên iPhone vẫn thấy đủ số -----
  const D = '#,##0';
  const dau = (ds) => ds.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#E4EDFF', align: 'center' }));
  const chu = (value, dam) => (value ? { value: String(value), type: String, ...(dam ? { fontWeight: 'bold' } : {}) } : null);
  const so = (value, dam) => ({ value, type: Number, format: D, ...(dam ? { fontWeight: 'bold' } : {}) });
  const rong = (...ds) => ds.map((width) => ({ width }));

  // ky là tháng hoặc năm; xuất theo khoảng ngày thì ky rỗng.
  function trangTinh(b, ten, ky = '') {
    const laNam = ky.length === 4, tt = [];
    const tongHop = [[{ value: `MY MONEY – Báo cáo ${ten}`, fontWeight: 'bold', fontSize: 14 }], [chu(`Lập ngày ${MM.ngayHienThi(MM.homNayISO())}. Đơn vị: đồng.`)], [],
      dau(['Chỉ tiêu', 'Số tiền']), ...[['Tổng thu', b.thu], ['Tổng chi', b.chi], ['Chênh lệch', b.lech], ['Chi cố định', b.coDinh], ['Chi phát sinh', b.phatSinh], ['Trong đó chi cho con', b.choCon], ...(b.dieuChinh ? [['Điều chỉnh số dư (không tính vào thu, chi)', b.dieuChinh]] : [])].map(([t, n]) => [chu(t), so(n)])];
    if (ky.length === 7) {
      const x = NV.chuyenSang(ky);
      tongHop.push([], [chu(x.ten), so(x.soTien), ...(x.tinhDen ? [chu(`Tự tính đến hết ${MM.ngayHienThi(x.tinhDen)}`)] : [])], [chu('Tổng tiền để chi trong tháng'), so(x.duocChi)], [chu('Còn lại'), so(x.con, true)]);
    }
    if (laNam) {
      const m = NV.muoiHaiThang(ky);
      tongHop.push([chu('Tháng chi cao nhất'), so(m.cao.chi), chu(tenThang(m.cao.thang))]);
      if (m.soThang > 1) tongHop.push([chu('Tháng chi thấp nhất'), so(m.thap.chi), chu(tenThang(m.thap.thang))]);
      tt.push({ sheet: 'Tổng hợp', data: tongHop, columns: rong(40, 18, 18) });
      tt.push({ sheet: '12 tháng', stickyRowsCount: 1, columns: rong(14, 18, 18, 18), data: [dau(['Tháng', 'Tổng thu', 'Tổng chi', 'Chênh lệch']), ...m.thang.map((t) => [chu(tenThang(t.thang)), so(t.thu), so(t.chi), so(t.lech)]), [chu('Tổng năm', true), so(b.thu, true), so(b.chi, true), so(b.lech, true)]] });
      const theo = new Map();
      b.ds.forEach((g) => { const o = theo.get(g.danhMucId) || Array(12).fill(0); o[+g.ngay.slice(5, 7) - 1] += g.soTien; theo.set(g.danhMucId, o); });
      tt.push({ sheet: 'Theo danh mục', stickyRowsCount: 1, stickyColumnsCount: 1, orientation: 'landscape', columns: rong(28, 8, ...Array(12).fill(13), 16), data: [dau(['Danh mục', 'Loại', ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), 'Cả năm']),
        ...[['Thu', b.thuDm], ['Chi', b.chiDm]].flatMap(([loai, ds]) => ds.map((d) => [chu(d.ten), chu(loai), ...(theo.get(d.id) || Array(12).fill(0)).map((n) => so(n)), so(d.tong, true)]))] });
      const nam = NV.cacNam();
      if (nam.length > 1) tt.push({ sheet: 'Các năm', columns: rong(12, 18, 18, 18), data: [dau(['Năm', 'Tổng thu', 'Tổng chi', 'Chênh lệch']), ...nam.map((n) => { const x = NV.baoCao(n); return [chu(n), so(x.thu), so(x.chi), so(x.lech)]; })] });
    } else {
      tt.push({ sheet: 'Tổng hợp', data: tongHop, columns: rong(40, 18, 18) });
      tt.push({ sheet: 'Theo danh mục', stickyRowsCount: 1, columns: rong(30, 8, 14, 18, 14), data: [dau(['Danh mục', 'Loại', 'Số giao dịch', 'Số tiền', 'Tỷ lệ']),
        ...[['Thu', b.thuDm, b.thu], ['Chi', b.chiDm, b.chi]].flatMap(([loai, ds, tong]) => ds.map((d) => [chu(d.ten), chu(loai), so(d.so), so(d.tong), { value: tong ? d.tong / tong : 0, type: Number, format: '0.0%' }]))] });
    }
    tt.push({ sheet: 'Giao dịch', stickyRowsCount: 1, columns: rong(13, 8, 28, 16, 28, 34), data: [dau(['Ngày', 'Loại', 'Danh mục', 'Số tiền', 'Nội dung', 'Ghi chú']),
      ...[...b.ds].reverse().map((g) => [{ value: new Date(`${g.ngay}T00:00:00Z`), type: Date, format: 'dd/mm/yyyy' }, chu(g.loai === 'thu' ? 'Thu' : 'Chi'), chu(NV.danhMuc(g.danhMucId).ten), so(g.soTien), chu(g.noiDung), chu(g.ghiChu)])] });
    return tt;
  }
  async function giaoExcel(trang, ten) {
    const khoi = await writeXlsxFile(trang).toBlob();
    const xong = await UI.giaoTep(new File([khoi], ten, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    UI.tin(xong ? `Đã tạo ${ten}.` : 'Chưa xuất tệp.');
  }
  UI.lam.xuatExcel = () => {
    const ky = UI.kyBaoCao();
    return giaoExcel(trangTinh(NV.baoCao(ky), tenKy(ky).toLowerCase(), ky), `MyMoney_${ky.length > 4 ? 'Thang' : 'Nam'}_${ky}.xlsx`);
  };

  // ----- Excel theo khoảng ngày -----
  const KHOANG = {
    tuanNay: ['Tuần này', (n) => [MM.dauTuan(n), n]], tuanTruoc: ['Tuần trước', (n) => [MM.congNgay(MM.dauTuan(n), -7), MM.congNgay(MM.dauTuan(n), -1)]],
    thangNay: ['Tháng này', (n) => [`${n.slice(0, 7)}-01`, n]], quyNay: ['Quý này', (n) => [`${n.slice(0, 5)}${String(Math.floor((n.slice(5, 7) - 1) / 3) * 3 + 1).padStart(2, '0')}-01`, n]],
    namNay: ['Năm nay', (n) => [`${n.slice(0, 4)}-01-01`, n]],
  };
  UI.lam.moXuatKhoang = () => {
    const [tu, den] = UI.khoangBaoCao(), nay = MM.homNayISO();
    UI.moTo(`<form data-gui="xuatKhoang"><h2 id="toTen">Xuất Excel theo khoảng ngày</h2><label>Chọn nhanh<select id="chonKhoang"><option value="">Tự chọn ngày</option>${Object.entries(KHOANG).map(([v, [t]]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <label>Từ ngày<input type="date" name="tu" value="${tu}" max="${nay}"></label><label>Đến ngày<input type="date" name="den" value="${den}" max="${nay}"></label>
      <p class="phu">Tệp có số liệu thu chi của bạn, cân nhắc trước khi gửi cho người khác.</p>${UI.nutLuu('Xuất Excel')}</form>`);
  };
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'chonKhoang' || !e.target.value) return;
    const f = e.target.form;
    [f.elements.tu.value, f.elements.den.value] = KHOANG[e.target.value][1](MM.homNayISO());
  });
  UI.gui.xuatKhoang = async ({ tu, den }) => {
    const loi = !MM.laNgay(tu) || !MM.laNgay(den) ? 'Chọn đủ hai ngày.' : tu > den ? 'Từ ngày phải trước hoặc bằng đến ngày.' : '';
    const b = loi ? null : NV.baoCaoKhoang(tu, den);
    if (loi || !b.ds.length) throw Object.assign(new Error(loi || 'Không có dữ liệu trong khoảng này.'), { choNguoiDung: true });
    UI.dongTo();
    await giaoExcel(trangTinh(b, `từ ${MM.ngayHienThi(tu)} đến ${MM.ngayHienThi(den)}`), `MyMoney_${tu}_den_${den}.xlsx`);
  };

  // ----- Trang in A4 -----
  const bang = (dauBang, hang, chan) => `<table><thead><tr>${dauBang.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${hang.map((h) => `<tr>${h.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}${chan ? `<tr class="tong">${chan.map((x) => `<td>${x}</td>`).join('')}</tr>` : ''}</tbody></table>`;
  UI.dungBanIn = async (ky) => {
    const b = NV.baoCao(ky), o = UI.$('#banIn'), laNam = ky.length === 4, t = MM.tien, m = laNam && NV.muoiHaiThang(ky);
    const anh = (tao, rong, cao) => `<img src="${UI.anhBieuDo(tao, rong, cao, o)}" width="${rong}" height="${cao}" alt="">`;
    const chiCo = b.chiDm.filter((d) => d.tong || NV.DM_GOC.includes(d.id)).sort((x, y) => y.tong - x.tong);
    const cot = laNam ? BD.thuChi(m.thang.map((x) => `T${+x.thang.slice(5)}`), m.thang.map((x) => x.thu), m.thang.map((x) => x.chi)) : BD.cotChi(NV.chiTheoNgay(ky).map((_, i) => String(i + 1)), NV.chiTheoNgay(ky));
    const nam = NV.cacNam(), cs = laNam ? null : NV.chuyenSang(ky);
    o.innerHTML = `<h1>MY MONEY – Báo cáo ${tenKy(ky).toLowerCase()}</h1><p>Lập ngày ${MM.ngayHienThi(MM.homNayISO())}. Chỉ gồm giao dịch đã xác nhận.</p>
      ${bang(['Tổng thu', 'Tổng chi', 'Chênh lệch', 'Chi cố định', 'Chi phát sinh', 'Chi cho con'], [[b.thu, b.chi, b.lech, b.coDinh, b.phatSinh, b.choCon].map(t)])}${b.dieuChinh ? `<p>Điều chỉnh số dư (không tính vào thu, chi): ${t(b.dieuChinh)}.</p>` : ''}
      ${cs ? bang([cs.ten, 'Tổng tiền để chi trong tháng', 'Còn lại'], [[cs.soTien, cs.duocChi, cs.con].map(t)]) : ''}
      <h2>${laNam ? 'Thu chi 12 tháng' : 'Chi theo ngày'}</h2>${anh(cot, 660, 210)}
      ${laNam ? `${bang(['Tháng', 'Tổng thu', 'Tổng chi', 'Chênh lệch'], m.thang.map((x) => [tenThang(x.thang), t(x.thu), t(x.chi), t(x.lech)]), ['Tổng năm', t(b.thu), t(b.chi), t(b.lech)])}<p>Tháng chi cao nhất: ${tenThang(m.cao.thang)} (${t(m.cao.chi)}).${m.soThang > 1 ? ` Tháng chi thấp nhất: ${tenThang(m.thap.thang)} (${t(m.thap.chi)}).` : ''}</p>` : ''}
      <h2>Chi theo danh mục</h2><div class="in-hai">${b.chi ? anh(BD.vanh(b.chiDm, b.chi), 200, 200) : ''}${bang(['Danh mục', 'Số tiền', 'Tỷ lệ'], chiCo.map((d) => [`<i class="cham" style="background:var(${BD.mauDm(d.id)})"></i> ${MM.thoat(d.ten)}`, t(d.tong), UI.phanTram(d.tong, b.chi)]))}</div>
      ${b.thuDm.length ? `<h2>Thu theo danh mục</h2>${bang(['Danh mục', 'Số tiền'], b.thuDm.map((d) => [MM.thoat(d.ten), t(d.tong)]))}` : ''}
      ${laNam && nam.length > 1 ? `<h2>So sánh các năm</h2>${bang(['Năm', 'Tổng thu', 'Tổng chi', 'Chênh lệch'], nam.map((n) => { const x = NV.baoCao(n); return [n, t(x.thu), t(x.chi), t(x.lech)]; }))}` : ''}
      ${laNam ? '' : `<h2>Giao dịch</h2><div class="in-gd">${bang(['Ngày', 'Danh mục', 'Nội dung', 'Thu', 'Chi'], [...b.ds].reverse().map((g) => [MM.ngayHienThi(g.ngay), MM.thoat(NV.danhMuc(g.danhMucId).ten), MM.thoat([g.noiDung, g.ghiChu].filter(Boolean).join('. ')), g.loai === 'thu' ? t(g.soTien) : '', g.loai === 'chi' ? t(g.soTien) : '']))}</div>`}`;
    await Promise.all([...o.querySelectorAll('img')].map((x) => x.decode()));
  };
  UI.lam.inBaoCao = async () => {
    await UI.dungBanIn(UI.kyBaoCao());
    window.print();
    if (UI.laIPhone()) UI.tin('Muốn lưu PDF: trong khung in, bấm nút Chia sẻ rồi chọn Lưu vào Tệp.');
  };
})();
