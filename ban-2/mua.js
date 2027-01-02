// Mùa lễ: tới gần ngày lễ thì cả web tự đổi màu, hình trang trí, lời chào và mở set riêng; hết mùa tự về như cũ.
// Xem trước khi chưa tới ngày: thêm ?mua=<mã> vào địa chỉ, ví dụ ?mua=noel; ?mua=khong là ngày thường.
// Thêm mùa mới: một mục ở MUA, một dòng màu ở cuối style.css, hình mua-<mã>-hoa/canh/den/ban từ tools/trangtri.py, trang phục và hành động của Tokki từ tools/trangphuc.py, ảnh set và ảnh xe từ thu-3d.html.
const p = (mon, dam, rau, { them = '', sot = mon === 'kimbap' ? null : 'gochujang', cay = 0, nen = mon === 'mi' ? 'mi' : 'com' } = {}) => { const t = s => s.split(' ').filter(Boolean); return { mon, chon: { nen: [nen], dam: t(dam), rau: t(rau), them: t(them), ...(sot && { sot: [sot] }) }, bo: [], cay }; };
const COM = 'carot dualeo boxoi giado kimchi', DIU = 'carot dualeo boxoi giado', MI = 'carot dualeo bapcai kimchi', CUON = 'trungcuon carot dualeo boxoi cucai', NGOT = { sot: 'bulgogi' };
const AM = { tet: ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02'], trungThu: ['2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12'] }; // ngày âm lịch đổi sang dương lịch, theo giờ Việt Nam. Hết 2030 thì thêm năm mới vào đây

/** noi: lời Tokki nói (cho: lúc chờ tải, chao: mở quầy, choc: bị chọt, khen: vừa chọn món, xong: màn xem lại).
    ngay: ngày lễ, 'MM-DD' là lặp lại mỗi năm. truoc, sau: mở trước mấy ngày và giữ thêm mấy ngày. Giá set là tổng giá các món, máy chủ vẫn tính từng món như thường. */
export const MUA = [
  { id: 'nam-moi', ten: 'năm mới', ngay: ['01-01'], truoc: 6, sau: 2, nen: '#f4f3fb', h1: 'Năm mới, vị mới', phu: 'Mở đầu năm bằng một tô tự tay phối. Muốn nhanh thì lấy luôn set năm mới.', h2: 'Set đón năm mới', 
    noi: { cho: 'Tokki đang chỉnh nơ đón năm mới…', chao: 'Chúc mừng năm mới! Mình trộn tô đầu tiên nha?', choc: ['Bùm! Pháo giấy của Tokki đó!', 'Năm mới vui vẻ nha bạn ơi!', 'Nhột quá, rớt nón tiệc bây giờ!'], khen: ['Mở hàng mát tay ghê!', 'Món này hợp với năm mới nè!'], xong: 'Tô mở hàng đẹp quá!' }, set: [
    { id: 'khoi-dau', ten: 'Khởi Đầu Rực Rỡ', vi: 'Cơm trộn bò, tôm phủ phô mai và kimbap cá ngừ. Cay nhẹ.', nguoi: 2, mon: [p('com', 'bo tom', COM, { them: 'phomai', cay: 1 }), p('kimbap', 'cangu', CUON)] },
    { id: 'nhe-nhang', ten: 'Năm Mới Nhẹ Nhàng', vi: 'Cơm gạo lứt đậu hũ, nấm kim châm và kimbap gà. Không cay, nhẹ bụng sau tiệc.', nguoi: 2, mon: [p('com', 'dauhu', DIU, { them: 'namkim', nen: 'gaolut', ...NGOT }), p('kimbap', 'ga', CUON)] }] },
  { id: 'tet', ten: 'Tết', ngay: AM.tet, truoc: 30, sau: 4, nen: '#fff3d6', h1: 'Tết này, cả nhà cùng trộn', phu: 'Chọn một set Tết cho cả nhà, hoặc tự phối từng món như mọi ngày. Tokki làm xong là giao tới ngay.', h2: 'Set Tết sum vầy', 
    noi: { cho: 'Tokki đang chít khăn, mặc áo ngũ thân…', chao: 'Chúc mừng năm mới! Tokki chúc bạn an khang, ăn ngon cả năm.', choc: ['Chúc bạn vạn sự như ý!', 'Áo ngũ thân của Tokki đẹp hông? Cài khuy bên phải đàng hoàng nha!', 'Bao lì xì này Tokki cầm cho có không khí Tết thôi đó!'], khen: ['Thêm món là thêm lộc nè!', 'Đầu năm ăn đủ màu cho may mắn!'], xong: 'Tô này trông sung túc ghê!' }, set: [
    { id: 'phu-quy', ten: 'Phú Quý Mãn Đường', vi: 'Ba món đầy đặn cho mâm đông người, có bò, tôm, mực và thanh cua.', nguoi: 3, mon: [p('com', 'bo tom', COM, { them: 'phomai', cay: 1 }), p('mi', 'tom muc', MI, { cay: 1 }), p('kimbap', 'bo thanhcua', CUON)] },
    { id: 'loc-vang', ten: 'Lộc Vàng Khai Xuân', vi: 'Hai món toàn sắc vàng lấy hên đầu năm: bắp, phô mai, trứng chiên, củ cải vàng. Không cay.', nguoi: 2, mon: [p('com', 'ga', DIU, { them: 'phomai bap', ...NGOT }), p('kimbap', 'thanhcua', 'trungcuon carot cucai', { them: 'phomai' })] }] },
  { id: 'tinh-nhan', ten: 'Valentine', ngay: ['02-14'], truoc: 10, sau: 0, nen: '#fff0f3', h1: 'Valentine này, trộn đôi cho vui', phu: 'Hai người, hai món, cùng chọn từng quầy. Chưa biết ăn gì thì lấy luôn set đôi bên dưới.', h2: 'Set đôi Valentine', 
    noi: { cho: 'Tokki đang chọn bông hồng đẹp nhất…', chao: 'Valentine vui vẻ! Tô này bạn trộn cho ai đó?', choc: ['Chụt! Gửi bạn một nụ hôn gió.', 'Hoa này Tokki tặng bạn nè!', 'Tim Tokki rung rinh luôn rồi!'], khen: ['Ngọt như người yêu cũ của người ta vậy!', 'Món này chia đôi ăn là nhất!'], xong: 'Nhìn là thấy thương rồi!' }, set: [
    { id: 'tinh-nong', ten: 'Tình Nồng Seoul', vi: 'Mì trộn tôm phủ phô mai, cơm trộn bò. Cay vừa cho ấm người.', nguoi: 2, mon: [p('mi', 'tom', MI, { them: 'phomai', cay: 2 }), p('com', 'bo', COM, { cay: 2 })] },
    { id: 'ngot-ngao', ten: 'Ngọt Ngào Đôi Ta', vi: 'Kimbap bò phô mai để đút nhau ăn, thêm cơm gà sốt bulgogi ngọt dịu. Không cay.', nguoi: 2, mon: [p('kimbap', 'bo', CUON, { them: 'phomai' }), p('com', 'ga', DIU, { them: 'bap', ...NGOT })] }] },
  { id: 'phu-nu', ten: 'tặng nàng', ngay: ['03-08', '10-20'], truoc: 7, sau: 0, nen: '#fbf0fb', h1: 'Hôm nay nàng chỉ việc ăn', phu: 'Đặt cho mẹ, cho chị, cho người thương một bữa xinh xắn. Bếp để Tokki lo.', h2: 'Set tặng nàng', 
    noi: { cho: 'Tokki đang bó hoa tặng nàng…', chao: 'Chúc nàng hôm nay thật vui! Để Tokki phục vụ nha.', choc: ['Hoa này tặng nàng nè!', 'Hôm nay nàng đẹp nhất quán!', 'Mẹ, chị, em gái ai cũng có phần nha!'], khen: ['Chọn khéo ghê!', 'Món này xinh như nàng vậy!'], xong: 'Tô này xứng đáng tặng người thương!' }, set: [
    { id: 'nang-tho', ten: 'Nàng Thơ', vi: 'Cơm gạo lứt tôm và kimbap gà nhiều rau. Không cay, ăn nhẹ nhàng.', nguoi: 2, mon: [p('com', 'tom', DIU, { nen: 'gaolut', ...NGOT }), p('kimbap', 'ga', 'trungcuon carot dualeo boxoi cucai bapcai')] },
    { id: 'hoi-chi-em', ten: 'Hội Chị Em', vi: 'Ba món chia nhau tám chuyện: mì gà phô mai, cơm bò, kimbap thanh cua sốt phô mai. Cay nhẹ.', nguoi: 3, mon: [p('mi', 'ga', MI, { them: 'phomai', cay: 1 }), p('com', 'bo', COM, { cay: 1 }), p('kimbap', 'thanhcua', CUON, { them: 'sotphomai' })] }] },
  { id: 'dai-le', ten: 'nghỉ lễ', ngay: ['04-30', '09-02'], truoc: 7, sau: 1, nen: '#fff2ea', h1: 'Nghỉ lễ rồi, ăn gì cho đã?', phu: 'Ở nhà nghỉ ngơi hay tụ họp bạn bè đều được. Chọn set lễ rồi Tokki giao tới tận nơi.', h2: 'Set nghỉ lễ', 
    noi: { cho: 'Tokki đang đội nón lá đi chơi lễ…', chao: 'Nghỉ lễ vui nha! Ăn no rồi mình đi chơi tiếp.', choc: ['Tokki vẫy cờ mừng ngày lễ nè!', 'Nón lá che nắng mát lắm!', 'Lễ này bạn đi đâu chơi chưa?'], khen: ['Ăn no mới có sức đi chơi!', 'Món này cả nhà đều thích nè!'], xong: 'Tô này đủ sức quẩy hết lễ!' }, set: [
    { id: 'co-hoa', ten: 'Cờ Hoa Rực Rỡ', vi: 'Mì trộn tôm đỏ rực và cơm trộn bò trứng vàng. Cay vừa.', nguoi: 2, mon: [p('mi', 'tom', MI, { cay: 2 }), p('com', 'bo', COM, { them: 'bap', cay: 2 })] },
    { id: 'hop-mat', ten: 'Cả Nhà Họp Mặt', vi: 'Ba món cho ngày đông đủ: cơm heo và bò, mì mực, kimbap cá ngừ mayonnaise. Cay nhẹ.', nguoi: 3, mon: [p('com', 'heo bo', COM, { cay: 1 }), p('mi', 'muc', MI, { them: 'rongbien', cay: 1 }), p('kimbap', 'cangu', CUON, { them: 'mayo' })] }] },
  { id: 'thieu-nhi', ten: 'cho bé', ngay: ['06-01'], truoc: 7, sau: 0, nen: '#eaf7ff', h1: 'Hôm nay bé làm đầu bếp', phu: 'Bé chọn từng quầy, Tokki cho vào tô liền trước mắt. Các set bên dưới đều không cay.', h2: 'Set vui cho bé', 
    noi: { cho: 'Tokki đang gắn chong chóng lên mũ…', chao: 'Hôm nay bé làm bếp trưởng nha! Tokki phụ cho.', choc: ['Chong chóng quay tít luôn nè!', 'Hí hí, chơi trốn tìm với Tokki hông?', 'Bếp trưởng nhí chọt Tokki hoài!'], khen: ['Bếp trưởng nhí giỏi quá!', 'Món này ăn mau lớn nè!'], xong: 'Bếp trưởng nhí làm đẹp ghê!' }, set: [
    { id: 'be-vui', ten: 'Bé Vui Hết Ý', vi: 'Cơm gà bắp phô mai và kimbap thanh cua xúc xích. Không cay.', nguoi: 2, mon: [p('com', 'ga', 'carot dualeo', { them: 'phomai bap', ...NGOT }), p('kimbap', 'thanhcua', 'trungcuon carot dualeo cucai', { them: 'xucxich' })] },
    { id: 'tiec-nho', ten: 'Tiệc Nhỏ Tí Hon', vi: 'Mì lạnh heo xúc xích, cơm bò bắp ngọt, kimbap gà phô mai. Ba món đều không cay.', nguoi: 3, mon: [p('mi', 'heo', 'carot dualeo', { nen: 'milanh', them: 'xucxich', ...NGOT }), p('com', 'bo', 'carot dualeo giado', { them: 'bap', ...NGOT }), p('kimbap', 'ga', 'trungcuon carot cucai', { them: 'phomai' })] }] },
  { id: 'trung-thu', ten: 'Trung thu', ngay: AM.trungThu, truoc: 14, sau: 0, nen: '#fff0d9', h1: 'Trăng tròn, tô cũng tròn', phu: 'Thỏ Tokki xuống trần trộn cơm cho cả nhà ngắm trăng. Chọn set đoàn viên hoặc tự phối.', h2: 'Set đêm trăng', 
    noi: { cho: 'Tokki đang thắp đèn ông sao…', chao: 'Thỏ Tokki từ cung trăng xuống nè! Mình trộn cơm ngắm trăng nha.', choc: ['Rước đèn đi bạn ơi!', 'Trên cung trăng hổng có bibimbap đâu, Tokki xuống đây ăn đó!', 'Đèn ông sao năm cánh của Tokki sáng chưa?'], khen: ['Tròn vị như trăng rằm!', 'Món này chú Cuội mê lắm!'], xong: 'Tô này tròn như trăng rằm luôn!' }, set: [
    { id: 'doan-vien', ten: 'Trăng Tròn Đoàn Viên', vi: 'Ba món quây quần: cơm bò phô mai, mì tôm, kimbap heo. Cay nhẹ.', nguoi: 3, mon: [p('com', 'bo', COM, { them: 'phomai', cay: 1 }), p('mi', 'tom', MI, { cay: 1 }), p('kimbap', 'heo', CUON)] },
    { id: 'tho-ngoc', ten: 'Thỏ Ngọc Cung Trăng', vi: 'Cơm gà bắp vàng có trứng tròn như trăng, kèm kimbap thanh cua. Không cay.', nguoi: 2, mon: [p('com', 'ga', DIU, { them: 'bap namkim', ...NGOT }), p('kimbap', 'thanhcua', CUON)] }] },
  { id: 'halloween', ten: 'Halloween', ngay: ['10-31'], truoc: 10, sau: 0, nen: '#fff0e0', h1: 'Cho kẹo hay cho kimbap?', phu: 'Đêm nay quầy Tokki đầy bí ngô. Gan lớn thì lấy set cay, không thì còn set bí ngô hiền khô.', h2: 'Set đêm Halloween', 
    noi: { cho: 'Tokki đang chỉnh mũ phù thủy…', chao: 'Hù! Đêm nay Tokki nấu món bí mật nè.', choc: ['Hù! Giật mình chưa?', 'Cho kẹo hay cho kimbap?', 'Úm ba la, cơm trộn hiện ra!'], khen: ['Thêm vào nồi phép thuật!', 'Nguyên liệu này linh lắm đó!'], xong: 'Bùa ngon đã ếm xong!' }, set: [
    { id: 'phu-thuy', ten: 'Phù Thủy Cay Nồng', vi: 'Mì mực bắp cải tím và cơm heo kim chi, đều cay nồng.', nguoi: 2, mon: [p('mi', 'muc', MI, { them: 'rongbien', cay: 3 }), p('com', 'heo', COM, { them: 'rongbien', cay: 3 })] },
    { id: 'bi-ngo', ten: 'Bí Ngô Hiền Khô', vi: 'Cơm gà phô mai cam vàng và kimbap bò xúc xích. Không cay.', nguoi: 2, mon: [p('com', 'ga', 'carot dualeo bapcai', { them: 'phomai bap', ...NGOT }), p('kimbap', 'bo', 'trungcuon carot cucai bapcai', { them: 'xucxich' })] }] },
  { id: 'nha-giao', ten: 'tặng thầy cô', ngay: ['11-20'], truoc: 10, sau: 0, nen: '#f3f8e6', h1: 'Mời thầy cô một bữa ngon', phu: 'Đặt cả lớp một lần cũng được, mỗi người một phần riêng. Tokki hỏi dị ứng từng người.', h2: 'Set tri ân thầy cô', 
    noi: { cho: 'Tokki đang soạn bài, à không, soạn bếp…', chao: 'Tokki khoanh tay chào thầy cô ạ!', choc: ['Dạ em chào thầy cô!', 'Hôm nay Tokki học môn trộn cơm đó!', 'Tokki thuộc bài rồi, khỏi trả bài nha!'], khen: ['Chọn vậy là được điểm mười!', 'Món này đúng đáp án rồi!'], xong: 'Tô này mười điểm!' }, set: [
    { id: 'tri-an', ten: 'Tri Ân Thầy Cô', vi: 'Cơm gạo lứt bò và kimbap cá ngừ. Không cay, dễ ăn.', nguoi: 2, mon: [p('com', 'bo', DIU, { nen: 'gaolut', ...NGOT }), p('kimbap', 'cangu', CUON)] },
    { id: 'phong-hoi-dong', ten: 'Tiệc Phòng Giáo Viên', vi: 'Ba món bày giữa bàn: cơm tôm, mì lạnh gà, kimbap bò. Không cay.', nguoi: 3, mon: [p('com', 'tom', DIU, NGOT), p('mi', 'ga', 'carot dualeo bapcai', { nen: 'milanh', ...NGOT }), p('kimbap', 'bo', CUON)] }] },
  { id: 'noel', ten: 'Noel', ngay: ['12-25'], truoc: 18, sau: 0, nen: '#eef6ee', h1: 'Giáng sinh ấm bên tô cơm nóng', phu: 'Trời se lạnh, cơm còn nóng. Chọn set Giáng sinh để Tokki chở tới tận cửa.', h2: 'Set Giáng sinh', 
    noi: { cho: 'Tokki đang rung chuông chờ tuyết…', chao: 'Giáng sinh an lành! Tokki chở cơm nóng tới liền nè.', choc: ['Leng keng leng keng!', 'Hô hô hô! Năm nay bạn ngoan chưa?', 'Bụng Tokki tròn như ông già Noel luôn!'], khen: ['Cho món này vào túi quà!', 'Ăn vô ấm người liền!'], xong: 'Gói lại là thành quà Giáng sinh luôn!' }, set: [
    { id: 'an-lanh', ten: 'Giáng Sinh An Lành', vi: 'Ba món cho bàn tiệc: cơm bò và tôm phô mai, mì heo, kimbap gà. Cay nhẹ.', nguoi: 3, mon: [p('com', 'bo tom', COM, { them: 'phomai', cay: 1 }), p('mi', 'heo', MI, { cay: 1 }), p('kimbap', 'ga', CUON)] },
    { id: 'tuyet-dau-mua', ten: 'Tuyết Đầu Mùa', vi: 'Cơm gà phủ phô mai bào như tuyết, kèm kimbap thanh cua mayonnaise. Không cay.', nguoi: 2, mon: [p('com', 'ga', DIU, { them: 'phomai', ...NGOT }), p('kimbap', 'thanhcua', CUON, { them: 'mayo' })] }] },
];
const ngayVN = luc => luc.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
/** Các lần của một mùa quanh một ngày: [{ tu, den }] tính bằng mili giây, đã gồm ngày mở trước và giữ thêm. */
const cacLan = (m, y) => m.ngay.flatMap(n => (n.length > 5 ? [n] : [y - 1, y, y + 1].map(k => `${k}-${n}`))).map(n => ({ tu: Date.parse(n) - m.truoc * 864e5, den: Date.parse(n) + m.sau * 864e5 })).sort((a, b) => a.tu - b.tu);
/** Mùa của một ngày, theo giờ Việt Nam; null là ngày thường. Hai mùa chồng nhau thì mùa đứng trước trong MUA được ưu tiên. ep: mã mùa muốn xem trước. tat: các mùa quản lý đã tắt. */
export function muaCua(luc = new Date(), ep, tat = []) {
  if (ep) return MUA.find(m => m.id === ep) ?? null; const s = ngayVN(luc), nay = Date.parse(s);
  return MUA.find(m => !tat.includes(m.id) && cacLan(m, +s.slice(0, 4)).some(l => nay >= l.tu && nay <= l.den)) ?? null;
}
/** Lần đang mở hoặc sắp tới của một mùa. */
export const lanToi = (m, luc = new Date()) => { const s = ngayVN(luc); return cacLan(m, +s.slice(0, 4)).find(l => l.den >= Date.parse(s)) ?? null; };

/* ---------- cài đặt của quản lý (quanly.js, lưu ở cột quan.giao_dien trên máy chủ) ---------- */
/** che_do: 'tu_dong' theo ngày, 'tat', hoặc mã một mùa để giữ luôn mùa đó. giao_dien: có đổi màu, trang trí, Tokki không. hieu_ung: có tuyết, cánh hoa, pháo hoa bay không. set: có bán set mùa không. */
export const chuan = c => { const ds = x => (Array.isArray(x) ? x.filter(k => typeof k === 'string') : []), d = c?.che_do; return { che_do: d === 'tat' || MUA.some(m => m.id === d) ? d : 'tu_dong', giao_dien: c?.giao_dien !== false, hieu_ung: c?.hieu_ung !== false, set: c?.set !== false, tat_mua: ds(c?.tat_mua), tat_set: ds(c?.tat_set) }; };
/** Từ cài đặt ra { mua: mùa dùng cho giao diện, suKien: mùa dùng cho set }. */
export function tinhMua(c, luc = new Date(), ep) {
  c = chuan(c); if (ep) { const m = muaCua(luc, ep); return { mua: m, suKien: m }; } const m = c.che_do === 'tat' ? null : muaCua(luc, c.che_do === 'tu_dong' ? null : c.che_do, c.tat_mua), set = m?.set.filter(s => !c.tat_set.includes(s.id));
  return { mua: c.giao_dien ? m : null, suKien: c.set && set?.length ? { ...m, set } : null };
}
/** Mùa đang bật trên trang này. Đọc lúc dùng, đừng chép ra hằng ở đầu file: cài đặt từ máy chủ tới sau. */
export let mua = null, suKien = null, hieuUngBat = true;
const KHOA = 'tokki2.giaodien';
/** Áp cài đặt lên trang và nhớ lại cho lần mở sau khỏi chớp màu. Trả về true nếu mùa vừa đổi. */
export function apDung(c) {
  const cu = `${mua?.id}|${suKien?.id}|${suKien?.set.map(s => s.id)}`; ({ mua, suKien } = tinhMua(c, new Date(), new URLSearchParams(location.search).get('mua'))); hieuUngBat = chuan(c).hieu_ung; try { localStorage[KHOA] = JSON.stringify(chuan(c)); } catch { /* chế độ riêng tư */ }
  const g = document.documentElement; if (mua) { g.dataset.mua = mua.id; g.style.setProperty('--den', `url(${new URL(`assets/img/mon/mua-${mua.id}-den.webp`, location.href).href})`); } else delete g.dataset.mua;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', mua?.nen ?? '#fff4ec'); dispatchEvent(new Event('doi-mua')); return cu !== `${mua?.id}|${suKien?.id}|${suKien?.set.map(s => s.id)}`;
}
/** Cài đặt mới có làm mùa trên trang này đổi không; có thì nhớ lại để lần tải sau dùng. */
export function khac(c) { const ep = new URLSearchParams(location.search).get('mua'), m = tinhMua(c, new Date(), ep), k = x => `${x.mua?.id}|${x.suKien?.set.map(s => s.id)}`, doi = k(m) !== k({ mua, suKien }) || chuan(c).hieu_ung !== hieuUngBat; if (doi) try { localStorage[KHOA] = JSON.stringify(chuan(c)); } catch { /* chế độ riêng tư */ } return doi; }
export const daNho = () => { try { return JSON.parse(localStorage[KHOA]); } catch { return null; } };
if (globalThis.document) apDung(daNho());
