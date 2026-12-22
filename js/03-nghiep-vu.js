/* MY MONEY – quy tắc nghiệp vụ: kỳ, trạng thái, số dư, ghi nhận. Không đụng giao diện. */
(function () {
  'use strict';
  const MM = window.MM;
  const NV = (MM.NV = {});

  // Kỳ ghi bằng ngày đầu kỳ: chính ngày đó, thứ Hai của tuần, hoặc ngày 01 của tháng.
  NV.ky = (khoan, ngay) => (khoan.chuKy === 'tuan' ? MM.dauTuan(ngay) : khoan.chuKy === 'thang' ? `${ngay.slice(0, 7)}-01` : ngay);
  NV.kySau = (khoan, ky) => (khoan.chuKy === 'thang' ? `${MM.congThang(ky.slice(0, 7), 1)}-01` : MM.congNgay(ky, khoan.chuKy === 'tuan' ? 7 : 1));
  NV.cuoiKy = (khoan, ky) => MM.congNgay(NV.kySau(khoan, ky), -1);
  // Ngày đến hạn trong kỳ. muc.thu là thứ (1–7) với khoản tuần, là ngày (1–31) với khoản tháng; tháng thiếu ngày thì lấy ngày cuối tháng.
  NV.ngayHan = (khoan, ky) => {
    const n = khoan.chuKy === 'ngay' ? ky : MM.congNgay(ky, NV.muc(khoan, ky).thu - 1), cuoi = NV.cuoiKy(khoan, ky);
    return n > cuoi ? cuoi : n;
  };
  NV.muc = (khoan, ky) => khoan.muc.filter((m) => m.tuKy <= ky).pop() || khoan.muc[0];
  NV.traLoi = (khoanId, ky) => MM.D.traLoi.get(`${khoanId}|${ky}`) || null;
  NV.danhMuc = (id) => MM.D.danhMuc.find((x) => x.id === id);
  NV.giaoDich = (id) => MM.D.giaoDich.find((x) => x.id === id);

  // Khoản có hiện ở kỳ này không: đã trả lời thì luôn hiện, chưa thì phải đang bật ở kỳ đó.
  NV.dangDung = (khoan, ky) => !!NV.traLoi(khoan.id, ky)
    || ((!khoan.batDauKy || ky >= khoan.batDauKy) && (!khoan.tatTuKy || ky < khoan.tatTuKy));
  NV.khoanTrongNgay = (ngay) => MM.D.khoan.filter((k) => NV.dangDung(k, NV.ky(k, ngay)));

  // Khoản theo tuần, tháng đã đến ngày nhắc, ngày nhận chưa.
  NV.denHan = (khoan, ky) => khoan.chuKy === 'ngay' || NV.ngayHan(khoan, ky) <= MM.homNayISO();

  NV.tong = (ds) => ds.reduce((t, g) => { t[g.loai] += g.soTien; return t; }, { thu: 0, chi: 0 });
  // Số dư tính đến hết ngày đã cho. Luôn tính lại từ giao dịch, không lưu sẵn, để không thể lệch.
  NV.soDu = (denNgay) => {
    const t = NV.tong(MM.D.giaoDich.filter((g) => g.ngay <= denNgay));
    return (MM.D.thietLap.soDuBanDau || 0) + t.thu - t.chi + NV.tongDieuChinh((x) => x.ngay <= denNgay);
  };
  NV.soDuDauThang = (thang) => NV.soDu(MM.congNgay(`${thang}-01`, -1));
  NV.trongThang = (thang) => MM.D.giaoDich.filter((g) => g.ngay.slice(0, 7) === thang);

  // Câu hỏi "Chi khác" của từng ngày: có khoản chi phát sinh thì coi như đã trả lời "Có".
  NV.CHI_KHAC = { id: '_chiKhac', ten: 'Chi khác', chuKy: 'ngay' };
  NV.chiKhac = (ngay) => MM.D.giaoDich.filter((g) => g.ngay === ngay && g.loai === 'chi' && !g.khoanId);
  NV.xongNgay = (ngay) => (NV.chiKhac(ngay).length > 0 || !!NV.traLoi('_chiKhac', ngay))
    && NV.khoanTrongNgay(ngay).every((k) => k.chuKy !== 'ngay' || NV.traLoi(k.id, ngay));
  // Lời hỏi và lời đáp theo từng khoản, đúng câu chữ trong yêu cầu gốc.
  const LOI = {
    caPhe: ['Đã uống', 'Không uống'], anSang: ['Có', 'Không'], xang: ['Đã đổ', 'Chưa đổ', 'Bạn đã đổ xăng tuần này chưa?'],
    _chiKhac: ['Có', 'Không có'],
  };
  NV.loi = (k) => LOI[k.id] || (k.loai === 'chi' ? ['Đã trả', 'Không có', `Bạn đã trả ${k.ten} tháng này chưa?`] : ['Đã nhận', 'Chưa nhận', 'Bạn đã nhận khoản thu tuần này chưa?']);

  NV.kiemNgay = (ngay) => {
    if (!MM.laNgay(ngay)) return 'Chưa chọn ngày.';
    if (ngay > MM.homNayISO()) return 'Không ghi trước cho ngày chưa tới.';
    if (ngay < MM.D.thietLap.ngayBatDau) return `Ngày phải từ ngày bắt đầu ${MM.ngayHienThi(MM.D.thietLap.ngayBatDau)} trở đi.`;
    return '';
  };
  NV.kiemTien = (n) => (!n ? 'Nhập số tiền lớn hơn 0.' : n > MM.TIEN_TOI_DA ? 'Số tiền quá lớn.' : '');

  const bao = (chu) => Object.assign(new Error(chu), { choNguoiDung: true });
  const chan = (chu) => { if (chu) throw bao(chu); };

  // Ghi nhận khoản định kỳ. add() vào khóa khoanId|ky sẽ hỏng nếu kỳ đó đã trả lời, và cả giao tác bị hủy.
  NV.ghiKhoan = async (khoan, ky, { soTien, ngay, ghiChu = '' }) => {
    chan(NV.kiemTien(soTien)); chan(NV.kiemNgay(ngay));
    const luc = Date.now(), id = MM.taoId();
    await MM.kho.ghi(['giaoDich', 'traLoi'], (k, huy) => {
      const yc = k('traLoi').add({ id: `${khoan.id}|${ky}`, khoanId: khoan.id, ky, trangThai: 'da_ghi', giaoDichId: id });
      yc.onerror = (e) => { e.preventDefault(); huy(bao(`${khoan.ten} đã được trả lời cho kỳ này.`)); };
      k('giaoDich').add({ id, loai: khoan.loai, soTien, ngay, danhMucId: khoan.danhMucId, noiDung: khoan.loai === 'thu' || khoan.chuKy === 'thang' ? khoan.ten : '', ghiChu, khoanId: khoan.id, ky, ngayTao: luc, ngayCapNhat: luc });
    });
    return id;
  };
  NV.khongPhatSinh = (khoan, ky, lyDo = '') => MM.kho.ghi(['traLoi'], (k, huy) => {
    const yc = k('traLoi').add({ id: `${khoan.id}|${ky}`, khoanId: khoan.id, ky, trangThai: 'khong', giaoDichId: null, lyDo });
    yc.onerror = (e) => { e.preventDefault(); huy(bao(`${khoan.ten} đã được trả lời cho kỳ này.`)); };
  });
  // Chỉ gỡ câu "không phát sinh"; câu "đã ghi" chỉ mất khi xóa giao dịch, để tiền và trạng thái luôn đi cùng nhau.
  NV.boKhongPhatSinh = (khoanId, ky) => MM.kho.ghi(['traLoi'], (k) => {
    const id = `${khoanId}|${ky}`;
    k('traLoi').get(id).onsuccess = (e) => { if (e.target.result && e.target.result.trangThai === 'khong') k('traLoi').delete(id); };
  });

  // id được tạo khi mở biểu mẫu, nên bấm Lưu hai lần cũng chỉ ra một giao dịch.
  NV.themGiaoDich = async (id, { loai, soTien, ngay, danhMucId, noiDung, ghiChu }) => {
    chan(NV.kiemTien(soTien)); chan(NV.kiemNgay(ngay));
    const dm = NV.danhMuc(danhMucId);
    chan(dm && dm.loai === loai ? '' : 'Chưa chọn danh mục.');
    const luc = Date.now();
    await MM.kho.ghi(['giaoDich'], (k, huy) => {
      k('giaoDich').add({ id, loai, soTien, ngay, danhMucId, noiDung, ghiChu, khoanId: null, ky: null, ngayTao: luc, ngayCapNhat: luc })
        .onerror = (e) => { e.preventDefault(); huy(bao('Giao dịch này đã được lưu.')); };
    });
  };
  NV.suaGiaoDich = async (id, moi) => {
    chan(NV.kiemTien(moi.soTien)); chan(NV.kiemNgay(moi.ngay));
    await MM.kho.ghi(['giaoDich'], (k, huy) => {
      k('giaoDich').get(id).onsuccess = (e) => {
        const cu = e.target.result;
        if (!cu) { huy(bao('Giao dịch này đã bị xóa ở nơi khác.')); return; }
        const g = { ...cu, soTien: moi.soTien, noiDung: moi.noiDung ?? cu.noiDung, ghiChu: moi.ghiChu, ngayCapNhat: Date.now() };
        const kh = cu.khoanId && MM.D.khoan.find((x) => x.id === cu.khoanId);
        if (!kh || kh.chuKy !== 'ngay') g.ngay = moi.ngay;
        if (!kh) { g.danhMucId = moi.danhMucId; g.loai = moi.loai; }
        k('giaoDich').put(g);
      };
    });
  };
  // Xóa giao dịch định kỳ thì khoản đó về "chưa trả lời". Trả về hàm hoàn tác.
  NV.xoaGiaoDich = async (id) => {
    const g = NV.giaoDich(id);
    if (!g) return null;
    const tl = g.khoanId ? NV.traLoi(g.khoanId, g.ky) : null;
    await MM.kho.ghi(['giaoDich', 'traLoi'], (k) => {
      k('giaoDich').delete(id);
      if (tl && tl.giaoDichId === id) k('traLoi').delete(tl.id);
    });
    return () => MM.kho.ghi(['giaoDich', 'traLoi'], (k, huy) => {
      if (tl) k('traLoi').add(tl).onerror = (e) => { e.preventDefault(); huy(bao('Khoản này đã được trả lời lại, không hoàn tác được.')); };
      k('giaoDich').add(g);
    });
  };

  // ----- Cài đặt -----
  NV.suaKhoan = (khoan, { ten, soTien, soTien2 = null, thu, ghiChu = '' }) => {
    const ky = NV.ky(khoan, MM.homNayISO()), dang = NV.muc(khoan, ky);
    const muc = khoan.muc.map((m) => ({ ...m }));
    const cuoi = muc[muc.length - 1];
    if (cuoi.soTien !== soTien || cuoi.soTien2 !== soTien2 || cuoi.thu !== thu) {
      if (muc.length === 1 && dang.soTien === null) muc[0] = { ...muc[0], soTien, soTien2, thu }; // lần đầu đặt mức: dùng ngay
      else {
        const tuKy = NV.kySau(khoan, ky);
        if (cuoi.tuKy === tuKy) muc.pop();
        muc.push({ tuKy, soTien, soTien2, thu });
      }
    }
    return MM.kho.ghi(['khoan'], (k) => k('khoan').put({ ...khoan, ten, ghiChu, muc }));
  };
  NV.batTatKhoan = (khoan) => {
    const ky = NV.ky(khoan, MM.homNayISO());
    const moi = khoan.tatTuKy ? { ...khoan, tatTuKy: null, batDauKy: ky } : { ...khoan, tatTuKy: ky };
    return MM.kho.ghi(['khoan'], (k) => k('khoan').put(moi));
  };
  // Thu cố định hằng tuần: người dùng tự tạo, có thể có nhiều khoản.
  NV.themKhoanThu = ({ ten, soTien, thu, ghiChu }) => {
    const k0 = { id: MM.taoId(), ten, loai: 'thu', chuKy: 'tuan', danhMucId: 'thuCoDinh', ghiChu, muc: [{ tuKy: '', soTien, soTien2: null, thu }], tatTuKy: null, thuTu: Date.now() };
    k0.batDauKy = NV.ky(k0, MM.homNayISO());
    return MM.kho.ghi(['khoan'], (k) => k('khoan').add(k0));
  };

  // Chi hằng tháng (điện, internet, gói cước). Chưa chọn danh mục thì tạo danh mục trùng tên khoản, trong cùng giao tác.
  NV.themKhoanThang = ({ ten, soTien, thu, ghiChu, danhMucId }) => {
    const cung = MM.D.danhMuc.find((d) => d.loai === 'chi' && d.ten.toLowerCase() === ten.toLowerCase());
    const dm = danhMucId || cung ? null : { id: MM.taoId(), ten, loai: 'chi', nhom: '', an: false, thuTu: Date.now() };
    const k0 = { id: MM.taoId(), ten, loai: 'chi', chuKy: 'thang', danhMucId: danhMucId || (cung || dm).id, ghiChu, muc: [{ tuKy: '', soTien, soTien2: null, thu }], tatTuKy: null, thuTu: Date.now() };
    k0.batDauKy = NV.ky(k0, MM.homNayISO());
    return MM.kho.ghi(['danhMuc', 'khoan'], (k) => { if (dm) k('danhMuc').add(dm); k('khoan').add(k0); });
  };

  NV.danhMucDaDung = (id) => id === 'thuCoDinh' || MM.D.giaoDich.some((g) => g.danhMucId === id) || MM.D.khoan.some((k) => k.danhMucId === id) || NV.nutNhanh().some((x) => x.danhMucId === id);
  NV.luuDanhMuc = (dm) => MM.kho.ghi(['danhMuc'], (k) => k('danhMuc').put(dm));
  NV.xoaDanhMuc = (id) => MM.kho.ghi(['danhMuc', 'giaoDich', 'khoan', 'thietLap'], (k, huy) => {
    let dung = false;
    const xem = (e) => { if (e.target.result.some((x) => x.danhMucId === id)) dung = true; };
    k('giaoDich').getAll().onsuccess = xem;
    k('thietLap').get('nutNhanh').onsuccess = (e) => { if (((e.target.result && e.target.result.giaTri) || []).some((x) => x.danhMucId === id)) dung = true; };
    k('khoan').getAll().onsuccess = (e) => {
      xem(e);
      if (dung) huy(bao('Danh mục đang được dùng, chỉ có thể ẩn.')); else k('danhMuc').delete(id);
    };
  });

  NV.kiemNgayBatDau = (ngay) => {
    if (!MM.laNgay(ngay)) return 'Chưa chọn ngày bắt đầu.';
    if (ngay > MM.homNayISO()) return 'Ngày bắt đầu không được ở tương lai.';
    if (ngay < '2020-01-01') return 'Ngày quá xa, chọn từ 01/01/2020 trở đi.';
    const cu = MM.D.giaoDich[MM.D.giaoDich.length - 1];
    const dc = NV.dieuChinh()[0];
    if (dc && dc.ngay < ngay) return `Đã điều chỉnh số dư ngày ${MM.ngayHienThi(dc.ngay)}, ngày bắt đầu không được sau ngày đó.`;
    return cu && cu.ngay < ngay ? `Đã có giao dịch ngày ${MM.ngayHienThi(cu.ngay)}, ngày bắt đầu không được sau ngày đó.` : '';
  };

  // Ghi cho ngày cũ: dời ngày bắt đầu về ngày đó. Giao dịch đã có giữ nguyên. Trả về hàm đưa ngày bắt đầu về như trước.
  NV.truocBatDau = (ngay) => MM.laNgay(ngay) && ngay < MM.D.thietLap.ngayBatDau;
  NV.luiNgayBatDau = async (ngay, soDuBanDau = MM.D.thietLap.soDuBanDau) => {
    chan(NV.kiemNgayBatDau(ngay));
    const cu = MM.D.thietLap.ngayBatDau;
    await MM.kho.datThietLap({ soDuBanDau, ngayBatDau: ngay });
    return async () => { if (!NV.kiemNgayBatDau(cu)) await MM.kho.datThietLap({ ngayBatDau: cu }); };
  };

  // Tạo dữ liệu nền cho lần dùng đầu tiên. Không tạo giao dịch nào.
  NV.khoiTao = ({ soDuBanDau, ngayBatDau }) => {
    chan(NV.kiemNgayBatDau(ngayBatDau));
    const dm = [
      ['caPhe', 'Cà phê sáng', 'chi', 'coDinh'], ['anSang', 'Ăn sáng', 'chi', 'coDinh'], ['xang', 'Đổ xăng', 'chi', 'coDinh'],
      ['anSangCon', 'Mua đồ ăn sáng cho con', 'chi', 'choCon'], ['doChoiCon', 'Mua đồ chơi cho con', 'chi', 'choCon'],
      ['sucKhoe', 'Chăm sóc sức khỏe', 'chi', ''], ['hieuHi', 'Hiếu hỉ', 'chi', ''], ['muaSam', 'Mua sắm khác', 'chi', ''],
      ['thuCoDinh', 'Thu cố định', 'thu', ''], ['thuPhatSinh', 'Thu phát sinh', 'thu', ''],
    ];
    const kh = [['caPhe', 'Cà phê sáng', 'ngay', 25000, 20000], ['anSang', 'Ăn sáng', 'ngay', 25000, null], ['xang', 'Đổ xăng', 'tuan', 60000, null]];
    return MM.kho.ghi(['danhMuc', 'khoan', 'thietLap'], (k) => {
      dm.forEach(([id, ten, loai, nhom], i) => k('danhMuc').add({ id, ten, loai, nhom, an: false, thuTu: i }));
      kh.forEach(([id, ten, chuKy, soTien, soTien2], i) => k('khoan').add({
        id, ten, loai: 'chi', chuKy, danhMucId: id, ghiChu: '', muc: [{ tuKy: '', soTien, soTien2, thu: 7 }], batDauKy: null, tatTuKy: null, thuTu: i,
      }));
      Object.entries({ soDuBanDau, ngayBatDau, lanSaoLuu: null }).forEach(([khoa, giaTri]) => k('thietLap').add({ khoa, giaTri }));
    });
  };

  // Số ngày chưa sao lưu, tính từ lần sao lưu cuối hoặc từ giao dịch đầu tiên được nhập. null = không cần nhắc.
  NV.ngayChuaSaoLuu = () => {
    const ds = MM.D.giaoDich;
    if (!ds.length) return null;
    const moc = MM.D.thietLap.lanSaoLuu || ds.reduce((m, g) => Math.min(m, g.ngayTao), Infinity);
    return Math.floor((Date.now() - moc) / 86400000);
  };
})();
