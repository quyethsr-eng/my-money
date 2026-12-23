/* MY MONEY – trung tâm nhắc việc: chuông, thẻ nhắc, rà soát. Chỉ nhắc khi app đang mở. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const TOI_DA = 10;
  let tuMan = 'homNay', xemHet = false;

  UI.chuong = () => {
    const n = NV.canNhac().length;
    return `<button type="button" class="chuong" data-lam="moNhacViec" aria-label="Nhắc việc${n ? `, ${n} việc` : ''}">${UI.bt('chuong')}${n ? `<b id="soNhac">${n}</b>` : ''}</button>`;
  };
  UI.tieuDe = (ten) => `<header class="tieu-de"><h1>${ten}</h1>${UI.chuong()}</header>`;
  UI.dongNhac = () => {
    const ds = NV.canNhac();
    return ds.length ? `<button type="button" class="dong-nhac" data-lam="moNhacViec">${UI.bt('chuong')}<span>${MM.thoat(ds[0].chu)}${ds.length > 1 ? ` <small>và ${ds.length - 1} việc khác</small>` : ''}</span>${UI.bt('phai')}</button>` : '';
  };

  const nutHoan = (v) => (v.hoanDen ? `<p class="phu">Đã hoãn đến ${MM.gioHienThi(v.hoanDen)}.</p>`
    : `<button type="button" class="nut rong" data-lam="hoanNhac" data-id="${MM.thoat(v.id)}">Nhắc sau 1 giờ</button>`);
  const dongMo = (ngay, ten, phu, muc = 'hangTuan') => `<button type="button" class="hang" data-lam="moNgay" data-muc="${muc}" data-ngay="${ngay}"><span>${ten}<small>${phu}</small></span>${UI.bt('phai')}</button>`;
  const cuoiKy = (k, ky) => { const c = NV.cuoiKy(k, ky), nay = MM.homNayISO(); return c > nay ? nay : c; };
  const nhomNo = (ten, ds, ve) => (ds.length ? `<h3>${ten} (${ds.length})</h3>${(xemHet ? ds : ds.slice(0, TOI_DA)).map(ve).join('')}${ds.length > TOI_DA && !xemHet ? `<button type="button" class="hang lien-ket" data-lam="xemHetNo">Xem thêm ${ds.length - TOI_DA} mục cũ hơn</button>` : ''}` : '');

  function danhSachNo() {
    const no = NV.conNo();
    const dongNgay = (x) => dongMo(x.ngay, `${MM.TEN_THU[MM.thu(x.ngay)]}, ${MM.ngayHienThi(x.ngay)}`, x.trong ? 'Chưa ghi gì' : `Thiếu: ${x.thieu.map(MM.thoat).join(', ')}`);
    const dongKy = (x) => dongMo(cuoiKy(x.khoan, x.ky), MM.thoat(x.khoan.ten), `${x.khoan.chuKy === 'thang' ? MM.thangHienThi(x.ky.slice(0, 7)) : `Tuần ${MM.ngayNgan(x.ky)} – ${MM.ngayNgan(MM.congNgay(x.ky, 6))}`}${x.lyDo ? `. ${MM.thoat(x.lyDo)}` : ''}`, x.khoan.chuKy === 'thang' ? 'phatSinh' : 'hangTuan');
    return (nhomNo('Ngày chưa có dữ liệu', no.ngay.filter((x) => x.trong), dongNgay)
      + nhomNo('Ngày còn thiếu khoản', no.ngay.filter((x) => !x.trong), dongNgay)
      + nhomNo('Khoản chi chưa xác nhận', no.chi, dongKy)
      + nhomNo('Khoản thu chưa xác nhận', no.thu, dongKy)
      + nhomNo('Khoản thu đã báo chưa nhận', no.chuaNhan, dongKy)) || '<p class="thu"><b>✓ Không còn khoản nào thiếu.</b></p>';
  }

  function theNhac(v) {
    const nay = MM.homNayISO();
    if (v.loai === 'khoan') return `<section data-nhac="${MM.thoat(v.id)}"><div class="dau-the"><h2>${MM.thoat(v.chu)}</h2></div>${UI.hangKhoan(v.khoan, nay)}${v.khoan.id === 'xang' ? UI.saoLuuChuNhat(nay) : ''}${nutHoan(v)}</section>`;
    if (v.loai === 'chiTieu') {
      const ds = NV.khoanTrongNgay(nay).filter((k) => k.chuKy === 'ngay').map((k) => [k.ten, !!NV.traLoi(k.id, nay)]);
      ds.push(['Chi khoản khác', NV.chiKhac(nay).length > 0 || !!NV.traLoi(NV.CHI_KHAC.id, nay)]);
      const chi = NV.tong(MM.D.giaoDich.filter((g) => g.ngay === nay)).chi;
      return `<section class="the" data-nhac="${MM.thoat(v.id)}"><h2>${v.chu}</h2>${ds.map(([ten, xong]) => `<div class="dong"><span>${MM.thoat(ten)}</span><b class="${xong ? 'thu' : 'chi'}">${xong ? '✓ Đã trả lời' : 'Chưa trả lời'}</b></div>`).join('')}
        <div class="dong"><span>Tổng chi đã ghi hôm nay</span><b class="tien chi">${MM.tien(chi)}</b></div>
        <p><button type="button" class="nut chinh rong" data-lam="moNgay" data-ngay="${nay}">Cập nhật ngay</button></p>${nutHoan(v)}</section>`;
    }
    return `<section class="the" data-nhac="${MM.thoat(v.id)}"><h2>${v.chu}</h2><p class="phu">Bấm từng dòng để bổ sung. App không tự ghi thay bạn.</p>${danhSachNo()}
      <p></p><p><button type="button" class="nut chinh rong" data-lam="xongRaSoat" data-moc="${v.moc}">Hoàn thành rà soát</button></p>${nutHoan(v)}</section>`;
  }

  UI.man.nhacViec = () => {
    const ds = NV.viecNhac(), dang = ds.filter((v) => !v.hoanDen), hoan = ds.filter((v) => v.hoanDen), coRaSoat = ds.some((v) => v.loai === 'raSoat');
    return `<div class="chon-ngay"><button type="button" data-lam="dongNhacViec" aria-label="Quay lại">${UI.bt('trai')}</button><h1>Nhắc việc</h1><span></span></div>
      ${dang.map(theNhac).join('') || '<p class="the giua"><b class="thu">✓ Không có việc nào cần nhắc lúc này.</b></p>'}
      ${hoan.length ? `<div class="dau-the"><h2>Đang hoãn</h2></div>${hoan.map(theNhac).join('')}` : ''}
      ${coRaSoat ? '' : `<section class="the" id="conNo"><h2>Còn chưa xác nhận</h2>${danhSachNo()}</section>`}
      <p class="phu giua">Nhắc chi tiêu lúc ${NV.gioNhac()} hằng ngày. Rà soát tiếp theo: ${NV.gioNhac()} ngày ${MM.ngayHienThi(NV.mocRaSoat().sau)}.<br>App chỉ nhắc khi đang mở.</p>`;
  };

  UI.lam.moNhacViec = () => { if (UI.hienTai !== 'nhacViec') tuMan = UI.hienTai; UI.lam.dongTin(); xemHet = false; UI.ngayXem = null; UI.hienTai = 'nhacViec'; UI.ve(); scrollTo(0, 0); };
  UI.lam.dongNhacViec = () => { UI.hienTai = tuMan; UI.ve(); scrollTo(0, 0); };
  UI.lam.moNgay = (nut) => { UI.mucGhi = nut.dataset.muc || 'hangTuan'; const n = nut.dataset.ngay; UI.ngayXem = n === MM.homNayISO() ? null : n; UI.hienTai = 'homNay'; UI.ve(); scrollTo(0, 0); };
  UI.lam.xemHetNo = () => { xemHet = true; UI.ve(); };
  UI.lam.hoanNhac = async (nut) => { await NV.hoanNhac(nut.dataset.id); UI.ve(); UI.tin('Sẽ nhắc lại sau 1 giờ nếu app đang mở.'); };
  UI.lam.xongRaSoat = async (nut) => { await NV.xongRaSoat(nut.dataset.moc); UI.ve(); UI.tin(`Đã rà soát xong. Lần sau: ${MM.ngayHienThi(NV.mocRaSoat().sau)}.`); };

  // Gọi định kỳ khi app đang mở: việc vừa đến hạn thì báo đúng một lần.
  let daBao = null;
  UI.kiemNhac = () => {
    const ds = NV.canNhac(), moi = daBao ? ds.filter((v) => !daBao.has(v.id)) : [];
    const doi = daBao && (moi.length || ds.length !== daBao.size);
    daBao = new Set(ds.map((v) => v.id));
    const dangGo = document.activeElement && document.activeElement.matches('#man input');
    if (doi && !dangGo) UI.ve();
    if (moi.length) UI.tin(moi[0].chu, { nut: ['Xem', 'moNhacViec'] });
  };
})();
