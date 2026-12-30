-- Bài thử máy chủ. Chạy trong SQL Editor: phải kết thúc bằng lỗi "TAT_CA_DAT" (lỗi cố ý để hoàn tác mọi thứ vừa tạo).
do $t$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); k uuid := gen_random_uuid(); g uuid := gen_random_uuid(); d public.don; d2 public.don; n int; ma text; e text; p2 jsonb; dg uuid;
  pick jsonb := '{"mon":"com","chon":{"nen":["com"],"dam":["bo"],"rau":["carot","kimchi"],"them":["phomai"],"sot":["gochujang"]},"bo":[],"cay":2}';
  p jsonb := jsonb_build_object('khoa', gen_random_uuid(), 'quan', 'tokki', 'kieu', 'giao', 'mon', jsonb_build_array(jsonb_build_object('pick', pick, 'sl', 2, 'gia', 1)), 'tong', 1, 'ten', 'Khách mẫu', 'sdt', '0900000000', 'dia_chi', '{"chu":"12 Đường mẫu","diem":[10.8235,106.7335]}'::jsonb, 'ghim', '[10.82361,106.73349]'::jsonb, 'ban', 'v1');
begin
  insert into auth.users (id, aud, role, is_anonymous) select x, 'authenticated', 'authenticated', true from unnest(array[a, b, k, g]) x;
  perform set_config('role', 'authenticated', true);
  -- khách A đặt: máy chủ tự tính giá, bỏ qua giá gửi lên
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  d := public.dat_don(p); assert d.tien = 120000 and d.ship = 21000 and d.tong = 141000, 'gia ' || d.tien || '/' || d.ship; assert d.trang_thai = 'cho_tra';
  d2 := public.dat_don(p); assert d2.id = d.id, 'bam hai lan phai ra mot don';
  -- các đơn sai phải bị chặn
  -- đơn nhóm: 12 phần cần 2 xe, dị ứng tính riêng từng người
  d2 := public.dat_don(p || jsonb_build_object('khoa', gen_random_uuid(), 'mon', jsonb_build_array(jsonb_build_object('pick', pick, 'sl', 11, 'cho', 'Lan', 'phong', 'Kế toán', 'di_ung', '["trung"]'::jsonb) || jsonb_build_object('pick', pick || '{"bo":["trung"]}'), jsonb_build_object('pick', pick, 'sl', 1, 'cho', 'Minh'))));
  assert d2.ship = 42000 and d2.tien = 720000 and d2.di_ung = '{trung}' and d2.mon->0->>'cho' = 'Lan' and d2.mon->0->'di_ung' = '["trung"]' and d2.mon->1->>'di_ung' is null, 'don nhom ' || d2.ship; perform public.chuyen_don(d2.id, 'da_huy');
  foreach e in array array['dinh_di_ung', 'sai_so_luong', 'qua_nhieu', 'mon_la', 'xa_qua', 'thieu_lien_he', 'gio_trong'] loop
    begin
      perform public.dat_don(p || jsonb_build_object('khoa', gen_random_uuid()) || case e
        when 'dinh_di_ung' then jsonb_build_object('mon', jsonb_build_array(jsonb_build_object('sl', 1, 'pick', pick), jsonb_build_object('sl', 1, 'pick', pick, 'di_ung', '["me"]'::jsonb))) when 'qua_nhieu' then jsonb_build_object('mon', jsonb_build_array(jsonb_build_object('sl', 50, 'pick', pick), jsonb_build_object('sl', 50, 'pick', pick), jsonb_build_object('sl', 1, 'pick', pick))) when 'sai_so_luong' then jsonb_build_object('mon', jsonb_build_array(jsonb_build_object('sl', 1, 'pick', jsonb_set(pick, '{chon,dam}', '["bo","ga","heo","tom"]'))))
        when 'mon_la' then jsonb_build_object('mon', jsonb_build_array(jsonb_build_object('sl', 1, 'pick', jsonb_set(pick, '{chon,dam}', '["vang"]')))) when 'xa_qua' then '{"dia_chi":{"chu":"12 Đường mẫu","diem":[12.2,109.1]}}'::jsonb
        when 'thieu_lien_he' then '{"sdt":"123"}'::jsonb else '{"mon":[]}'::jsonb end);
      raise exception 'LOT %', e;
    exception when others then if sqlerrm not like e || '%' then raise exception 'mong % nhung ra %', e, sqlerrm; end if; end;
  end loop;
  -- khách không tự sửa được đơn, không tự cho bếp làm
  begin update public.don set tong = 1 where id = d.id; raise exception 'LOT sua truc tiep'; exception when insufficient_privilege then null; end;
  begin perform public.chuyen_don(d.id, 'dang_lam'); raise exception 'LOT chua tra ma lam'; exception when others then if sqlerrm <> 'chuyen_sai' then raise; end if; end;
  -- thanh toán: lỗi thì đơn vẫn chờ, trả hai lần chỉ thu một
  d := public.tra_tien_thu(d.id, 'khong_du', gen_random_uuid()); assert d.trang_thai = 'cho_tra';
  -- khách B không thấy đơn của A, không trả hộ được
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.don; assert n = 0, 'B thay don cua A'; select count(*) into n from public.ma_nhan; assert n = 0;
  begin perform public.tra_tien_thu(d.id, 'thanh_cong', gen_random_uuid()); raise exception 'LOT tra ho'; exception when others then if sqlerrm <> 'khong_co_don' then raise; end if; end;
  -- bếp chưa thấy đơn chưa trả tiền
  perform set_config('request.jwt.claims', json_build_object('sub', k, 'role', 'authenticated')::text, true); perform public.vao_vai_thu('tokki', 'bep'); select count(*) into n from public.don where id = d.id; assert n = 0, 'bep thay don chua tra';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  d := public.tra_tien_thu(d.id, 'hai_lan', gen_random_uuid()); assert d.trang_thai = 'da_tra' and d.du_kien_den > d.du_kien_tu; d := public.tra_tien_thu(d.id, 'thanh_cong', gen_random_uuid());
  select sum(case ket_qua when 'thu' then so_tien when 'hoan' then -so_tien else 0 end) into n from public.thanh_toan where don_id = d.id; assert n = d.tong, 'thu du ' || n; select x.ma into ma from public.ma_nhan x where don_id = d.id;
  -- bếp làm, không thấy mã nhận của khách
  perform set_config('request.jwt.claims', json_build_object('sub', k, 'role', 'authenticated')::text, true); select count(*) into n from public.don where id = d.id; assert n = 1; select count(*) into n from public.ma_nhan; assert n = 0, 'bep thay ma';
  perform public.chuyen_don(d.id, 'dang_lam'); perform public.chuyen_don(d.id, 'xong'); begin perform public.chuyen_don(d.id, 'dang_giao'); raise exception 'LOT bep di giao'; exception when others then if sqlerrm <> 'chuyen_sai' then raise; end if; end;
  -- người giao: sai mã không giao được; giao xong thì vị trí chính xác bị xóa
  perform set_config('request.jwt.claims', json_build_object('sub', g, 'role', 'authenticated')::text, true); perform public.vao_vai_thu('tokki', 'giao'); d := public.chuyen_don(d.id, 'dang_giao'); assert d.ghim is not null;
  begin perform public.chuyen_don(d.id, 'hoan_tat', 'sai'); raise exception 'LOT sai ma'; exception when others then if sqlerrm <> 'sai_ma' then raise; end if; end;
  d := public.chuyen_don(d.id, 'hoan_tat', ma); assert d.trang_thai = 'hoan_tat' and d.ghim is null, 'chua xoa vi tri'; select count(*) into n from public.don where id = d.id; assert n = 0, 'giao xong nguoi giao van thay don';
  -- đánh giá: chỉ người đã nhận món viết được; người khác chỉ thấy khi quán duyệt; ảnh lạ bị chặn
  p2 := jsonb_build_object('don', d.id, 'mon', 'com', 'sao', 5, 'hop', 'hop', 'gu', '["cay"]'::jsonb, 'chu', 'Ngon', 'ten', 'Lan', 'anh', 'data:image/webp;base64,AAAA');
  begin perform public.gui_danh_gia(p2); raise exception 'LOT danh gia ho'; exception when others then if sqlerrm <> 'chua_nhan' then raise; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); dg := public.gui_danh_gia(p2); assert dg = public.gui_danh_gia(p2 || '{"sao":4}'), 'mot don mot danh gia'; select count(*) into n from public.danh_gia_cua_toi(); assert n = 1;
  foreach e in array array['{"sao":9}', '{"anh":"javascript:alert(1)"}', '{"hop":"x"}'] loop begin perform public.gui_danh_gia(p2 || e::jsonb); raise exception 'LOT %', e; exception when others then if sqlerrm <> 'danh_gia_sai' then raise; end if; end; end loop;
  begin perform user_id from public.danh_gia; raise exception 'LOT xem nguoi viet'; exception when insufficient_privilege then null; end; begin perform public.duyet_danh_gia(dg, true); raise exception 'LOT tu duyet'; exception when others then if sqlerrm <> 'khong_duoc' then raise; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); select count(*) into n from public.danh_gia where id = dg; assert n = 0, 'thay danh gia chua duyet'; perform public.xoa_danh_gia(dg);
  perform set_config('request.jwt.claims', json_build_object('sub', k, 'role', 'authenticated')::text, true); perform public.vao_vai_thu('tokki', 'chu'); perform public.duyet_danh_gia(dg, true);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); select count(*) into n from public.danh_gia where id = dg and sao = 4 and co_anh and pick->>'mon' = 'com'; assert n = 1, 'danh gia da duyet';
  -- hủy sau khi trả thì hoàn đủ; đơn không ai nhận tự hủy; sau 24 giờ xóa thông tin
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  d := public.dat_don(p || jsonb_build_object('khoa', gen_random_uuid(), 'kieu', 'lay', 'mon', jsonb_build_array(jsonb_build_object('pick', pick || '{"bo":["trung"]}', 'sl', 1, 'cho', 'Lan', 'phong', 'Kế toán', 'di_ung', '["trung"]'::jsonb)))); assert d.ship = 0 and d.dia_chi is null; perform public.tra_tien_thu(d.id, 'thanh_cong', gen_random_uuid()); d2 := public.dat_don(p || jsonb_build_object('khoa', gen_random_uuid())); perform public.tra_tien_thu(d2.id, 'thanh_cong', gen_random_uuid()); perform public.chuyen_don(d2.id, 'da_huy');
  perform set_config('role', 'postgres', true); update public.don set tra_luc = now() - interval '6 minutes', tao_luc = now() - interval '25 hours' where id = d.id; perform rieng.don_dep(); select * into d from public.don where id = d.id;
  assert d.trang_thai = 'da_huy' and d.sdt is null and d.ten is null and not (d.mon->0 ?| '{cho,phong,di_ung}'), 'don dep'; select count(*) into n from (select don_id, sum(case ket_qua when 'thu' then so_tien when 'hoan' then -so_tien else 0 end) c from public.thanh_toan where don_id in (d.id, d2.id) group by 1) x where c <> 0; assert n = 0, 'hoan thieu';
  -- món hết và quán tạm ngưng
  update public.quan set het = '{bo}' where id = 'tokki'; begin perform rieng.tinh_phan(data, het, pick) from public.quan where id = 'tokki'; raise exception 'LOT mon het'; exception when others then if sqlerrm not like 'het_mon:Thịt bò%' then raise; end if; end;
  raise exception 'TAT_CA_DAT';
end $t$;
