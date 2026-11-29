import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const ALLOWED_DOMAIN =
  import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN || 'mhs.ac.id';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
