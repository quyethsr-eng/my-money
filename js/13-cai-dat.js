/* MY MONEY – lần đầu dùng, cài đặt, sao lưu và khôi phục. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;

  // ----- Lần đầu -----
  UI.man.batDau = () => `${UI.dauTrang()}${UI.canhBaoNoi()}<h1>Bắt đầu dùng MY MONEY</h1>
    <p>${UI.laIPhone() && !UI.saiNoi() ? 'Nếu trước đây bạn đã ghi ở Safari hay máy khác, dữ liệu đó vẫn còn ở nơi cũ: bấm Cách chuyển dữ liệu bên dưới. ' : ''}Nhập số tiền bạn đang có. Cà phê 25.000 đ, ăn sáng 25.000 đ và xăng 60.000 đ mỗi tuần đã đặt sẵn, đổi được trong Cài đặt.</p>
    <form data-gui="batDau" class="the">${UI.oTien('soDu', 'Số dư ban đầu', 0)}
      <label>Tính từ ngày<input type="date" name="ngay" value="${MM.homNayISO()}" max="${MM.homNayISO()}"></label>
      <p class="loi" role="alert"></p><button class="nut chinh rong">Bắt đầu</button></form>
    <p class="giua"><button type="button" class="lien-ket" data-lam="khoiPhuc">Khôi phục từ bản sao lưu</button><br><button type="button" class="lien-ket" data-lam="cachChuyen">Cách chuyển dữ liệu từ máy khác</button></p>
    <p class="phu giua">MY MONEY v${MM.PHIEN_BAN}</p>`;
  UI.gui.batDau = async (d) => {
    await NV.khoiTao({ soDuBanDau: MM.docTien(d.soDu) || 0, ngayBatDau: d.ngay });
    UI.ve(); scrollTo(0, 0);
  };

  // ----- Màn hình cài đặt -----
  const tenHan = (k, m) => (k.chuKy === 'thang' ? `ngày ${m.thu}` : MM.TEN_THU[m.thu]);
  const chonNgay = (n) => `<select name="thu">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}"${n === i + 1 ? ' selected' : ''}>Ngày ${i + 1}</option>`).join('')}</select>`;
  const tenNhom = { coDinh: 'Chi cố định', choCon: 'Chi cho con' };
  UI.man.caiDat = () => {
    const t = MM.D.thietLap, nay = MM.homNayISO();
    const khoan = (loai) => MM.D.khoan.filter((k) => k.loai === loai).map((k) => {
      const ky = NV.ky(k, nay), m = NV.muc(k, ky), sau = k.muc.find((x) => x.tuKy > ky);
      const chu = (x) => (x.soTien ? MM.tien(x.soTien) : 'Chưa đặt mức');
      return `<button type="button" class="hang" data-lam="suaKhoan" data-id="${MM.thoat(k.id)}">${UI.hinh(k.danhMucId, k.loai)}<span>${MM.thoat(k.ten)}<small>${k.chuKy === 'ngay' ? 'Mỗi ngày' : `Mỗi ${k.chuKy === 'thang' ? 'tháng' : 'tuần'}, ${tenHan(k, m)}`}${sau ? `. Từ ${MM.ngayNgan(sau.tuKy)}: ${chu(sau)}${sau.thu !== m.thu ? `, ${tenHan(k, sau)}` : ''}` : ''}</small></span><span class="tien ${k.tatTuKy ? 'phu' : k.loai}">${k.tatTuKy ? 'Đang tắt' : chu(m)}</span></button>`;
    }).join('');
    const dm = (loai) => MM.D.danhMuc.filter((x) => x.loai === loai).map((x) => `<button type="button" class="hang" data-lam="suaDanhMuc" data-id="${MM.thoat(x.id)}">${UI.hinh(x.id, x.loai)}<span>${MM.thoat(x.ten)}${x.nhom ? `<small>${tenNhom[x.nhom]}</small>` : ''}</span><span class="phu">${x.an ? 'Đang ẩn ' : ''}${UI.bt('phai')}</span></button>`).join('');
    return `${UI.tieuDe('Cài đặt')}
      <section class="the"><h2>Sao lưu dữ liệu</h2><p class="phu">Lần gần nhất: ${t.lanSaoLuu ? MM.gioHienThi(t.lanSaoLuu) : 'chưa sao lưu lần nào'}. Dữ liệu chỉ nằm trên máy này, hãy sao lưu mỗi tuần.${UI.laIPhone() ? ' Trong bảng chia sẻ, chọn Lưu vào Tệp, nên chọn iCloud Drive.' : ''}</p>
        <p><button type="button" class="nut chinh rong" data-lam="saoLuu">${UI.bt('tai')} Sao lưu ra tệp</button></p><button type="button" class="nut rong" data-lam="khoiPhuc">${UI.bt('mo')} Khôi phục từ tệp</button><button type="button" class="hang lien-ket" data-lam="cachChuyen">Chuyển dữ liệu sang iPhone</button></section>
      <section class="the"><h2>Số dư ban đầu</h2><button type="button" class="hang" data-lam="suaSoDu"><span class="hinh xanh">${UI.bt('lop')}</span><span>Từ ngày ${MM.ngayHienThi(t.ngayBatDau)}</span><span class="tien">${MM.tien(t.soDuBanDau)}</span></button></section>
      <section class="the"><h2>Chi định kỳ</h2>${khoan('chi')}<button type="button" class="hang lien-ket" data-lam="themKhoanThang">Thêm khoản chi hằng tháng</button></section>
      <section class="the"><h2>Nút chi nhanh</h2>${UI.hangNutNhanh()}</section>
      <section class="the"><h2>Thu cố định hằng tuần</h2>${khoan('thu') || '<p class="phu">Chưa có khoản nào.</p>'}<button type="button" class="hang lien-ket" data-lam="themKhoanThu">Thêm khoản thu cố định</button></section>
      <section class="the"><h2>Danh mục chi</h2>${dm('chi')}<button type="button" class="hang lien-ket" data-lam="themDanhMuc" data-loai="chi">Thêm danh mục chi</button></section>
      <section class="the"><h2>Danh mục thu</h2>${dm('thu')}<button type="button" class="hang lien-ket" data-lam="themDanhMuc" data-loai="thu">Thêm danh mục thu</button></section>
      <section class="the"><h2>Ngân sách chi ngày thường</h2><button type="button" class="hang" data-lam="suaNganSach"><span>Mỗi ngày<small>${NV.mucNganSach(nay).tinhXang ? 'Cà phê, ăn sáng, xăng' : 'Cà phê, ăn sáng'}</small></span><span class="tien">${NV.mucNganSach(nay).soTien ? MM.tien(NV.mucNganSach(nay).soTien) : 'Đang tắt'}</span></button></section>
      <section class="the"><h2>Mức tháng cho khoản phát sinh</h2><button type="button" class="hang" data-lam="datMucThang"><span>Hiếu hỉ, cho con, sức khỏe...</span><b>${(() => { const n = NV.dmPhatSinh().filter((d) => NV.mucThang(d.id, nay.slice(0, 7))).length; return n ? `${n} mức` : 'Chưa đặt'; })()}</b></button></section>
      <section class="the"><h2>Nhắc việc</h2><button type="button" class="hang" data-lam="suaNhac"><span>Nhắc chi tiêu<small>Rà soát ${NV.chuKyRaSoat()} ngày một lần</small></span><b>${NV.gioNhac()}</b></button>
        <p class="phu">MY MONEY chỉ nhắc khi đang mở. Để được nhắc cả khi đã đóng, thêm lịch nhắc vào ứng dụng Lịch của iPhone, hoặc tự tạo lời nhắc hằng ngày trong app Lời nhắc.</p><button type="button" class="nut rong" data-lam="lichNhac">${UI.bt('lich')} Lịch nhắc trên iPhone</button>${/^http/.test(location.protocol) ? '<button type="button" class="hang lien-ket" data-lam="loiTat">Lối tắt ghi nhanh</button>' : ''}</section>
      <section class="the"><h2>Giao diện</h2><p></p>${UI.haiCheDo('datGiaoDien', [['sang', 'Sáng'], ['toi', 'Tối'], ['may', 'Theo máy']], MM_GIAO_DIEN.chon())}</section>
      <section class="the"><h2>Vùng nguy hiểm</h2><p class="phu">Dùng khi muốn xóa dữ liệu thử để bắt đầu ghi thật.</p><button type="button" class="nut xoa rong" data-lam="hoiXoaHet">${UI.bt('thungRac')} Xóa toàn bộ dữ liệu</button></section>
      <p class="phu giua">MY MONEY v${MM.PHIEN_BAN}</p>`;
  };

  UI.lam.datGiaoDien = (nut) => { MM_GIAO_DIEN.dat(nut.dataset.v); UI.ve(); };
  UI.lam.suaSoDu = () => UI.moTo(`<form data-gui="suaSoDu"><h2 id="toTen">Số dư ban đầu</h2>${UI.oTien('soDu', 'Số tiền có lúc bắt đầu', MM.D.thietLap.soDuBanDau)}
    <label>Từ ngày<input type="date" name="ngay" value="${MM.D.thietLap.ngayBatDau}" max="${MM.homNayISO()}"></label><p class="phu">Đổi số này sẽ làm số dư hiện tại đổi theo. Giao dịch đã ghi giữ nguyên.</p>${UI.nutLuu()}</form>`);
  UI.gui.suaSoDu = async (d) => {
    const loi = NV.kiemNgayBatDau(d.ngay);
    if (loi) throw Object.assign(new Error(loi), { choNguoiDung: true });
    await MM.kho.datThietLap({ soDuBanDau: MM.docTien(d.soDu) || 0, ngayBatDau: d.ngay });
    UI.ngayXem = null;
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu số dư ban đầu.');
  };

  const canTen = UI.canTen = (ten) => { const t = ten.trim(); if (!t) throw Object.assign(new Error('Nhập tên.'), { choNguoiDung: true }); return t; };
  const canTien = (s) => { const n = MM.docTien(s) || null; if (n > MM.TIEN_TOI_DA) throw Object.assign(new Error('Số tiền quá lớn.'), { choNguoiDung: true }); return n; };
  UI.lam.suaKhoan = (nut) => {
    const k = MM.D.khoan.find((x) => x.id === nut.dataset.id), m = k.muc[k.muc.length - 1];
    const ky = NV.ky(k, MM.homNayISO());
    const ngayAp = k.muc.length === 1 && m.soTien === null ? 'Áp dụng ngay vì khoản này chưa có mức.' : `Mức tiền${k.chuKy === 'ngay' ? '' : k.chuKy === 'thang' ? ', ngày nhắc' : ', ngày trong tuần'} mới áp dụng từ ${MM.ngayHienThi(NV.kySau(k, ky))}. Giao dịch cũ giữ nguyên.`;
    UI.moTo(`<form data-gui="suaKhoan" data-id="${MM.thoat(k.id)}"><h2 id="toTen">${MM.thoat(k.ten)}</h2><label>Tên<input name="ten" maxlength="40" autocomplete="off" value="${MM.thoat(k.ten)}"></label>
      ${UI.oTien('soTien', k.loai === 'thu' ? 'Số tiền dự kiến' : 'Mức tiền', m.soTien, { ngay: 'mỗi ngày', tuan: 'mỗi tuần', thang: 'mỗi tháng' }[k.chuKy])}${k.chuKy === 'ngay' ? UI.oTien('soTien2', 'Mức chọn nhanh thứ hai', m.soTien2, 'có thể bỏ trống') : `<label>${k.loai === 'thu' ? 'Ngày nhận' : 'Ngày nhắc'}${k.chuKy === 'thang' ? chonNgay(m.thu) : UI.chonThu(m.thu)}</label>`}
      <label>Ghi chú<input name="ghiChu" maxlength="200" autocomplete="off" value="${MM.thoat(k.ghiChu)}"></label><p class="phu">${ngayAp}</p>${UI.nutLuu()}<p></p>
      <button type="button" class="nut rong" data-lam="batTatKhoan" data-id="${MM.thoat(k.id)}">${k.tatTuKy ? 'Bật lại khoản này' : 'Tắt khoản này'}</button></form>`);
  };
  UI.gui.suaKhoan = async (d, f) => {
    const k = MM.D.khoan.find((x) => x.id === f.dataset.id);
    await NV.suaKhoan(k, { ten: canTen(d.ten), soTien: canTien(d.soTien), soTien2: canTien(d.soTien2), ghiChu: d.ghiChu.trim(), thu: d.thu ? +d.thu : k.muc[k.muc.length - 1].thu });
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu khoản định kỳ.');
  };
  UI.lam.batTatKhoan = async (nut) => { await NV.batTatKhoan(MM.D.khoan.find((x) => x.id === nut.dataset.id)); UI.dongTo(); UI.ve(); };
  UI.lam.themKhoanThu = () => UI.moTo(`<form data-gui="themKhoanThu"><h2 id="toTen">Thêm khoản thu cố định</h2><label>Tên khoản thu<input name="ten" maxlength="40" autocomplete="off"></label>
    ${UI.oTien('soTien', 'Số tiền dự kiến', 0, 'mỗi tuần')}<label>Ngày nhận${UI.chonThu(5)}</label><label>Ghi chú<input name="ghiChu" maxlength="200" autocomplete="off"></label>${UI.nutLuu()}</form>`);
  UI.gui.themKhoanThu = async (d) => {
    await NV.themKhoanThu({ ten: canTen(d.ten), soTien: canTien(d.soTien), thu: +d.thu, ghiChu: d.ghiChu.trim() });
    UI.dongTo(); UI.ve(); UI.tin('Đã thêm khoản thu cố định.');
  };

  UI.lam.themKhoanThang = (nut) => UI.moTo(`<form data-gui="themKhoanThang"><h2 id="toTen">Thêm khoản chi hằng tháng</h2><label>Tên khoản chi<input name="ten" maxlength="40" autocomplete="off" placeholder="Internet" value="${MM.thoat(nut.dataset.ten || '')}"></label>
    ${UI.oTien('soTien', 'Số tiền', 0, 'bỏ trống nếu mỗi tháng một khác')}<label>Ngày nhắc trong tháng${chonNgay(1)}</label>
    <label>Danh mục<select name="danhMucId"><option value="">Tạo danh mục theo tên khoản</option>${UI.luaChonDanhMuc('chi', '')}</select></label><label>Ghi chú<input name="ghiChu" maxlength="200" autocomplete="off"></label>
    <p class="phu">Đến ngày, app hỏi bạn đã trả chưa. Chỉ khi bạn xác nhận mới ghi. Tháng thiếu ngày thì nhắc vào ngày cuối tháng.</p>${UI.nutLuu()}</form>`);
  UI.gui.themKhoanThang = async (d) => {
    await NV.themKhoanThang({ ten: canTen(d.ten), soTien: canTien(d.soTien), thu: +d.thu, ghiChu: d.ghiChu.trim(), danhMucId: d.danhMucId });
    UI.dongTo(); UI.ve(); UI.tin('Đã thêm khoản chi hằng tháng.');
  };

  function mauDanhMuc(d, moi) {
    const dung = !moi && NV.danhMucDaDung(d.id);
    UI.moTo(`<form data-gui="luuDanhMuc" data-id="${MM.thoat(d.id)}" data-loai="${d.loai}"><h2 id="toTen">${moi ? `Thêm danh mục ${d.loai}` : 'Sửa danh mục'}</h2><label>Tên<input name="ten" maxlength="40" autocomplete="off" value="${MM.thoat(d.ten)}"></label>
      ${dung ? '<p class="phu">Danh mục đang được dùng nên chỉ ẩn được, không xóa. Đổi tên thì giao dịch cũ cũng hiện tên mới.</p>' : ''}${UI.nutLuu()}
      ${moi ? '' : `<p></p><button type="button" class="nut rong${dung || d.an ? '' : ' xoa'}" data-lam="${dung || d.an ? 'anHienDanhMuc' : 'xoaDanhMuc'}" data-id="${MM.thoat(d.id)}">${d.an ? 'Hiện lại' : dung ? 'Ẩn danh mục' : 'Xóa danh mục'}</button>`}</form>`);
  }
  UI.lam.themDanhMuc = (nut) => mauDanhMuc({ id: MM.taoId(), ten: '', loai: nut.dataset.loai }, true);
  UI.lam.suaDanhMuc = (nut) => mauDanhMuc(NV.danhMuc(nut.dataset.id), false);
  UI.gui.luuDanhMuc = async (d, f) => {
    const ten = canTen(d.ten), { id, loai } = f.dataset;
    if (MM.D.danhMuc.some((x) => x.id !== id && x.loai === loai && x.ten.toLowerCase() === ten.toLowerCase())) throw Object.assign(new Error('Đã có danh mục tên này.'), { choNguoiDung: true });
    await NV.luuDanhMuc({ nhom: '', an: false, thuTu: Date.now(), ...NV.danhMuc(id), id, loai, ten });
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu danh mục.');
  };
  UI.lam.anHienDanhMuc = async (nut) => {
    const d = NV.danhMuc(nut.dataset.id);
    if (!d.an && MM.D.danhMuc.filter((x) => x.loai === d.loai && !x.an).length === 1) throw Object.assign(new Error('Phải còn ít nhất một danh mục đang hiện.'), { choNguoiDung: true });
    await NV.luuDanhMuc({ ...d, an: !d.an });
    UI.dongTo(); UI.ve();
  };
  UI.lam.xoaDanhMuc = async (nut) => {
    const d = NV.danhMuc(nut.dataset.id);
    if (MM.D.danhMuc.filter((x) => x.loai === d.loai && !x.an).length === 1) throw Object.assign(new Error('Phải còn ít nhất một danh mục đang hiện.'), { choNguoiDung: true });
    await NV.xoaDanhMuc(d.id);
    UI.dongTo(); UI.ve(); UI.tin('Đã xóa danh mục.', { hoanTac: () => NV.luuDanhMuc(d) });
  };

  UI.lam.suaNganSach = () => {
    const m = NV.mucNganSach(MM.homNayISO());
    UI.moTo(`<form data-gui="suaNganSach"><h2 id="toTen">Ngân sách chi ngày thường</h2>${UI.oTien('soTien', 'Mỗi ngày', m.soTien, 'bỏ trống để tắt')}
      <label class="tich"><input type="checkbox" name="tinhXang"${m.tinhXang ? ' checked' : ''}> Tính cả tiền xăng</label>
      <p class="phu">Tuần là 7 ngày, tháng là số ngày trong tháng. Khoản phát sinh không tính vào đây. Mức mới áp dụng từ hôm nay.</p>${UI.nutLuu()}</form>`);
  };
  UI.gui.suaNganSach = async (d) => {
    await NV.datNganSach({ soTien: canTien(d.soTien) || 0, tinhXang: !!d.tinhXang });
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu ngân sách.');
  };
  UI.lam.datMucThang = () => {
    const thang = MM.homNayISO().slice(0, 7);
    UI.moTo(`<form data-gui="datMucThang"><h2 id="toTen">Mức tháng cho khoản phát sinh</h2><p class="phu">Bỏ trống loại không cần. Vượt mức thì app báo, không chặn. Áp dụng từ ${MM.thangHienThi(thang).toLowerCase()}; không liên quan mức chi hằng tuần.</p>
      ${NV.dmPhatSinh().filter((d) => !d.an || NV.mucThang(d.id, thang)).map((d) => UI.oTien(MM.thoat(`m_${d.id}`), MM.thoat(d.ten), NV.mucThang(d.id, thang), 'mỗi tháng')).join('')}${UI.nutLuu()}</form>`);
  };
  UI.gui.datMucThang = async (d) => {
    await NV.datMucThang(Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith('m_')).map(([k, v]) => [k.slice(2), canTien(v) || 0])));
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu mức tháng.');
  };
  UI.lam.suaNhac = () => UI.moTo(`<form data-gui="suaNhac"><h2 id="toTen">Nhắc việc</h2><label>Giờ nhắc<input type="time" name="gio" value="${NV.gioNhac()}"></label>
    <label>Rà soát sau mỗi<select name="chuKy">${[1, 2, 3, 4, 5, 6, 7, 14].map((n) => `<option value="${n}"${n === NV.chuKyRaSoat() ? ' selected' : ''}>${n} ngày</option>`).join('')}</select></label>${UI.nutLuu()}</form>`);
  UI.gui.suaNhac = async (d) => {
    if (!/^\d\d:\d\d$/.test(d.gio)) throw Object.assign(new Error('Chọn giờ nhắc.'), { choNguoiDung: true });
    await MM.kho.datThietLap({ gioNhac: d.gio, chuKyRaSoat: +d.chuKy });
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu giờ nhắc. Nếu đã thêm lịch nhắc vào iPhone, hãy thêm lại.');
  };

  // ----- Sao lưu -----
  UI.lam.saoLuu = async () => {
    const ban = await MM.kho.taoBanSaoLuu();
    const ten = `MyMoney_${MM.gioHienThi(ban.thoiDiem).replace(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)/, '$3-$2-$1_$4$5')}.json`;
    const tep = new File([JSON.stringify(ban)], ten, { type: 'application/json' });
    if (!await UI.giaoTep(tep)) { UI.tin('Chưa sao lưu.'); return; }
    await MM.kho.datThietLap({ lanSaoLuu: ban.thoiDiem });
    UI.ve(); UI.tin(`Đã tạo ${ten}. Hãy kiểm tra tệp đã được lưu.`);
  };

  // ----- Hướng dẫn chuyển dữ liệu sang máy hoặc địa chỉ khác -----
  UI.lam.cachChuyen = () => UI.moTo(`<h2 id="toTen">Chuyển dữ liệu sang iPhone</h2><p class="phu">Mỗi máy, mỗi trình duyệt, mỗi địa chỉ app giữ dữ liệu riêng và không tự đồng bộ.</p>
    <ol class="cac-buoc"><li>Trên <b>máy cũ</b>: mở MY MONEY, vào Cài đặt, bấm <b>Sao lưu ra tệp</b>.</li><li>Đưa tệp .json sang iPhone, ví dụ qua iCloud Drive hoặc gửi email cho chính mình. Tệp không có mật khẩu, đừng gửi vào nhóm.</li>
      <li>Trên <b>iPhone</b>: mở app từ biểu tượng ngoài màn hình chính, vào Cài đặt, bấm <b>Khôi phục từ tệp</b>. Dữ liệu đang có trên iPhone sẽ được thay; đã ghi gì trên iPhone thì sao lưu trước.</li>
      <li>So số giao dịch và số dư ở hai máy. Khớp thì từ đó chỉ ghi trên iPhone.</li></ol>
    ${MM.D.thietLap.ngayBatDau ? `<div class="the" id="soMayNay"><h3 style="margin-top:0">Máy này đang có</h3><div class="dong"><span>Số giao dịch</span><b>${MM.D.giaoDich.length}</b></div><div class="dong"><span>Số dư</span><b class="tien">${MM.tien(NV.soDu(MM.homNayISO()))}</b></div></div>` : ''}
    <button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);

  // ----- Khôi phục -----
  let banCho = null;
  UI.lam.khoiPhuc = async () => {
    const cu = await MM.kho.banTruocKhiThay();
    UI.moTo(`<form data-gui="docBan"><h2 id="toTen">Khôi phục dữ liệu</h2><label>Chọn tệp sao lưu (.json)<input type="file" name="tep" accept=".json,application/json"></label>${UI.nutLuu('Xem tệp')}
      ${cu ? `<p></p><button type="button" class="nut rong" data-lam="dungBanCu">Lấy lại dữ liệu trước lần thay gần nhất (${cu.duLieu.giaoDich.length} giao dịch, ${MM.gioHienThi(cu.thoiDiem)})</button>` : ''}</form>`);
  };
  function xemBan(ban) {
    const loi = MM.kho.kiemBanSaoLuu(ban);
    if (loi) throw Object.assign(new Error(`${loi} Dữ liệu đang có không bị thay đổi.`), { choNguoiDung: true });
    banCho = ban;
    const t = Object.fromEntries(ban.duLieu.thietLap.map((x) => [x.khoa, x.giaTri])), tong = NV.tong(ban.duLieu.giaoDich);
    UI.hoi({
      ten: 'Thay dữ liệu bằng bản này?', nut: 'Thay dữ liệu', gui: 'thayDuLieu',
      chu: `<div class="dong"><span>Tạo lúc</span><b>${MM.gioHienThi(ban.thoiDiem)}</b></div><div class="dong"><span>Số giao dịch</span><b>${ban.duLieu.giaoDich.length}</b></div>
        <div class="dong"><span>Số dư</span><b class="tien">${MM.tien(t.soDuBanDau + tong.thu - tong.chi + (t.dieuChinh || []).reduce((n, x) => n + x.soTien, 0))}</b></div>
        ${MM.D.thietLap.ngayBatDau ? `<p>${MM.D.giaoDich.length} giao dịch đang có trên máy sẽ được thay. App giữ lại một bản để lấy lại khi cần.</p>` : ''}`,
    });
  }
  UI.gui.docBan = async (d) => {
    if (!d.tep || !d.tep.size) throw Object.assign(new Error('Chưa chọn tệp, hoặc tệp rỗng.'), { choNguoiDung: true });
    let ban;
    try { ban = JSON.parse(await d.tep.text()); } catch (e) { ban = null; }
    xemBan(ban);
  };
  UI.lam.dungBanCu = async () => xemBan(await MM.kho.banTruocKhiThay());
  UI.gui.thayDuLieu = async () => {
    await MM.kho.thayToanBo(banCho.duLieu);
    banCho = null; UI.ngayXem = null; UI.hienTai = 'homNay';
    UI.dongTo(); UI.ve(); UI.tin(`Đã khôi phục ${MM.D.giaoDich.length} giao dịch. Số dư: ${MM.tien(NV.soDu(MM.homNayISO()))}.`);
  };

  UI.lam.hoiXoaHet = () => UI.hoi({
    ten: 'Xóa toàn bộ dữ liệu?', nut: `Xóa ${MM.D.giaoDich.length} giao dịch`, gui: 'xoaHet',
    chu: '<p>Xóa mọi giao dịch, khoản định kỳ, danh mục và cài đặt. Hãy sao lưu trước.</p>',
    them: '<label>Gõ XOA để xác nhận<input name="go" autocomplete="off" autocapitalize="characters"></label>',
  });
  UI.gui.xoaHet = async (d) => {
    if (MM.boDau(d.go.trim()) !== 'xoa') throw Object.assign(new Error('Gõ đúng chữ XOA.'), { choNguoiDung: true });
    await MM.kho.thayToanBo(null);
    UI.ngayXem = null; UI.hienTai = 'homNay';
    UI.dongTo(); UI.lam.dongTin(); UI.ve(); scrollTo(0, 0);
  };
})();
