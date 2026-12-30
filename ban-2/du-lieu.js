// Dữ liệu quán. Thêm quán hay thêm món chỉ sửa ở đây (hoặc trong trang nhà hàng), không đụng code.
// dd: [kcal, đạm, tinh bột, béo] trên 100 g đúng dạng ghi ở `g` (gạo, mì tính theo cân SỐNG). uoc: true = số ước tính, cần đối chiếu nhãn.
// di: chất gây dị ứng, khai theo hướng thận trọng, quán phải đối chiếu nhãn thật. Để null nghĩa là chưa khai, nguyên liệu đó sẽ không bán được.
export const DI_UNG = { gluten: 'Lúa mì, gluten', giapxac: 'Tôm, cua', nhuyenthe: 'Mực, ốc, sò', trung: 'Trứng', ca: 'Cá', sua: 'Sữa', dauphong: 'Đậu phộng', hat: 'Các loại hạt', me: 'Mè (vừng)', daunanh: 'Đậu nành' };
export const CAY = ['Không cay', 'Cay nhẹ', 'Cay vừa', 'Cay nồng', 'Cay xè'];

// look.q: hình dạng khi nằm trong cuộn kimbap (que, tron, soi, la, thit, sot), c và c2 là màu ruột và màu da.
const N = {
  // nền
  com: { ten: 'Cơm trắng dẻo', von: 22000, dd: [358, 6.5, 79.2, .5], di: [], chay: 1, look: { k: 'hat' } },
  gaolut: { ten: 'Cơm gạo lứt', von: 40000, vonUoc: 1, dd: [362, 7.5, 76.2, 2.7], uoc: 1, di: [], chay: 1, moi: 'Nhiều chất xơ hơn cơm trắng, kcal gần như nhau.', look: { k: 'hat', color: '#b98a5c', under: '#6f4a2b' } },
  raunen: { ten: 'Xà lách thay cơm', von: 45000, dd: [15, 1.4, 2.9, .2], uoc: 1, di: [], chay: 1, look: { k: 'rau' } },
  mi: { ten: 'Mì cay Hàn', von: 18000, donvi: 'gói', dd: [440, 10.2, 60.3, 17.6], uoc: 1, di: ['gluten', 'daunanh'], look: { k: 'mi' } },
  milanh: { ten: 'Mì lạnh', von: 80000, dd: [350, 11, 72, 1.5], uoc: 1, di: ['gluten'], chay: 1, look: { k: 'mi', color: '#cdb48c', tip: '#c2a679', under: '#8d7448', gloss: .4 } },
  // đạm
  bo: { ten: 'Thịt bò', von: 260000, dd: [135, 21.9, 0, 4.6], di: ['daunanh', 'gluten', 'me'], moi: 'Bò xào đậm đà, hợp nhất với cơm nóng.', look: { k: 'nhum', m: 'bo', s: 1.55, q: { d: 'thit', c: '#3a1c10', c2: '#6b3820' } } },
  heo: { ten: 'Heo nạc vai', von: 128000, dd: [132, 18.7, 0, 5.7], di: ['daunanh', 'gluten'], moi: 'Heo nướng cạnh xém, thơm mùi than.', look: { k: 'nhum', m: 'heo', s: 1.6, q: { d: 'thit', c: '#b5502a', c2: '#e0a064' } } },
  ga: { ten: 'Thịt gà', von: 90000, dd: [120, 22.5, 0, 2.6], uoc: 1, di: [], moi: 'Ức gà nhiều đạm, ít béo.', look: { k: 'lat', m: 'ga', s: .95, n: 3, q: { d: 'thit', c: '#f0dcbc', c2: '#c98645' } } },
  tom: { ten: 'Tôm', von: 220000, dd: [85, 20.1, 0, .5], di: ['giapxac'], moi: 'Tôm áp chảo ngọt thịt, nhẹ bụng.', look: { k: 'con', m: 'tom', s: .72, n: 4 } },
  dauhu: { ten: 'Đậu hũ', von: 30000, dd: [144, 17.3, 2.8, 8.7], di: ['daunanh'], chay: 1, moi: 'Đậu hũ mềm, món chay no lâu.', look: { k: 'khoi', m: 'dauhu', s: .5, n: 6 } },
  muc: { ten: 'Mực', von: 250000, dd: [92, 15.6, 3.1, 1.4], di: ['nhuyenthe'], moi: 'Mực khoanh giòn, chấm sốt cay là hết sảy.', look: { k: 'vong', n: 7 } },
  thanhcua: { ten: 'Thanh cua', von: 120000, dd: [95, 7.6, 15, .5], di: ['ca', 'giapxac', 'gluten', 'trung', 'daunanh'], look: { k: 'thanh', n: 5, q: { d: 'que', c: '#fff1e8', c2: '#d6382a' } } },
  cangu: { ten: 'Cá ngừ hộp', von: 210000, dd: [198, 29.1, 0, 8.2], di: ['ca'], look: { k: 'nhum', m: 'cangu', s: 1.4, q: { d: 'thit', c: '#dcb592', c2: '#b98663' } } },
  // rau
  carot: { ten: 'Cà rốt Đà Lạt', von: 36000, dd: [41, .9, 9.6, .2], di: [], chay: 1, look: { k: 'soi', color: '#ea6614', n: 74, r: .031, gloss: .2, rough: .45, vary: .28, q: { d: 'soi', c: '#ea6614' } } },
  dualeo: { ten: 'Dưa leo', von: 26000, dd: [15, .7, 3.6, .1], di: [], chay: 1, look: { k: 'lat', m: 'dualeo', s: .66, n: 5, q: { d: 'que', c: '#dfecb8', c2: '#3a7328' } } },
  boxoi: { ten: 'Cải bó xôi', von: 57000, dd: [23, 2.9, 3.6, .4], uoc: 1, di: [], chay: 1, look: { k: 'nhum', m: 'boxoi', s: 1.25, q: { d: 'la', c: '#1f4a1a', c2: '#4a8a34' } } },
  giado: { ten: 'Giá đỗ', von: 20000, dd: [30, 3, 5.9, .2], di: [], chay: 1, look: { k: 'soi', color: '#efe3c2', tip: '#d8b04a', n: 54, r: .031 } },
  bapcai: { ten: 'Bắp cải tím', von: 30000, dd: [31, 1.4, 7.4, .2], di: [], chay: 1, look: { k: 'soi', color: '#6d2a78', tip: '#d9b9dc', n: 60, r: .036, flat: .5, vary: .5, rough: .5, q: { d: 'soi', c: '#6d2a78', c2: '#d9b9dc' } } },
  kimchi: { ten: 'Kim chi', von: 70000, dd: [15, 1.1, 2.4, .5], di: ['ca', 'giapxac'], moi: 'Kim chi chua cay, ăn không ngán.', look: { k: 'nhum', m: 'kimchi', s: 1.15, q: { d: 'la', c: '#cf4119', c2: '#f3cfa6' } } },
  // topping
  bap: { ten: 'Bắp ngọt', von: 45000, dd: [67, 2.3, 14.3, 1.2], uoc: 1, di: [], chay: 1, moi: 'Bắp ngọt giòn, dịu vị cay.', look: { k: 'bap' } },
  namkim: { ten: 'Nấm kim châm', von: 50000, dd: [37, 2.7, 7.8, .3], uoc: 1, di: [], chay: 1, moi: 'Nấm kim châm giòn sần sật.', look: { k: 'soi', color: '#f3e9d2', tip: '#e9d3a6', n: 46, r: .024, cap: 2.5 } },
  phomai: { ten: 'Phô mai', von: 180000, dd: [299, 22.2, 2.4, 22.1], uoc: 1, di: ['sua'], chay: 1, moi: 'Phô mai tan chảy, dịu cay liền.', look: { k: 'chay', q: { d: 'que', c: '#ffd65c' } } },
  xucxich: { ten: 'Xúc xích', von: 110000, dd: [305, 11.5, 1.7, 27.6], uoc: 1, di: ['daunanh', 'gluten', 'sua'], look: { k: 'lat', m: 'xucxich', s: .55, n: 6, q: { d: 'tron', c: '#d9775a', c2: '#8f2f1f' } } },
  rongbien: { ten: 'Rong biển vụn', von: 250000, dd: [300, 40, 40, 4], uoc: 1, di: ['me'], chay: 1, moi: 'Rong biển vụn thơm mùi biển.', look: { k: 'rac', color: '#17281a', size: [.085, .008, .03], n: 120 } },
  trung: { ten: 'Trứng ốp la', von: 3000, donvi: 'quả', dd: [143, 12.6, .7, 9.5], uoc: 1, di: ['trung'], look: { k: 'giua', m: 'trung', s: 1.75 } },
  // riêng cho kimbap
  cucai: { ten: 'Củ cải vàng', von: 60000, dd: [35, .4, 8, .1], uoc: 1, di: [], chay: 1, moi: 'Củ cải vàng giòn, chua ngọt đúng vị kimbap.', look: { k: 'que', q: { d: 'que', c: '#f0b200', c2: '#d99a00' } } },
  mayo: { ten: 'Mayonnaise', von: 100000, dd: [680, 1, 1, 75], uoc: 1, di: ['trung', 'daunanh'], look: { k: 'sot', color: '#fff0cc', q: { d: 'sot', c: '#fff0cc' } } },
  sotphomai: { ten: 'Sốt phô mai', von: 120000, dd: [250, 6, 8, 21], uoc: 1, di: ['sua'], chay: 1, look: { k: 'sot', color: '#f2a71c', q: { d: 'sot', c: '#f2a71c' } } },
  trungcuon: { ten: 'Trứng cuộn', von: 3000, donvi: 'quả', dd: [143, 12.6, .7, 9.5], uoc: 1, di: ['trung'], look: { k: 'que', q: { d: 'que', c: '#f3c22e', c2: '#dca01c' } } },
  gim: { ten: 'Lá rong biển', von: 2500, donvi: 'lá', dd: [300, 40, 40, 4], uoc: 1, di: [], chay: 1 },
  // sốt
  gochujang: { ten: 'Sốt gochujang', von: 130000, dd: [200, 5, 43, 2], uoc: 1, di: ['daunanh', 'gluten'], chay: 1, look: { k: 'sot', color: '#7c0f08' } },
  bulgogi: { ten: 'Sốt bulgogi', von: 110000, dd: [160, 4, 35, 1], uoc: 1, di: ['daunanh', 'gluten', 'me'], chay: 1, moi: 'Sốt bulgogi ngọt dịu, không cay.', look: { k: 'sot', color: '#2a0f06' } },
  // bếp tự cho, khách không chọn
  daume: { ten: 'Dầu mè', von: 250000, dd: [884, 0, 0, 100], di: ['me'], chay: 1 },
  me: { ten: 'Mè rang', von: 100000, dd: [573, 17.7, 23.4, 49.7], uoc: 1, di: ['me'], chay: 1, look: { k: 'rac' } },
  hop: { ten: 'Hộp, đũa, muỗng', von: 3500, donvi: 'bộ', di: [], khongAn: 1 },
};
const rau = ['carot', 'dualeo', 'boxoi', 'giado', 'bapcai', 'kimchi'];

