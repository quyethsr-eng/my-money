/* MY MONEY – lịch nhắc cho Lịch iPhone (.ics), cảnh báo mở sai nơi trên iPhone, lối tắt ghi nhanh.
   Tệp lịch và liên kết chỉ có giờ và thứ, không có số tiền hay tên khoản thu chi. */
(function () {
  'use strict';
  const MM = window.MM, { UI, NV } = MM;
  const quaMang = /^https?:$/.test(location.protocol);
  const goc = location.origin + location.pathname;

  // ----- Trên iPhone, Safari và biểu tượng ngoài màn hình chính giữ dữ liệu riêng -----
  UI.saiNoi = () => quaMang && window.top === window && UI.laIPhone() && navigator.standalone !== true;
  UI.canhBaoNoi = () => (UI.saiNoi() ? `<section class="the nhac" id="saiNoi"><p><b>Bạn đang mở bằng trình duyệt.</b> Dữ liệu ở đây tách khỏi app ngoài màn hình chính. Hãy ghi thu chi trong app đó.</p><button type="button" class="nut" data-lam="cachCai">Cách cài và chuyển dữ liệu</button></section>` : '');
  UI.lam.cachCai = () => UI.moTo(`<h2 id="toTen">Dùng app ngoài màn hình chính</h2>
    <ol class="cac-buoc"><li><b>Đã có biểu tượng MY MONEY:</b> đóng trang này, mở app từ biểu tượng đó.</li>
      <li><b>Chưa có:</b> trong Safari bấm nút <b>Chia sẻ</b>, chọn <b>Thêm vào Màn hình chính</b>, rồi mở từ biểu tượng.</li>
      <li><b>Đã lỡ ghi ở đây:</b> bấm Sao lưu ra tệp bên dưới, mở app từ biểu tượng, vào Cài đặt, bấm <b>Khôi phục từ tệp</b>. Khôi phục sẽ thay toàn bộ dữ liệu trong app đó; app đó đã có dữ liệu thì ghi lại bằng tay các khoản còn thiếu.</li></ol>
    ${MM.D.thietLap.ngayBatDau ? `<p>Ở đây đang có ${MM.D.giaoDich.length} giao dịch.</p><p><button type="button" class="nut chinh rong" data-lam="saoLuu">${UI.bt('tai')} Sao lưu ra tệp</button></p>` : ''}
    <button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);

  // ----- Tạo tệp lịch -----
  const THU_ICS = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const lichCaiDat = () => {
    const nay = MM.homNayISO(), dung = MM.D.khoan.filter((k) => k.chuKy === 'tuan' && !k.tatTuKy), thu = (k) => NV.muc(k, NV.kySau(k, NV.ky(k, nay))).thu;
    const xang = dung.find((k) => k.id === 'xang');
    return { gio: NV.gioNhac(), xang: xang ? thu(xang) : 0, thu: [...new Set(dung.filter((k) => k.loai === 'thu').map(thu))].sort() };
  };
  const cacNhac = (c) => [
    { id: 'hangngay', luat: 'FREQ=DAILY', ten: 'MY MONEY: ghi thu chi hôm nay', khi: 'Hằng ngày' },
    ...(c.xang ? [{ id: 'xang', thu: c.xang, ten: 'MY MONEY: tuần này đã đổ xăng chưa?', khi: MM.TEN_THU[c.xang] }] : []),
    ...c.thu.map((t) => ({ id: `thu${t}`, thu: t, ten: 'MY MONEY: đến ngày nhận khoản thu', khi: MM.TEN_THU[t] })),
  ];
  // Mỗi dòng tối đa 75 byte theo chuẩn iCalendar; cắt theo ký tự để không vỡ dấu tiếng Việt.
  const gap = (dong) => {
    const ra = [''], byte = (s) => new TextEncoder().encode(s).length;
    for (const c of dong) { if (byte(ra[ra.length - 1] + c) > 74) ra.push(' '); ra[ra.length - 1] += c; }
    return ra.join('\r\n');
  };
  UI.taoLich = (c) => {
    const nay = MM.homNayISO(), gio = `T${c.gio.replace(':', '')}00`, luc = `${new Date(Date.now()).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
    const dong = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MY MONEY//Lich nhac//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:MY MONEY',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Ho_Chi_Minh', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:+07', 'END:STANDARD', 'END:VTIMEZONE'];
    cacNhac(c).forEach((x) => {
      const ngay = x.thu ? MM.congNgay(nay, (x.thu - MM.thu(nay) + 7) % 7) : nay;
      dong.push('BEGIN:VEVENT', `UID:${x.id}@mymoney.lichnhac`, `DTSTAMP:${luc}`, `DTSTART;TZID=Asia/Ho_Chi_Minh:${ngay.replace(/-/g, '')}${gio}`, 'DURATION:PT5M',
        `RRULE:${x.luat || `FREQ=WEEKLY;BYDAY=${THU_ICS[x.thu]}`}`, `SUMMARY:${x.ten}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x.ten}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    });
    return `${[...dong, 'END:VCALENDAR'].map(gap).join('\r\n')}\r\n`;
  };

  const lienKetLich = (c) => `${goc}?lich=${c.gio.replace(':', '')}&xang=${c.xang}&thu=${c.thu.join('')}`;
  const docLich = (q) => {
    const g = /^([01]\d|2[0-3])([0-5]\d)$/.exec(q.get('lich') || ''), x = q.get('xang') || '0', t = q.get('thu') || '';
    return g && /^[0-7]$/.test(x) && /^[1-7]{0,7}$/.test(t) ? { gio: `${g[1]}:${g[2]}`, xang: +x, thu: [...new Set(t)].map(Number).sort() } : null;
  };
  let lichMo = null;
  const dsNhac = (c) => cacNhac(c).map((x) => `<div class="dong"><span>${x.ten.replace('MY MONEY: ', '').replace(/^./, (s) => s.toUpperCase())}</span><b>${x.khi}, ${c.gio}</b></div>`).join('');
  UI.lam.lichNhac = () => moLich(lichCaiDat());
  function moLich(c) {
    lichMo = c;
    const trongApp = UI.laIPhone() && navigator.standalone === true;
    UI.moTo(`<h2 id="toTen">Lịch nhắc trên iPhone</h2>${dsNhac(c)}
      <p class="phu">Ứng dụng Lịch của iPhone sẽ nhắc, kể cả khi MY MONEY đã đóng. Lịch không biết bạn đã ghi hay chưa nên vẫn nhắc đều. Tệp không có số tiền.</p>
      ${trongApp ? `<ol class="cac-buoc"><li>Bấm <b>Sao chép liên kết</b>.</li><li>Mở <b>Safari</b>, dán vào thanh địa chỉ, bấm đi tới.</li><li>Bấm <b>Thêm vào Lịch</b>, rồi chọn thêm tất cả.</li></ol>
        <p><button type="button" class="nut chinh rong" data-lam="chepLienKetLich">Sao chép liên kết</button></p><p><button type="button" class="nut rong" data-lam="taiLich">Chia sẻ tệp lịch, ví dụ gửi email cho mình</button></p>`
    : `<p><button type="button" class="nut chinh rong" data-lam="taiLich">${UI.laIPhone() ? 'Thêm vào Lịch' : 'Tải tệp lịch (.ics)'}</button></p>`}
      <p class="phu">Đổi giờ nhắc hoặc ngày nhận thu thì xóa các lịch MY MONEY cũ rồi thêm lại, để không bị nhắc hai lần.</p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);
  }
  const chep = async (chu) => {
    try { await navigator.clipboard.writeText(chu); UI.tin('Đã sao chép liên kết.'); }
    catch (e) { UI.moTo(`<h2 id="toTen">Sao chép liên kết</h2><p>Chạm giữ vào ô để sao chép.</p><input readonly value="${MM.thoat(chu)}" aria-label="Liên kết"><p></p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`); }
  };
  UI.lam.chepLienKetLich = () => chep(lienKetLich(lichMo));
  UI.lam.taiLich = async () => {
    const tep = new File([UI.taoLich(lichMo)], 'MyMoney_lich-nhac.ics', { type: 'text/calendar' });
    // Safari trên iPhone: mở thẳng tệp thì hiện bảng thêm sự kiện; bảng chia sẻ chỉ cho xem trước.
    if (UI.laIPhone() && navigator.standalone !== true) {
      const u = URL.createObjectURL(tep);
      UI.moTep(u); setTimeout(() => URL.revokeObjectURL(u), 60000);
      return;
    }
    if (await UI.giaoTep(tep)) UI.tin('Đã tạo tệp lịch nhắc.');
  };
  UI.moTep = (u) => { location.href = u; };

  // ----- Lối tắt: chỉ mở biểu mẫu điền sẵn, bấm Lưu mới ghi -----
  UI.lam.loiTat = () => {
    const ds = [['caPhe', 'Cà phê'], ['anSang', 'Ăn sáng'], ['thu', 'Ghi khoản thu'], ['chi', 'Ghi khoản chi']];
    UI.moTo(`<h2 id="toTen">Lối tắt ghi nhanh</h2>
      ${UI.laIPhone() ? '<p><b>iPhone chưa cho Phím tắt hay Siri mở thẳng biểu mẫu trong app đã cài.</b> Liên kết sẽ mở bằng Safari, nơi có dữ liệu riêng, nên MY MONEY không cho ghi ở đó. Trên iPhone, cách nhanh nhất là mở app từ biểu tượng: cà phê, ăn sáng ở ngay màn đầu.</p><p class="phu">Các liên kết dưới đây dùng cho Chrome, Edge trên máy tính.</p>' : '<p class="phu">Liên kết mở sẵn biểu mẫu, bạn bấm Lưu mới ghi. Lưu thành dấu trang hoặc biểu tượng trên màn hình.</p>'}
      ${ds.map(([v, t]) => `<button type="button" class="hang" data-lam="chepLoiTat" data-v="${v}"><span>${t}</span><span class="phu">Sao chép</span></button>`).join('')}<p></p><button type="button" class="nut rong" data-lam="dongTo">Đóng</button>`);
  };
  UI.lam.chepLoiTat = (nut) => chep(`${goc}?ghi=${nut.dataset.v}`);

  UI.moTuLienKet = () => {
    const q = new URLSearchParams(location.search), ghi = q.get('ghi'), lich = docLich(q);
    if (!ghi && !q.has('lich')) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* mở từ tệp: giữ nguyên địa chỉ */ }
    if (lich) { moLich(lich); return; }
    if (!ghi) return;
    if (UI.saiNoi()) { UI.lam.cachCai(); return; }
    if (!MM.D.thietLap.ngayBatDau) return;
    const nay = MM.homNayISO(), k = MM.D.khoan.find((x) => x.id === ghi), dm = NV.danhMuc(ghi);
    UI.ngayXem = null; UI.hienTai = 'homNay'; UI.ve();
    if (k && k.chuKy !== 'thang') {
      const ky = NV.ky(k, nay), tl = NV.traLoi(k.id, ky);
      if (tl || !NV.dangDung(k, ky)) UI.tin(tl ? `${k.ten} đã được trả lời.` : `${k.ten} đang tắt.`);
      else UI.moGhiKhoan(k, ky, NV.muc(k, ky).soTien);
    } else if (ghi === 'thu' || ghi === 'chi') UI.lam.themPhatSinh({ dataset: { loai: ghi, dm: ghi === 'thu' ? 'thuPhatSinh' : '' } });
    else if (dm && !dm.an) UI.lam.themPhatSinh({ dataset: { loai: dm.loai, dm: dm.id } });
  };
})();
