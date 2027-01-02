// Dữ liệu quán. Thêm quán hay thêm món chỉ sửa ở đây (hoặc trong trang nhà hàng), không đụng code.
// von: giá mua thật tra ngày 1/1/2027 (đ/kg, hoặc đ/cái nếu có donvi), chưa tính hao hụt 5%. Nguồn từng giá: gui-khach/Tokki-Mix-loi-lo-tung-mon.xlsx. bo là nạm bò thái mỏng; gaolut, raunen, bulgogi là ước tính.
// dd: [kcal, đạm, tinh bột, béo] trên 100 g đúng dạng ghi ở `g` (gạo, mì tính theo cân SỐNG). uoc: true = số ước tính, cần đối chiếu nhãn.
// di: chất gây dị ứng, khai theo hướng thận trọng, quán phải đối chiếu nhãn thật. Để null nghĩa là chưa khai, nguyên liệu đó sẽ không bán được.
// Hãng quán dự định dùng (1/2027, chưa có ảnh nhãn). Mỗi món có vài hãng nên khai gộp chất của mọi hãng, có nhãn thật thì mới được bớt:
// gochujang CJ Haechandle; bulgogi Sempio, CJ Bibigo, Ottogi; kim chi CJ Bibigo, O'Food; thanh cua 3N, CJ; xúc xích CP, Vissan, CJ; mì cay Koreno; mì lạnh CJ Bibigo, Ottogi, Paldo;
// rong biển Ottogi; mayonnaise Kewpie, Ottogi; sốt phô mai O'Food, Ottogi. Để dành cho món gà: bột chiên Ottogi, Meizan, Tài Ký; bột lắc O!Sajang; sốt áo gà O'Food, Ottogi.
// Bò, heo, gà: quán ướp muối, đường, tiêu, bột ngọt hoặc ngâm sữa, và có dùng sốt bulgogi để ướp/xào. Chưa rõ thịt nào ướp kiểu nào nên cả ba đều khai đủ.
export const DI_UNG = { gluten: 'Lúa mì, gluten', giapxac: 'Tôm, cua', nhuyenthe: 'Mực, ốc, sò', trung: 'Trứng', ca: 'Cá', sua: 'Sữa', dauphong: 'Đậu phộng', hat: 'Các loại hạt', me: 'Mè (vừng)', daunanh: 'Đậu nành' };
export const CAY = ['Không cay', 'Cay nhẹ', 'Cay vừa', 'Cay nồng', 'Cay xè'];

