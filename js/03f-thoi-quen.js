/* MY MONEY – thói quen chi tiêu, mức tháng cho từng danh mục phát sinh. Chỉ tính toán, không đụng giao diện. */
(function () {
  'use strict';
  const MM = window.MM, { NV } = MM;

  // ----- Thói quen: 28 ngày gần nhất, đến hết hôm qua vì hôm nay có thể chưa ghi đủ -----
  // Chỉ chia cho ngày có ghi. Ngày bỏ quên mà tính là 0 đ thì mức bình quân sẽ thấp giả.
  NV.SO_NGAY_THOI_QUEN = 3;
  NV.thoiQuen = () => {
    const den = MM.congNgay(MM.homNayISO(), -1), dau = MM.D.thietLap.ngayBatDau, tu = MM.congNgay(den, -27) < dau ? dau : MM.congNgay(den, -27);
    const trong = (n) => n >= tu && n <= den, coGhi = new Set();
    const theoNgay = new Set([NV.CHI_KHAC.id, ...MM.D.khoan.filter((k) => k.chuKy === 'ngay').map((k) => k.id)]);
    MM.D.traLoi.forEach((t) => { if (theoNgay.has(t.khoanId) && trong(t.ky)) coGhi.add(t.ky); });
    const thu = Array.from({ length: 8 }, () => ({ chi: 0, so: 0 }));
    let chi = 0, phatSinh = 0;
    MM.D.giaoDich.forEach((g) => {
      if (!trong(g.ngay)) return;
      coGhi.add(g.ngay);
      if (g.loai !== 'chi') return;
      chi += g.soTien; thu[MM.thu(g.ngay)].chi += g.soTien;
      if (NV.laPhatSinh(g)) phatSinh += g.soTien;
    });
    const so = coGhi.size;
    if (so < NV.SO_NGAY_THOI_QUEN) return { du: false, so };
    coGhi.forEach((n) => { thu[MM.thu(n)].so++; });
    const ngayTuan = thu.slice(1).map((x, i) => ({ thu: i + 1, so: x.so, tb: x.so ? Math.round(x.chi / x.so) : null }));
    const cao = ngayTuan.reduce((a, b) => (b.tb > (a ? a.tb : 0) ? b : a), null);
    return { du: true, tu, den, so, tb: Math.round(chi / so), tbCoDinh: Math.round((chi - phatSinh) / so), tbPhatSinh: Math.round(phatSinh / so), ngayTuan, cao };
  };
  NV.thoiQuenThang = (thang) => ({
    khongCaPhe: [...MM.D.traLoi.values()].filter((t) => t.khoanId === 'caPhe' && t.trangThai === 'khong' && t.ky.startsWith(`${thang}-`)).length,
    quen: NV.conNo().ngay.filter((x) => x.trong && x.ngay.startsWith(`${thang}-`)).length,
  });

  // ----- Mức tháng theo danh mục: { idDanhMuc: [{ tuThang, soTien }] }. 0 là tắt. Tháng cũ giữ mức cũ -----
  NV.mucThang = (dmId, thang) => (((MM.D.thietLap.mucDanhMuc || {})[dmId] || []).filter((m) => m.tuThang <= thang).pop() || { soTien: 0 }).soTien;
  NV.datMucThang = (cap) => {
    const nay = MM.homNayISO().slice(0, 7);
    return MM.kho.ghi(['thietLap'], (k) => {
      k('thietLap').get('mucDanhMuc').onsuccess = (e) => {
        const moi = { ...((e.target.result && e.target.result.giaTri) || {}) };
        Object.entries(cap).forEach(([id, soTien]) => {
          const cu = moi[id] || [], cuoi = cu[cu.length - 1];
          if ((cuoi ? cuoi.soTien : 0) !== soTien) moi[id] = [...cu.filter((m) => m.tuThang < nay), { tuThang: nay, soTien }];
        });
        k('thietLap').put({ khoa: 'mucDanhMuc', giaTri: moi });
      };
    });
  };
  NV.chiMucThang = (dmId, thang) => {
    const muc = NV.mucThang(dmId, thang), daChi = NV.tong(NV.trongThang(thang).filter((g) => g.loai === 'chi' && g.danhMucId === dmId)).chi;
    return { muc, daChi, con: muc - daChi };
  };
  NV.dmPhatSinh = () => MM.D.danhMuc.filter((d) => d.loai === 'chi' && d.nhom !== 'coDinh');
})();
