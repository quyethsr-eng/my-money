/* MY MONEY – ngân sách chi ngày thường. Đặt theo ngày; tuần và tháng là tổng của các ngày.
   Chỉ tính cà phê, ăn sáng (và xăng nếu bật). Khoản phát sinh không tính vào ngân sách. */
(function () {
  'use strict';
  const MM = window.MM, { NV } = MM;
  const MAC_DINH = [{ tuNgay: '', soTien: 50000, tinhXang: false }];
  const cacMuc = () => MM.D.thietLap.nganSach || MAC_DINH;
  NV.mucNganSach = (ngay) => cacMuc().filter((m) => m.tuNgay <= ngay).pop() || cacMuc()[0];
  // Đổi ngân sách có hiệu lực từ hôm nay, các ngày trước giữ mức cũ.
  NV.datNganSach = ({ soTien, tinhXang }) => {
    const nay = MM.homNayISO();
    return MM.kho.datThietLap({ nganSach: [...cacMuc().filter((m) => m.tuNgay < nay), { tuNgay: nay, soTien, tinhXang }] });
  };
  const thuocNganSach = NV.thuocNganSach = (g) => g.loai === 'chi' && (g.danhMucId === 'caPhe' || g.danhMucId === 'anSang' || (g.danhMucId === 'xang' && NV.mucNganSach(g.ngay).tinhXang));

  // Khoảng [tu, den]; các ngày trước ngày bắt đầu dùng app không được cộng ngân sách.
  NV.nganSach = (tu, den) => {
    const dau = tu < MM.D.thietLap.ngayBatDau ? MM.D.thietLap.ngayBatDau : tu;
    let muc = 0;
    for (let n = dau; n <= den; n = MM.congNgay(n, 1)) muc += NV.mucNganSach(n).soTien;
    const daChi = NV.tong(MM.D.giaoDich.filter((g) => g.ngay >= dau && g.ngay <= den && thuocNganSach(g))).chi;
    return { muc, daChi, con: muc - daChi };
  };
  NV.nganSachThang = (thang) => NV.nganSach(`${thang}-01`, MM.congNgay(`${MM.congThang(thang, 1)}-01`, -1));
  NV.nganSachTuan = (ngay) => NV.nganSach(MM.dauTuan(ngay), MM.congNgay(MM.dauTuan(ngay), 6));

  // Tổng kết một tuần, t2 là ngày thứ Hai. Chỉ để xem: dư hay vượt không cộng sang tuần sau.
  NV.tongKetTuan = (t2) => {
    const cn = MM.congNgay(t2, 6), ds = MM.D.giaoDich.filter((g) => g.ngay >= t2 && g.ngay <= cn), t = NV.tong(ds);
    const ngay = Array.from({ length: 7 }, (_, i) => ({ ngay: MM.congNgay(t2, i), thuong: 0, khac: 0, thu: 0 }));
    ds.forEach((g) => { ngay[MM.soNgay(t2, g.ngay)][g.loai === 'thu' ? 'thu' : thuocNganSach(g) ? 'thuong' : 'khac'] += g.soTien; });
    return { t2, cn, ds, ngay, thu: t.thu, chi: t.chi, lech: t.thu - t.chi, ngoai: t.chi - ngay.reduce((n, x) => n + x.thuong, 0), ...NV.nganSach(t2, cn) };
  };

  // Câu cảnh báo sau khi ghi một khoản, '' nếu chưa vượt hoặc khoản đó không thuộc ngân sách.
  NV.canhBaoNganSach = (g) => {
    if (g && NV.laPhatSinh(g)) {
      const x = NV.chiMucThang(g.danhMucId, g.ngay.slice(0, 7));
      return x.muc && x.con < 0 ? ` Vượt mức ${NV.danhMuc(g.danhMucId).ten} tháng ${g.ngay.slice(5, 7)}: ${MM.tien(-x.con)}.` : '';
    }
    if (!g || !thuocNganSach(g) || !NV.mucNganSach(g.ngay).soTien) return '';
    for (const [ten, x] of [['tháng', NV.nganSachThang(g.ngay.slice(0, 7))], ['tuần', NV.nganSachTuan(g.ngay)], ['ngày', NV.nganSach(g.ngay, g.ngay)]]) {
      if (x.con < 0) return ` Vượt ngân sách ${ten} ${MM.tien(-x.con)}.`;
    }
    return '';
  };
})();