// look.q: hình dạng khi nằm trong cuộn kimbap (que, tron, soi, la, thit, sot), c và c2 là màu ruột và màu da.
const N = {
  // nền
  com: { ten: 'Cơm trắng dẻo', von: 22000, dd: [358, 6.5, 79.2, .5], di: [], chay: 1, look: { k: 'hat' } },
  gaolut: { ten: 'Cơm gạo lứt', von: 40000, vonUoc: 1, dd: [362, 7.5, 76.2, 2.7], uoc: 1, di: [], chay: 1, moi: 'Nhiều chất xơ hơn cơm trắng, kcal gần như nhau.', look: { k: 'hat', color: '#b98a5c', under: '#6f4a2b' } },
  raunen: { ten: 'Xà lách thay cơm', von: 45000, dd: [15, 1.4, 2.9, .2], uoc: 1, di: [], chay: 1, look: { k: 'rau' } },
  mi: { ten: 'Mì cay Hàn', von: 7900, donvi: 'gói', dd: [440, 10.2, 60.3, 17.6], uoc: 1, di: ['gluten', 'daunanh', 'trung', 'sua', 'giapxac'], look: { k: 'mi' } },
  milanh: { ten: 'Mì lạnh', von: 75000, dd: [350, 11, 72, 1.5], uoc: 1, di: ['gluten', 'daunanh', 'trung', 'sua', 'me'], chay: 1, moi: 'Mì lạnh dai và mát. Sợi thường có kiều mạch.', look: { k: 'mi', color: '#cdb48c', tip: '#c2a679', under: '#8d7448', gloss: .4 } },
  // đạm
  bo: { ten: 'Thịt bò', von: 205000, dd: [135, 21.9, 0, 4.6], uoc: 1, di: ['daunanh', 'gluten', 'me', 'sua'], moi: 'Bò xào đậm đà, hợp nhất với cơm nóng.', look: { k: 'nhum', m: 'bo', s: 1.55, q: { d: 'thit', c: '#3a1c10', c2: '#6b3820' } } },
  heo: { ten: 'Heo nạc vai', von: 121000, dd: [132, 18.7, 0, 5.7], di: ['daunanh', 'gluten', 'me', 'sua'], moi: 'Heo nướng cạnh xém, thơm mùi than.', look: { k: 'nhum', m: 'heo', s: 1.6, q: { d: 'thit', c: '#b5502a', c2: '#e0a064' } } },
  ga: { ten: 'Thịt gà', von: 95000, dd: [120, 22.5, 0, 2.6], uoc: 1, di: ['daunanh', 'gluten', 'me', 'sua'], moi: 'Ức gà nhiều đạm, ít béo.', look: { k: 'lat', m: 'ga', s: .95, n: 3, q: { d: 'thit', c: '#f0dcbc', c2: '#c98645' } } },
  tom: { ten: 'Tôm', von: 292000, dd: [85, 20.1, 0, .5], di: ['giapxac'], moi: 'Tôm áp chảo ngọt thịt, nhẹ bụng.', look: { k: 'con', m: 'tom', s: .72, n: 4 } },
  dauhu: { ten: 'Đậu hũ', von: 43750, dd: [144, 17.3, 2.8, 8.7], di: ['daunanh'], chay: 1, moi: 'Đậu hũ mềm, món chay no lâu.', look: { k: 'khoi', m: 'dauhu', s: .5, n: 6 } },
  muc: { ten: 'Mực', von: 289000, dd: [92, 15.6, 3.1, 1.4], di: ['nhuyenthe'], moi: 'Mực khoanh giòn, chấm sốt cay là hết sảy.', look: { k: 'vong', n: 7 } },
  thanhcua: { ten: 'Thanh cua', von: 134000, dd: [95, 7.6, 15, .5], di: ['ca', 'giapxac', 'gluten', 'trung', 'daunanh'], look: { k: 'thanh', n: 5, q: { d: 'que', c: '#fff1e8', c2: '#d6382a' } } },
  cangu: { ten: 'Cá ngừ hộp', von: 196429, dd: [198, 29.1, 0, 8.2], di: ['ca'], look: { k: 'nhum', m: 'cangu', s: 1.4, q: { d: 'thit', c: '#dcb592', c2: '#b98663' } } },
  // rau
  carot: { ten: 'Cà rốt Đà Lạt', von: 36000, dd: [41, .9, 9.6, .2], di: [], chay: 1, look: { k: 'soi', color: '#ea6614', n: 74, r: .031, gloss: .2, rough: .45, vary: .28, q: { d: 'soi', c: '#ea6614' } } },
  dualeo: { ten: 'Dưa leo', von: 35000, dd: [15, .7, 3.6, .1], di: [], chay: 1, look: { k: 'lat', m: 'dualeo', s: .66, n: 5, q: { d: 'que', c: '#dfecb8', c2: '#3a7328' } } },
  boxoi: { ten: 'Cải bó xôi', von: 57000, dd: [23, 2.9, 3.6, .4], uoc: 1, di: [], chay: 1, look: { k: 'nhum', m: 'boxoi', s: 1.25, q: { d: 'la', c: '#1f4a1a', c2: '#4a8a34' } } },
  giado: { ten: 'Giá đỗ', von: 11000, dd: [30, 3, 5.9, .2], di: [], chay: 1, look: { k: 'soi', color: '#efe3c2', tip: '#d8b04a', n: 54, r: .031 } },
  bapcai: { ten: 'Bắp cải tím', von: 26000, dd: [31, 1.4, 7.4, .2], di: [], chay: 1, look: { k: 'soi', color: '#6d2a78', tip: '#d9b9dc', n: 60, r: .036, flat: .5, vary: .5, rough: .5, q: { d: 'soi', c: '#6d2a78', c2: '#d9b9dc' } } },
  kimchi: { ten: 'Kim chi', von: 70000, dd: [15, 1.1, 2.4, .5], di: ['ca', 'giapxac'], moi: 'Kim chi chua cay, ăn không ngán.', look: { k: 'nhum', m: 'kimchi', s: 1.15, q: { d: 'la', c: '#cf4119', c2: '#f3cfa6' } } },
  // topping
  bap: { ten: 'Bắp ngọt', von: 51000, dd: [67, 2.3, 14.3, 1.2], uoc: 1, di: [], chay: 1, moi: 'Bắp ngọt giòn, dịu vị cay.', look: { k: 'bap' } },
  namkim: { ten: 'Nấm kim châm', von: 55000, dd: [37, 2.7, 7.8, .3], uoc: 1, di: [], chay: 1, moi: 'Nấm kim châm giòn sần sật.', look: { k: 'soi', color: '#f3e9d2', tip: '#e9d3a6', n: 46, r: .024, cap: 2.5 } },
  phomai: { ten: 'Phô mai', von: 204000, dd: [299, 22.2, 2.4, 22.1], uoc: 1, di: ['sua'], chay: 1, moi: 'Phô mai tan chảy, dịu cay liền.', look: { k: 'chay', q: { d: 'que', c: '#ffd65c' } } },
  xucxich: { ten: 'Xúc xích', von: 132500, dd: [305, 11.5, 1.7, 27.6], uoc: 1, di: ['daunanh', 'gluten', 'sua'], look: { k: 'lat', m: 'xucxich', s: .55, n: 6, q: { d: 'tron', c: '#d9775a', c2: '#8f2f1f' } } },
  rongbien: { ten: 'Rong biển vụn', von: 980000, dd: [300, 40, 40, 4], uoc: 1, di: ['me'], chay: 1, moi: 'Rong biển vụn thơm mùi biển.', look: { k: 'rac', color: '#17281a', size: [.085, .008, .03], n: 120 } },
  trung: { ten: 'Trứng ốp la', von: 2700, donvi: 'quả', dd: [143, 12.6, .7, 9.5], uoc: 1, di: ['trung'], look: { k: 'giua', m: 'trung', s: 1.75 } },
  // riêng cho kimbap
  cucai: { ten: 'Củ cải vàng', von: 44000, dd: [35, .4, 8, .1], uoc: 1, di: [], chay: 1, moi: 'Củ cải vàng giòn, chua ngọt đúng vị kimbap.', look: { k: 'que', q: { d: 'que', c: '#ffe000', c2: '#f0c800' } } },
  mayo: { ten: 'Mayonnaise', von: 103333, dd: [680, 1, 1, 75], uoc: 1, di: ['trung', 'daunanh', 'gluten'], look: { k: 'sot', color: '#fff0cc', q: { d: 'sot', c: '#fff0cc' } } },
  sotphomai: { ten: 'Sốt phô mai', von: 118000, dd: [250, 6, 8, 21], uoc: 1, di: ['sua', 'daunanh', 'gluten'], chay: 1, look: { k: 'sot', color: '#f2a71c', q: { d: 'sot', c: '#f2a71c' } } },
  trungcuon: { ten: 'Trứng chiên', von: 2700, donvi: 'quả', dd: [143, 12.6, .7, 9.5], uoc: 1, di: ['trung'], moi: 'Kimbap mà thiếu trứng chiên là chưa đủ vị đâu nha.', look: { k: 'que', q: { d: 'que', c: '#f5b32e', c2: '#a35a14' } } },
  gim: { ten: 'Lá rong biển', von: 3000, donvi: 'lá', dd: [300, 40, 40, 4], uoc: 1, di: ['me'], chay: 1 },
  // sốt
  gochujang: { ten: 'Sốt gochujang', von: 116667, dd: [200, 5, 43, 2], uoc: 1, di: ['daunanh', 'gluten'], chay: 1, look: { k: 'sot', color: '#7c0f08' } },
  bulgogi: { ten: 'Sốt bulgogi', von: 63000, dd: [160, 4, 35, 1], uoc: 1, di: ['daunanh', 'gluten', 'me'], chay: 1, moi: 'Sốt bulgogi ngọt dịu, không cay.', look: { k: 'sot', color: '#2a0f06' } },
  // bếp tự cho, khách không chọn
  daume: { ten: 'Dầu mè', von: 216000, dd: [884, 0, 0, 100], di: ['me'], chay: 1 },
  me: { ten: 'Mè rang', von: 170000, dd: [573, 17.7, 23.4, 49.7], uoc: 1, di: ['me'], chay: 1, look: { k: 'rac' } },
  hop: { ten: 'Hộp, đũa, muỗng', von: 3072, donvi: 'bộ', di: [], khongAn: 1 },
};
const rau = ['carot', 'dualeo', 'boxoi', 'giado', 'bapcai', 'kimchi'];

