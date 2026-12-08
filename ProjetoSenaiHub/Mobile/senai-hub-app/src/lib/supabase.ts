import { createClient } from '@supabase/supabase-js';
import { supabaseAuthStorage } from '@/lib/supabase-auth-storage';
import {
  isSupabaseConfigured,
  supabaseAnonKey,
  supabaseAuthStorageKey,
  supabaseUrl,
} from '@/lib/supabase-config';

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] EXPO_PUBLIC_SUPABASE_URL ou EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ou ANON_KEY) ausentes. Verifique o .env e reinicie com: npx expo start -c'
  );
}

const clientUrl = isSupabaseConfigured ? supabaseUrl : 'http://127.0.0.1:54321';
const clientKey = isSupabaseConfigured ? supabaseAnonKey : 'sb_publishable_not_configured';

export const supabase = createClient(clientUrl, clientKey, {
  auth: {
    storage: supabaseAuthStorage,
    storageKey: supabaseAuthStorageKey,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
  db: {
    schema: 'hub',
  },
});

export { isSupabaseConfigured } from '@/lib/supabase-config';
