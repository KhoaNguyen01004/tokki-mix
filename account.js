// Tài khoản và đồng bộ. Khóa bên dưới là khóa công khai; quyền thật nằm ở RLS trong supabase/schema.sql.
import { createClient } from './vendor/supabase.js';
const URL_ = 'https://gyeqclcyehbzxuxwwlhi.supabase.co', KEY = 'sb_publishable_sHHD2FG6wu87ovlIVrdWyQ_VxZGRTnG';
export const db = createClient(URL_, KEY);

/** Cách đăng nhập nào đang bật trên máy chủ. */
export const ways = () => fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } }).then(r => r.json()).then(s => ({ google: !!s.external?.google, email: !!s.external?.email })).catch(() => ({ google: false, email: true }));
export const google = () => db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });

const VN = { invalid_credentials: 'Email hoặc mật khẩu chưa đúng. Bạn thử lại nha.', user_already_exists: 'Email này có tài khoản rồi. Chuyển qua Đăng nhập nha.', email_exists: 'Email này có tài khoản rồi. Chuyển qua Đăng nhập nha.', weak_password: 'Mật khẩu cần ít nhất 6 ký tự.', email_address_invalid: 'Email này không dùng được. Bạn kiểm tra lại nha.', email_not_confirmed: 'Bạn mở email và bấm liên kết xác nhận trước nha.', over_email_send_rate_limit: 'Hệ thống gửi email đang quá tải. Bạn thử lại sau nha.', email_address_not_authorized: 'Hệ thống chưa gửi được email xác nhận tới địa chỉ này.', over_request_rate_limit: 'Bạn thử hơi nhanh. Chờ một chút nha.' };
export const why = e => VN[e?.code] ?? (e?.message?.includes('fetch') ? 'Mất kết nối. Bạn kiểm tra mạng rồi thử lại nha.' : 'Có lỗi khi kết nối. Bạn thử lại nha.');
const must = ({ data, error }) => { if (error) throw error; return data; };

export const enter = async (email, password, fresh) => must(await (fresh ? db.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }) : db.auth.signInWithPassword({ email, password })));
export const leave = () => db.auth.signOut({ scope: 'local' });
export const profile = async id => must(await db.from('profiles').select('name, prefs, state').eq('id', id).maybeSingle());
export const keep = async row => must(await db.from('profiles').upsert({ ...row, updated_at: new Date().toISOString() }));
export const addMix = async m => must(await db.from('mixes').insert(m));
export const mixes = async () => must(await db.from('mixes').select('id, name, box, spice, created_at').order('created_at', { ascending: false }).limit(40));
export const forget = async () => { must(await db.rpc('delete_me')); await leave(); };
