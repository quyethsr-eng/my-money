/* MY MONEY – đối chiếu số dư, dự báo cuối tháng, so sánh với tháng trước, nút chi nhanh. Không đụng giao diện.
   Dự báo chỉ để xem: không ghi gì, không cộng vào số dư. */
(function () {
  'use strict';
  const MM = window.MM, { NV } = MM;
  const bao = (chu) => Object.assign(new Error(chu), { choNguoiDung: true });
  const cuoiThang = (thang) => MM.congNgay(`${MM.congThang(thang, 1)}-01`, -1);
  const nghin = (n) => Math.round(n / 1000) * 1000;

  // Sửa một danh sách nằm trong kho thietLap: đọc và ghi trong cùng một giao tác để hai tab không ghi đè nhau.
  const suaDs = (khoa, sua) => MM.kho.ghi(['thietLap'], (k, huy) => {
    k('thietLap').get(khoa).onsuccess = (e) => {
      const moi = sua((e.target.result && e.target.result.giaTri) || [], huy);
      if (moi) k('thietLap').put({ khoa, giaTri: moi });
    };
  });

  // ----- Đối chiếu số dư -----
  // Khoản điều chỉnh = tiền thật − số dư trong app. Chỉ đổi số dư, không tính vào tổng thu, tổng chi.
  NV.dieuChinh = () => MM.D.thietLap.dieuChinh || [];
  NV.tongDieuChinh = (loc) => NV.dieuChinh().filter(loc).reduce((t, x) => t + x.soTien, 0);
  NV.dieuChinhKy = (ky) => NV.tongDieuChinh((x) => x.ngay.startsWith(`${ky}-`));
  NV.ghiDieuChinh = async (id, { thucTe, soTien }) => {
    const nay = MM.homNayISO();
    if (thucTe - NV.soDu(nay) !== soTien) throw bao('Số dư vừa thay đổi. Hãy đối chiếu lại.');
    await suaDs('dieuChinh', (ds, huy) => {
      if (ds.some((x) => x.id === id)) { huy(bao('Khoản điều chỉnh này đã được ghi.')); return null; }
      return [...ds, { id, ngay: nay, soTien, thucTe, luc: Date.now() }];
    });
  };
  // Trả về hàm hoàn tác, giống khi xóa giao dịch.
  NV.xoaDieuChinh = async (id) => {
    const cu = NV.dieuChinh().find((x) => x.id === id);
    await suaDs('dieuChinh', (ds) => ds.filter((x) => x.id !== id));
    return () => suaDs('dieuChinh', (ds) => (ds.some((x) => x.id === id) ? null : [...ds, cu].sort((a, b) => a.luc - b.luc)));
  };

  // ----- Tiền dư tháng trước chuyển sang -----
  // Luôn tính lại từ giao dịch, không ghi thành khoản thu, nên không bao giờ cộng hai lần; sửa tháng cũ thì số chuyển sang tự đổi theo.
  // Tháng đầu dùng app không có tháng trước: lấy số dư ban đầu.
  const trongKy = (thang) => { const t = NV.tong(NV.trongThang(thang)); return { thu: t.thu, chi: t.chi, dieuChinh: NV.dieuChinhKy(thang) }; };
  const dauKy = (thang) => (thang <= MM.D.thietLap.ngayBatDau.slice(0, 7) ? MM.D.thietLap.soDuBanDau || 0 : NV.soDuDauThang(thang));
  NV.chuyenSang = (thang) => {
    const dauTien = thang <= MM.D.thietLap.ngayBatDau.slice(0, 7), truoc = MM.congThang(thang, -1), soTien = dauKy(thang), x = trongKy(thang);
    const duocChi = soTien + x.thu + x.dieuChinh;
    return { thang, soTien, ...x, duocChi, con: duocChi - x.chi,
      ten: dauTien ? 'Số dư ban đầu' : `${soTien < 0 ? 'Thiếu' : 'Dư'} ${MM.thangHienThi(truoc).toLowerCase()} chuyển sang`,
      tinhDen: dauTien ? null : cuoiThang(truoc), thangTruoc: dauTien ? null : { thang: truoc, dau: dauKy(truoc), ...trongKy(truoc) } };
  };

  // ----- Dự báo cuối tháng này -----
  // Khoản tuần, tháng chưa trả lời mà hạn rơi vào từ kỳ này đến hết tháng.
  function dinhKyConLai(nay, cuoi) {
    const t = { thu: 0, chi: 0, chuaCoMuc: [] };
    MM.D.khoan.filter((k) => k.chuKy !== 'ngay').forEach((k) => {
      for (let ky = NV.ky(k, nay); NV.ngayHan(k, ky) <= cuoi; ky = NV.kySau(k, ky)) {
        if (!NV.dangDung(k, ky) || NV.traLoi(k.id, ky)) continue;
        const { soTien } = NV.muc(k, ky);
        if (soTien) t[k.loai] += soTien; else if (!t.chuaCoMuc.includes(k.ten)) t.chuaCoMuc.push(k.ten);
      }
    });
    return t;
  }
  NV.SO_NGAY_DU_BAO = 3; // ít ngày hơn thì mức bình quân không đáng tin, không hiện số
  NV.duBao = () => {
    const nay = MM.homNayISO(), thang = nay.slice(0, 7), cuoi = cuoiThang(thang), batDau = MM.D.thietLap.ngayBatDau;
    const tu = batDau > `${thang}-01` ? batDau : `${thang}-01`, soNgay = MM.soNgay(tu, nay) + 1, conLai = MM.soNgay(nay, cuoi);
    // Khoản tuần, tháng đã tính riêng theo kỳ nên không đưa vào mức bình quân ngày.
    const dai = new Set(MM.D.khoan.filter((k) => k.chuKy !== 'ngay').map((k) => k.id));
    const ds = NV.trongThang(thang).filter((g) => g.loai === 'chi'), chi = NV.tong(ds.filter((g) => !dai.has(g.khoanId))).chi;
    if (!ds.length || soNgay < NV.SO_NGAY_DU_BAO) return { du: false, soNgay };
    const dk = dinhKyConLai(nay, cuoi), soDu = NV.soDu(nay), chiNgay = nghin((chi / soNgay) * conLai);
    const truocChiNgay = soDu + dk.thu - dk.chi;
    return { du: true, soNgay, conLai, cuoi, soDu, thu: dk.thu, chi: dk.chi, chuaCoMuc: dk.chuaCoMuc, chiNgay,
      soDuCuoi: truocChiNgay - chiNgay, moiNgay: conLai ? Math.floor(truocChiNgay / conLai / 1000) * 1000 : null };
  };

  // ----- So sánh với tháng trước -----
  // Tháng này chưa hết thì chỉ lấy số ngày tương ứng của tháng trước, để không lấy 22 ngày so với cả tháng.
  NV.soSanhThang = (thang) => {
    const nay = MM.homNayISO(), truoc = MM.congThang(thang, -1), dangDo = nay.slice(0, 7) === thang && nay < cuoiThang(thang);
    const cung = `${truoc}-${nay.slice(8)}`, den = dangDo && cung < cuoiThang(truoc) ? cung : cuoiThang(truoc);
    const cong = (ds) => ds.reduce((m, g) => m.set(g.danhMucId, (m.get(g.danhMucId) || 0) + g.soTien), new Map());
    const cu = NV.trongThang(truoc).filter((g) => g.ngay <= den), a = cong(NV.trongThang(thang)), b = cong(cu);
    const ds = MM.D.danhMuc.filter((d) => a.has(d.id) || b.has(d.id)).map((d) => ({ id: d.id, ten: d.ten, loai: d.loai, nay: a.get(d.id) || 0, truoc: b.get(d.id) || 0 }));
    ds.forEach((d) => { d.lech = d.nay - d.truoc; });
    ds.sort((x, y) => Math.abs(y.lech) - Math.abs(x.lech));
    return { truoc, den, cung: den < cuoiThang(truoc), co: cu.length > 0, ds, tongNay: NV.tong(NV.trongThang(thang)), tongTruoc: NV.tong(cu) };
  };

  // ----- Nút chi nhanh -----
  NV.TOI_DA_NUT = 8;
  NV.nutNhanh = () => MM.D.thietLap.nutNhanh || [];
  NV.luuNutNhanh = async (nut) => {
    const loi = NV.kiemTien(nut.soTien), dm = NV.danhMuc(nut.danhMucId);
    if (loi) throw bao(loi);
    if (!dm || dm.loai !== 'chi') throw bao('Chưa chọn danh mục.');
    await suaDs('nutNhanh', (ds, huy) => {
      if (ds.some((x) => x.id === nut.id)) return ds.map((x) => (x.id === nut.id ? nut : x));
      if (ds.length >= NV.TOI_DA_NUT) { huy(bao(`Tối đa ${NV.TOI_DA_NUT} nút chi nhanh. Hãy xóa bớt một nút.`)); return null; }
      return [...ds, nut];
    });
  };
  NV.xoaNutNhanh = async (id) => {
    const vt = NV.nutNhanh().findIndex((x) => x.id === id), cu = NV.nutNhanh()[vt];
    await suaDs('nutNhanh', (ds) => ds.filter((x) => x.id !== id));
    return () => suaDs('nutNhanh', (ds) => (ds.some((x) => x.id === id) || ds.length >= NV.TOI_DA_NUT ? null : [...ds.slice(0, vt), cu, ...ds.slice(vt)]));
  };
})();
