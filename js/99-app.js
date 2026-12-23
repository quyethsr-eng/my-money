/* MY MONEY – khởi động, đồng bộ giữa các tab, cập nhật phiên bản. */
(function () {
  'use strict';
  const MM = window.MM, { UI, kho } = MM;
  window.MM_GIAO_DIEN.khiDoi(() => { if (MM.D.thietLap && !UI.$('#man input:focus')) UI.ve(); });
  let choCapNhat = null, dangCapNhat = false, ngayDaVe = '';
  const veLai = () => { ngayDaVe = MM.homNayISO(); UI.ve(); };

  (async () => {
    try {
      await kho.mo();
      await kho.nap();
      veLai();
      UI.moTuLienKet();
      UI.kiemNhac();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {
      console.error(e);
      UI.$('#man').innerHTML = `<h1>Chưa mở được dữ liệu</h1><p>${MM.thoat(e.message || e.name)}</p><p>Dữ liệu không bị thay đổi. Hãy đóng app rồi mở lại; không dùng chế độ duyệt web riêng tư.</p>`;
      return;
    }
    // Tab khác vừa ghi: đọc lại từ kho. Đang mở hộp nhập thì chỉ vẽ nền phía sau.
    if (kho.kenh) kho.kenh.onmessage = async () => { await kho.nap(); veLai(); };
    // Qua nửa đêm hoặc quay lại app: tính lại theo ngày mới, không cắt ngang lúc đang gõ.
    const kiemNgay = () => {
      if (document.hidden || !MM.D.thietLap.ngayBatDau) return;
      if (MM.homNayISO() !== ngayDaVe) veLai();
      UI.kiemNhac();
    };
    document.addEventListener('visibilitychange', kiemNgay);
    setInterval(kiemNgay, 30000);
  })();

  // Bản mới chỉ được dùng khi người dùng bấm Cập nhật. Service Worker không đụng tới IndexedDB.
  UI.lam.capNhatApp = () => { if (choCapNhat) { dangCapNhat = true; choCapNhat.postMessage('dungBanMoi'); } };
  if (/^https?:$/.test(location.protocol)) {
    const l = document.createElement('link');
    l.rel = 'manifest'; l.href = 'manifest.webmanifest';
    document.head.append(l);
    if ('serviceWorker' in navigator) {
      const bao = (sw) => { choCapNhat = sw; UI.$('#banMoi').hidden = false; };
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (dangCapNhat) location.reload(); });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((dk) => {
        if (dk.waiting && navigator.serviceWorker.controller) bao(dk.waiting);
        dk.addEventListener('updatefound', () => {
          const sw = dk.installing;
          sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) bao(sw); });
        });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) dk.update().catch(() => {}); });
      }).catch((e) => console.warn('Chưa bật được chế độ chạy khi mất mạng', e));
    }
  }
})();
