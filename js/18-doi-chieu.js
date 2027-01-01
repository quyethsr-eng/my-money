/* MY MONEY – hộp đối chiếu số dư với tiền thật, thẻ dự báo cuối tháng. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const coDau = (n) => (n > 0 ? '+' : '') + MM.tien(n);
  const dong = (ten, gt, lop = '') => `<div class="dong"><span>${ten}</span><b class="tien ${lop}">${gt}</b></div>`;
  let cho = null; // lần đối chiếu đang chờ xác nhận

  UI.lam.doiChieu = () => {
    const ds = [...NV.dieuChinh()].reverse();
    UI.moTo(`<form data-gui="xemChenh"><h2 id="toTen">Đối chiếu số dư</h2>${dong('Số dư trong app', MM.tien(NV.soDu(MM.homNayISO())))}<p></p>
      ${UI.oTien('thucTe', 'Số tiền thực có', null, 'tiền mặt và tài khoản')}${UI.nutLuu('So sánh')}</form>
      ${ds.length ? `<h3>Đã điều chỉnh</h3>${ds.map((x) => `<div class="hang"><span>${MM.ngayHienThi(x.ngay)}<small>Tiền thật lúc đó: ${MM.tien(x.thucTe)}</small></span><b class="tien">${coDau(x.soTien)}</b><button type="button" class="lien-ket" data-lam="xoaDieuChinh" data-id="${MM.thoat(x.id)}" aria-label="Xóa điều chỉnh ${coDau(x.soTien)} ngày ${MM.ngayHienThi(x.ngay)}">Xóa</button></div>`).join('')}` : ''}`);
    UI.$('#to .o-tien').focus();
  };
  UI.gui.xemChenh = (d) => {
    const thucTe = MM.docTien(d.thucTe), soDu = NV.soDu(MM.homNayISO());
    if (thucTe === null) throw Object.assign(new Error('Nhập số tiền thực có.'), { choNguoiDung: true });
    if (thucTe > MM.TIEN_TOI_DA) throw Object.assign(new Error('Số tiền quá lớn.'), { choNguoiDung: true });
    const soTien = thucTe - soDu;
    if (!soTien) { UI.dongTo(); UI.tin('Số dư khớp với tiền thật.'); return; }
    cho = { id: MM.taoId(), thucTe, soTien };
    UI.moTo(`<form data-gui="ghiDieuChinh"><h2 id="toTen">${soTien > 0 ? 'Tiền thật nhiều hơn' : 'Tiền thật ít hơn'} ${MM.tien(Math.abs(soTien))}</h2>
      ${dong('Số dư trong app', MM.tien(soDu))}${dong('Tiền thực có', MM.tien(thucTe))}${dong('Chênh lệch', coDau(soTien), soTien > 0 ? 'thu' : 'chi')}
      <p class="phu" style="margin-top:10px">Nếu nhớ ra khoản quên ghi, hãy bấm Hủy rồi ghi khoản đó. Khoản điều chỉnh chỉ sửa số dư, không tính vào tổng thu, tổng chi.</p>${UI.nutLuu('Ghi điều chỉnh')}</form>`);
  };
  UI.gui.ghiDieuChinh = async () => {
    const x = cho;
    await NV.ghiDieuChinh(x.id, x);
    UI.dongTo(); UI.ve();
    UI.tin(`Đã điều chỉnh ${coDau(x.soTien)}. Số dư: ${MM.tien(NV.soDu(MM.homNayISO()))}.`, { hoanTac: () => NV.xoaDieuChinh(x.id) });
  };
  UI.lam.xoaDieuChinh = async (nut) => {
    const hoanTac = await NV.xoaDieuChinh(nut.dataset.id);
    UI.dongTo(); UI.ve(); UI.tin('Đã xóa khoản điều chỉnh.', { hoanTac });
  };

  // Thẻ tiền của tháng: dư tháng trước chuyển sang + thu − chi = còn lại. Chỉ để xem, không tạo giao dịch.
  UI.theChuyenSang = (thang) => {
    const x = NV.chuyenSang(thang), t = x.thangTruoc, nay = thang === MM.homNayISO().slice(0, 7);
    const dc = (n, id = '') => (n ? `<div class="dong"><span>Điều chỉnh số dư</span><b class="tien"${id}>${coDau(n)}</b></div>` : '');
    return `<section class="the" id="theChuyenSang"><div class="dau-the"><h2>Tiền chi tiêu ${MM.thangHienThi(thang).toLowerCase()}</h2></div>
      <div class="dong chuyen-sang"><b>${x.ten}</b><b class="tien ${x.soTien < 0 ? 'chi' : 'thu'}" id="dauThang">${MM.tien(x.soTien)}</b><small>${t ? `Tự tính đến hết ngày ${MM.ngayHienThi(x.tinhDen)}, không cần nhập tay` : `Đã nhập khi bắt đầu dùng app, ${MM.ngayHienThi(MM.D.thietLap.ngayBatDau)}`}</small></div>
      ${dong('Thu trong tháng', coDau(x.thu))}${dc(x.dieuChinh, ' id="dieuChinhThang"')}
      <div class="dong"><span>Tổng tiền để chi</span><b class="tien" id="csDuocChi">${MM.tien(x.duocChi)}</b></div>${dong('Đã chi', MM.tien(-x.chi))}
      <div class="dong lon"><span>${nay ? 'Còn lại' : 'Còn lại cuối tháng'}</span><b class="tien ${x.con < 0 ? 'chi' : 'thu'}" id="csCon">${MM.tien(x.con)}</b></div>
      ${t ? `<details><summary>${x.soTien < 0 ? 'Khoản thiếu' : 'Tiền dư'} này từ đâu?</summary>${dong(`Đầu ${MM.thangHienThi(t.thang).toLowerCase()}`, MM.tien(t.dau))}${dong('Thu trong tháng đó', coDau(t.thu))}${dong('Chi trong tháng đó', MM.tien(-t.chi))}${dc(t.dieuChinh)}${dong('Chuyển sang', MM.tien(x.soTien))}
      <p class="phu">Đừng ghi thêm khoản thu cho số tiền này, vì sẽ bị cộng hai lần. Sửa giao dịch tháng trước thì số chuyển sang tự đổi theo. Mức chi hằng tuần không đổi.</p></details>` : ''}</section>`;
  };
  // Thẻ gọn ở màn Lịch, Danh sách: tiền dư chuyển sang và số còn lại đến hết ngày đang xem (ngay rỗng = cả tháng).
  UI.hangChuyenSang = (thang, ngay = null) => {
    const x = NV.chuyenSang(thang), con = ngay ? NV.soDu(ngay) : x.con, nay = MM.homNayISO();
    const ten = ngay ? (ngay === nay ? 'Còn lại hôm nay' : `Còn lại hết ngày ${MM.ngayNgan(ngay)}`) : thang === nay.slice(0, 7) ? 'Còn lại' : 'Còn lại cuối tháng';
    return `<section class="the" id="hangChuyenSang"><div class="dong chuyen-sang"><b>${x.ten}</b><b class="tien ${x.soTien < 0 ? 'chi' : 'thu'}">${MM.tien(x.soTien)}</b><small>${x.thangTruoc ? 'Đã tự cộng vào tiền để chi tháng này, không cần nhập tay' : 'Đã nhập khi bắt đầu dùng app'}</small></div>
      <div class="dong lon"><span>${ten}</span><b class="tien ${con < 0 ? 'chi' : 'thu'}" id="lichCon">${MM.tien(con)}</b></div></section>`;
  };

  UI.theDuBao = () => {
    const x = NV.duBao(), khung = (ruot) => `<section class="the" id="theDuBao"><div class="dau-the"><h2>Dự báo cuối tháng</h2><span class="phu">ước tính</span></div>${ruot}</section>`;
    if (!x.du) return khung(`<p class="phu">Chưa đủ dữ liệu. Cần ít nhất ${NV.SO_NGAY_DU_BAO} ngày và có khoản chi trong tháng này.</p>`);
    const thieu = x.soDuCuoi < 0;
    return khung(`<div class="dong lon"><span>Số dư dự kiến ngày ${MM.ngayNgan(x.cuoi)}</span><b class="tien${thieu ? ' chi' : ''}" id="dbCuoi">${MM.tien(x.soDuCuoi)}</b></div>
      ${x.conLai ? `<div class="dong lon"><span>${x.moiNgay > 0 ? 'Còn dùng được mỗi ngày' : 'Không còn tiền để chi thêm'}</span>${x.moiNgay > 0 ? `<b class="tien" id="dbNgay">${MM.tien(x.moiNgay)}/ngày</b>` : ''}</div>` : ''}
      <details><summary>Cách tính</summary>${dong('Số dư hiện tại', MM.tien(x.soDu))}${dong('Thu định kỳ chưa nhận', coDau(x.thu))}${dong('Chi định kỳ chưa trả', MM.tien(-x.chi))}${dong(`Chi hằng ngày, ${x.conLai} ngày còn lại`, MM.tien(-x.chiNgay))}
      <p class="phu">Chi hằng ngày lấy bình quân ${x.soNgay} ngày đã qua trong tháng, gồm cả khoản phát sinh. Khoản chưa xác nhận chỉ dùng để ước tính, không cộng vào số dư.${x.chuaCoMuc.length ? ` Chưa tính vì chưa đặt mức tiền: ${x.chuaCoMuc.map(MM.thoat).join(', ')}.` : ''}</p></details>`);
  };
})();
