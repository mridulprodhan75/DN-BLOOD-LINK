import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Demo Mode = credentials missing. Nothing is ever saved in Demo Mode.
export const isDemoMode = !url || !anon;

export const supabase = isDemoMode
  ? null
  : createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true } });

export const contact = {
  phone: import.meta.env.VITE_CONTACT_PHONE || '',
  email: import.meta.env.VITE_CONTACT_EMAIL || '',
};
