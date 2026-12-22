/* MY MONEY – lịch sử giao dịch theo tháng, tìm và lọc. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const loc = { loai: '', tim: '' };
  UI.thangLichSu = null; // tháng đang xem, dùng chung với màn Lịch; null = tháng này
  const thangXem = () => UI.thangLichSu || MM.homNayISO().slice(0, 7);

  function danhSach() {
    const tim = MM.boDau(loc.tim.trim());
    const trongThang = NV.trongThang(thangXem());
    const ds = trongThang.filter((g) => (!loc.loai || g.loai === loc.loai)
      && (!tim || MM.boDau(`${NV.danhMuc(g.danhMucId).ten} ${g.noiDung} ${g.ghiChu}`).includes(tim)));
    if (!trongThang.length) return '<div class="the giua"><p>Tháng này chưa có giao dịch nào.</p><button type="button" class="nut" data-lam="themPhatSinh">Ghi thu chi</button></div>';
    if (!ds.length) return '<div class="the giua"><p>Không tìm thấy giao dịch phù hợp.</p><button type="button" class="nut" data-lam="xoaLoc">Xóa lọc</button></div>';
    const t = NV.tong(ds), nhom = new Map();
    ds.forEach((g) => nhom.set(g.ngay, [...(nhom.get(g.ngay) || []), g]));
    return `<section id="tongThang"><div class="ba-o hai">${UI.oSo('la', 'len', 'Tổng thu', MM.tien(t.thu), 'lsThu')}${UI.oSo('cam', 'xuong', 'Tổng chi', MM.tien(t.chi), 'lsChi')}</div><p class="phu">Hiển thị ${ds.length} / ${trongThang.length} giao dịch</p></section>
      ${[...nhom].map(([ngay, x]) => `<section class="the"><h2>${MM.TEN_THU[MM.thu(ngay)]}, ${MM.ngayHienThi(ngay)}</h2>${x.map((g) => UI.hangGiaoDich(g)).join('')}</section>`).join('')}`;
  }

  UI.man.lichSu = () => {
    const thang = thangXem();
    return `${UI.tieuDe('Lịch sử')}${UI.haiCheDo('chuyen', [['lich', 'Lịch tháng'], ['lichSu', 'Danh sách']], 'lichSu')}${UI.chonKy(['Tháng trước', thang <= MM.D.thietLap.ngayBatDau.slice(0, 7)], `<b>${MM.thangHienThi(thang)}</b>`, ['Tháng sau', thang >= MM.homNayISO().slice(0, 7)], 'doiThang')}
      <div class="bo-loc"><input type="search" id="tim" aria-label="Tìm theo danh mục, nội dung, ghi chú" placeholder="Tìm giao dịch" value="${MM.thoat(loc.tim)}">
      <select id="locLoai" aria-label="Lọc thu hoặc chi">${[['', 'Tất cả'], ['chi', 'Chi'], ['thu', 'Thu']].map(([v, t]) => `<option value="${v}"${loc.loai === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div id="dsGiaoDich">${danhSach()}</div>`;
  };
  UI.lam.doiThang = (nut) => { const m = MM.congThang(thangXem(), +nut.dataset.n); UI.thangLichSu = m === MM.homNayISO().slice(0, 7) ? null : m; UI.ve(); };
  UI.lam.xoaLoc = () => { loc.loai = ''; loc.tim = ''; UI.ve(); };
  // Chỉ vẽ lại danh sách để ô tìm không mất con trỏ khi đang gõ.
  document.addEventListener('input', (e) => {
    if (e.target.id === 'tim') loc.tim = e.target.value;
    else if (e.target.id === 'locLoai') loc.loai = e.target.value;
    else return;
    UI.$('#dsGiaoDich').innerHTML = danhSach();
  });
})();
