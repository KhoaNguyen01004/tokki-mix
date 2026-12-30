-- Bản sao cấu trúc đang chạy trên Supabase (dự án tokki-mix)
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default 'Bạn mới' check (char_length(name) between 1 and 40),
  prefs jsonb not null default '{}' check (jsonb_typeof(prefs) = 'object' and pg_column_size(prefs) < 4000),
  state jsonb not null default '{}' check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 60000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.mixes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  box jsonb not null check (jsonb_typeof(box) = 'array' and pg_column_size(box) < 4000),
  spice smallint not null check (spice between 0 and 4), created_at timestamptz not null default now()
);
create index mixes_user_time on public.mixes (user_id, created_at desc);
alter table public.profiles enable row level security;
alter table public.mixes enable row level security;
create policy "own profile" on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own mixes" on public.mixes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profiles, public.mixes from anon;
grant select, insert, update, delete on public.profiles, public.mixes to authenticated;
create function public.delete_me() returns void language sql security definer set search_path = '' as $$ delete from auth.users where id = (select auth.uid()); $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- ===== Bản 2: quán, đơn hàng, thanh toán giả lập =====
create schema if not exists rieng;                       -- hàm nội bộ, không gọi được từ ngoài
revoke all on schema rieng from public, anon, authenticated;

create table public.quan (
  id text primary key check (id ~ '^[a-z0-9-]{2,30}$'),
  data jsonb not null,                                   -- giống hệt du-lieu.js. ponytail: sửa thực đơn là ghi đè cả khối; tách bảng khi nhiều người cùng sửa một lúc
  het text[] not null default '{}', ban_den timestamptz, tam_ngung boolean not null default false, la_demo boolean not null default false
);
create table public.nhan_vien (
  user_id uuid not null references auth.users on delete cascade, quan_id text not null references public.quan on delete cascade,
  vai text not null check (vai in ('bep', 'giao', 'chu')), primary key (user_id, quan_id, vai)
);
create table public.don (
  id uuid primary key default gen_random_uuid(), khoa uuid not null, so int not null, quan_id text not null references public.quan, user_id uuid references auth.users on delete set null,
  kieu text not null check (kieu in ('giao', 'lay')), trang_thai text not null default 'cho_tra' check (trang_thai in ('cho_tra', 'da_tra', 'dang_lam', 'xong', 'dang_giao', 'hoan_tat', 'da_huy')),
  mon jsonb not null, tien int not null check (tien > 0), ship int not null default 0 check (ship >= 0), km numeric(5,1) not null default 0, tong int not null,
  ten text check (char_length(ten) <= 40), sdt text check (char_length(sdt) <= 15), dia_chi jsonb, ghim jsonb, di_ung text[], ghi_chu text check (char_length(ghi_chu) <= 200), ly_do text,
  du_kien_tu timestamptz, du_kien_den timestamptz, tao_luc timestamptz not null default now(), tra_luc timestamptz, cap_nhat timestamptz not null default now(), unique (user_id, khoa)
);
create index don_quan on public.don (quan_id, trang_thai, tao_luc); create index don_user on public.don (user_id, tao_luc desc);
create table public.ma_nhan (don_id uuid primary key references public.don on delete cascade, user_id uuid not null, ma text not null);  -- chỉ khách thấy, quán phải hỏi khách
create table public.nhat_ky (id bigint generated always as identity primary key, don_id uuid not null references public.don on delete cascade, trang_thai text not null, luc timestamptz not null default now());
create index nhat_ky_don on public.nhat_ky (don_id, luc);
create table public.thanh_toan (id bigint generated always as identity primary key, don_id uuid not null references public.don on delete cascade, khoa uuid not null, tinh_huong text not null, ket_qua text not null check (ket_qua in ('thu', 'loi', 'hoan')), so_tien int not null, luc timestamptz not null default now(), unique (don_id, khoa, ket_qua));
create table public.dong_y (id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, don_id uuid references public.don on delete cascade, muc text not null check (muc in ('giao_hang', 'di_ung', 'vi_tri')), ban text not null, luc timestamptz not null default now(), rut_luc timestamptz);
create index dong_y_user on public.dong_y (user_id); create index dong_y_don on public.dong_y (don_id);

