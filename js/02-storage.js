/* MY MONEY – kho dữ liệu IndexedDB. Mọi đọc, ghi đều đi qua tệp này. */
(function () {
  'use strict';
  const MM = window.MM;
  const TEN_CSDL = 'mymoney_db';
  const KHO = ['giaoDich', 'traLoi', 'danhMuc', 'khoan', 'thietLap'];
  let db = null;
  const kenh = 'BroadcastChannel' in window ? new BroadcastChannel('mymoney_kenh') : null;

  // Bản sao trong bộ nhớ để vẽ giao diện; nguồn đúng luôn là IndexedDB.
  MM.D = { giaoDich: [], traLoi: new Map(), danhMuc: [], khoan: [], thietLap: {} };

  function mo() {
    return new Promise((xong, loi) => {
      const yc = indexedDB.open(TEN_CSDL, 1);
      yc.onupgradeneeded = () => {
        const d = yc.result;
        d.createObjectStore('giaoDich', { keyPath: 'id' });
        // Khóa "khoanId|ky" là chốt chặn: một khoản chỉ có một câu trả lời mỗi kỳ.
        d.createObjectStore('traLoi', { keyPath: 'id' });
        d.createObjectStore('danhMuc', { keyPath: 'id' });
        d.createObjectStore('khoan', { keyPath: 'id' });
        d.createObjectStore('thietLap', { keyPath: 'khoa' });
        d.createObjectStore('banLuu', { keyPath: 'khoa' });
      };
      yc.onsuccess = () => {
        db = yc.result;
        db.onversionchange = () => db.close();
        xong();
      };
      yc.onerror = () => loi(yc.error);
      yc.onblocked = () => loi(new Error('MY MONEY đang mở ở tab khác. Hãy đóng tab đó rồi mở lại.'));
    });
  }

  // Chạy một giao tác: hoặc ghi hết, hoặc không ghi gì.
  function giaoTac(kho, viec) {
    return new Promise((xong, loi) => {
      const gt = db.transaction(kho, 'readwrite');
      let loiViec = null;
      gt.oncomplete = () => xong();
      gt.onabort = () => loi(loiViec || gt.error || new Error('Không ghi được dữ liệu'));
      try { viec((ten) => gt.objectStore(ten), (e) => { loiViec = e; gt.abort(); }); }
      catch (e) { loiViec = e; gt.abort(); }
    });
  }

  function docHet(kho) {
    return new Promise((xong, loi) => {
      const gt = db.transaction(kho, 'readonly');
      const kq = {};
      kho.forEach((k) => { gt.objectStore(k).getAll().onsuccess = (e) => { kq[k] = e.target.result; }; });
      gt.oncomplete = () => xong(kq);
      gt.onabort = gt.onerror = () => loi(gt.error);
    });
  }

  async function nap() {
    const k = await docHet(KHO);
    k.giaoDich.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : b.ngayTao - a.ngayTao));
    const theoThuTu = (a, b) => a.thuTu - b.thuTu;
    MM.D = {
      giaoDich: k.giaoDich,
      traLoi: new Map(k.traLoi.map((t) => [t.id, t])),
      danhMuc: k.danhMuc.sort(theoThuTu),
      khoan: k.khoan.sort(theoThuTu),
      thietLap: Object.fromEntries(k.thietLap.map((t) => [t.khoa, t.giaTri])),
    };
  }

  async function ghi(kho, viec) {
    try { await giaoTac(kho, viec); }
    finally { await nap(); }
    if (kenh) kenh.postMessage('doi');
  }

  const datThietLap = (cap) => ghi(['thietLap'], (k) => {
    Object.entries(cap).forEach(([khoa, giaTri]) => k('thietLap').put({ khoa, giaTri }));
  });

  // ----- Sao lưu, khôi phục -----
  async function taoBanSaoLuu() {
    const k = await docHet(KHO);
    return { ungDung: MM.TEN_UNG_DUNG, phienBanDuLieu: MM.PHIEN_BAN_DU_LIEU, phienBanApp: MM.PHIEN_BAN, thoiDiem: Date.now(), duLieu: k };
  }

  // Trả về câu báo lỗi, hoặc '' nếu bản sao lưu dùng được.
  function kiemBanSaoLuu(b) {
    if (!b || typeof b !== 'object' || b.ungDung !== MM.TEN_UNG_DUNG) return 'Tệp này không phải bản sao lưu của MY MONEY.';
    if (!Number.isInteger(b.phienBanDuLieu) || b.phienBanDuLieu < 1) return 'Bản sao lưu thiếu số phiên bản dữ liệu.';
    if (b.phienBanDuLieu > MM.PHIEN_BAN_DU_LIEU) return 'Bản sao lưu được tạo từ phiên bản app mới hơn. Hãy cập nhật app trước.';
    const d = b.duLieu;
    if (!d || !KHO.every((k) => Array.isArray(d[k]))) return 'Bản sao lưu bị thiếu dữ liệu.';
    const chu = (x) => typeof x === 'string' && x !== '';
    const loai = (x) => x === 'thu' || x === 'chi';
    const khongTrung = (ds, f) => new Set(ds.map((x) => x && x[f])).size === ds.length;
    if (!['giaoDich', 'traLoi', 'danhMuc', 'khoan'].every((k) => khongTrung(d[k], 'id'))) return 'Bản sao lưu có bản ghi trùng mã.';
    const dm = new Set(d.danhMuc.map((x) => x.id)), kh = new Set(d.khoan.map((x) => x.id));
    const gd = new Map(d.giaoDich.map((x) => [x.id, x]));
    const tl = new Map(d.traLoi.map((x) => [x.id, x]));
    if (!d.danhMuc.every((x) => chu(x.id) && chu(x.ten) && loai(x.loai))) return 'Danh mục trong bản sao lưu bị hỏng.';
    if (!d.khoan.every((x) => chu(x.id) && chu(x.ten) && loai(x.loai) && ['ngay', 'tuan', 'thang'].includes(x.chuKy) && dm.has(x.danhMucId)
      && Array.isArray(x.muc) && x.muc.length && x.muc.every((m) => typeof m.tuKy === 'string'
        && [m.soTien, m.soTien2 ?? null].every((n) => n === null || (Number.isSafeInteger(n) && n > 0)) && Number.isInteger(m.thu) && m.thu >= 1 && m.thu <= (x.chuKy === 'thang' ? 31 : 7)))) {
      return 'Khoản định kỳ trong bản sao lưu bị hỏng.';
    }
    if (!d.giaoDich.every((x) => chu(x.id) && loai(x.loai) && Number.isSafeInteger(x.soTien) && x.soTien > 0 && MM.laNgay(x.ngay) && dm.has(x.danhMucId)
      && (!x.khoanId || (tl.get(`${x.khoanId}|${x.ky}`) || {}).giaoDichId === x.id))) return 'Có giao dịch trong bản sao lưu bị hỏng.';
    if (!d.traLoi.every((x) => (kh.has(x.khoanId) || (x.khoanId === '_chiKhac' && x.trangThai === 'khong')) && MM.laNgay(x.ky) && x.id === `${x.khoanId}|${x.ky}`
      && (x.trangThai === 'khong' || (x.trangThai === 'da_ghi' && (gd.get(x.giaoDichId) || {}).khoanId === x.khoanId)))) return 'Có câu trả lời định kỳ trong bản sao lưu bị hỏng.';
    const tlap = Object.fromEntries(d.thietLap.map((x) => [x && x.khoa, x && x.giaTri]));
    if (!Number.isSafeInteger(tlap.soDuBanDau) || !MM.laNgay(tlap.ngayBatDau)) return 'Bản sao lưu thiếu số dư ban đầu hoặc ngày bắt đầu.';
    // Các cài đặt của v2.0: bản sao lưu cũ không có thì dùng mặc định, có thì phải đúng dạng.
    const co = (x) => x !== undefined && x !== null;
    const laSo = (x) => Number.isFinite(x);
    if ((co(tlap.gioNhac) && !/^([01]\d|2[0-3]):[0-5]\d$/.test(tlap.gioNhac))
      || (co(tlap.chuKyRaSoat) && !(Number.isInteger(tlap.chuKyRaSoat) && tlap.chuKyRaSoat >= 1 && tlap.chuKyRaSoat <= 30))
      || (co(tlap.mocRaSoat) && !MM.laNgay(tlap.mocRaSoat))
      || (co(tlap.lichSuNhac) && !(typeof tlap.lichSuNhac === 'object' && Object.values(tlap.lichSuNhac).every(laSo)))
      || (co(tlap.nganSach) && !(Array.isArray(tlap.nganSach) && tlap.nganSach.length && tlap.nganSach.every((m) => m && (m.tuNgay === '' || MM.laNgay(m.tuNgay))
        && Number.isSafeInteger(m.soTien) && m.soTien >= 0 && typeof m.tinhXang === 'boolean')))) return 'Cài đặt nhắc việc hoặc ngân sách trong bản sao lưu bị hỏng.';
    const chiDm = new Set(d.danhMuc.filter((x) => x.loai === 'chi').map((x) => x.id));
    if ((co(tlap.dieuChinh) && !(Array.isArray(tlap.dieuChinh) && khongTrung(tlap.dieuChinh, 'id') && tlap.dieuChinh.every((x) => x && chu(x.id) && MM.laNgay(x.ngay) && x.ngay >= tlap.ngayBatDau
        && Number.isSafeInteger(x.soTien) && x.soTien !== 0 && Number.isSafeInteger(x.thucTe) && laSo(x.luc))))
      || (co(tlap.nutNhanh) && !(Array.isArray(tlap.nutNhanh) && khongTrung(tlap.nutNhanh, 'id') && tlap.nutNhanh.every((x) => x && chu(x.id) && chu(x.ten) && chiDm.has(x.danhMucId)
        && Number.isSafeInteger(x.soTien) && x.soTien > 0)))) return 'Điều chỉnh số dư hoặc nút chi nhanh trong bản sao lưu bị hỏng.';
    if (co(tlap.mucDanhMuc) && !(typeof tlap.mucDanhMuc === 'object' && !Array.isArray(tlap.mucDanhMuc) && Object.values(tlap.mucDanhMuc).every((ds) => Array.isArray(ds)
      && ds.every((m) => m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m.tuThang) && Number.isSafeInteger(m.soTien) && m.soTien >= 0)))) return 'Mức chi theo danh mục trong bản sao lưu bị hỏng.';
    if (d.giaoDich.some((x) => x.ngay < tlap.ngayBatDau)) return 'Có giao dịch trước ngày bắt đầu, bản sao lưu không hợp lệ.';
    return '';
  }

  // Thay toàn bộ dữ liệu trong MỘT giao tác; dữ liệu đang có được cất vào kho banLuu trước khi thay.
  async function thayToanBo(duLieu) {
    const cu = await taoBanSaoLuu();
    await ghi([...KHO, 'banLuu'], (k) => {
      if (cu.duLieu.thietLap.length) k('banLuu').put({ khoa: 'truocKhiThay', ban: cu });
      KHO.forEach((t) => { k(t).clear(); (duLieu ? duLieu[t] : []).forEach((x) => k(t).add(x)); });
    });
  }
  async function banTruocKhiThay() {
    const { banLuu } = await docHet(['banLuu']);
    const b = banLuu.find((x) => x.khoa === 'truocKhiThay');
    return b ? b.ban : null;
  }

  MM.kho = { mo, nap, ghi, datThietLap, taoBanSaoLuu, kiemBanSaoLuu, thayToanBo, banTruocKhiThay, kenh };
})();
