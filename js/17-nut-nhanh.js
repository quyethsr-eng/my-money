/* MY MONEY – nút chi nhanh: một chạm ghi một khoản chi của hôm nay. Tạo, sửa, xóa nút. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;

  UI.nutNhanh = () => {
    const ds = NV.nutNhanh();
    const them = ds.length < NV.TOI_DA_NUT ? `<button type="button" class="nut-nhanh them" data-lam="themNutNhanh">${UI.bt('them')}<span>${ds.length ? 'Thêm nút' : 'Tạo nút chi nhanh, ví dụ "Ăn trưa"'}</span></button>` : '';
    return `<section id="nutNhanh"><div class="dau-the"><h2>Chi nhanh</h2>${ds.length ? '<button type="button" class="lien-ket" data-lam="dsNutNhanh">Sửa nút</button>' : ''}</div>
      <div class="luoi-nhanh${ds.length ? '' : ' trong'}">${ds.map((x) => `<button type="button" class="nut-nhanh" data-lam="chiNhanh" data-id="${MM.thoat(x.id)}" aria-label="Ghi ngay ${MM.thoat(x.ten)} ${MM.tien(x.soTien)}">${UI.hinh(x.danhMucId, 'chi')}<span>${MM.thoat(x.ten)}<b class="tien chi">${MM.tien(x.soTien)}</b></span></button>`).join('')}${them}</div></section>`;
  };
  UI.hangNutNhanh = () => NV.nutNhanh().map((x) => `<button type="button" class="hang" data-lam="suaNutNhanh" data-id="${MM.thoat(x.id)}">${UI.hinh(x.danhMucId, 'chi')}<span>${MM.thoat(x.ten)}<small>${MM.thoat(NV.danhMuc(x.danhMucId).ten)}</small></span><span class="tien chi">${MM.tien(x.soTien)}</span></button>`).join('')
    + (NV.nutNhanh().length < NV.TOI_DA_NUT ? '<button type="button" class="hang lien-ket" data-lam="themNutNhanh">Thêm nút chi nhanh</button>' : `<p class="phu">Đã đủ ${NV.TOI_DA_NUT} nút.</p>`);

  // Chạm đúp vào cùng một nút trong 1,5 giây chỉ tính là một lần.
  const vuaBam = new Set();
  UI.lam.chiNhanh = async (nut) => {
    const x = NV.nutNhanh().find((n) => n.id === nut.dataset.id);
    if (!x || vuaBam.has(x.id)) return;
    vuaBam.add(x.id);
    setTimeout(() => vuaBam.delete(x.id), 1500);
    const id = MM.taoId();
    await NV.themGiaoDich(id, { loai: 'chi', soTien: x.soTien, ngay: MM.homNayISO(), danhMucId: x.danhMucId, noiDung: x.ten, ghiChu: '' });
    UI.ve();
    UI.tin(`${x.ten}: đã ghi ${MM.tien(x.soTien)}.${NV.canhBaoNganSach(NV.giaoDich(id))}`, { hoanTac: () => NV.xoaGiaoDich(id) });
  };

  function bieuMau(x, moi) {
    UI.moTo(`<form data-gui="luuNutNhanh" data-id="${MM.thoat(x.id)}"><h2 id="toTen">${moi ? 'Thêm' : 'Sửa'} nút chi nhanh</h2><label>Tên nút<input name="ten" maxlength="24" autocomplete="off" placeholder="Ăn trưa" value="${MM.thoat(x.ten)}"></label>
      ${UI.oTien('soTien', 'Số tiền', x.soTien)}<label>Danh mục<select name="danhMucId">${UI.luaChonDanhMuc('chi', x.danhMucId)}</select></label>
      <p class="phu">Bấm nút là ghi ngay một khoản chi của hôm nay.${moi ? '' : ' Sửa hoặc xóa nút không làm đổi các khoản đã ghi.'}</p>${UI.nutLuu()}
      ${moi ? '' : `<p></p><button type="button" class="nut xoa rong" data-lam="xoaNutNhanh" data-id="${MM.thoat(x.id)}">Xóa nút</button>`}</form>`);
  }
  UI.lam.themNutNhanh = () => bieuMau({ id: MM.taoId(), ten: '', soTien: null, danhMucId: 'muaSam' }, true);
  UI.lam.suaNutNhanh = (nut) => bieuMau(NV.nutNhanh().find((n) => n.id === nut.dataset.id), false);
  UI.lam.dsNutNhanh = () => UI.moTo(`<h2 id="toTen">Nút chi nhanh</h2>${UI.hangNutNhanh()}<p></p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);
  UI.gui.luuNutNhanh = async (d, f) => {
    await NV.luuNutNhanh({ id: f.dataset.id, ten: UI.canTen(d.ten), soTien: MM.docTien(d.soTien), danhMucId: d.danhMucId });
    UI.dongTo(); UI.ve(); UI.tin('Đã lưu nút chi nhanh.');
  };
  UI.lam.xoaNutNhanh = async (nut) => {
    const hoanTac = await NV.xoaNutNhanh(nut.dataset.id);
    UI.dongTo(); UI.ve(); UI.tin('Đã xóa nút. Các khoản đã ghi giữ nguyên.', { hoanTac });
  };
})();