alter table public.quan enable row level security; alter table public.nhan_vien enable row level security; alter table public.don enable row level security; alter table public.ma_nhan enable row level security;
alter table public.nhat_ky enable row level security; alter table public.thanh_toan enable row level security; alter table public.dong_y enable row level security;
revoke all on public.quan, public.nhan_vien, public.don, public.ma_nhan, public.nhat_ky, public.thanh_toan, public.dong_y from anon, authenticated;
grant select on public.quan to anon, authenticated; grant select on public.nhan_vien, public.don, public.ma_nhan, public.nhat_ky, public.thanh_toan, public.dong_y to authenticated;  -- ghi: chỉ qua hàm bên dưới

create function public.co_vai(q text, v text[]) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.nhan_vien n where n.user_id = (select auth.uid()) and n.quan_id = q and n.vai = any(v)) $$;
create policy "ai cung xem thuc don" on public.quan for select to anon, authenticated using (true);
create policy "xem vai cua minh" on public.nhan_vien for select to authenticated using (user_id = (select auth.uid()));
create policy "khach xem don minh, quan xem don da tra" on public.don for select to authenticated using (user_id = (select auth.uid()) or (trang_thai <> 'cho_tra' and public.co_vai(quan_id, '{bep,chu}')) or (kieu = 'giao' and trang_thai in ('xong', 'dang_giao') and public.co_vai(quan_id, '{giao}')));
create policy "chi khach thay ma" on public.ma_nhan for select to authenticated using (user_id = (select auth.uid()));
create policy "nhat ky theo don" on public.nhat_ky for select to authenticated using (exists (select 1 from public.don d where d.id = don_id));
create policy "thanh toan theo don" on public.thanh_toan for select to authenticated using (exists (select 1 from public.don d where d.id = don_id));
create policy "dong y cua minh" on public.dong_y for select to authenticated using (user_id = (select auth.uid()));

