import { supabase } from './supabaseClient';

// Memanggil endpoint server (/api/...) dengan token login Supabase.
export async function apiPost(path, body) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token || ''}`,
    },
    body: JSON.stringify(body || {}),
  });

  let json = {};
  try {
    json = await res.json();
  } catch {
    /* respons bukan JSON */
  }

  if (!res.ok) throw new Error(json.error || 'Terjadi kesalahan pada server.');
  return json;
}
