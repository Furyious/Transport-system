import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  console.warn('Move is missing its public Supabase environment variables.');
}

export const supabase = createClient(
  supabaseUrl || 'https://ipaxtxhjpscgycpcothw.supabase.co',
  supabasePublishableKey || 'sb_publishable_LGcCUEJ6tdF5cO-cRjOw2A_zLWFZC7X',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);
