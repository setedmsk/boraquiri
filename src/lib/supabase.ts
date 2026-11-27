import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigurado = !!url && !!anonKey;

export const supabase = createClient(url ?? 'https://exemplo.supabase.co', anonKey ?? 'sem-chave', {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Na web o Google volta pro site com ?code=…; o supabase-js troca pela sessão sozinho
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

// Só renova o token com o app em primeiro plano (recomendação do Supabase para RN)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
