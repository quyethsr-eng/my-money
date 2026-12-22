/* MY MONEY – số liệu báo cáo tháng, năm. Chỉ cộng giao dịch đã ghi, không ước tính. Không đụng giao diện. */
(function () {
  'use strict';
  const MM = window.MM, { NV } = MM;
  NV.DM_GOC = ['caPhe', 'anSang', 'xang', 'anSangCon', 'doChoiCon', 'sucKhoe', 'hieuHi', 'muaSam'];

  // Chi phát sinh: mọi khoản chi ngoài cà phê, ăn sáng, xăng (hiếu hỉ, điện, nước, internet, mua sắm...).
  NV.laPhatSinh = (g) => g.loai === 'chi' && NV.danhMuc(g.danhMucId).nhom !== 'coDinh';
  NV.phatSinhTheoDm = (ds) => tinh(ds.filter(NV.laPhatSinh)).chiDm.filter((d) => d.so).sort((x, y) => y.tong - x.tong);

  // ky là "2026-12" (tháng) hoặc "2026" (năm).
  NV.baoCao = (ky) => ({ ky, ...tinh(MM.D.giaoDich.filter((g) => g.ngay.startsWith(`${ky}-`))), dieuChinh: NV.dieuChinhKy(ky) });
  NV.baoCaoKhoang = (tu, den) => {
    const trong = (x) => x.ngay >= tu && x.ngay <= den;
    return { ...tinh(MM.D.giaoDich.filter(trong)), dieuChinh: NV.tongDieuChinh(trong) };
  };
  function tinh(ds) {
    const t = NV.tong(ds), theoDm = new Map();
    ds.forEach((g) => { const o = theoDm.get(g.danhMucId) || { tong: 0, so: 0 }; o.tong += g.soTien; o.so++; theoDm.set(g.danhMucId, o); });
    // Tám danh mục gốc luôn có mặt, danh mục tự thêm chỉ hiện khi có tiền.
    const danhMuc = (loai) => MM.D.danhMuc.filter((d) => d.loai === loai && (theoDm.has(d.id) || (loai === 'chi' && NV.DM_GOC.includes(d.id))))
      .map((d) => ({ id: d.id, ten: d.ten, nhom: d.nhom, ...(theoDm.get(d.id) || { tong: 0, so: 0 }) }));
    const chiDm = danhMuc('chi'), nhom = (n) => chiDm.reduce((s, d) => s + (d.nhom === n ? d.tong : 0), 0);
    return { ds, thu: t.thu, chi: t.chi, lech: t.thu - t.chi, coDinh: nhom('coDinh'), phatSinh: t.chi - nhom('coDinh'), choCon: nhom('choCon'), chiDm, thuDm: danhMuc('thu') };
  }

  NV.muoiHaiThang = (nam) => {
    const thang = Array.from({ length: 12 }, (_, i) => ({ thang: `${nam}-${String(i + 1).padStart(2, '0')}`, thu: 0, chi: 0, lech: 0, so: 0 }));
    MM.D.giaoDich.forEach((g) => { if (g.ngay.startsWith(`${nam}-`)) { const t = thang[+g.ngay.slice(5, 7) - 1]; t[g.loai] += g.soTien; t.so++; } });
    thang.forEach((t) => { t.lech = t.thu - t.chi; });
    // Tháng chi cao nhất, thấp nhất: chỉ xét tháng có giao dịch, không tính tháng trống.
    const co = thang.filter((t) => t.so), tim = (hon) => co.reduce((a, b) => (hon(b.chi, a.chi) ? b : a), co[0]);
    return { thang, cao: tim((x, y) => x > y), thap: tim((x, y) => x < y), soThang: co.length };
  };

  NV.cacNam = () => {
    const ds = [];
    for (let n = +MM.D.thietLap.ngayBatDau.slice(0, 4); n <= +MM.homNayISO().slice(0, 4); n++) ds.push(String(n));
    return ds;
  };
  NV.chiTheoNgay = (thang) => {
    const n = +MM.congNgay(`${MM.congThang(thang, 1)}-01`, -1).slice(8), ngay = Array(n).fill(0);
    NV.trongThang(thang).forEach((g) => { if (g.loai === 'chi') ngay[+g.ngay.slice(8) - 1] += g.soTien; });
    return ngay;
  };
})();
