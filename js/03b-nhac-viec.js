/* MY MONEY – tính việc cần nhắc và khoản còn nợ. Chỉ đọc dữ liệu, không vẽ, không gửi thông báo.
   Sau này có máy chủ Push thì dùng lại NV.viecNhac() để biết cần gửi gì. */
(function () {
  'use strict';
  const MM = window.MM, { NV } = MM;
  const HOAN = 3600 * 1000; // "Nhắc sau 1 giờ"

  NV.gioNhac = () => MM.D.thietLap.gioNhac || '20:00';
  NV.chuKyRaSoat = () => MM.D.thietLap.chuKyRaSoat || 2;
  const lichSu = () => MM.D.thietLap.lichSuNhac || {};

  // Mốc rà soát gần nhất đã đến giờ mà chưa bấm Hoàn thành. Bỏ lỡ nhiều mốc vẫn chỉ ra một lời nhắc.
  NV.mocRaSoat = () => {
    const goc = MM.D.thietLap.mocRaSoat || MM.D.thietLap.ngayBatDau, n = NV.chuKyRaSoat(), nay = MM.homNayISO();
    let moc = MM.congNgay(goc, Math.floor(MM.soNgay(goc, nay) / n) * n);
    if (moc === nay && MM.gioNay() < NV.gioNhac()) moc = MM.congNgay(moc, -n);
    return { denHan: moc > goc ? moc : null, sau: MM.congNgay(moc > goc ? moc : goc, n) };
  };

  // Mọi lời nhắc đang đến hạn. id giữ nguyên trong suốt kỳ nên việc đã xử lý không bị nhắc lại.
  NV.viecNhac = () => {
    if (!MM.D.thietLap.ngayBatDau) return [];
    const nay = MM.homNayISO(), ds = [];
    MM.D.khoan.filter((k) => k.chuKy !== 'ngay').forEach((k) => {
      const ky = NV.ky(k, nay);
      if (NV.dangDung(k, ky) && !NV.traLoi(k.id, ky) && NV.denHan(k, ky)) ds.push({ id: `khoan|${k.id}|${ky}`, loai: 'khoan', khoan: k, chu: NV.loi(k)[2] });
    });
    if (MM.gioNay() >= NV.gioNhac() && !NV.xongNgay(nay)) ds.push({ id: `chiTieu|${nay}`, loai: 'chiTieu', chu: 'Đã đến lúc cập nhật chi tiêu hôm nay!' });
    const moc = NV.mocRaSoat().denHan;
    if (moc) ds.push({ id: `raSoat|${moc}`, loai: 'raSoat', moc, chu: 'Đã đến lúc rà soát thu chi của bạn!' });
    return ds.map((v) => ({ ...v, hoanDen: lichSu()[v.id] > Date.now() ? lichSu()[v.id] : 0 }));
  };
  NV.canNhac = () => NV.viecNhac().filter((v) => !v.hoanDen);

  const suaNhac = (sua) => MM.kho.ghi(['thietLap'], (k) => {
    k('thietLap').get('lichSuNhac').onsuccess = (e) => {
      const cu = (e.target.result && e.target.result.giaTri) || {};
      // Chỉ giữ các lần hoãn còn hiệu lực trong 60 ngày, để dữ liệu không phình ra.
      const moi = Object.fromEntries(Object.entries(cu).filter(([, luc]) => luc > Date.now() - 60 * 86400000));
      sua(moi, k('thietLap'));
      k('thietLap').put({ khoa: 'lichSuNhac', giaTri: moi });
    };
  });
  NV.hoanNhac = (id) => suaNhac((ls) => { ls[id] = Date.now() + HOAN; });
  NV.xongRaSoat = (moc) => suaNhac((ls, kho) => { ls[`raSoat|${moc}`] = Date.now(); kho.put({ khoa: 'mocRaSoat', giaTri: moc }); });

  // Các khoản còn chưa trả lời, tính đến hết hôm qua (theo ngày), hết tuần trước (theo tuần), hết tháng trước (theo tháng).
  NV.conNo = () => {
    const nay = MM.homNayISO(), dauTuan = MM.dauTuan(nay), batDau = MM.D.thietLap.ngayBatDau;
    const coGiaoDich = new Set(), coChiKhac = new Set();
    MM.D.giaoDich.forEach((g) => { coGiaoDich.add(g.ngay); if (g.loai === 'chi' && !g.khoanId) coChiKhac.add(g.ngay); });
    const theoNgay = MM.D.khoan.filter((k) => k.chuKy === 'ngay'), theoTuan = MM.D.khoan.filter((k) => k.chuKy === 'tuan');
    const ngay = [], chi = [], thu = [], chuaNhan = [];
    for (let n = MM.congNgay(nay, -1); n >= batDau; n = MM.congNgay(n, -1)) {
      const dung = theoNgay.filter((k) => NV.dangDung(k, n)), thieu = dung.filter((k) => !NV.traLoi(k.id, n)).map((k) => k.ten);
      const traLoiChiKhac = coChiKhac.has(n) || NV.traLoi(NV.CHI_KHAC.id, n);
      if (!traLoiChiKhac) thieu.push(NV.CHI_KHAC.ten);
      if (thieu.length) ngay.push({ ngay: n, thieu, trong: !coGiaoDich.has(n) && thieu.length === dung.length + 1 });
    }
    for (let t = MM.congNgay(dauTuan, -7); t >= MM.dauTuan(batDau); t = MM.congNgay(t, -7)) {
      theoTuan.filter((k) => NV.dangDung(k, t)).forEach((k) => {
        const tl = NV.traLoi(k.id, t), o = { khoan: k, ky: t, lyDo: tl && tl.lyDo };
        if (!tl) (k.loai === 'thu' ? thu : chi).push(o);
        else if (k.loai === 'thu' && tl.trangThai === 'khong' && t >= MM.congNgay(dauTuan, -56)) chuaNhan.push(o);
      });
    }
    const theoThang = MM.D.khoan.filter((k) => k.chuKy === 'thang');
    for (let t = MM.congThang(nay.slice(0, 7), -1); t >= batDau.slice(0, 7); t = MM.congThang(t, -1)) {
      theoThang.filter((k) => NV.dangDung(k, `${t}-01`) && !NV.traLoi(k.id, `${t}-01`)).forEach((k) => chi.push({ khoan: k, ky: `${t}-01` }));
    }
    chi.sort((a, b) => (a.ky < b.ky ? 1 : a.ky > b.ky ? -1 : 0)); // kỳ mới nhất lên đầu, xen kẽ tuần và tháng
    return { ngay, chi, thu, chuaNhan, tong: ngay.length + chi.length + thu.length };
  };

  // Lần nhận tiếp theo của từng khoản thu cố định đang bật.
  NV.sapNhan = () => MM.D.khoan.filter((k) => k.loai === 'thu').map((k) => {
    let ky = NV.ky(k, MM.homNayISO());
    if (NV.traLoi(k.id, ky)) ky = NV.kySau(k, ky);
    if (!NV.dangDung(k, ky)) return null;
    const m = NV.muc(k, ky);
    return { khoan: k, ngay: NV.ngayHan(k, ky), soTien: m.soTien };
  }).filter(Boolean).sort((a, b) => (a.ngay < b.ngay ? -1 : 1));
})();
