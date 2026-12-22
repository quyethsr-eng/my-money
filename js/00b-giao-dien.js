/* MY MONEY – chế độ sáng, tối. Nạp ở đầu trang để không nháy màu. Lựa chọn là tùy chọn nhỏ của từng máy nên để ở localStorage. */
(function () {
  'use strict';
  const KHOA = 'mymoney_giaoDien', may = matchMedia('(prefers-color-scheme: dark)');
  let chon = 'sang';
  try { chon = localStorage.getItem(KHOA) || 'sang'; } catch (e) { /* trình xem cấm lưu: dùng chế độ sáng */ }
  const ap = () => {
    const toi = chon === 'toi' || (chon === 'may' && may.matches);
    document.documentElement.toggleAttribute('data-toi', toi);
    document.querySelector('meta[name=theme-color]').content = toi ? '#0f1626' : '#f5f8fe';
  };
  window.MM_GIAO_DIEN = {
    chon: () => chon,
    dat(moi) { chon = moi; try { localStorage.setItem(KHOA, moi); } catch (e) { /* chỉ giữ đến khi đóng */ } ap(); },
    khiDoi(viec) { may.addEventListener('change', () => { if (chon === 'may') { ap(); viec(); } }); },
  };
  ap();
})();
