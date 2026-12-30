// Sinh supabase/seed.sql từ du-lieu.js: node tools/seed.mjs
import fs from 'fs'; import { QUAN } from '../du-lieu.js';
const bo = ['look', 'moi', 'uoc', 'vonUoc'], s = JSON.stringify(QUAN, (k, v) => (bo.includes(k) ? undefined : v));
fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), `-- Sinh từ du-lieu.js bằng tools/seed.mjs\ninsert into public.quan (id, data, la_demo) values ('${QUAN.id}', $j$${s}$j$, ${!!QUAN.la_demo}) on conflict (id) do update set data = excluded.data, la_demo = excluded.la_demo;\n`);
