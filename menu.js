export const MENU = {
  "cols": 4, "rows": 3,
  "groups": [
    {"id": "nen", "name": "Món nền", "hint": "Chọn 1 món nền trước nha, đây là phần bắt buộc."},
    {"id": "chinh", "name": "Món chính", "hint": "Thêm món chính cho chắc bụng, bỏ qua cũng được."},
    {"id": "topping", "name": "Topping", "hint": "Lấp các ô trống bằng topping bạn thích."},
    {"id": "cay", "name": "Độ cay", "hint": "Cuối cùng, bạn ăn cay tới cấp mấy?"}
  ],
  "items": {
    "com":      {"name": "Cơm trộn",        "group": "nen",     "shape": "XX/XX", "price": 25000, "pitch": "Cơm trộn dẻo thơm, trộn đều tay là mê ngay!"},
    "tok":      {"name": "Tokbokki",        "group": "nen",     "shape": "XX/XX", "price": 35000, "hot": true, "pitch": "Tokbokki sốt đỏ, dai dai cay cay, ăn là ghiền!"},
    "mien":     {"name": "Miến trộn",       "group": "nen",     "shape": "XX/XX", "price": 32000, "pitch": "Miến trộn óng ánh, húp cái rột là hết hộp!"},
    "gim":      {"name": "Gimbap",          "group": "nen",     "shape": "XX/XX", "price": 35000, "pitch": "Gimbap cuốn chặt tay, cắn miếng nào đầy miếng đó!"},
    "bo":       {"name": "Bò bulgogi",      "group": "chinh",   "shape": "XX/X.", "price": 29000, "pitch": "Bò bulgogi ướp đậm đà, thơm từ bếp ra ngõ!"},
    "ga":       {"name": "Gà sốt cay",      "group": "chinh",   "shape": "XX",    "price": 22000, "hot": true, "pitch": "Gà sốt cay giòn rụm, rụm rụm nghe đã tai!"},
    "tom":      {"name": "Tôm áp chảo",     "group": "chinh",   "shape": "XX",    "price": 25000, "sea": true, "pitch": "Tôm áp chảo cong cong, ngọt lịm như Tokki nè!"},
    "dau":      {"name": "Đậu hũ nướng",    "group": "chinh",   "shape": "XX",    "price": 12000, "veg": true, "pitch": "Đậu hũ nướng vàng ươm, ăn chay vẫn ngon như thường!"},
    "trung":    {"name": "Trứng lòng đào",  "group": "topping", "shape": "X",     "price": 8000, "pitch": "Trứng lòng đào béo ngậy, chọc nhẹ là chảy liền!"},
    "kimchi":   {"name": "Kimchi",          "group": "topping", "shape": "XX/X.", "price": 12000, "hot": true, "pitch": "Kimchi chua cay, cứu mọi bữa cơm nhạt!"},
    "nam":      {"name": "Nấm hương",       "group": "topping", "shape": "X",     "price": 8000,  "veg": true, "pitch": "Nấm hương mọng nước, cắn vô là thơm lừng!"},
    "bongcai":  {"name": "Bông cải",        "group": "topping", "shape": "X",     "price": 7000,  "veg": true, "pitch": "Bông cải xanh giòn, ăn vô tự thấy mình khỏe!"},
    "bap":      {"name": "Bắp ngọt",        "group": "topping", "shape": "X",     "price": 7000,  "veg": true, "pitch": "Bắp ngọt vàng ươm, nhai vui như nhai kẹo!"},
    "phomai":   {"name": "Phô mai",         "group": "topping", "shape": "X",     "price": 12000, "pitch": "Phô mai kéo sợi, kéo hoài chưa đứt!"},
    "rongbien": {"name": "Rong biển",       "group": "topping", "shape": "XX",    "price": 9000,  "sea": true, "pitch": "Rong biển giòn tan, thơm mùi biển Busan!"},
    "xucxich":  {"name": "Xúc xích",        "group": "topping", "shape": "XX",    "price": 15000, "pitch": "Xúc xích khứa vỏ, nướng lên nghe xèo xèo!"}
  },
  "combos": [
    {"id": "seoul", "name": "Seoul cổ điển", "note": "Cơm trộn, bò bulgogi và trứng lòng đào", "spice": 1,
     "put": [["com",0,0,0],["bo",2,0,0],["trung",3,1,0],["bongcai",0,2,0],["nam",1,2,0],["rongbien",2,2,0]]},
    {"id": "lua", "name": "Tokbokki bão lửa", "note": "Bánh gạo, gà sốt cay, kimchi, thêm phô mai cho dịu", "spice": 3,
     "put": [["tok",2,0,0],["ga",0,0,0],["kimchi",0,1,0],["phomai",1,2,0],["xucxich",2,2,0]]},
    {"id": "vuon", "name": "Vườn xanh", "note": "Miến trộn cùng đậu hũ nướng, không thịt cá", "spice": 0,
     "put": [["mien",0,1,0],["dau",0,0,0],["bongcai",2,0,0],["bap",3,0,0],["nam",2,1,0],["bongcai",2,2,0],["rongbien",3,1,1]]},
    {"id": "busan", "name": "Biển Busan", "note": "Gimbap, tôm áp chảo và rong biển", "spice": 1,
     "put": [["gim",0,0,0],["tom",2,0,0],["rongbien",0,2,0],["kimchi",2,1,0],["trung",3,2,0]]}
  ]
};