export const QUAN = {
  id: 'tokki', ten: 'Tokki Mix', la_demo: true, dia_chi: 'Điểm mẫu tại Thảo Điền, TP.HCM', vi_tri: [10.8035, 106.7335],
  // Giá một phần = `gia` của tô + `gia` từng món. Tách từ bảng của khách: chọn một món chính thì ra đúng giá cũ.
  // số tạm, chờ bên khách xác nhận. toiDa: đủ phủ hết TP.HCM (gồm Bình Dương, Vũng Tàu cũ). moiXe: một xe máy chở tối đa mấy phần
  ship: { dau: 15000, kmDau: 2, moiKm: 5000, toiDa: 130, heSo: 1.4, moiXe: 10 }, lam: { phut: 9, song_song: 3 },
  nguyen_lieu: N,
  mon: [
    { id: 'com', ten: 'Cơm trộn', phu: 'Bibimbap', mo_ta: 'Tự chọn nền, món chính, 5 loại rau và sốt.', vat: 'to', gia: 30000, goi_y: { nen: ['com'], dam: ['bo'], rau: ['carot', 'dualeo', 'boxoi', 'giado', 'kimchi'], them: [], sot: ['gochujang'] },
      buoc: [
        { id: 'nen', ten: 'Nền', hoi: 'Bạn ăn với cơm gì?', it: 1, nhieu: 1, chon: [{ id: 'com', g: 100 }, { id: 'gaolut', g: 100 }, { id: 'com', ma: 'nuacom', ten: 'Nửa phần cơm', g: 50 }, { id: 'raunen', g: 80 }] },
        { id: 'dam', ten: 'Món chính', hoi: 'Chọn món chính, lấy tới 3 loại nha.', it: 1, nhieu: 3, chon: [{ id: 'bo', g: 60, gia: 24000 }, { id: 'heo', g: 60, gia: 11000 }, { id: 'ga', g: 60, gia: 8000 }, { id: 'tom', g: 60, gia: 20000 }, { id: 'dauhu', g: 60, gia: 2000 }] },
        { id: 'rau', ten: 'Rau', hoi: 'Chọn tới 5 loại rau, đã gồm trong giá.', it: 0, nhieu: 5, chon: rau.map(id => ({ id, g: 25 })) },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đã miệng? Phần này tính thêm tiền.', it: 0, nhieu: 4, chon: [{ id: 'phomai', g: 20, gia: 6000 }, { id: 'bap', g: 25, gia: 2000 }, { id: 'namkim', g: 25, gia: 2000 }, { id: 'rongbien', g: 5, gia: 2000 }] },
        { id: 'sot', ten: 'Sốt', hoi: 'Sốt nào, cay tới đâu?', it: 0, nhieu: 2, cay: true, chon: [{ id: 'gochujang', g: 30 }, { id: 'bulgogi', g: 20 }] },
      ], kem: [{ id: 'trung', g: 50, sl: 1, bo_duoc: true }, { id: 'daume', g: 5, bo_duoc: true }, { id: 'me', g: 2, bo_duoc: true }, { id: 'hop', sl: 1 }] },
    { id: 'mi', ten: 'Mì trộn', phu: 'Bibim-myeon', mo_ta: 'Mì dai, sốt cay, thêm rau và topping.', vat: 'to', gia: 53000, goi_y: { nen: ['mi'], dam: ['tom'], rau: ['carot', 'dualeo', 'bapcai', 'kimchi'], them: [], sot: ['gochujang'] },
      buoc: [
        { id: 'nen', ten: 'Mì', hoi: 'Chọn loại mì trước nha.', it: 1, nhieu: 1, chon: [{ id: 'mi', g: 110, sl: 1 }, { id: 'milanh', g: 100 }] },
        { id: 'dam', ten: 'Món chính', hoi: 'Chọn món chính, lấy tới 3 loại nha.', it: 1, nhieu: 3, chon: [{ id: 'bo', g: 50, gia: 20000 }, { id: 'heo', g: 50, gia: 10000 }, { id: 'ga', g: 50, gia: 7000 }, { id: 'tom', g: 50, gia: 17000 }, { id: 'muc', g: 50, gia: 19000 }] },
        { id: 'rau', ten: 'Rau', hoi: 'Chọn tới 4 loại rau, đã gồm trong giá.', it: 0, nhieu: 4, chon: rau.map(id => ({ id, g: id === 'kimchi' ? 30 : 25 })) },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đã miệng? Phần này tính thêm tiền.', it: 0, nhieu: 5, chon: [{ id: 'phomai', g: 20, gia: 6000 }, { id: 'xucxich', g: 30, gia: 5000 }, { id: 'thanhcua', g: 30, gia: 6000 }, { id: 'namkim', g: 25, gia: 2000 }, { id: 'rongbien', g: 5, gia: 2000 }] },
        { id: 'sot', ten: 'Sốt', hoi: 'Sốt nào, cay tới đâu?', it: 0, nhieu: 2, cay: true, chon: [{ id: 'gochujang', g: 30 }, { id: 'bulgogi', g: 20 }] },
      ], kem: [{ id: 'trung', g: 50, sl: 1, bo_duoc: true }, { id: 'daume', g: 5, bo_duoc: true }, { id: 'me', g: 2, bo_duoc: true }, { id: 'hop', sl: 1 }] },
    { id: 'kimbap', ten: 'Kimbap', phu: 'Cơm cuộn rong biển', mo_ta: 'Tự chọn nhân, Tokki cuộn rồi cắt 8 khoanh.', vat: 'cuon', gia: 27000, goi_y: { nen: ['com'], dam: ['bo'], rau: ['carot', 'dualeo', 'boxoi', 'cucai'], them: [] },
      buoc: [
        { id: 'nen', ten: 'Cơm', hoi: 'Dàn cơm gì lên lá rong biển?', it: 1, nhieu: 1, chon: [{ id: 'com', g: 80 }, { id: 'gaolut', g: 80 }] },
        { id: 'dam', ten: 'Nhân chính', hoi: 'Chọn nhân chính, lấy tới 2 loại nha.', it: 1, nhieu: 2, chon: [{ id: 'bo', g: 40, gia: 16000 }, { id: 'heo', g: 40, gia: 8000 }, { id: 'ga', g: 40, gia: 6000 }, { id: 'thanhcua', g: 40, gia: 7000 }, { id: 'cangu', g: 40, gia: 13000 }] },
        { id: 'rau', ten: 'Rau', hoi: 'Chọn tới 4 loại rau, đã gồm trong giá.', it: 0, nhieu: 4, chon: ['carot', 'dualeo', 'boxoi', 'cucai', 'bapcai'].map(id => ({ id, g: 30 })) },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đậm vị? Phần này tính thêm tiền.', it: 0, nhieu: 3, chon: [{ id: 'phomai', g: 20, gia: 6000 }, { id: 'xucxich', g: 30, gia: 5000 }, { id: 'kimchi', g: 30, gia: 3000 }, { id: 'mayo', g: 15, gia: 2000 }, { id: 'sotphomai', g: 20, gia: 4000 }] },
      ], kem: [{ id: 'gim', g: 3, sl: 1 }, { id: 'trungcuon', g: 50, sl: 1, bo_duoc: true }, { id: 'daume', g: 5, bo_duoc: true }, { id: 'me', g: 2, bo_duoc: true }, { id: 'hop', sl: 1 }] },
  ],
};
