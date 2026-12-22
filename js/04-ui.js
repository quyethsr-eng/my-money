/* MY MONEY – khung giao diện: vẽ màn hình, hộp nhập, thông báo, phân phối thao tác bấm. */
(function () {
  'use strict';
  const MM = window.MM;
  const UI = (MM.UI = { man: {}, lam: {}, gui: {}, hienTai: 'homNay' });
  const $ = (s, goc = document) => goc.querySelector(s);
  UI.$ = $;

  // Hiện số tiền to; số rất dài thì thu nhỏ chữ để không tràn ô.
  UI.oSo = (mau, bt, nhan, chu, id) => `<div class="o-so ${mau}">${UI.bt(bt)}<span>${nhan}</span><b class="tien${chu.length > 16 ? ' gap' : chu.length > 14 ? ' nho' : chu.length > 12 ? ' vua' : ''}" id="${id}">${chu.length > 16 ? chu.replace(/\./g, '.<wbr>') : chu}</b></div>`;
  UI.chonKy = (truoc, giua, sau, lam) => `<div class="chon-ngay"><button type="button" data-lam="${lam}" data-n="-1" aria-label="${truoc[0]}"${truoc[1] ? ' disabled' : ''}>${UI.bt('trai')}</button><div>${giua}</div><button type="button" data-lam="${lam}" data-n="1" aria-label="${sau[0]}"${sau[1] ? ' disabled' : ''}>${UI.bt('phai')}</button></div>`;

  // Hai nút chuyển cách xem, đặt ngay dưới tiêu đề.
  UI.haiCheDo = (lam, ds, chon) => `<div class="hai-che-do">${ds.map(([v, t]) => `<button type="button" data-lam="${lam}" data-v="${v}" data-man="${v}" aria-pressed="${v === chon}">${t}</button>`).join('')}</div>`;

  UI.ve = () => {
    const daCaiDat = MM.D.thietLap.ngayBatDau;
    const ten = daCaiDat ? UI.hienTai : 'batDau';
    $('#day').hidden = !daCaiDat;
    $('#nutThem').hidden = !['tongQuan', 'lich', 'lichSu'].includes(ten);
    UI.boBieuDo();
    $('#man').innerHTML = UI.man[ten]();
    UI.dungBieuDo();
    document.querySelectorAll('nav button').forEach((b) => {
      if (b.dataset.man === (ten === 'lichSu' ? 'lich' : ten)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  };
  UI.lam.chuyen = (nut) => { $('#banIn').innerHTML = ''; UI.hienTai = nut.dataset.man; UI.ve(); scrollTo(0, 0); };

  // ----- Thông báo ngắn, có thể kèm nút Hoàn tác -----
  let hen = 0, viecHoanTac = null;
  UI.tin = (chu, { hoanTac = null, sai = false, nut = null } = {}) => {
    clearTimeout(hen);
    viecHoanTac = hoanTac;
    const o = $('#tin');
    o.className = sai ? 'sai' : '';
    o.innerHTML = `<span>${MM.thoat(chu)}</span>${nut ? `<button type="button" data-lam="${nut[1]}">${nut[0]}</button>` : hoanTac ? '<button type="button" data-lam="hoanTac">Hoàn tác</button>' : sai ? '<button type="button" data-lam="dongTin">Đóng</button>' : ''}`;
    $('#day').hidden = false;
    o.hidden = false;
    if (!sai) hen = setTimeout(UI.lam.dongTin, nut ? 15000 : hoanTac ? 8000 : 3500);
  };
  UI.lam.dongTin = () => { clearTimeout(hen); $('#tin').hidden = true; viecHoanTac = null; };
  UI.lam.hoanTac = async () => {
    const viec = viecHoanTac;
    if (!viec) return;
    UI.lam.dongTin();
    await viec();
    UI.ve();
    UI.tin('Đã hoàn tác.');
  };

  // ----- Hộp nhập -----
  UI.moTo = (html) => {
    const to = $('#to');
    to.innerHTML = html;
    to.scrollTop = 0;
    if (!to.open) to.showModal();
  };
  UI.dongTo = () => { const to = $('#to'); if (to.open) to.close(); to.innerHTML = ''; };
  UI.lam.dongTo = UI.dongTo;
  UI.hoi = ({ ten, chu, nut, gui, them = '' }) => UI.moTo(`<form data-gui="${gui}"><h2 id="toTen">${MM.thoat(ten)}</h2>${chu}${them}
    <p class="loi" role="alert"></p><div class="hai-nut"><button type="button" class="nut" data-lam="dongTo">Hủy</button><button class="nut xoa">${MM.thoat(nut)}</button></div></form>`);
  UI.nutLuu = (chu = 'Lưu') => `<p class="loi" role="alert"></p><div class="hai-nut"><button type="button" class="nut" data-lam="dongTo">Hủy</button><button class="nut chinh">${chu}</button></div>`;
  UI.oTien = (ten, nhan, giaTri, phu = '') => `<div class="nhap-tien"><label>${nhan}${phu ? ` <span class="phu">${phu}</span>` : ''}
    <input class="o-tien" name="${ten}" inputmode="numeric" autocomplete="off" maxlength="15" placeholder="0" value="${giaTri ? MM.so(giaTri) : ''}"></label>
    <button type="button" class="nut" data-lam="themBaSo" aria-label="Thêm ba số không">000</button></div>`;
  UI.lam.themBaSo = (nut) => {
    const o = $('input', nut.parentElement);
    const n = MM.docTien(o.value);
    if (n && n * 1000 <= MM.TIEN_TOI_DA) o.value = MM.so(n * 1000);
    o.focus();
  };
  UI.chonThu = (thu) => `<select name="thu">${MM.TEN_THU.slice(1).map((t, i) => `<option value="${i + 1}"${thu === i + 1 ? ' selected' : ''}>${t}</option>`).join('')}</select>`;

  // ----- Phân phối thao tác: chỉ chạy một việc tại một thời điểm nên bấm dồn không sinh việc trùng -----
  let ban = false;
  async function chay(viec, noiBaoLoi) {
    if (ban) return;
    ban = true;
    try { await viec(); }
    catch (e) {
      if (!e.choNguoiDung) console.error(e);
      const chu = e.choNguoiDung ? e.message : e.name === 'QuotaExceededError' ? 'Bộ nhớ máy đã đầy, chưa lưu được.' : `Chưa thực hiện được: ${e.message || e.name}`;
      const o = noiBaoLoi && $('.loi', noiBaoLoi);
      if (o) { o.textContent = chu; o.scrollIntoView({ block: 'nearest' }); } else { UI.ve(); UI.tin(chu, { sai: true }); }
    } finally { ban = false; }
  }
  document.addEventListener('click', (e) => {
    const nut = e.target.closest('[data-lam]');
    if (nut && !nut.disabled) chay(() => UI.lam[nut.dataset.lam](nut));
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const o = $('.loi', f);
    if (o) o.textContent = '';
    chay(() => UI.gui[f.dataset.gui](Object.fromEntries(new FormData(f)), f), f);
  });
  // Thêm dấu chấm hàng nghìn khi gõ, giữ con trỏ đúng chỗ.
  document.addEventListener('input', (e) => {
    const o = e.target;
    if (!o.classList.contains('o-tien')) return;
    const sau = o.value.slice(o.selectionStart).replace(/\D/g, '').length;
    const n = MM.docTien(o.value);
    o.value = n === null ? '' : MM.so(n);
    let vt = o.value.length;
    for (let c = 0; c < sau && vt > 0; ) { vt--; if (/\d/.test(o.value[vt])) c++; }
    o.setSelectionRange(vt, vt);
  });
  document.addEventListener('close', (e) => { if (e.target.id === 'to') e.target.innerHTML = ''; }, true);
})();
