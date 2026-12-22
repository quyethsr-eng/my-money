/* MY MONEY – biểu mẫu thu chi phát sinh, sửa và xóa giao dịch. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;

  UI.hangGiaoDich = (g, coNgay) => {
    const dm = NV.danhMuc(g.danhMucId), kh = g.khoanId && MM.D.khoan.find((k) => k.id === g.khoanId);
    const phu = [coNgay === true ? (g.ngay === MM.homNayISO() ? 'Hôm nay' : MM.ngayHienThi(g.ngay)) : '', g.noiDung, g.ghiChu, kh && kh.chuKy !== 'ngay' && NV.ky(kh, g.ngay) !== g.ky ? (kh.chuKy === 'thang' ? `cho ${MM.thangHienThi(g.ky.slice(0, 7)).toLowerCase()}` : `cho tuần ${MM.ngayNgan(g.ky)}`) : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="hang" data-lam="suaGiaoDich" data-id="${MM.thoat(g.id)}">${UI.hinh(dm.id, g.loai)}<span>${MM.thoat(dm.ten)}${phu ? `<small>${MM.thoat(phu)}</small>` : ''}</span><span class="tien ${g.loai}">${g.loai === 'thu' ? '+' : '−'}${MM.tien(g.soTien)}</span></button>`;
  };
  // Danh mục của khoản cố định xếp cuối, để không vô tình ghi thêm một lần cà phê, xăng đã trả lời ở bảng hôm nay.
  const coDinh = (d) => d.nhom === 'coDinh' || d.id === 'thuCoDinh';
  const luaChon = UI.luaChonDanhMuc = (loai, chon) => MM.D.danhMuc.filter((d) => d.loai === loai && (!d.an || d.id === chon))
    .sort((a, b) => coDinh(a) - coDinh(b) || a.thuTu - b.thuTu)
    .map((d) => `<option value="${MM.thoat(d.id)}"${d.id === chon ? ' selected' : ''}>${MM.thoat(d.ten)}</option>`).join('');

  // Chọn ngày trước ngày bắt đầu: báo ngay dưới ô ngày, bấm Lưu mới dời ngày bắt đầu.
  UI.oNgayCu = '<p class="phu" id="ngayCu" role="status" hidden></p>';
  document.addEventListener('change', (e) => {
    const o = UI.$('#ngayCu');
    if (!o || e.target.name !== 'ngay') return;
    o.hidden = !NV.truocBatDau(e.target.value);
    o.textContent = o.hidden ? '' : `Ngày này trước ngày bắt đầu ${MM.ngayHienThi(MM.D.thietLap.ngayBatDau)}. Khi lưu, app sẽ tính từ ${MM.ngayHienThi(e.target.value)} và số dư đổi theo khoản này.`;
  });
  UI.luiKhiLuu = async (ngay, soTien) => {
    if (!NV.truocBatDau(ngay)) return async () => {};
    const loi = NV.kiemTien(soTien);
    if (loi) throw Object.assign(new Error(loi), { choNguoiDung: true });
    return NV.luiNgayBatDau(ngay);
  };

  const tenGhi = (loai) => (loai === 'thu' ? 'Ghi khoản thu' : 'Ghi khoản chi');
  function bieuMau(g, moi) {
    const kh = g.khoanId && MM.D.khoan.find((k) => k.id === g.khoanId);
    const khoaNgay = kh && kh.chuKy === 'ngay';
    UI.moTo(`<form data-gui="${moi ? 'themGiaoDich' : 'suaGiaoDich'}" data-id="${MM.thoat(g.id)}"><h2 id="toTen">${moi ? tenGhi(g.loai) : kh ? `Sửa: ${MM.thoat(kh.ten)}` : 'Sửa giao dịch'}</h2>
      ${kh ? '' : `<fieldset class="loai" aria-label="Loại">${['chi', 'thu'].map((l) => `<label><input type="radio" name="loai" value="${l}"${g.loai === l ? ' checked' : ''}><span>${l === 'chi' ? 'Chi' : 'Thu'}</span></label>`).join('')}</fieldset>`}
      ${UI.oTien('soTien', 'Số tiền', g.soTien)}
      ${kh ? '' : `<label>Danh mục<select name="danhMucId">${luaChon(g.loai, g.danhMucId)}</select></label>`}
      <label>Ngày ${khoaNgay ? '<span class="phu">(khoản theo ngày, không đổi ngày)</span>' : ''}<input type="date" name="ngay" value="${g.ngay}" max="${MM.homNayISO()}"${khoaNgay ? ' disabled' : ''}></label>${UI.oNgayCu}
      ${kh ? '' : `<label>Nội dung <input name="noiDung" maxlength="100" autocomplete="off" value="${MM.thoat(g.noiDung)}"></label>`}
      <label>Ghi chú <input name="ghiChu" maxlength="200" autocomplete="off" value="${MM.thoat(g.ghiChu)}"></label>
      ${UI.nutLuu()}${moi ? '' : `<p></p><button type="button" class="nut xoa rong" data-lam="hoiXoaGiaoDich" data-id="${MM.thoat(g.id)}">Xóa giao dịch</button>`}</form>`);
    if (moi) UI.$('#to .o-tien').focus();
  }
  document.addEventListener('change', (e) => {
    if (e.target.name !== 'loai' || !e.target.closest('#to')) return;
    if (e.target.form.dataset.gui === 'themGiaoDich') UI.$('#toTen').textContent = tenGhi(e.target.value);
    const o = UI.$('#to [name=danhMucId]');
    if (o) o.innerHTML = luaChon(e.target.value, '');
  });

  // Bấm từ một danh mục thì chọn sẵn danh mục đó.
  UI.lam.themPhatSinh = (nut) => bieuMau({
    id: MM.taoId(), loai: nut.dataset.loai || 'chi', soTien: null, danhMucId: nut.dataset.dm || '', noiDung: '', ghiChu: '',
    ngay: (UI.hienTai === 'homNay' && UI.ngayXem) || (UI.hienTai === 'lich' && UI.ngayLich) || MM.homNayISO(),
  }, true);
  UI.lam.suaGiaoDich = (nut) => { const g = NV.giaoDich(nut.dataset.id); if (g) bieuMau(g, false); };

  const doc = (d) => ({ loai: d.loai, soTien: MM.docTien(d.soTien), ngay: d.ngay, danhMucId: d.danhMucId, noiDung: d.noiDung?.trim(), ghiChu: d.ghiChu.trim() });
  UI.gui.themGiaoDich = async (d, f) => {
    const g = doc(d), id = f.dataset.id;
    const traLai = await UI.luiKhiLuu(g.ngay, g.soTien);
    await NV.themGiaoDich(id, g);
    UI.dongTo(); UI.ve();
    UI.tin(`${NV.danhMuc(g.danhMucId).ten}: đã ghi ${MM.tien(g.soTien)}.${NV.canhBaoNganSach(NV.giaoDich(id))}`, { hoanTac: async () => { await NV.xoaGiaoDich(id); await traLai(); } });
  };
  UI.gui.suaGiaoDich = async (d, f) => {
    const cu = NV.giaoDich(f.dataset.id);
    const g = doc(d);
    await UI.luiKhiLuu(g.ngay, g.soTien);
    await NV.suaGiaoDich(f.dataset.id, { ...g, ngay: g.ngay || (cu && f.elements.ngay.disabled ? cu.ngay : '') });
    UI.dongTo(); UI.ve(); UI.tin(`Đã lưu thay đổi.${NV.canhBaoNganSach(NV.giaoDich(f.dataset.id))}`);
  };
  UI.lam.hoiXoaGiaoDich = (nut) => {
    const g = NV.giaoDich(nut.dataset.id);
    UI.hoi({
      ten: 'Xóa giao dịch này?', nut: `Xóa ${MM.tien(g.soTien)}`, gui: 'xoaGiaoDich',
      chu: `<p>${MM.thoat(NV.danhMuc(g.danhMucId).ten)}, ${MM.tien(g.soTien)}, ngày ${MM.ngayHienThi(g.ngay)}.${g.khoanId ? ' Khoản này sẽ trở về "Chưa trả lời".' : ''}</p>`,
    });
    UI.$('#to form').dataset.id = g.id;
  };
  UI.gui.xoaGiaoDich = async (_, f) => {
    const hoanTac = await NV.xoaGiaoDich(f.dataset.id);
    UI.dongTo(); UI.ve(); UI.tin('Đã xóa giao dịch.', { hoanTac });
  };
})();
