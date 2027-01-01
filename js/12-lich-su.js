/* MY MONEY – lịch sử giao dịch theo tháng, tìm và lọc. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const LOC_TRONG = { loai: '', tim: '', dm: '', tu: '', den: '', tienTu: '', tienDen: '' }, loc = { ...LOC_TRONG };
  const O_LOC = { tim: 'tim', locLoai: 'loai', locDm: 'dm', locTu: 'tu', locDen: 'den', locTienTu: 'tienTu', locTienDen: 'tienDen' };
  const TOI_DA = 300; // số dòng vẽ một lần; tổng vẫn tính trên mọi kết quả
  UI.thangLichSu = null; // tháng đang xem, dùng chung với màn Lịch; null = tháng này
  const thangXem = () => UI.thangLichSu || MM.homNayISO().slice(0, 7);

  function danhSach() {
    const tim = MM.boDau(loc.tim.trim());
    const theoKhoang = loc.tu || loc.den, tienTu = MM.docTien(loc.tienTu) || 0, tienDen = MM.docTien(loc.tienDen) || Infinity;
    const loi = loc.tu && loc.den && loc.tu > loc.den ? 'Từ ngày phải trước hoặc bằng đến ngày.' : tienTu > tienDen ? 'Số tiền từ phải nhỏ hơn hoặc bằng số tiền đến.' : '';
    if (loi) return `<p class="the giua loi">${loi}</p>`;
    // Có khoảng ngày thì tìm trên toàn bộ dữ liệu, không giới hạn trong tháng đang xem.
    const ghiChu = theoKhoang || tim || loc.loai || loc.dm || loc.tienTu || loc.tienDen ? '' : UI.hangChuyenSang(thangXem());
    const trongThang = theoKhoang ? MM.D.giaoDich.filter((g) => (!loc.tu || g.ngay >= loc.tu) && (!loc.den || g.ngay <= loc.den)) : NV.trongThang(thangXem());
    const ds = trongThang.filter((g) => (!loc.loai || g.loai === loc.loai) && (!loc.dm || g.danhMucId === loc.dm) && g.soTien >= tienTu && g.soTien <= tienDen
      && (!tim || MM.boDau(`${NV.danhMuc(g.danhMucId).ten} ${g.noiDung} ${g.ghiChu}`).includes(tim)));
    if (!trongThang.length && !theoKhoang) return '<div class="the giua"><p>Tháng này chưa có giao dịch nào.</p><button type="button" class="nut" data-lam="themPhatSinh">Ghi thu chi</button></div>' + ghiChu;
    if (!ds.length) return '<div class="the giua"><p>Không tìm thấy giao dịch phù hợp.</p><button type="button" class="nut" data-lam="xoaLoc">Xóa lọc</button></div>';
    const t = NV.tong(ds), nhom = new Map();
    ds.slice(0, TOI_DA).forEach((g) => nhom.set(g.ngay, [...(nhom.get(g.ngay) || []), g]));
    return `<section id="tongThang"><div class="ba-o hai">${UI.oSo('la', 'len', 'Tổng thu', MM.tien(t.thu), 'lsThu')}${UI.oSo('cam', 'xuong', 'Tổng chi', MM.tien(t.chi), 'lsChi')}</div><p class="phu">${theoKhoang ? `Từ ${loc.tu ? MM.ngayHienThi(loc.tu) : 'đầu'} đến ${loc.den ? MM.ngayHienThi(loc.den) : 'nay'}. ` : ''}Hiển thị ${ds.length} / ${trongThang.length} giao dịch${ds.length > TOI_DA ? `, liệt kê ${TOI_DA} khoản mới nhất` : ''}</p></section>
      ${[...nhom].map(([ngay, x]) => `<section class="the"><h2>${MM.TEN_THU[MM.thu(ngay)]}, ${MM.ngayHienThi(ngay)}</h2>${x.map((g) => UI.hangGiaoDich(g)).join('')}</section>`).join('')}${ghiChu}`;
  }

  UI.man.lichSu = () => {
    const thang = thangXem();
    return `${UI.tieuDe('Lịch sử')}${UI.haiCheDo('chuyen', [['lich', 'Lịch tháng'], ['lichSu', 'Danh sách']], 'lichSu')}${UI.chonKy(['Tháng trước', thang <= MM.D.thietLap.ngayBatDau.slice(0, 7)], `<b>${MM.thangHienThi(thang)}</b>`, ['Tháng sau', thang >= MM.homNayISO().slice(0, 7)], 'doiThang')}
      <div class="bo-loc"><input type="search" id="tim" aria-label="Tìm theo danh mục, nội dung, ghi chú" placeholder="Tìm giao dịch" value="${MM.thoat(loc.tim)}">
      <select id="locLoai" aria-label="Lọc thu hoặc chi">${[['', 'Tất cả'], ['chi', 'Chi'], ['thu', 'Thu']].map(([v, t]) => `<option value="${v}"${loc.loai === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <details class="the" id="locThem"${loc.dm || loc.tu || loc.den || loc.tienTu || loc.tienDen ? ' open' : ''}><summary>Lọc theo danh mục, ngày, số tiền</summary>
        <label>Danh mục<select id="locDm"><option value="">Tất cả danh mục</option>${['chi', 'thu'].map((l) => `<optgroup label="${l === 'chi' ? 'Chi' : 'Thu'}">${MM.D.danhMuc.filter((d) => d.loai === l).map((d) => `<option value="${MM.thoat(d.id)}"${loc.dm === d.id ? ' selected' : ''}>${MM.thoat(d.ten)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <div class="hai-o"><label>Từ ngày<input type="date" id="locTu" value="${loc.tu}"></label><label>Đến ngày<input type="date" id="locDen" value="${loc.den}"></label>
          <label>Từ số tiền<input id="locTienTu" class="o-tien" inputmode="numeric" autocomplete="off" maxlength="15" value="${loc.tienTu}"></label><label>Đến số tiền<input id="locTienDen" class="o-tien" inputmode="numeric" autocomplete="off" maxlength="15" value="${loc.tienDen}"></label></div>
        <p class="phu">Không chọn ngày thì lọc trong tháng đang xem.</p><button type="button" class="nut rong" data-lam="xoaLoc">Xóa lọc</button></details>
      <div id="dsGiaoDich">${danhSach()}</div>`;
  };
  UI.lam.doiThang = (nut) => { const m = MM.congThang(thangXem(), +nut.dataset.n); UI.thangLichSu = m === MM.homNayISO().slice(0, 7) ? null : m; UI.ve(); };
  UI.lam.xoaLoc = () => { Object.assign(loc, LOC_TRONG); UI.ve(); };
  // Chỉ vẽ lại danh sách để ô tìm không mất con trỏ khi đang gõ.
  document.addEventListener('input', (e) => {
    if (!Object.hasOwn(O_LOC, e.target.id)) return;
    loc[O_LOC[e.target.id]] = e.target.value;
    UI.$('#dsGiaoDich').innerHTML = danhSach();
  });
})();