-- Tính lại một phần ăn từ thực đơn trên máy chủ. Trình duyệt không được quyết định giá.
create function rieng.tinh_phan(d jsonb, het text[], pick jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare mon jsonb; b jsonb; o jsonb; k jsonb; n jsonb; c jsonb; m text; sl int; gia int; tp jsonb := '[]'; bo jsonb := '[]';
begin
  select x into mon from jsonb_array_elements(d->'mon') x where x->>'id' = pick->>'mon' and not coalesce((x->>'sap_co')::boolean, false);
  if mon is null or jsonb_typeof(pick->'chon') is distinct from 'object' then raise exception 'mon_la'; end if; gia := coalesce((mon->>'gia')::int, 0);
  if exists (select 1 from jsonb_object_keys(pick->'chon') x where not exists (select 1 from jsonb_array_elements(mon->'buoc') y where y->>'id' = x)) then raise exception 'mon_la'; end if;
  for b in select * from jsonb_array_elements(mon->'buoc') loop
    c := coalesce(pick->'chon'->(b->>'id'), '[]'); if jsonb_typeof(c) <> 'array' then raise exception 'mon_la'; end if; sl := jsonb_array_length(c);
    if sl < (b->>'it')::int or sl > (b->>'nhieu')::int or sl <> (select count(distinct x) from jsonb_array_elements_text(c) x) then raise exception 'sai_so_luong'; end if;
    for m in select jsonb_array_elements_text(c) loop
      select x into o from jsonb_array_elements(b->'chon') x where coalesce(x->>'ma', x->>'id') = m limit 1; if o is null then raise exception 'mon_la'; end if;
      n := d->'nguyen_lieu'->(o->>'id'); if n is null or jsonb_typeof(n->'di') is distinct from 'array' or (o->>'id') = any(het) then raise exception 'het_mon:%', coalesce(n->>'ten', m); end if;
      gia := gia + coalesce((o->>'gia')::int, 0); tp := tp || jsonb_build_object('id', o->>'id', 'ten', coalesce(o->>'ten', n->>'ten'), 'buoc', b->>'id', 'g', o->'g', 'sl', o->'sl', 'di', n->'di');
    end loop;
  end loop;
  for k in select * from jsonb_array_elements(mon->'kem') loop
    n := d->'nguyen_lieu'->(k->>'id');
    if coalesce((k->>'bo_duoc')::boolean, false) and coalesce(pick->'bo', '[]') ? (k->>'id') then bo := bo || (n->'ten'); continue; end if;
    if n is null or jsonb_typeof(n->'di') is distinct from 'array' or (k->>'id') = any(het) then raise exception 'het_mon:%', coalesce(n->>'ten', k->>'id'); end if;
    tp := tp || jsonb_build_object('id', k->>'id', 'ten', n->>'ten', 'buoc', 'kem', 'g', k->'g', 'sl', k->'sl', 'di', n->'di');
  end loop;
  return jsonb_build_object('mon', mon->>'id', 'ten', mon->>'ten', 'gia', gia, 'tp', tp, 'bo', bo, 'cay', least(4, greatest(0, coalesce((pick->>'cay')::int, 0))), 'pick', jsonb_build_object('mon', mon->'id', 'chon', pick->'chon', 'bo', coalesce(pick->'bo', '[]'), 'cay', coalesce(pick->'cay', '0')));
end $$;

create function rieng.km(a jsonb, b jsonb) returns double precision language sql immutable set search_path = '' as $$
  select 2 * 6371 * asin(sqrt(sin(radians((b->>0)::float8 - (a->>0)::float8) / 2) ^ 2 + cos(radians((a->>0)::float8)) * cos(radians((b->>0)::float8)) * sin(radians((b->>1)::float8 - (a->>1)::float8) / 2) ^ 2)) $$;

create function rieng.doi(p public.don, den text) returns public.don language plpgsql set search_path = '' as $$
begin
  update public.don set trang_thai = den, cap_nhat = now(), ghim = case when den in ('hoan_tat', 'da_huy') then null else ghim end where id = p.id returning * into p;  -- giao xong là xóa vị trí chính xác
  insert into public.nhat_ky (don_id, trang_thai) values (p.id, den); return p;
end $$;

/* Đặt đơn. Mỗi dòng trong mon là phần của một người, kèm tên, phòng ban và dị ứng của riêng người đó (nếu khách đồng ý gửi).
   p: { khoa, quan, kieu, mon: [{ pick, sl, cho, phong, di_ung }], ten, sdt, dia_chi: { chu, ghi_chu, diem: [lat, lng] }, ghim, ghi_chu, ban }
   diem là một điểm của ĐOẠN ĐƯỜNG khách chọn, không phải chỗ khách đứng. ponytail: tin điểm này để tính phí ship; nạp bảng tên đường lên máy chủ nếu có người gian lận. */
create function public.dat_don(p jsonb) returns public.don language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); q public.quan; r public.don; i jsonb; ph jsonb; ds jsonb := '[]'; tien int := 0; phi int := 0; d float8 := 0; s jsonb; du text[]; du1 text[]; sl int; phan int := 0; v_kieu text := p->>'kieu';
begin
  if u is null then raise exception 'chua_vao'; end if;
  select * into r from public.don where user_id = u and khoa = (p->>'khoa')::uuid; if found then return r; end if;
  select * into q from public.quan where id = p->>'quan'; if not found then raise exception 'quan_la'; end if; if q.tam_ngung then raise exception 'tam_ngung'; end if;
  if (select count(*) from public.don where user_id = u and tao_luc > now() - interval '10 minutes') >= 12 then raise exception 'dat_nhanh_qua'; end if;
  if jsonb_typeof(p->'mon') is distinct from 'array' or jsonb_array_length(p->'mon') not between 1 and 100 then raise exception 'gio_trong'; end if;
  for i in select * from jsonb_array_elements(p->'mon') loop
    sl := (i->>'sl')::int; if sl is null or sl not between 1 and 50 then raise exception 'sai_so_luong'; end if; phan := phan + sl; if phan > 100 then raise exception 'qua_nhieu'; end if;
    s := coalesce(nullif(i->'di_ung', 'null'), p->'di_ung'); du1 := null;  -- p.di_ung: trang bản cũ còn mở gửi một khai báo cho cả đơn
    if jsonb_typeof(s) = 'array' then select array_agg(distinct left(x, 20)) into du1 from (select x from jsonb_array_elements_text(s) x limit 20) y; end if;
    ph := rieng.tinh_phan(q.data, q.het, i->'pick'); tien := tien + (ph->>'gia')::int * sl;
    if du1 is not null and exists (select 1 from jsonb_array_elements(ph->'tp') t, jsonb_array_elements_text(t->'di') x where x = any(du1)) then raise exception 'dinh_di_ung'; end if;
    if du1 is not null then select array_agg(distinct x) into du from unnest(coalesce(du, '{}') || du1) x; end if;
    ds := ds || (ph || jsonb_build_object('sl', sl, 'cho', nullif(left(btrim(i->>'cho'), 40), ''), 'phong', nullif(left(btrim(i->>'phong'), 40), ''), 'di_ung', to_jsonb(du1)));
  end loop;
  if char_length(btrim(coalesce(p->>'ten', ''))) not between 1 and 40 or coalesce(p->>'sdt', '') !~ '^0[0-9]{9}$' then raise exception 'thieu_lien_he'; end if;
  if v_kieu = 'giao' then
    if char_length(btrim(coalesce(p->'dia_chi'->>'chu', ''))) not between 5 and 200 or jsonb_typeof(p->'dia_chi'->'diem') is distinct from 'array' then raise exception 'thieu_dia_chi'; end if;
    s := q.data->'ship'; d := rieng.km(q.data->'vi_tri', p->'dia_chi'->'diem') * (s->>'heSo')::float8; if d is null or d > (s->>'toiDa')::float8 then raise exception 'xa_qua'; end if;
    phi := round(((s->>'dau')::float8 + greatest(0, d - (s->>'kmDau')::float8) * (s->>'moiKm')::float8) / 1000) * 1000 * ceil(phan / coalesce((s->>'moiXe')::float8, 10));  -- mỗi xe máy chở tối đa moiXe phần, thêm xe thì thêm phí
  elsif v_kieu is distinct from 'lay' then raise exception 'kieu_la'; end if;
  insert into public.don (khoa, so, quan_id, user_id, kieu, mon, tien, ship, km, tong, ten, sdt, dia_chi, ghim, di_ung, ghi_chu)
  values ((p->>'khoa')::uuid, 1 + (select count(*) from public.don where quan_id = q.id and tao_luc > date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh'), q.id, u, v_kieu, ds, tien, phi, d, tien + phi, btrim(p->>'ten'), p->>'sdt',
    case when v_kieu = 'giao' then jsonb_build_object('chu', btrim(p->'dia_chi'->>'chu'), 'ghi_chu', left(coalesce(p->'dia_chi'->>'ghi_chu', ''), 200), 'diem', p->'dia_chi'->'diem') end,
    case when v_kieu = 'giao' and jsonb_typeof(p->'ghim') = 'array' then p->'ghim' end, du, left(p->>'ghi_chu', 200)) returning * into r;
  insert into public.ma_nhan values (r.id, u, lpad((floor(random() * 10000))::int::text, 4, '0')); insert into public.nhat_ky (don_id, trang_thai) values (r.id, 'cho_tra');
  insert into public.dong_y (user_id, don_id, muc, ban) select u, r.id, m, left(coalesce(p->>'ban', '?'), 20) from unnest(array['giao_hang', case when du is not null then 'di_ung' end, case when r.ghim is not null then 'vi_tri' end]) m where m is not null;
  return r;
end $$;

/* Thanh toán GIẢ LẬP: chỉ chọn tình huống, không nhận số thẻ hay số tài khoản. Gọi lại nhiều lần vẫn chỉ thu một lần. */
create function public.tra_tien_thu(p_don uuid, p_tinh_huong text, p_khoa uuid) returns public.don language plpgsql security definer set search_path = '' as $$
declare r public.don; q public.quan; i jsonb; cho int; phan int; ph float8; tre float8;
begin
  select * into r from public.don where id = p_don and user_id = auth.uid() for update; if not found then raise exception 'khong_co_don'; end if;
  if r.trang_thai <> 'cho_tra' then return r; end if;
  if p_tinh_huong not in ('thanh_cong', 'khong_du', 'tu_choi', 'het_han', 'rot_mang', 'hai_lan') then raise exception 'tinh_huong_la'; end if;
  if p_tinh_huong in ('khong_du', 'tu_choi', 'het_han') then insert into public.thanh_toan (don_id, khoa, tinh_huong, ket_qua, so_tien) values (r.id, p_khoa, p_tinh_huong, 'loi', r.tong) on conflict do nothing; return r; end if;
  select * into q from public.quan where id = r.quan_id; if q.tam_ngung then raise exception 'tam_ngung'; end if;
  for i in select * from jsonb_array_elements(r.mon) loop perform rieng.tinh_phan(q.data, q.het, i->'pick'); end loop;  -- món có thể vừa hết trong lúc chờ quét mã
  insert into public.thanh_toan (don_id, khoa, tinh_huong, ket_qua, so_tien) values (r.id, p_khoa, p_tinh_huong, 'thu', r.tong) on conflict do nothing;
  if p_tinh_huong = 'hai_lan' then insert into public.thanh_toan (don_id, khoa, tinh_huong, ket_qua, so_tien) values (r.id, gen_random_uuid(), p_tinh_huong, 'thu', r.tong), (r.id, p_khoa, p_tinh_huong, 'hoan', r.tong); end if;
  select coalesce(sum((select sum((m->>'sl')::int) from jsonb_array_elements(x.mon) m)), 0) into cho from public.don x where x.quan_id = r.quan_id and x.trang_thai in ('da_tra', 'dang_lam'); select sum((m->>'sl')::int) into phan from jsonb_array_elements(r.mon) m;
  tre := greatest(0, extract(epoch from coalesce(q.ban_den, now()) - now()) / 60); ph := ceil((cho + phan)::float8 / (q.data->'lam'->>'song_song')::float8) * (q.data->'lam'->>'phut')::float8 + r.km / 20 * 60 + tre; ph := greatest(10, round(ph / 5) * 5);
  update public.don set tra_luc = now(), du_kien_tu = now() + make_interval(mins => ph::int), du_kien_den = now() + make_interval(mins => ph::int + 10) where id = r.id returning * into r;
  return rieng.doi(r, 'da_tra');
end $$;

/* Đổi trạng thái. Bếp: nhận, đóng gói, trao khách tới lấy. Người giao: lấy hàng, giao. Khách: hủy khi bếp chưa nhận. */
create function public.chuyen_don(p_don uuid, p_den text, p_ma text default null, p_ly_do text default null) returns public.don language plpgsql security definer set search_path = '' as $$
declare r public.don; bep boolean; giao boolean; khach boolean;
begin
  select * into r from public.don where id = p_don for update; if not found then raise exception 'khong_co_don'; end if;
  bep := public.co_vai(r.quan_id, '{bep,chu}'); giao := public.co_vai(r.quan_id, '{giao,chu}'); khach := r.user_id is not distinct from auth.uid() and auth.uid() is not null; if not (bep or giao or khach) then raise exception 'khong_co_don'; end if;
  if r.trang_thai = p_den then return r; end if;
  if not (case
    when p_den = 'da_huy' then (r.trang_thai in ('cho_tra', 'da_tra') and khach) or (r.trang_thai in ('da_tra', 'dang_lam') and bep)
    when p_den = 'dang_lam' then r.trang_thai = 'da_tra' and bep
    when p_den = 'xong' then r.trang_thai = 'dang_lam' and bep
    when p_den = 'dang_giao' then r.trang_thai = 'xong' and r.kieu = 'giao' and giao
    when p_den = 'hoan_tat' then (r.trang_thai = 'dang_giao' and giao) or (r.trang_thai = 'xong' and r.kieu = 'lay' and bep)
    else false end) then raise exception 'chuyen_sai'; end if;
  if p_den = 'hoan_tat' and not exists (select 1 from public.ma_nhan where don_id = r.id and ma = p_ma) then raise exception 'sai_ma'; end if;
  if p_den = 'da_huy' then perform rieng.hoan(r.id); update public.don set ly_do = left(coalesce(p_ly_do, case when khach then 'Khách hủy' else 'Quán hủy' end), 200) where id = r.id; end if;
  return rieng.doi(r, p_den);
end $$;
create function rieng.hoan(p uuid) returns void language sql set search_path = '' as $$
  insert into public.thanh_toan (don_id, khoa, tinh_huong, ket_qua, so_tien) select p, gen_random_uuid(), 'huy_don', 'hoan', x.c from (select coalesce(sum(case ket_qua when 'thu' then so_tien when 'hoan' then -so_tien else 0 end), 0)::int c from public.thanh_toan where don_id = p) x where x.c > 0 $$;

-- Giám khảo tự vào vai ở quán demo, không cần mật khẩu. Quán thật thì không.
create function public.vao_vai_thu(p_quan text, p_vai text) returns void language plpgsql security definer set search_path = '' as $$
begin if auth.uid() is null or not exists (select 1 from public.quan where id = p_quan and la_demo) then raise exception 'khong_duoc'; end if; insert into public.nhan_vien values (auth.uid(), p_quan, p_vai) on conflict do nothing; end $$;

-- Mỗi phút: hủy đơn không ai nhận sau 5 phút (hoàn tiền), đơn chưa trả sau 15 phút, và xóa thông tin cá nhân sau 24 giờ.
create function rieng.don_dep() returns void language plpgsql set search_path = '' as $$
declare r public.don;
begin
  for r in select * from public.don where (trang_thai = 'da_tra' and tra_luc < now() - interval '5 minutes') or (trang_thai = 'cho_tra' and tao_luc < now() - interval '15 minutes') for update skip locked loop
    perform rieng.hoan(r.id); update public.don set ly_do = case r.trang_thai when 'da_tra' then 'Quán chưa kịp nhận đơn' else 'Quá giờ thanh toán' end where id = r.id; perform rieng.doi(r, 'da_huy'); end loop;
  update public.don set ten = null, sdt = null, dia_chi = null, ghim = null, di_ung = null, ghi_chu = null, mon = (select jsonb_agg(m - 'cho' - 'phong' - 'di_ung') from jsonb_array_elements(mon) m) where tao_luc < now() - interval '24 hours' and (sdt is not null or ten is not null or di_ung is not null);
end $$;

revoke all on function public.co_vai(text, text[]), public.dat_don(jsonb), public.tra_tien_thu(uuid, text, uuid), public.chuyen_don(uuid, text, text, text), public.vao_vai_thu(text, text) from public, anon;
grant execute on function public.co_vai(text, text[]), public.dat_don(jsonb), public.tra_tien_thu(uuid, text, uuid), public.chuyen_don(uuid, text, text, text), public.vao_vai_thu(text, text) to authenticated;
alter publication supabase_realtime add table public.don, public.quan;
create extension if not exists pg_cron;
select cron.schedule('tokki-don-dep', '* * * * *', 'select rieng.don_dep()');

-- ===== Đánh giá món =====
create table public.danh_gia (
  id uuid primary key default gen_random_uuid(), quan_id text not null references public.quan, don_id uuid references public.don on delete set null, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  mon text not null, sao smallint not null check (sao between 1 and 5), hop text not null check (hop in ('hop', 'tam', 'khong')), gu text[] not null default '{}' check (cardinality(gu) <= 7), chu text not null default '' check (char_length(chu) <= 400), ten text check (char_length(ten) <= 30),
  anh text check (anh is null or (length(anh) <= 300000 and anh ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/=]+$')),  -- ponytail: ảnh nhỏ để thẳng trong bảng, xóa đánh giá là ảnh mất theo; chuyển sang Storage khi có vài nghìn ảnh
  co_anh boolean generated always as (anh is not null) stored, pick jsonb, duyet boolean not null default false, luc timestamptz not null default now(), unique (don_id, mon)
);
create index danh_gia_quan on public.danh_gia (quan_id, duyet, luc desc); create index danh_gia_user on public.danh_gia (user_id);
alter table public.danh_gia enable row level security; revoke all on public.danh_gia from anon, authenticated;
grant select (id, quan_id, mon, sao, hop, gu, chu, ten, anh, co_anh, pick, duyet, luc) on public.danh_gia to authenticated;  -- không cho đọc user_id, don_id: không ai lần ra người viết
create policy "xem danh gia da duyet, cua minh, hoac cua quan minh" on public.danh_gia for select to authenticated using (duyet or user_id = (select auth.uid()) or public.co_vai(quan_id, '{bep,chu}'));

/* Viết đánh giá: chỉ người đã nhận món trong đơn đó. Sửa lại thì phải chờ duyệt lại. p: { don, mon, sao, hop, gu, chu, ten, anh } */
create function public.gui_danh_gia(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.don; x jsonb; ra uuid;
begin
  select * into r from public.don where id = (p->>'don')::uuid and user_id = auth.uid() and trang_thai = 'hoan_tat'; if not found then raise exception 'chua_nhan'; end if;
  select m into x from jsonb_array_elements(r.mon) m where m->>'mon' = p->>'mon' limit 1; if x is null then raise exception 'chua_nhan'; end if;
  insert into public.danh_gia (quan_id, don_id, user_id, mon, sao, hop, gu, chu, ten, anh, pick) values (r.quan_id, r.id, r.user_id, p->>'mon', (p->>'sao')::smallint, p->>'hop', array(select left(g, 20) from jsonb_array_elements_text(coalesce(p->'gu', '[]')) g limit 7), btrim(coalesce(p->>'chu', '')), nullif(btrim(p->>'ten'), ''), nullif(p->>'anh', ''), x->'pick')
  on conflict (don_id, mon) do update set sao = excluded.sao, hop = excluded.hop, gu = excluded.gu, chu = excluded.chu, ten = excluded.ten, anh = excluded.anh, duyet = false, luc = now() returning id into ra;
  return ra;
exception when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then raise exception 'danh_gia_sai';
end $$;
create function public.danh_gia_cua_toi() returns table (id uuid, don_id uuid, mon text) language sql stable security definer set search_path = '' as $$ select d.id, d.don_id, d.mon from public.danh_gia d where d.user_id = auth.uid() $$;
create function public.xoa_danh_gia(p_id uuid) returns void language sql security definer set search_path = '' as $$ delete from public.danh_gia where id = p_id and user_id = auth.uid() $$;
create function public.duyet_danh_gia(p_id uuid, p_duyet boolean) returns void language plpgsql security definer set search_path = '' as $$
begin update public.danh_gia set duyet = p_duyet where id = p_id and public.co_vai(quan_id, '{chu}'); if not found then raise exception 'khong_duoc'; end if; end $$;
revoke all on function public.gui_danh_gia(jsonb), public.danh_gia_cua_toi(), public.xoa_danh_gia(uuid), public.duyet_danh_gia(uuid, boolean) from public, anon;
grant execute on function public.gui_danh_gia(jsonb), public.danh_gia_cua_toi(), public.xoa_danh_gia(uuid), public.duyet_danh_gia(uuid, boolean) to authenticated;
