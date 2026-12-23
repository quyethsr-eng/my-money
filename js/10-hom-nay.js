/* MY MONEY – màn hình "Ghi thu chi": trả lời khoản định kỳ bằng một chạm. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  UI.mucGhi = 'hangTuan'; // mục chi đang mở: 'hangTuan' hoặc 'phatSinh'
  UI.ngayXem = null; // null = hôm nay, để qua nửa đêm app tự sang ngày mới
  const ngayXem = () => UI.ngayXem || MM.homNayISO();
  const khoanTu = (nut) => MM.D.khoan.find((k) => k.id === nut.dataset.id);

  // Số tiền đang gõ dở ở từng hàng, để trả lời hàng này không làm mất số vừa sửa ở hàng khác.
  const goDo = new Map();
  document.addEventListener('input', (e) => { const f = e.target.closest('form[data-gui=ghiHang]'); if (f) goDo.set(`${f.dataset.id}|${f.dataset.ky}`, e.target.value); });
  document.addEventListener('focusin', (e) => { if (e.target.closest('form[data-gui=ghiHang]') && e.target.matches('.o-tien')) e.target.select(); });

  const HOI = { caPhe: 'Bạn đã uống cà phê hôm nay chứ?', anSang: 'Bạn có ăn sáng hôm nay không?' };
  UI.hangKhoan = hangKhoan;
  function hangKhoan(k, ngay) {
    const ky = NV.ky(k, ngay), tl = NV.traLoi(k.id, ky), muc = NV.muc(k, ky), id = MM.thoat(k.id), ten = MM.thoat(k.ten);
    const [co, khong, hoiKy] = NV.loi(k), dl = `data-id="${id}" data-ky="${ky}"`, hinh = UI.hinh(k.danhMucId, k.loai), dai = k.chuKy !== 'ngay';
    if (tl && tl.trangThai === 'da_ghi') {
      const g = NV.giaoDich(tl.giaoDichId);
      return `<section class="the khoan xong" data-khoan="${id}" data-tt="da_ghi">${hinh}<span><b>${ten}</b><small><span class="thu">✓ ${co}</span> <span class="tien ${k.loai}">${MM.tien(g.soTien)}</span>${dai ? ` ngày ${MM.ngayNgan(g.ngay)}` : ''}</small></span>
        <button type="button" class="lien-ket" data-lam="suaGiaoDich" data-id="${MM.thoat(g.id)}" aria-label="Sửa ${ten}">Sửa</button></section>`;
    }
    if (tl) {
      return `<section class="the khoan xong" data-khoan="${id}" data-tt="khong">${hinh}<span><b>${ten}</b><small>${khong}${tl.lyDo ? `: ${MM.thoat(tl.lyDo)}` : ''}</small></span>
        <button type="button" class="lien-ket" data-lam="traLoiLai" ${dl} aria-label="Trả lời lại ${ten}">Trả lời lại</button></section>`;
    }
    const nay = ngay === MM.homNayISO();
    const hoi = !dai ? (nay && HOI[k.id]) || 'Chưa trả lời' : NV.denHan(k, ky) ? MM.thoat(hoiKy) : k.chuKy === 'thang' ? `Đến hạn ${MM.ngayNgan(NV.ngayHan(k, ky))}` : `Dự kiến ${MM.TEN_THU[muc.thu]}`;
    const go = goDo.get(`${k.id}|${ky}`) ?? (muc.soTien ? MM.so(muc.soTien) : '');
    return `<form class="the khoan" data-gui="ghiHang" data-khoan="${id}" data-tt="chua" ${dl}>${hinh}<span class="ten"><b>${ten}</b><small>${hoi}</small></span>
      <button class="nut co" aria-label="${ten}: ${co}">${UI.bt('dau')} ${co}</button>
      <label class="o-sua"><input class="o-tien" name="soTien" inputmode="numeric" autocomplete="off" maxlength="15" placeholder="Nhập số tiền" aria-label="Số tiền ${ten}" value="${go}"><i>đ</i>${UI.bt('but')}</label>
      <button type="button" class="nut" data-lam="${k.loai === 'thu' ? 'chuaNhan' : 'khongPhatSinh'}" ${dl} aria-label="${ten}: ${khong}">${UI.bt('x')} ${khong}</button>
      ${muc.soTien2 ? `<button type="button" class="nut nhanh" data-lam="ghiNhanh" data-tien="${muc.soTien2}" ${dl}>${co} ${MM.tien(muc.soTien2)}</button>` : ''}<p class="loi" role="alert"></p></form>`;
  }

  function chiKhac(ngay) {
    const ds = NV.chiKhac(ngay), k = NV.CHI_KHAC, dl = `data-id="${k.id}" data-ky="${ngay}"`, khong = !ds.length && NV.traLoi(k.id, ngay);
    const nut = ds.length ? `<span class="tien chi">${MM.tien(NV.tong(ds).chi)}</span>`
      : khong ? `<button type="button" class="lien-ket" data-lam="traLoiLai" ${dl} aria-label="Trả lời lại Chi khác">Trả lời lại</button>`
        : `<button type="button" class="nut" data-lam="khongPhatSinh" ${dl}>${UI.bt('x')} Không có</button>`;
    const dm = MM.D.danhMuc.filter((d) => d.loai === 'chi' && d.nhom !== 'coDinh' && !d.an
      && !NV.khoanTrongNgay(ngay).some((x) => x.chuKy === 'thang' && x.danhMucId === d.id && x.ten === d.ten)); // đã có hàng hỏi hằng tháng ở trên, tránh ghi hai lần
    const hang = (d, loai) => `<button type="button" class="hang the" data-lam="themPhatSinh" data-loai="${loai}" data-dm="${MM.thoat(d.id)}">${UI.hinh(d.id, loai)}<span>${MM.thoat(d.ten)}</span>${UI.bt('phai')}</button>`;
    return `<section data-khoan="${k.id}" data-tt="${ds.length ? 'da_ghi' : khong ? 'khong' : 'chua'}"><div class="dau-the"><h2>${ds.length ? `Đã ghi ${ds.length} khoản khác` : khong ? '✓ Không có khoản khác' : 'Ghi thêm các khoản khác'}</h2>${nut}</div>
      ${ds.length ? `<div class="the">${ds.map((g) => UI.hangGiaoDich(g)).join('')}</div>` : ''}
      <div class="ds-dm">${dm.map((d) => hang(d, 'chi')).join('')}${hang({ id: 'thuPhatSinh', ten: 'Thu phát sinh' }, 'thu')}</div></section>`;
  }

  // Ở mục Chi hằng tuần chỉ còn một hàng hỏi phát sinh, để ghi xong một ngày thường không phải chuyển mục.
  function hoiPhatSinh(ngay) {
    const ds = NV.chiKhac(ngay), k = NV.CHI_KHAC, dl = `data-id="${k.id}" data-ky="${ngay}"`, khong = !ds.length && NV.traLoi(k.id, ngay);
    const phu = ds.length ? `Đã ghi ${ds.length} khoản, <span class="tien chi">${MM.tien(NV.tong(ds).chi)}</span>` : khong ? '✓ Không có' : 'Hiếu hỉ, mua sắm, điện, nước...';
    const nut = khong ? `<button type="button" class="nut" data-lam="traLoiLai" ${dl} aria-label="Trả lời lại Chi khác">Trả lời lại</button>`
      : ds.length ? '' : `<button type="button" class="nut" data-lam="khongPhatSinh" ${dl}>${UI.bt('x')} Không có</button>`;
    return `<section class="the hoi-ps" data-khoan="${k.id}" data-tt="${ds.length ? 'da_ghi' : khong ? 'khong' : 'chua'}">${UI.hinh('', 'chi')}<span><b>Khoản phát sinh</b><small>${phu}</small></span>
      <div class="hai-nut">${nut}<button type="button" class="nut" data-lam="mucGhi" data-v="phatSinh">${ds.length ? 'Xem' : `${UI.bt('them')} Ghi`}</button></div></section>`;
  }
  // Tiền điện, nước, internet: gợi ý tạo khoản hỏi hằng tháng, tự ẩn khi đã có khoản cùng tên.
  function goiYThang() {
    const co = new Set(MM.D.khoan.map((k) => k.ten.toLowerCase()));
    const ds = ['Tiền điện', 'Tiền nước', 'Internet'].filter((t) => !co.has(t.toLowerCase()));
    return `<div class="goi-y">${ds.map((t) => `<button type="button" class="nut" data-lam="themKhoanThang" data-ten="${t}">${UI.bt('them')} ${t}</button>`).join('')}<button type="button" class="nut" data-lam="themKhoanThang">${UI.bt('them')} Khoản khác</button></div>`;
  }
  function tongMuc(ngay) {
    if (UI.mucGhi === 'phatSinh') {
      const thang = ngay.slice(0, 7), n = NV.tong(NV.trongThang(thang).filter(NV.laPhatSinh)).chi;
      return `<section class="the tong-muc" id="tongPhatSinh"><div class="dong lon"><span>Phát sinh ${MM.thangHienThi(thang).toLowerCase()}</span><b class="tien chi">${MM.tien(n)}</b></div><p class="phu">Không tính vào mức chi hằng tuần.</p>${UI.thanhMucThang(thang)}<button type="button" class="hang lien-ket" data-lam="datMucThang">Đặt mức tháng cho từng loại</button></section>`;
    }
    const x = NV.nganSachTuan(ngay);
    return x.muc ? `<section class="the tong-muc" id="tongHangTuan">${UI.thanhMuc(`Tuần ${MM.ngayNgan(MM.dauTuan(ngay))} – ${MM.ngayNgan(MM.congNgay(MM.dauTuan(ngay), 6))}`, x)}</section>` : '';
  }

  // Khoản thu ghi được bất cứ ngày nào, nhiều lần trong tuần. Tổng của tuần gồm cả thu cố định đã xác nhận.
  function theThu(ngay) {
    const t = NV.tongKetTuan(MM.dauTuan(ngay)), so = t.ds.filter((g) => g.loai === 'thu').length;
    const tuan = t.cn >= MM.homNayISO() ? 'Tuần này' : `Tuần ${MM.ngayNgan(t.t2)} – ${MM.ngayNgan(t.cn)}`;
    const ds = MM.D.giaoDich.filter((g) => g.ngay === ngay && g.loai === 'thu' && !g.khoanId);
    return `<section class="the the-thu" id="theThu"><div class="dau-thu">${UI.hinh('', 'thu')}<span><b>Khoản thu</b><small>${so ? `${tuan}: <b class="tien thu" id="thuTuan">${MM.tien(t.thu)}</b>, ${so} khoản` : `${tuan} chưa ghi khoản thu nào`}</small></span>
      <button type="button" class="nut ghi-thu" data-lam="themPhatSinh" data-loai="thu" data-dm="thuPhatSinh">${UI.bt('them')} Ghi thu</button></div>${ds.map((g) => UI.hangGiaoDich(g)).join('')}</section>`;
  }

  UI.man.homNay = () => {
    const nay = MM.homNayISO(), ngay = ngayXem(), ds = NV.khoanTrongNgay(ngay);
    const theoNgay = ds.filter((k) => k.chuKy === 'ngay'), theoTuan = ds.filter((k) => k.chuKy === 'tuan' && k.loai === 'chi'), thuTuan = ds.filter((k) => k.chuKy === 'tuan' && k.loai === 'thu'), theoThang = ds.filter((k) => k.chuKy === 'thang');
    const trongNgay = MM.D.giaoDich.filter((g) => g.ngay === ngay);
    const xong = NV.xongNgay(ngay), dau = MM.dauTuan(ngay);
    const ten = ngay === nay ? 'Hôm nay' : ngay === MM.congNgay(nay, -1) ? 'Hôm qua' : MM.TEN_THU[MM.thu(ngay)];
    const nhom = (id, ten, cac) => (cac.length ? `<div class="dau-the"><h2>${ten}</h2></div><div id="${id}">${cac.map((k) => hangKhoan(k, ngay)).join('')}</div>` : '');
    const tenTuan = `${MM.ngayNgan(dau)} – ${MM.ngayNgan(MM.congNgay(dau, 6))}`, ngoaiMuc = NV.mucNganSach(ngay).soTien && !NV.mucNganSach(ngay).tinhXang;
    const phatSinh = NV.tong(trongNgay.filter(NV.laPhatSinh)).chi;
    return `${UI.tieuDe('Ghi thu chi')}${UI.canhBaoNoi()}${UI.dongNhac()}
      ${UI.chonKy(['Ngày trước', false], `<b>${ten}</b>, ${MM.ngayHienThi(ngay)}`, ['Ngày sau', ngay >= nay], 'doiNgay')}
      <button type="button" class="nut rong" id="nutChonNgay" data-lam="chonNgay">${UI.bt('but')} Ghi hoặc sửa ngày khác</button>
      <section class="bieu-ngu"><div><h2>${ngay === nay ? 'Hôm nay' : `Ngày ${MM.ngayNgan(ngay)}`} bạn đã chi những khoản nào?</h2>
        <p>${xong ? '<b id="xongNgay">✓ Đã ghi xong ngày này.</b>' : 'Xác nhận từng khoản bên dưới.'}<br>Tổng chi trong ngày: <b class="tien" id="chiNgay">${MM.tien(NV.tong(trongNgay).chi)}</b>${phatSinh ? `, phát sinh <b class="tien">${MM.tien(phatSinh)}</b>` : ''}</p></div>${UI.hinhBang}</section>
      ${theThu(ngay)}${thuTuan.length ? `<div id="theThuTuan">${thuTuan.map((k) => hangKhoan(k, ngay)).join('')}</div>` : ''}
      ${UI.haiCheDo('mucGhi', [['hangTuan', 'Chi hằng tuần'], ['phatSinh', 'Phát sinh']], UI.mucGhi)}${tongMuc(ngay)}
      ${UI.mucGhi === 'hangTuan' ? `<div id="theNgay">${theoNgay.map((k) => hangKhoan(k, ngay)).join('')}</div>
      ${nhom('theTuan', `Tuần ${tenTuan}${ngoaiMuc ? ' <small class="phu">ngoài mức tuần</small>' : ''}`, theoTuan)}${UI.saoLuuChuNhat(ngay)}${hoiPhatSinh(ngay)}`
    : `${nhom('theThang', `Hằng tháng, ${MM.thangHienThi(ngay.slice(0, 7)).toLowerCase()}`, theoThang)}
      ${ngay === nay ? UI.nutNhanh() : ''}${chiKhac(ngay)}
      <div class="dau-the"><h2>Thêm khoản hỏi hằng tháng</h2></div>${goiYThang()}`}
      ${UI.mucGhi === 'hangTuan' && UI.saoLuuChuNhat(ngay) ? '' : UI.nhacSaoLuu()}`;
  };

  UI.lam.mucGhi = (nut) => { UI.mucGhi = nut.dataset.v; UI.ve(); UI.$('.hai-che-do').scrollIntoView({ block: 'nearest' }); };
  UI.lam.doiNgay = (nut) => {
    const moi = MM.congNgay(ngayXem(), +nut.dataset.n), nay = MM.homNayISO();
    if (moi > nay) return;
    if (NV.truocBatDau(moi)) { UI.moGhiLui(moi); return; }
    UI.ngayXem = moi === nay ? null : moi;
    UI.ve();
  };

  // ----- Mở một ngày bất kỳ để ghi thêm hoặc sửa -----
  const tenNgay = (n) => `${MM.TEN_THU[MM.thu(n)]}, ${MM.ngayHienThi(n)}`;
  UI.lam.chonNgay = () => {
    const nay = MM.homNayISO();
    const hang = Array.from({ length: 7 }, (_, i) => MM.congNgay(nay, -i)).map((n) => {
      const t = NV.tong(MM.D.giaoDich.filter((g) => g.ngay === n));
      const chu = NV.truocBatDau(n) ? 'Trước ngày bắt đầu, vẫn ghi được' : NV.xongNgay(n) ? 'Đã ghi xong' : 'Chưa trả lời hết';
      return `<button type="button" class="hang" data-lam="xemNgay" data-ngay="${n}"><span>${n === nay ? 'Hôm nay' : tenNgay(n)}<small>${chu}</small></span><span class="hai-so">${t.thu ? `<b class="tien thu">+${MM.tien(t.thu)}</b>` : ''}${t.chi ? `<b class="tien chi">−${MM.tien(t.chi)}</b>` : ''}</span>${UI.bt('phai')}</button>`;
    }).join('');
    UI.moTo(`<form data-gui="chonNgay"><h2 id="toTen">Ghi hoặc sửa ngày nào?</h2><p class="phu">Mở ngày đó, rồi ghi thêm hoặc bấm vào khoản đã ghi để sửa, xóa.</p>${hang}
      <label>Ngày khác<input type="date" name="ngay" value="${ngayXem()}" max="${nay}"></label>${UI.nutLuu('Mở ngày này')}</form>`);
  };
  function moNgay(ngay) {
    if (NV.truocBatDau(ngay)) { UI.moGhiLui(ngay); return; }
    const loi = NV.kiemNgay(ngay);
    if (loi) throw Object.assign(new Error(loi), { choNguoiDung: true });
    UI.ngayXem = ngay === MM.homNayISO() ? null : ngay;
    UI.hienTai = 'homNay';
    UI.dongTo(); UI.ve(); scrollTo(0, 0);
  }
  UI.lam.xemNgay = (nut) => moNgay(nut.dataset.ngay);
  UI.gui.chonNgay = (d) => moNgay(d.ngay);

  // Ngày trước ngày bắt đầu: phải hỏi, vì số dư được tính từ ngày bắt đầu.
  UI.moGhiLui = (ngay) => {
    const t = MM.D.thietLap;
    UI.moTo(`<form data-gui="ghiLui" data-ngay="${ngay}"><h2 id="toTen">Ghi từ ${tenNgay(ngay)}?</h2>
      <p>App đang tính từ ngày ${MM.ngayHienThi(t.ngayBatDau)}. Bấm đồng ý để tính từ ${MM.ngayHienThi(ngay)}. Giao dịch đã ghi giữ nguyên.</p>
      ${UI.oTien('soDu', `Số tiền bạn có vào đầu ngày ${MM.ngayNgan(ngay)}`, t.soDuBanDau)}
      <p class="phu">Các khoản ghi thêm sẽ làm số dư thay đổi. Số tiền này sửa lại được trong Cài đặt, mục Số dư ban đầu.</p>${UI.nutLuu('Đồng ý')}</form>`);
  };
  UI.gui.ghiLui = async (d, f) => {
    const { ngay } = f.dataset;
    await NV.luiNgayBatDau(ngay, MM.docTien(d.soDu) || 0);
    moNgay(ngay);
    UI.tin(`Đã tính từ ngày ${MM.ngayHienThi(ngay)}.`);
  };
  const hoanTacGhi = (id) => () => NV.xoaGiaoDich(id);
  UI.lam.ghiNhanh = async (nut) => {
    const k = khoanTu(nut), { ky } = nut.dataset, soTien = +nut.dataset.tien;
    const id = await NV.ghiKhoan(k, ky, { soTien, ngay: ngayXem() });
    UI.ve();
    UI.tin(`${k.ten}: đã ghi ${MM.tien(soTien)}.${NV.canhBaoNganSach(NV.giaoDich(id))}`, { hoanTac: hoanTacGhi(id) });
  };
  UI.gui.ghiHang = async (d, f) => {
    const k = khoanTu(f), { ky } = f.dataset, soTien = MM.docTien(d.soTien);
    // Tuần, tháng đã qua: phải hỏi ngày thực tế, nên mở hộp nhập đầy đủ.
    if (k.chuKy !== 'ngay' && ky < NV.ky(k, MM.homNayISO())) { moGhiKhoan(k, ky, soTien); return; }
    const id = await NV.ghiKhoan(k, ky, { soTien, ngay: ngayXem() });
    goDo.delete(`${k.id}|${ky}`);
    UI.ve();
    UI.tin(`${k.ten}: đã ghi ${MM.tien(soTien)}.${NV.canhBaoNganSach(NV.giaoDich(id))}`, { hoanTac: hoanTacGhi(id) });
  };
  UI.lam.khongPhatSinh = async (nut) => {
    const { ky } = nut.dataset, k = nut.dataset.id === NV.CHI_KHAC.id ? NV.CHI_KHAC : khoanTu(nut);
    await NV.khongPhatSinh(k, ky);
    UI.ve();
    UI.tin(`${k.ten}: ${NV.loi(k)[1].toLowerCase()}`, { hoanTac: () => NV.boKhongPhatSinh(k.id, ky) });
  };
  UI.lam.traLoiLai = async (nut) => { await NV.boKhongPhatSinh(nut.dataset.id, nut.dataset.ky); UI.ve(); };

  UI.lam.chuaNhan = (nut) => {
    const k = khoanTu(nut);
    UI.moTo(`<form data-gui="chuaNhan" data-id="${MM.thoat(k.id)}" data-ky="${nut.dataset.ky}"><h2 id="toTen">${MM.thoat(k.ten)}: chưa nhận</h2><p>Khoản này không cộng vào số dư. Khi nhận được tiền, bấm "Trả lời lại".</p>
      <label>Lý do <span class="phu">(không bắt buộc)</span><input name="lyDo" maxlength="200" autocomplete="off"></label>${UI.nutLuu('Ghi là chưa nhận')}</form>`);
  };
  UI.gui.chuaNhan = async (d, f) => {
    const k = MM.D.khoan.find((x) => x.id === f.dataset.id), { ky } = f.dataset;
    await NV.khongPhatSinh(k, ky, d.lyDo.trim());
    UI.dongTo(); UI.ve();
    UI.tin(`${k.ten}: chưa nhận`, { hoanTac: () => NV.boKhongPhatSinh(k.id, ky) });
  };

  UI.moGhiKhoan = moGhiKhoan;
  function moGhiKhoan(k, ky, soTien) {
    UI.moTo(`<form data-gui="ghiKhoan" data-id="${MM.thoat(k.id)}" data-ky="${ky}"><h2 id="toTen">${MM.thoat(k.ten)}</h2>
      ${UI.oTien('soTien', k.loai === 'thu' ? 'Số tiền thực nhận' : 'Số tiền thực chi', soTien)}
      <label>Ngày ${k.loai} thực tế <span class="phu">(${k.chuKy === 'ngay' ? 'khoản theo ngày, không đổi ngày' : `tính cho ${k.chuKy === 'thang' ? MM.thangHienThi(ky.slice(0, 7)).toLowerCase() : `tuần ${MM.ngayNgan(ky)} – ${MM.ngayNgan(MM.congNgay(ky, 6))}`}`})</span><input type="date" name="ngay" value="${ngayXem()}" max="${MM.homNayISO()}"${k.chuKy === 'ngay' ? ' readonly' : ''}></label>${UI.oNgayCu}
      <label>Ghi chú <input name="ghiChu" maxlength="200" autocomplete="off"></label>${UI.nutLuu('Ghi nhận')}</form>`);
    const o = UI.$('#to .o-tien'); o.focus(); o.select();
  }
  UI.gui.ghiKhoan = async (d, f) => {
    const k = MM.D.khoan.find((x) => x.id === f.dataset.id), soTien = MM.docTien(d.soTien), ky = f.dataset.ky;
    if (k.chuKy === 'ngay') d.ngay = ky;
    const traLai = await UI.luiKhiLuu(d.ngay, soTien);
    const id = await NV.ghiKhoan(k, ky, { soTien, ngay: d.ngay, ghiChu: d.ghiChu.trim() });
    UI.dongTo(); UI.ve();
    UI.tin(`${k.ten}: đã ghi ${MM.tien(soTien)}.${NV.canhBaoNganSach(NV.giaoDich(id))}`, { hoanTac: async () => { await NV.xoaGiaoDich(id); await traLai(); } });
  };
})();
