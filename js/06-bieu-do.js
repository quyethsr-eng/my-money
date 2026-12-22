/* MY MONEY – biểu đồ (Chart.js trong lib/). Màu lấy từ css/app.css nên tự đổi theo chế độ sáng, tối. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const BD = (UI.BD = {});
  let cho = [], dang = [];

  // Số ngắn cho trục: 500k, 1,5tr, 2tỷ. Số đầy đủ luôn có ở bảng bên dưới.
  BD.ngan = (n) => { const a = Math.abs(n), [c, d] = a >= 1e9 ? [1e9, 'tỷ'] : a >= 1e6 ? [1e6, 'tr'] : a >= 1e3 ? [1e3, 'k'] : [1, '']; return String(+(n / c).toFixed(2)).replace('.', ',').replace('-', '−') + d; };
  BD.mauDm = (id) => `--bd-${NV.DM_GOC.indexOf(id) + 1 || 'khac'}`;

  const nen = (m, chuGiai) => ({
    animation: false, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: chuGiai, align: 'end', labels: { color: m('--mau-chu-phu'), boxWidth: 12, boxHeight: 12, font: { size: 13 } } },
      tooltip: { callbacks: { label: (o) => ` ${o.dataset.label}: ${MM.tien(o.raw)}` } },
    },
    scales: {
      x: { grid: { display: false }, border: { color: m('--mau-vien') }, ticks: { color: m('--mau-chu-phu'), font: { size: 12 }, maxRotation: 0 } },
      y: { beginAtZero: true, border: { display: false }, grid: { color: m('--mau-vien') }, ticks: { color: m('--mau-chu-phu'), font: { size: 12 }, maxTicksLimit: 6, callback: BD.ngan } },
    },
  });
  const cot = (m, label, data, mau) => ({ label, data, backgroundColor: m(mau), borderRadius: 4, maxBarThickness: 24, categoryPercentage: 0.72, barPercentage: 0.9 });
  BD.thuChi = (nhan, thu, chi) => (m) => ({ type: 'bar', data: { labels: nhan, datasets: [cot(m, 'Thu', thu, '--bd-thu'), cot(m, 'Chi', chi, '--bd-chi')] }, options: nen(m, true) });
  BD.cotChi = (nhan, chi, tieuDe) => (m) => {
    const o = nen(m, false);
    if (tieuDe) o.plugins.tooltip.callbacks.title = (x) => tieuDe(x[0].dataIndex);
    return { type: 'bar', data: { labels: nhan, datasets: [cot(m, 'Chi', chi, '--bd-chi')] }, options: o };
  };
  // Vành: tám danh mục gốc giữ màu cố định, danh mục tự thêm gộp thành một phần màu xám.
  BD.vanh = (chiDm, tong) => (m) => {
    const goc = chiDm.filter((d) => NV.DM_GOC.includes(d.id) && d.tong), them = chiDm.filter((d) => !NV.DM_GOC.includes(d.id)).reduce((s, d) => s + d.tong, 0);
    const phan = goc.map((d) => [d.ten, d.tong, m(BD.mauDm(d.id))]).concat(them ? [['Danh mục khác', them, m('--bd-khac')]] : []);
    return {
      type: 'doughnut',
      data: { labels: phan.map((p) => p[0]), datasets: [{ data: phan.map((p) => p[1]), backgroundColor: phan.map((p) => p[2]), borderColor: m('--mau-the'), borderWidth: phan.length > 1 ? 2 : 0 }] },
      options: { animation: false, maintainAspectRatio: false, cutout: '66%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (o) => ` ${MM.tien(o.raw)} (${UI.phanTram(o.raw, tong)})` } } } },
      plugins: [{ id: 'giua', beforeDraw(c) {
        const { ctx, chartArea: a } = c, x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2, chu = MM.tien(tong);
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = m('--mau-chu'); ctx.font = `700 ${chu.length > 14 ? 13 : 17}px ${m('--phong-chu')}`; ctx.fillText(chu, x, y - 8);
        ctx.fillStyle = m('--mau-chu-phu'); ctx.font = `13px ${m('--phong-chu')}`; ctx.fillText('Tổng chi', x, y + 13); ctx.restore();
      } }],
    };
  };
  UI.phanTram = (n, tong) => `${tong ? (Math.round((n / tong) * 1000) / 10).toFixed(1).replace('.', ',') : 0}%`;

  const layMau = (o) => { const s = getComputedStyle(o); return (ten) => s.getPropertyValue(ten).trim(); };
  // Khi vẽ màn hình: chừa chỗ trước, dựng biểu đồ sau khi khung đã có trên trang.
  UI.oBieuDo = (moTa, cao, tao) => { return `<div class="bd" style="height:${cao}px"><canvas data-bd="${cho.push(tao) - 1}" role="img" aria-label="${MM.thoat(moTa)}"></canvas></div>`; };
  UI.boBieuDo = () => { dang.forEach((c) => c.destroy()); dang = []; cho = []; };
  UI.dungBieuDo = () => {
    const m = layMau(document.documentElement);
    document.querySelectorAll('#man .bd canvas').forEach((o) => dang.push(new Chart(o, cho[o.dataset.bd](m))));
    cho = [];
  };
  // Ảnh biểu đồ cho bản in: luôn màu sáng, nét gấp đôi.
  UI.anhBieuDo = (tao, rong, cao, oMau) => {
    const o = document.createElement('canvas'); o.width = rong; o.height = cao;
    const cau = tao(layMau(oMau)); Object.assign(cau.options, { responsive: false, devicePixelRatio: 2 });
    const c = new Chart(o, cau), anh = c.toBase64Image(); c.destroy();
    return anh;
  };
})();
