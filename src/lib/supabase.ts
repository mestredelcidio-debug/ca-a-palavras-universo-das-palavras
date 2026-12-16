import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://lkiuvwkpiqfqlifuilnp.supabase.co';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_JtodN8x5NrmNbrmJyB_D3A_gXLPZjkr';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});
