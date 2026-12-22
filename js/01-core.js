/* MY MONEY – hằng số, ngày giờ Việt Nam, định dạng. Không đụng giao diện, không đụng kho dữ liệu. */
(function () {
  'use strict';
  const MM = (window.MM = {});
  MM.PHIEN_BAN = self.MM_PHIEN_BAN;
  MM.TEN_UNG_DUNG = 'MY MONEY';
  // 2 (từ v4.0): có điều chỉnh số dư, nút chi nhanh, khoản theo tháng. Bản 1 vẫn khôi phục được.
  MM.PHIEN_BAN_DU_LIEU = 2;
  MM.TIEN_TOI_DA = 999999999999;

  const hai = (n) => String(n).padStart(2, '0');
  const isoUTC = (d) => `${d.getUTCFullYear()}-${hai(d.getUTCMonth() + 1)}-${hai(d.getUTCDate())}`;

  // Ngày hôm nay theo giờ Việt Nam (UTC+7, không đổi giờ mùa), không phụ thuộc múi giờ của máy.
  MM.homNayISO = () => isoUTC(new Date(Date.now() + 7 * 3600 * 1000));

  MM.laNgay = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === 'string' ? s : '');
    return !!m && isoUTC(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) === s;
  };
  const tach = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  MM.congNgay = (iso, n) => { const d = tach(iso); d.setUTCDate(d.getUTCDate() + n); return isoUTC(d); };
  MM.soNgay = (tu, den) => Math.round((tach(den) - tach(tu)) / 86400000);
  // Giờ phút hiện tại theo giờ Việt Nam, dạng "20:05"
  MM.gioNay = () => { const d = new Date(Date.now() + 7 * 3600 * 1000); return `${hai(d.getUTCHours())}:${hai(d.getUTCMinutes())}`; };
  // 1 = thứ Hai … 7 = Chủ nhật
  MM.thu = (iso) => tach(iso).getUTCDay() || 7;
  MM.dauTuan = (iso) => MM.congNgay(iso, 1 - MM.thu(iso));
  MM.congThang = (thang, n) => {
    const [y, m] = thang.split('-').map(Number);
    return isoUTC(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
  };
  MM.TEN_THU = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];

  MM.ngayHienThi = (iso) => { const [y, m, d] = String(iso || '').slice(0, 10).split('-'); return d ? `${d}/${m}/${y}` : ''; };
  MM.ngayNgan = (iso) => MM.ngayHienThi(iso).slice(0, 5);
  MM.thangHienThi = (t) => `Tháng ${t.slice(5)}/${t.slice(0, 4)}`;
  MM.gioHienThi = (ms) => {
    const d = new Date(ms + 7 * 3600 * 1000);
    return `${MM.ngayHienThi(isoUTC(d))} ${hai(d.getUTCHours())}:${hai(d.getUTCMinutes())}`;
  };

  MM.so = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  MM.tien = (n) => `${n < 0 ? '−' : ''}${MM.so(n)} đ`;
  // Chuỗi người dùng gõ -> số nguyên đồng; không có chữ số nào -> null
  MM.docTien = (s) => { const c = String(s || '').replace(/\D/g, ''); return c ? Number(c) : null; };

  MM.thoat = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MM.boDau = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  // Không dùng crypto.randomUUID vì hàm đó không có khi mở qua http trong mạng nội bộ.
  MM.taoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
})();
