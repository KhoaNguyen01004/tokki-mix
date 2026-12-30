// Đánh giá và số bán MẪU cho bài trình diễn, tự viết, không phải khách thật. Mọi chỗ hiện ra đều có nhãn "Mẫu".
export const GU = { cay: 'Mê cay', nhat: 'Ăn nhạt', it_beo: 'Ăn ít béo', dam: 'Cần nhiều đạm', rau: 'Thích rau', no: 'Ăn cho no', lan_dau: 'Lần đầu ăn món Hàn' };
const com = (dam, rau = 'carot dualeo boxoi giado kimchi', them = '', sot = 'gochujang', cay = 1, nen = 'com') => pick('com', { nen, dam, rau, them, sot }, cay), mi = (dam, rau = 'carot dualeo bapcai kimchi', them = '', cay = 2, nen = 'mi', sot = 'gochujang') => pick('mi', { nen, dam, rau, them, sot }, cay), cuon = (dam, rau = 'carot dualeo boxoi cucai', them = '', nen = 'com') => pick('kimbap', { nen, dam, rau, them }, 0);
function pick(mon, chon, cay) { return { mon, chon: Object.fromEntries(Object.entries(chon).map(([k, v]) => [k, v.split(' ').filter(Boolean)])), bo: [], cay }; }
const mot = (mon, chon, cay = 0) => pick(mon, chon, cay); // món phụ: bước nào không ghi thì để trống
const m = (ngay, ten, sao, hop, gu, pick, chu, anh) => ({ ngay, ten, sao, hop, gu: gu.split(' '), pick, mon: pick.mon, chu, anh: anh && `assets/img/danh-gia/${anh}.webp`, mau: true });
export const MAU = [
  m(1, 'Ngọc Anh', 5, 'hop', 'cay no', com('bo', undefined, 'phomai', undefined, 3), 'Cay nồng mà có phô mai kéo lại nên ăn cuốn lắm. Bò xào đậm, trộn đều lên là hết tô lúc nào không hay.', 'com-3'),
  m(2, 'Minh Trí', 5, 'hop', 'dam no', com('bo ga', undefined, '', 'bulgogi', 0), 'Tập gym về làm tô bò cộng gà, no tới tối. Sốt bulgogi ngọt dịu, không cay.', 'com-1'),
  m(3, 'Thu Hà', 4, 'hop', 'it_beo rau', com('dauhu', 'carot dualeo boxoi giado bapcai', 'namkim', 'gochujang', 1, 'gaolut'), 'Đậu hũ mềm, rau giòn. Gạo lứt hơi khô một chút, xin thêm sốt thì vừa.', 'com-2'),
  m(4, 'Bảo Long', 5, 'hop', 'lan_dau', com('bo'), 'Lần đầu ăn bibimbap nên chọn combo gợi ý cho chắc. Đúng là trộn lên mới ngon, trứng béo hòa với cơm.', 'com-5'),
  m(5, 'Khánh Vy', 3, 'tam', 'nhat', com('heo', undefined, '', 'gochujang', 1), 'Mình ăn nhạt nên thấy sốt hơi đậm dù chọn cay nhẹ. Lần sau chắc chọn bulgogi.'),
  m(6, 'Quốc Huy', 5, 'hop', 'cay', com('heo', 'carot giado kimchi', 'phomai', undefined, 4), 'Cay xè đúng nghĩa! Nhớ mua kèm nước. Heo cạnh xém thơm lắm.', 'com-4'),
  m(8, 'Phương Linh', 5, 'hop', 'rau it_beo', com('tom', 'carot dualeo boxoi bapcai', 'bap', 'gochujang', 1, 'raunen'), 'Thay cơm bằng xà lách, thêm tôm, ăn nhẹ bụng mà vẫn đủ vị.'),
  m(9, 'Đức Anh', 4, 'hop', 'no dam', com('bo tom', undefined, 'phomai'), 'Hơi tốn tiền vì gọi hai món chính, nhưng tô đầy ụ. Đáng tiền khi đói.', 'com-6'),
  m(11, 'Mai Chi', 4, 'hop', 'lan_dau nhat', com('ga', undefined, 'bap', 'bulgogi', 0), 'Không cay, bắp ngọt ngọt, bé nhà mình cũng ăn hết phần gà.'),
  m(13, 'Tuấn Kiệt', 3, 'tam', 'cay', com('ga'), 'Ngon nhưng với người mê cay thì mức cay nhẹ chưa đã. Nên kéo lên cay nồng.'),
  m(15, 'Hoài Thương', 5, 'hop', 'rau', com('dauhu', undefined, 'namkim rongbien'), 'Nhiều rau, nấm giòn sần sật. Mình thích nhất đoạn tự chọn từng loại rau.'),
  m(18, 'Gia Bảo', 2, 'khong', 'nhat it_beo', com('heo', undefined, 'phomai', undefined, 2), 'Không hợp mình lắm, hơi béo và đậm. Bạn nào ăn nhạt nên bỏ phô mai với sốt cay.'),

  m(1, 'Thanh Trúc', 5, 'hop', 'cay', mi('muc', undefined, 'phomai', 3), 'Mì dai, mực giòn, cay tê đầu lưỡi. Phô mai cứu nguy đúng lúc.', 'mi-4'),
  m(2, 'Hữu Phước', 5, 'hop', 'cay no', mi('bo', undefined, 'xucxich'), 'Gói mì to, thêm xúc xích là no căng. Sốt bám đều sợi mì.', 'mi-1'),
  m(3, 'Lan Hương', 4, 'hop', 'rau', mi('tom', 'carot dualeo bapcai kimchi', 'namkim', 1), 'Bắp cải tím giòn, đỡ ngán hẳn. Mì giao tới vẫn chưa bị nở.', 'mi-2'),
  m(5, 'Nhật Nam', 4, 'hop', 'lan_dau', mi('tom', undefined, '', 1, 'milanh'), 'Mì lạnh ăn trưa nóng rất hợp. Lần đầu thử mà thấy dễ ăn.', 'mi-3'),
  m(7, 'Bích Ngọc', 3, 'tam', 'nhat', mi('ga', undefined, '', 1), 'Chọn cay nhẹ mà vẫn thấy cay. Ai không ăn cay nên chọn không cay hẳn.'),
  m(8, 'Tiến Đạt', 5, 'hop', 'cay dam', mi('bo muc', undefined, 'phomai', 4), 'Bò với mực chung một tô, cay xè. Đổ mồ hôi mà vẫn ăn tiếp.'),
  m(10, 'Yến Nhi', 4, 'hop', 'no', mi('heo', undefined, 'xucxich thanhcua'), 'Nhiều topping, chia hai người ăn vẫn đủ.'),
  m(12, 'Hoàng Phúc', 2, 'khong', 'it_beo', mi('bo', undefined, 'phomai xucxich'), 'Hơi dầu so với gu mình. Lần sau mình chọn mì lạnh với tôm.'),
  m(14, 'Diễm My', 5, 'hop', 'cay', mi('tom', undefined, 'rongbien', 3), 'Rong biển vụn rắc lên thơm, hợp với vị cay.'),
  m(17, 'Công Vinh', 4, 'hop', 'lan_dau no', mi('ga'), 'Combo gợi ý vừa miệng, giá hơi cao nhưng phần lớn.'),

  m(1, 'Kim Ngân', 5, 'hop', 'no', cuon('bo'), 'Cuộn chắc tay, cắt đều, mở hộp ra không bị bung. Củ cải vàng giòn giòn.', 'kimbap-2'),
  m(2, 'Trọng Nhân', 5, 'hop', 'dam', cuon('cangu', undefined, 'mayo'), 'Cá ngừ trộn mayonnaise béo vừa. Mang lên văn phòng ăn rất tiện.', 'kimbap-1'),
  m(4, 'Uyên Phương', 4, 'hop', 'rau it_beo', cuon('ga', undefined, '', 'gaolut'), 'Nhiều rau, ít béo. Gạo lứt cuốn hơi bở nhưng vị ngon.', 'kimbap-5'),
  m(5, 'Hải Đăng', 5, 'hop', 'nhat lan_dau', cuon('thanhcua'), 'Không cay, dễ ăn, hợp người mới thử món Hàn như mình.', 'kimbap-4'),
  m(6, 'Thảo Nguyên', 5, 'hop', 'no', cuon('bo', undefined, 'phomai xucxich'), 'Thêm phô mai với xúc xích, một cuộn là đủ bữa trưa.'),
  m(9, 'Việt Hùng', 3, 'tam', 'cay', cuon('heo'), 'Ngon nhưng không có sốt cay chấm kèm nên thấy thiếu thiếu. Thêm kim chi thì ổn hơn.'),
  m(10, 'Cẩm Tú', 5, 'hop', 'nhat', cuon('ga', undefined, 'sotphomai'), 'Bé nhà mình ăn hết 8 khoanh, sốt phô mai thơm.', 'kimbap-3'),
  m(13, 'Anh Khôi', 4, 'hop', 'dam', cuon('bo cangu'), 'Hai nhân nên cuộn hơi to, phải ăn hai miếng một khoanh.'),
  m(16, 'Mỹ Duyên', 4, 'hop', 'rau', cuon('ga', 'carot dualeo cucai bapcai'), 'Màu đẹp, chụp hình lên ảnh. Bắp cải tím giòn.'),
  m(19, 'Trường Giang', 3, 'tam', 'no', cuon('thanhcua'), 'Với mình một cuộn chưa no lắm, chắc phải gọi thêm.'),
];
/** Ba phần bán chạy nhất tuần, số mẫu. */
MAU.push( // gà, canh, nước: chưa có ảnh minh họa nên chỉ có chữ
  m(1, 'Hải Yến', 5, 'hop', 'cay', mot('gavien', { sot: 'sotcay' }, 2), 'Sốt cay ngọt áo đều, để nguội chút vẫn còn giòn. Hết hộp lúc nào không hay.'),
  m(4, 'Trọng Nghĩa', 4, 'hop', 'no', mot('gavien', { sot: 'sotphomaiga' }), 'Phô mai béo, gà viên vừa miệng. Ăn một mình hơi ngán, nên chia hai người.'),
  m(12, 'Lan Chi', 3, 'tam', 'it_beo', mot('gavien', { sot: 'sotbotoi' }), 'Thơm bơ tỏi nhưng nhiều dầu quá so với mình.'),
  m(2, 'Quang Minh', 5, 'hop', 'no dam', mot('gamieng', { sot: 'sotmatong' }), 'Đùi to, thịt mềm, mật ong ngọt thanh. Ăn cả xương mới đã.'),
  m(9, 'Bích Ngọc', 3, 'tam', 'nhat', mot('gamieng', { sot: 'sotcay' }, 2), 'Gà ngon nhưng sốt hơi mặn. Lần sau mình lấy loại chiên giòn không sốt.'),
  m(3, 'Tiến Đạt', 5, 'hop', 'no', mot('galac', { bot: 'botphomai' }), 'Bột phô mai mằn mặn, ăn vặt lúc xem phim là hợp.'),
  m(10, 'Như Quỳnh', 3, 'tam', 'nhat', mot('galac', { bot: 'bottrungmuoi' }), 'Trứng muối thơm, có điều hơi khô nên phải gọi thêm nước.'),
  m(2, 'Cô Hạnh', 5, 'hop', 'nhat rau', mot('canhrong', { dam: 'bo' }), 'Nước thanh, rong biển mềm, đậu hũ non ngon. Người lớn tuổi ăn rất hợp.'),
  m(14, 'Duy Khang', 2, 'khong', 'cay no', mot('canhrong', { dam: 'trungcanh' }), 'Vị nhạt quá với mình. Ai mê cay thì nên chọn canh kim chi.'),
  m(1, 'Mỹ Duyên', 5, 'hop', 'cay', mot('canhkimchi', { dam: 'bachi', them: 'phomai' }, 3), 'Chua cay đúng kiểu, thêm phô mai vào béo lên hẳn. Trời mưa húp là nhất.'),
  m(7, 'Anh Tú', 3, 'tam', 'lan_dau', mot('canhkimchi', { dam: 'xucxich' }, 1), 'Lần đầu ăn thấy hơi chua, ăn quen thì chắc sẽ thích.'),
  m(3, 'Kim Ngân', 5, 'hop', 'it_beo', mot('tra', { dam: 'tradao' }), 'Trà thơm, đào giòn, uống cùng gà chiên đỡ ngấy.'),
  m(8, 'Văn Thắng', 3, 'tam', 'nhat', mot('tra', { dam: 'trachanhday' }), 'Hơi ngọt so với mình, mong quán có mức ít đường.'),
  m(2, 'Thảo My', 4, 'hop', 'cay', mot('soda', { dam: 'sodadau' }), 'Mát, sủi bọt nhiều, dịu cay rất nhanh.'),
  m(11, 'Hữu Phước', 3, 'tam', 'it_beo', mot('soda', { dam: 'sodavietquat' }), 'Màu đẹp, giao tới nơi thì ga bớt đi một chút.'),
  m(4, 'Yến Nhi', 5, 'hop', 'no', mot('trasua', { dam: 'trasuakhoaimon' }), 'Khoai môn bùi, trân châu dẻo. Một ly là no.'),
  m(13, 'Minh Hoàng', 3, 'tam', 'it_beo', mot('trasua', { dam: 'trasuacaramel' }), 'Ngon nhưng ngọt và béo, thỉnh thoảng uống thôi.'),
  m(5, 'Hà My', 5, 'hop', 'lan_dau', mot('nuochan', { dam: 'suachuoi' }), 'Sữa chuối giống loại hộp hay thấy trong phim Hàn, bé nhà mình thích lắm.'),
  m(16, 'Thành Công', 3, 'tam', 'lan_dau', mot('nuochan', { dam: 'traluamach' }), 'Trà lúa mạch không ngọt nên hơi lạ miệng, uống kèm món cay thì ổn.'),
);
export const BAN_CHAY = [
  { ten: 'Cơm trộn bò phô mai', vi: 'Đậm đà, béo nhẹ, cay vừa', ban: 214, pick: com('bo', undefined, 'phomai', undefined, 2) },
  { ten: 'Kimbap cá ngừ mayonnaise', vi: 'Không cay, béo vừa, tiện mang đi', ban: 187, pick: cuon('cangu', undefined, 'mayo') },
  { ten: 'Mì trộn mực cay nồng', vi: 'Cay nồng, dai giòn', ban: 142, pick: mi('muc', undefined, '', 3) },
];
