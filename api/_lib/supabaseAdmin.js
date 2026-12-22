import { createClient } from '@supabase/supabase-js';

// Klien dengan SERVICE ROLE KEY: melewati RLS. Hanya boleh dipakai di server.
export function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Konfigurasi server belum lengkap: SUPABASE_SERVICE_ROLE_KEY belum diisi.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Mengambil user dari header "Authorization: Bearer <access_token>"
export async function getUserFromRequest(req, admin) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}