export const QUAN = {
  id: 'tokki', ten: 'Tokki Mix', la_demo: true, dia_chi: '20 Tống Hữu Định, phường An Khánh, TP.HCM', vi_tri: [10.80595, 106.73308], // giữa đường Tống Hữu Định, số 20 lệch tối đa khoảng 200 m
  gio: ['09:00', '21:00'], lay: false, // giờ mở cửa; lay: khách có được tới quán lấy không
  // Giá một phần = `gia` của tô + `gia` từng món. Ngày 2/1/2027 khách đồng ý lấy giá và định lượng bên web đề xuất, miễn không lỗ: test.mjs giữ cho từng thành phần đều đủ chi phí.
  // `nhieu` bằng số món đang có nghĩa là không giới hạn.
  // 10.000đ mỗi km, không tới 1 km tính 1 km. lam.song_song = 3: quán báo đơn 3 món chờ 20 tới 30 phút; phút làm riêng ghi ở từng món. toiDa: đủ phủ hết TP.HCM (gồm Bình Dương, Vũng Tàu cũ). moiXe: một xe máy chở tối đa mấy phần
  ship: { dau: 10000, kmDau: 1, moiKm: 10000, toiDa: 130, heSo: 1.4, moiXe: 10 }, lam: { phut: 20, song_song: 3 },
  nguyen_lieu: N,
  mon: [
    { id: 'com', ten: 'Cơm trộn', phu: 'Bibimbap', mo_ta: 'Tự chọn nền, món chính, rau và sốt, không giới hạn số loại.', vat: 'to', gia: 26000, phut: 20, goi_y: { nen: ['com'], dam: ['bo'], rau: ['carot', 'dualeo', 'boxoi', 'giado', 'kimchi'], them: [], sot: ['gochujang'] },
      buoc: [
        { id: 'nen', ten: 'Nền', hoi: 'Bạn ăn với cơm gì?', it: 1, nhieu: 1, chon: [{ id: 'com', g: 100 }, { id: 'gaolut', g: 100, gia: 5000 }, { id: 'com', ma: 'nuacom', ten: 'Nửa phần cơm', g: 50 }, { id: 'raunen', g: 80 }] },
        { id: 'dam', ten: 'Món chính', hoi: 'Chọn món chính, mấy loại cũng được nha.', it: 1, nhieu: 5, chon: [{ id: 'bo', g: 45, gia: 18000 }, { id: 'heo', g: 50, gia: 10000 }, { id: 'ga', g: 50, gia: 8000 }, { id: 'tom', g: 40, gia: 20000 }, { id: 'dauhu', g: 80, gia: 6000 }] },
        { id: 'rau', ten: 'Rau', hoi: 'Chọn rau tùy thích, đã gồm trong giá.', it: 0, nhieu: 6, chon: rau.map(id => ({ id, g: 20 })) },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đã miệng? Phần này tính thêm tiền.', it: 0, nhieu: 4, chon: [{ id: 'phomai', g: 20, gia: 7000 }, { id: 'bap', g: 25, gia: 2000 }, { id: 'namkim', g: 25, gia: 2000 }, { id: 'rongbien', g: 2, gia: 3000 }] },
        { id: 'sot', ten: 'Sốt', hoi: 'Sốt nào, cay tới đâu?', it: 0, nhieu: 2, cay: true, chon: [{ id: 'gochujang', g: 20 }, { id: 'bulgogi', g: 20 }] },
      ], kem: [{ id: 'trung', g: 50, sl: 1, bo_duoc: true }, { id: 'daume', g: 3, bo_duoc: true }, { id: 'me', g: 1, bo_duoc: true }, { id: 'hop', sl: 1 }] },
    { id: 'mi', ten: 'Mì trộn', phu: 'Bibim-myeon', mo_ta: 'Mì dai, sốt cay, thêm rau và topping.', vat: 'to', gia: 33000, phut: 20, goi_y: { nen: ['mi'], dam: ['tom'], rau: ['carot', 'dualeo', 'bapcai', 'kimchi'], them: [], sot: ['gochujang'] },
      buoc: [
        { id: 'nen', ten: 'Mì', hoi: 'Chọn loại mì trước nha.', it: 1, nhieu: 1, chon: [{ id: 'mi', g: 100, sl: 1 }, { id: 'milanh', g: 100 }] },
        { id: 'dam', ten: 'Món chính', hoi: 'Chọn món chính, mấy loại cũng được nha.', it: 1, nhieu: 5, chon: [{ id: 'bo', g: 45, gia: 17000 }, { id: 'heo', g: 45, gia: 10000 }, { id: 'ga', g: 45, gia: 8000 }, { id: 'tom', g: 40, gia: 21000 }, { id: 'muc', g: 40, gia: 21000 }] },
        { id: 'rau', ten: 'Rau', hoi: 'Chọn rau tùy thích, đã gồm trong giá.', it: 0, nhieu: 6, chon: rau.map(id => ({ id, g: 20 })) },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đã miệng? Phần này tính thêm tiền.', it: 0, nhieu: 5, chon: [{ id: 'phomai', g: 20, gia: 7000 }, { id: 'xucxich', g: 30, gia: 7000 }, { id: 'thanhcua', g: 30, gia: 7000 }, { id: 'namkim', g: 25, gia: 2000 }, { id: 'rongbien', g: 2, gia: 3000 }] },
        { id: 'sot', ten: 'Sốt', hoi: 'Sốt nào, cay tới đâu?', it: 0, nhieu: 2, cay: true, chon: [{ id: 'gochujang', g: 20 }, { id: 'bulgogi', g: 20 }] },
      ], kem: [{ id: 'trung', g: 50, sl: 1, bo_duoc: true }, { id: 'daume', g: 3, bo_duoc: true }, { id: 'me', g: 1, bo_duoc: true }, { id: 'hop', sl: 1 }] },
    // Giá nền 10.000đ chỉ gồm lá rong biển; cơm, trứng chiên và từng loại rau tính riêng.
    { id: 'kimbap', ten: 'Kimbap', phu: 'Cơm cuộn rong biển', mo_ta: 'Tự chọn nhân, Tokki cuộn rồi cắt 8 khoanh.', vat: 'cuon', gia: 10000, phut: 15, goi_y: { nen: ['com'], dam: ['bo'], rau: ['trungcuon', 'carot', 'dualeo', 'boxoi', 'cucai'], them: [] },
      buoc: [
        { id: 'nen', ten: 'Cơm', hoi: 'Dàn cơm gì lên lá rong biển?', it: 1, nhieu: 1, chon: [{ id: 'com', g: 80, gia: 5000 }, { id: 'gaolut', g: 80, gia: 10000 }] },
        { id: 'dam', ten: 'Nhân chính', hoi: 'Chọn nhân chính, lấy tới 2 loại nha.', it: 1, nhieu: 2, chon: [{ id: 'bo', g: 35, gia: 16000 }, { id: 'heo', g: 35, gia: 8000 }, { id: 'ga', g: 35, gia: 6000 }, { id: 'thanhcua', g: 35, gia: 7000 }, { id: 'cangu', g: 35, gia: 13000 }] },
        { id: 'rau', ten: 'Trứng, rau', hoi: 'Trứng chiên trước, rồi chọn rau tùy thích.', it: 0, nhieu: 6, chon: [{ id: 'trungcuon', g: 50, sl: 1, gia: 5000 }, ...['carot', 'dualeo', 'boxoi', 'cucai', 'bapcai'].map(id => ({ id, g: id === 'cucai' ? 25 : 20, gia: 2000 }))] },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đậm vị? Phần này tính thêm tiền.', it: 0, nhieu: 5, chon: [{ id: 'phomai', g: 20, gia: 7000 }, { id: 'xucxich', g: 30, gia: 7000 }, { id: 'kimchi', g: 30, gia: 4000 }, { id: 'mayo', g: 15, gia: 3000 }, { id: 'sotphomai', g: 20, gia: 4000 }] },
      ], kem: [{ id: 'gim', g: 3, sl: 1 }, { id: 'daume', g: 3, bo_duoc: true }, { id: 'me', g: 1, bo_duoc: true }, { id: 'hop', sl: 1 }] },
  ],
};
