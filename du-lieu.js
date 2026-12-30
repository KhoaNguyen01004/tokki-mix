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
  // gà, canh: phần cố định của món
  ucga: { ten: 'Ức gà phi lê', von: 90000, dd: [120, 22.5, 0, 2.6], uoc: 1, di: [], look: { k: 'garan', kieu: 'vien' } },
  gamieng: { ten: 'Đùi gà góc tư', von: 76000, dd: [180, 17.5, 0, 12], uoc: 1, di: [], look: { k: 'garan', kieu: 'mieng' } },
  galac: { ten: 'Ức gà không xương', von: 90000, dd: [120, 22.5, 0, 2.6], uoc: 1, di: [], look: { k: 'garan', kieu: 'lac' } },
  botchien: { ten: 'Bột chiên giòn', von: 60000, dd: [350, 8, 77, 1], uoc: 1, di: ['gluten', 'daunanh'], chay: 1 },
  botbap: { ten: 'Bột bắp', von: 40000, dd: [381, .3, 91, .1], uoc: 1, di: [], chay: 1 },
  giaviga: { ten: 'Gia vị ướp', von: 1000, donvi: 'phần', dd: [180, 7, 36, 1], uoc: 1, di: ['daunanh', 'gluten'], chay: 1 },
  dauan: { ten: 'Dầu ăn', von: 2000, donvi: 'phần', dd: [884, 0, 0, 100], uoc: 1, di: ['daunanh'], chay: 1 }, // g ghi ở món là phần dầu ước tính ngấm vào gà
  rongcanh: { ten: 'Rong biển khô', von: 600000, dd: [250, 20, 42, 3], uoc: 1, di: [], chay: 1, look: { k: 'rongcanh' } },
  dauhunon: { ten: 'Đậu hũ non', von: 60000, dd: [55, 5.3, 2.2, 2.7], uoc: 1, di: ['daunanh'], chay: 1, moi: 'Đậu hũ non mềm mịn, húp cùng nước canh.', look: { k: 'khoi', m: 'dauhu', s: .5 } },
  dauhucanh: { ten: 'Đậu hũ non', von: 60000, dd: [55, 5.3, 2.2, 2.7], uoc: 1, di: ['daunanh'], chay: 1, look: { k: 'daucanh', m: 'dauhu' } },
  kimchicanh: { ten: 'Kim chi', von: 70000, dd: [15, 1.1, 2.4, .5], di: ['ca', 'giapxac'], look: { k: 'kimchicanh', m: 'kimchi' } },
  tuongot: { ten: 'Tương ớt gochujang', von: 130000, dd: [200, 5, 43, 2], uoc: 1, di: ['daunanh', 'gluten'], chay: 1 },
  hanhla: { ten: 'Hành lá', von: 40000, dd: [32, 1.8, 7.3, .2], di: [], chay: 1, look: { k: 'hanh' } },
  toi: { ten: 'Tỏi', von: 40000, dd: [149, 6.4, 33, .5], di: [], chay: 1 },
  giavicanh: { ten: 'Gia vị nước dùng', von: 500, donvi: 'phần', dd: [90, 9, 12, .5], uoc: 1, di: ['daunanh', 'gluten', 'ca'] },
  hopcanh: { ten: 'Hộp, muỗng', von: 2500, donvi: 'bộ', di: [], khongAn: 1 },
  hopga: { ten: 'Hộp giấy', von: 1600, donvi: 'cái', di: [], khongAn: 1 },
  // topping của canh
  trungcanh: { ten: 'Trứng', von: 3000, donvi: 'quả', dd: [143, 12.6, .7, 9.5], uoc: 1, di: ['trung'], moi: 'Trứng thái sợi, bé nào cũng thích.', look: { k: 'soi', color: '#f6cf5a', tip: '#fff0b8', n: 40, r: .06, flat: .4, vary: .22, rough: .5 } },
  heobam: { ten: 'Thịt heo bằm', von: 90000, dd: [212, 17, 0, 16], uoc: 1, di: ['daunanh', 'gluten'], moi: 'Heo bằm ngọt nước, húp là ghiền.', look: { k: 'lat', m: 'heobam', s: .62, n: 6 } },
  bachi: { ten: 'Ba chỉ heo', von: 187000, dd: [518, 9.3, 0, 53], uoc: 1, di: [], moi: 'Ba chỉ béo nhẹ, hợp nhất với canh kim chi.', look: { k: 'lat', m: 'bachi', s: .95, n: 4 } },
  thapcam: { ten: 'Thập cẩm (bò, tôm, nấm)', von: 176000, vonUoc: 1, dd: [86, 14.9, 2.6, 1.8], uoc: 1, di: ['daunanh', 'gluten', 'me', 'giapxac'], moi: 'Thập cẩm có đủ bò, tôm và nấm trong một tô.', look: { k: 'thapcam', gom: ['bo', 'tom', 'namkim'] } },
  // sốt và bột cho gà
  sotcay: { ten: 'Sốt cay Hàn Quốc', von: 80000, dd: [190, 3, 42, 1.5], uoc: 1, di: ['daunanh', 'gluten'], chay: 1, moi: 'Sốt cay ngọt áo đều từng miếng, đúng kiểu quán Hàn.', look: { k: 'ao', c: '#841504' } },
  sotmatong: { ten: 'Sốt mật ong', von: 80000, dd: [260, 1, 64, .5], uoc: 1, di: ['daunanh', 'gluten'], moi: 'Mật ong ngọt thanh, không cay.', look: { k: 'ao', c: '#a06409', mo: .8 } },
  sotbbq: { ten: 'Sốt BBQ', von: 80000, dd: [170, 1, 40, .5], uoc: 1, di: ['daunanh', 'gluten'], moi: 'BBQ khói nhẹ, ngọt mặn vừa miệng.', look: { k: 'ao', c: '#421206' } },
  sotphomaiga: { ten: 'Sốt phô mai', von: 120000, dd: [250, 6, 8, 21], uoc: 1, di: ['sua'], chay: 1, moi: 'Phô mai béo phủ lên gà giòn, khỏi bàn.', look: { k: 'ao', c: '#c88705', phu: .5, day: 1.6 } },
  sotbotoi: { ten: 'Sốt bơ tỏi', von: 100000, dd: [420, 2, 12, 41], uoc: 1, di: ['sua'], chay: 1, moi: 'Bơ tỏi thơm lừng, mở hộp là biết liền.', look: { k: 'ao', c: '#d39b17', mo: .55, vun: '#f6e6b4' } },
  sotteriyaki: { ten: 'Sốt teriyaki', von: 80000, dd: [150, 4, 32, .2], uoc: 1, di: ['daunanh', 'gluten'], chay: 1, moi: 'Teriyaki mặn ngọt, dễ ăn.', look: { k: 'ao', c: '#5a250a', mo: .85 } },
  botphomai: { ten: 'Bột phô mai', von: 2000, donvi: 'phần', dd: [480, 12, 50, 26], uoc: 1, di: ['sua'], chay: 1, moi: 'Lắc phô mai, mằn mặn béo béo.', look: { k: 'ao', c: '#d38f03', kho: 1 } },
  botrongbien: { ten: 'Bột rong biển', von: 2000, donvi: 'phần', dd: [300, 15, 45, 6], uoc: 1, di: ['me'], chay: 1, moi: 'Rong biển thơm mùi biển, ăn không ngán.', look: { k: 'ao', c: '#2d421a', kho: 1 } },
  botbbq: { ten: 'Bột BBQ', von: 2000, donvi: 'phần', dd: [330, 8, 65, 4], uoc: 1, di: ['daunanh', 'gluten'], chay: 1, moi: 'Bột BBQ khói nhẹ, lắc đều là xong.', look: { k: 'ao', c: '#7c2d10', kho: 1 } },
  bottrungmuoi: { ten: 'Bột trứng muối', von: 1000, donvi: 'phần', dd: [470, 14, 48, 25], uoc: 1, di: ['trung', 'sua'], moi: 'Trứng muối bùi bùi, món nhiều người gọi lại.', look: { k: 'ao', c: '#bf7206', kho: 1 } },
  // nước: mỗi vị là một ly 500 ml. c, c2: màu ở mặt và ở đáy; trai: thứ thả vào ly
  tradao: { ten: 'Trà đào', von: 7500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Trà đào thơm, thêm mấy miếng đào giòn.', look: { k: 'nuoc', c: '#cf6b0d', c2: '#a7410e', trai: ['dao', 'dao', 'dao'] } },
  travai: { ten: 'Trà vải', von: 7500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Trà vải ngọt mát, giải cay rất đã.', look: { k: 'nuoc', c: '#e8805a', c2: '#d3452f', trai: ['vai', 'vai', 'vai'] } },
  tradau: { ten: 'Trà dâu', von: 7500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#d51e14', c2: '#99131e', trai: ['dau', 'dau', 'dau'] } },
  trachanhday: { ten: 'Trà chanh dây', von: 7500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Chanh dây chua thanh, uống là tỉnh.', look: { k: 'nuoc', c: '#d69102', c2: '#b96605', trai: ['chanhday', 'chanhday'], hat: 1 } },
  tratac: { ten: 'Trà tắc mật ong', von: 6500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Trà tắc mật ong dịu cổ.', look: { k: 'nuoc', c: '#be7e16', c2: '#9a520e', trai: ['tac', 'tac', 'tac', 'tac'] } },
  tracamsa: { ten: 'Trà cam sả', von: 8500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Cam sả thơm nhẹ, hợp với đồ chiên.', look: { k: 'nuoc', c: '#d87807', c2: '#af4b0d', trai: ['cam', 'cam', 'xa'] } },
  tradautam: { ten: 'Trà dâu tằm', von: 7500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#731535', c2: '#400721', trai: ['dautam', 'dautam', 'dautam'] } },
  trakiwi: { ten: 'Trà kiwi', von: 8000, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#96a32e', c2: '#68801a', trai: ['kiwi', 'kiwi', 'kiwi'] } },
  sodadau: { ten: 'Soda dâu', von: 7700, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, moi: 'Soda dâu sủi bọt, uống cùng gà là đúng bài.', look: { k: 'nuoc', c: '#ff3f3f', c2: '#b4121f', trai: ['dau', 'dau', 'dau'], ga: 1 } },
  sodavietquat: { ten: 'Soda việt quất', von: 7700, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#4b4bdf', c2: '#271d7c', trai: ['vietquat', 'vietquat', 'vietquat', 'vietquat'], ga: 1 } },
  sodadao: { ten: 'Soda đào', von: 7700, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#ff9448', c2: '#e95b07', trai: ['dao', 'dao', 'dao'], ga: 1 } },
  sodatao: { ten: 'Soda táo xanh', von: 7700, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, moi: 'Táo xanh chua nhẹ, mát rượi.', look: { k: 'nuoc', c: '#b3ec42', c2: '#4b901c', trai: ['tao', 'tao', 'tao'], ga: 1 } },
  sodachanh: { ten: 'Soda chanh', von: 7200, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, moi: 'Soda chanh sảng khoái, ít ngọt gắt.', look: { k: 'nuoc', c: '#e5f16d', c2: '#b5d027', trai: ['chanh', 'chanh', 'chanh'], ga: 1 } },
  sodavai: { ten: 'Soda vải', von: 7200, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#ff8390', c2: '#f04c66', trai: ['vai', 'vai', 'vai'], ga: 1 } },
  sodakiwi: { ten: 'Soda kiwi', von: 8200, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#c6eb35', c2: '#5e8718', trai: ['kiwi', 'kiwi', 'kiwi'], ga: 1 } },
  trasuatt: { ten: 'Trà sữa truyền thống', von: 9225, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua'], chay: 1, moi: 'Trà sữa trân châu, món quen không bao giờ sai.', look: { k: 'nuoc', c: '#c9884f', c2: '#aa6f3f', duc: 1, tranchau: 1 } },
  trasuamatcha: { ten: 'Trà sữa matcha', von: 11725, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua'], chay: 1, moi: 'Matcha thơm, hơi đắng nhẹ ở cuối.', look: { k: 'nuoc', c: '#97b957', c2: '#d6dca4', duc: 1, tranchau: 1, rac: '#527b20' } },
  trasuasocola: { ten: 'Trà sữa socola', von: 11225, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua', 'daunanh'], chay: 1, look: { k: 'nuoc', c: '#7a492d', c2: '#5f321a', duc: 1, tranchau: 1, vach: '#291107', rac: '#291107' } },
  trasuakhoaimon: { ten: 'Trà sữa khoai môn', von: 11225, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua'], chay: 1, moi: 'Khoai môn bùi, màu tím xinh.', look: { k: 'nuoc', c: '#ab7dc9', c2: '#8f61b7', duc: 1, tranchau: 1, trai: ['khoaimon', 'khoaimon', 'khoaimon'] } },
  trasuadau: { ten: 'Trà sữa dâu', von: 11225, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua'], chay: 1, look: { k: 'nuoc', c: '#f3888f', c2: '#e65867', duc: 1, tranchau: 1, trai: ['dau', 'dau'] } },
  trasuacaramel: { ten: 'Trà sữa caramel', von: 11225, donvi: 'ly', ml: 1, dd: [72, 1.2, 11.5, 2.4], uoc: 1, di: ['sua'], chay: 1, look: { k: 'nuoc', c: '#d78f3e', c2: '#ab6e30', duc: 1, tranchau: 1, vach: '#7c3801' } },
  nuocgao: { ten: 'Nước gạo Hàn Quốc', von: 10000, donvi: 'ly', ml: 1, dd: [45, .3, 11, 0], uoc: 1, di: ['gluten'], chay: 1, moi: 'Nước gạo ngọt dịu, người Hàn hay uống sau bữa ăn.', look: { k: 'nuoc', c: '#e4ce9c', c2: '#ceb375', duc: .9, gao: 1 } },
  suachuoi: { ten: 'Sữa chuối Hàn Quốc', von: 10000, donvi: 'ly', ml: 1, dd: [78, 2.4, 12, 2.2], uoc: 1, di: ['sua'], chay: 1, moi: 'Sữa chuối béo thơm, dịu cay cực nhanh.', look: { k: 'nuoc', c: '#ffdf5d', c2: '#f8ce32', duc: 1, trai: ['chuoi', 'chuoi', 'chuoi'] } },
  traluamach: { ten: 'Trà lúa mạch', von: 5000, donvi: 'ly', ml: 1, dd: [2, 0, .4, 0], uoc: 1, di: ['gluten'], chay: 1, moi: 'Trà lúa mạch không đường, gần như không có kcal.', look: { k: 'nuoc', c: '#9a601e', c2: '#733d0b', lua: 1 } },
  nuocmo: { ten: 'Nước mơ Hàn Quốc', von: 9000, donvi: 'ly', ml: 1, dd: [42, .1, 10.5, 0], uoc: 1, di: [], chay: 1, look: { k: 'nuoc', c: '#e1c32a', c2: '#9e8423', trai: ['mo', 'mo', 'mo'] } },
  traque: { ten: 'Trà quế mật ong', von: 8000, donvi: 'ly', ml: 1, dd: [36, 0, 9, 0], uoc: 1, di: [], chay: 1, moi: 'Trà quế thơm ấm, có mật ong.', look: { k: 'nuoc', c: '#934410', c2: '#612505', trai: ['que', 'que'] } },
  suadau: { ten: 'Sữa dâu tươi', von: 11000, donvi: 'ly', ml: 1, dd: [75, 2.3, 11.5, 2.2], uoc: 1, di: ['sua'], chay: 1, moi: 'Sữa dâu tươi, đáy ly toàn dâu dầm.', look: { k: 'nuoc', c: '#f9adad', c2: '#d71a2e', duc: 1, trai: ['dau', 'dau', 'dau'], vach: '#b31328' } },
  nuocchanh: { ten: 'Nước chanh mật ong', von: 6500, donvi: 'ly', ml: 1, dd: [32, .1, 8, 0], uoc: 1, di: [], chay: 1, moi: 'Chanh mật ong chua dịu, dễ uống.', look: { k: 'nuoc', c: '#f1d740', c2: '#c09b1c', trai: ['chanh', 'chanh', 'chanh'] } },
  hop: { ten: 'Hộp, đũa, muỗng', von: 3500, donvi: 'bộ', di: [], khongAn: 1 },
};
const rau = ['carot', 'dualeo', 'boxoi', 'giado', 'bapcai', 'kimchi'];

/** Nhóm món trên trang đầu, theo đúng thứ tự hiện ra. Món không ghi `nhom` là món chính. */
export const NHOM = { chinh: 'Món chính', ga: 'Gà Hàn Quốc', canh: 'Canh nóng', nuoc: 'Nước uống' };

export const QUAN = {
  ban: 2, // đợt thực đơn: tăng lên mỗi khi thêm món mà bản cũ trên máy chủ chưa có, rồi chạy lại supabase/seed.sql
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
    // Gà: giá theo bảng của khách. Sốt bơ tỏi, teriyaki và bột BBQ chỉ có cost trong bảng, giá bán là đề xuất.
    { id: 'gavien', nhom: 'ga', ten: 'Gà popcorn', phu: 'Gà viên chiên giòn', mo_ta: 'Gà viên chiên giòn, áo sốt bạn chọn.', vat: 'hop', gia: 35000, gom: 'Giá một hộp', gom2: 'đã gồm gà viên chiên giòn. Sốt cộng thêm như trên, không lấy sốt cũng được.', khong: 'truyền thống', goi_y: { sot: ['sotcay'] },
      buoc: [{ id: 'sot', ten: 'Sốt', hoi: 'Áo gà với sốt gì nè?', it: 0, nhieu: 1, cay: ['sotcay'], chon: [{ id: 'sotcay', g: 25, gia: 4000 }, { id: 'sotmatong', g: 25, gia: 4000 }, { id: 'sotbbq', g: 25, gia: 4000 }, { id: 'sotphomaiga', g: 25, gia: 7000 }, { id: 'sotbotoi', g: 25, gia: 5000 }, { id: 'sotteriyaki', g: 25, gia: 4000 }] }],
      kem: [{ id: 'ucga', g: 150 }, { id: 'botchien', g: 25 }, { id: 'botbap', g: 10 }, { id: 'giaviga', g: 6, sl: 1 }, { id: 'dauan', g: 15, sl: 1 }, { id: 'hop', sl: 1 }] },
    { id: 'gamieng', nhom: 'ga', ten: 'Gà nguyên miếng', phu: 'Đùi gà góc tư', mo_ta: 'Đùi gà góc tư chiên giòn, ăn cả xương.', vat: 'hop', gia: 39000, gom: 'Giá một hộp', gom2: 'đã gồm gà nguyên miếng chiên giòn. Sốt cộng thêm như trên, không lấy sốt cũng được.', khong: 'chiên giòn', goi_y: { sot: ['sotmatong'] },
      buoc: [{ id: 'sot', ten: 'Sốt', hoi: 'Áo gà với sốt gì nè?', it: 0, nhieu: 1, cay: ['sotcay'], chon: [{ id: 'sotcay', g: 25, gia: 6000 }, { id: 'sotmatong', g: 25, gia: 6000 }, { id: 'sotphomaiga', g: 25, gia: 10000 }] }],
      kem: [{ id: 'gamieng', g: 220 }, { id: 'botchien', g: 25 }, { id: 'botbap', g: 10 }, { id: 'giaviga', g: 6, sl: 1 }, { id: 'dauan', g: 15, sl: 1 }, { id: 'hop', sl: 1 }] },
    { id: 'galac', nhom: 'ga', ten: 'Gà lắc', phu: 'Không xương', mo_ta: 'Gà không xương, lắc cùng bột bạn chọn.', vat: 'hop', gia: 29000, gom: 'Giá một hộp', gom2: 'đã gồm gà và một loại bột.', goi_y: { bot: ['botphomai'] },
      buoc: [{ id: 'bot', ten: 'Bột lắc', hoi: 'Lắc gà với bột gì đây?', it: 1, nhieu: 1, chon: [{ id: 'botphomai', g: 8, gia: 3000 }, { id: 'botrongbien', g: 8 }, { id: 'botbbq', g: 8 }, { id: 'bottrungmuoi', g: 8, gia: 6000 }] }],
      kem: [{ id: 'galac', g: 120 }, { id: 'botchien', g: 20 }, { id: 'botbap', g: 10 }, { id: 'giaviga', g: 6, sl: 1 }, { id: 'dauan', g: 15, sl: 1 }, { id: 'hopga', sl: 1 }] },
    // Canh: tôm ở canh kim chi, thanh cua, nấm và đậu hũ thêm không có giá bán trong bảng nên lấy theo giá các món đang bán.
    { id: 'canhrong', nhom: 'canh', ten: 'Canh rong biển', phu: 'Miyeok-guk', mo_ta: 'Nước thanh, rong biển và đậu hũ non.', vat: 'canh', nuoc: ['#72733a', '#3f4a20'], gia: 18000, gom: 'Giá một tô', gom2: 'đã gồm rong biển và đậu hũ non. Không thêm gì cũng ngon.', khong: 'truyền thống', goi_y: { dam: ['bo'], them: [] },
      buoc: [
        { id: 'dam', ten: 'Món chính', hoi: 'Canh nấu với gì? Lấy tới 2 loại, hoặc để nguyên.', it: 0, nhieu: 2, chon: [{ id: 'trungcanh', g: 50, sl: 1, gia: 4000 }, { id: 'heobam', g: 30, gia: 11000 }, { id: 'bo', g: 30, gia: 7000 }, { id: 'tom', g: 30, gia: 7000 }, { id: 'thapcam', g: 45, gia: 11000 }] },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đầy tô? Phần này tính thêm tiền.', it: 0, nhieu: 3, chon: [{ id: 'dauhunon', g: 30, gia: 2000 }, { id: 'thanhcua', g: 30, gia: 6000 }, { id: 'namkim', g: 30, gia: 2000 }] },
      ], kem: [{ id: 'rongcanh', g: 5 }, { id: 'dauhucanh', g: 50, bo_duoc: true }, { id: 'toi', g: 3, bo_duoc: true }, { id: 'daume', g: 5, bo_duoc: true }, { id: 'giavicanh', g: 8, sl: 1 }, { id: 'hopcanh', sl: 1 }] },
    { id: 'canhkimchi', nhom: 'canh', ten: 'Canh kim chi', phu: 'Kimchi-jjigae', mo_ta: 'Chua cay, nóng hổi, có đậu hũ non.', vat: 'canh', nuoc: ['#94280a', '#5a1204'], gia: 22000, gom: 'Giá một tô', gom2: 'đã gồm kim chi và đậu hũ non. Không thêm gì cũng ngon.', khong: 'truyền thống', goi_y: { dam: ['bachi'], them: [] },
      buoc: [
        { id: 'dam', ten: 'Món chính', hoi: 'Canh nấu với gì? Lấy tới 2 loại, hoặc để nguyên.', it: 0, nhieu: 2, cay: true, cayTu: 1, chon: [{ id: 'bachi', g: 30, gia: 3000 }, { id: 'bo', g: 30, gia: 7000 }, { id: 'xucxich', g: 40, gia: 5000 }, { id: 'tom', g: 30, gia: 7000 }, { id: 'thapcam', g: 45, gia: 13000 }] },
        { id: 'them', ten: 'Topping', hoi: 'Thêm gì cho đầy tô? Phần này tính thêm tiền.', it: 0, nhieu: 3, chon: [{ id: 'phomai', g: 20, gia: 5000 }, { id: 'thanhcua', g: 30, gia: 6000 }, { id: 'namkim', g: 30, gia: 2000 }] },
      ], kem: [{ id: 'kimchicanh', g: 60 }, { id: 'dauhucanh', g: 50, bo_duoc: true }, { id: 'tuongot', g: 10 }, { id: 'hanhla', g: 5, bo_duoc: true }, { id: 'toi', g: 3, bo_duoc: true }, { id: 'daume', g: 2, bo_duoc: true }, { id: 'giavicanh', g: 8, sl: 1 }, { id: 'hopcanh', sl: 1 }] },
    { id: 'tra', nhom: 'nuoc', ten: 'Trà trái cây', phu: 'Ly 500 ml', mo_ta: 'Trà pha lạnh cùng trái cây, 8 vị.', vat: 'ly', goi_y: { dam: ['tradao'] },
      buoc: [{ id: 'dam', ten: 'Vị', hoi: 'Bạn uống trà gì?', it: 1, nhieu: 1, chon: [{ id: 'tradao', g: 500, gia: 20000 }, { id: 'travai', g: 500, gia: 20000 }, { id: 'tradau', g: 500, gia: 20000 }, { id: 'trachanhday', g: 500, gia: 20000 }, { id: 'tratac', g: 500, gia: 18000 }, { id: 'tracamsa', g: 500, gia: 20000 }, { id: 'tradautam', g: 500, gia: 20000 }, { id: 'trakiwi', g: 500, gia: 22000 }] }], kem: [] },
    { id: 'soda', nhom: 'nuoc', ten: 'Soda trái cây', phu: 'Ly 500 ml', mo_ta: 'Soda có ga, mát và sủi bọt, 7 vị.', vat: 'ly', goi_y: { dam: ['sodadau'] },
      buoc: [{ id: 'dam', ten: 'Vị', hoi: 'Soda vị gì cho mát?', it: 1, nhieu: 1, chon: [{ id: 'sodadau', g: 500, gia: 22000 }, { id: 'sodavietquat', g: 500, gia: 22000 }, { id: 'sodadao', g: 500, gia: 22000 }, { id: 'sodatao', g: 500, gia: 20000 }, { id: 'sodachanh', g: 500, gia: 20000 }, { id: 'sodavai', g: 500, gia: 22000 }, { id: 'sodakiwi', g: 500, gia: 24000 }] }], kem: [] },
    { id: 'trasua', nhom: 'nuoc', ten: 'Trà sữa', phu: 'Ly 500 ml', mo_ta: 'Trà sữa có trân châu, 6 vị.', vat: 'ly', goi_y: { dam: ['trasuatt'] },
      buoc: [{ id: 'dam', ten: 'Vị', hoi: 'Trà sữa vị nào đây?', it: 1, nhieu: 1, chon: [{ id: 'trasuatt', g: 500, gia: 25000 }, { id: 'trasuamatcha', g: 500, gia: 27000 }, { id: 'trasuasocola', g: 500, gia: 27000 }, { id: 'trasuakhoaimon', g: 500, gia: 27000 }, { id: 'trasuadau', g: 500, gia: 27000 }, { id: 'trasuacaramel', g: 500, gia: 27000 }] }], kem: [] },
    { id: 'nuochan', nhom: 'nuoc', ten: 'Nước Hàn Quốc', phu: 'Ly 500 ml', mo_ta: 'Nước gạo, sữa chuối, trà lúa mạch và nhiều vị khác.', vat: 'ly', goi_y: { dam: ['nuocgao'] },
      buoc: [{ id: 'dam', ten: 'Vị', hoi: 'Thử vị Hàn nào nè?', it: 1, nhieu: 1, chon: [{ id: 'nuocgao', g: 500, gia: 25000 }, { id: 'suachuoi', g: 500, gia: 25000 }, { id: 'traluamach', g: 500, gia: 15000 }, { id: 'nuocmo', g: 500, gia: 22000 }, { id: 'traque', g: 500, gia: 22000 }, { id: 'suadau', g: 500, gia: 27000 }, { id: 'nuocchanh', g: 500, gia: 18000 }] }], kem: [] },
  ],
};
