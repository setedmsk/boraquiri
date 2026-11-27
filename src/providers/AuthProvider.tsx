import type { Session } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { meuPerfil } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

WebBrowser.maybeCompleteAuthSession();

type AuthCtx = {
  carregando: boolean;
  session: Session | null;
  profile: Profile | null;
  recarregarPerfil: () => Promise<void>;
  entrarComGoogle: () => Promise<void>;
  enviarCodigo: (telefone: string) => Promise<void>;
  confirmarCodigo: (telefone: string, codigo: string) => Promise<void>;
  sair: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

/** Lê parâmetros tanto da query (?code=) quanto do fragmento (#access_token=). */
function lerParams(url: string) {
  const out: Record<string, string> = {};
  const partes = url.split(/[?#]/).slice(1);
  for (const parte of partes) {
    for (const par of parte.split('&')) {
      const [k, v] = par.split('=');
      if (k) out[decodeURIComponent(k)] = decodeURIComponent(v ?? '');
    }
  }
  return out;
}

/** Aceita "64 99999-9999", "(64) 9 9999-9999", "+5564999999999"… e devolve E.164 (+55…). */
export function normalizarTelefone(t: string) {
  const d = t.replace(/\D/g, '');
  if (t.trim().startsWith('+')) return '+' + d;
  if (d.length === 10 || d.length === 11) return '+55' + d;
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return '+' + d;
  return '+' + d;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregarPerfil = useCallback(async (s: Session | null) => {
    if (!s) return setProfile(null);
    try {
      setProfile(await meuPerfil(s.user.id));
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await carregarPerfil(data.session);
      setCarregando(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      // fora do callback para não travar o cliente do supabase
      setTimeout(() => carregarPerfil(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [carregarPerfil]);

  const entrarComGoogle = useCallback(async () => {
    if (Platform.OS === 'web') {
      // Redireciona a página inteira (popups falham em navegador de celular)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) throw new Error(error.message);
      return;
    }
    // Expo Go → exp://IP:8081/--/auth  |  build → boraquiri://auth
    const redirectTo = makeRedirectUri({ path: 'auth' });
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) throw new Error(error?.message ?? 'Não deu pra abrir o Google.');
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== 'success') return;
    const p = lerParams(res.url);
    if (p.error_description) throw new Error(p.error_description);
    if (p.code) {
      const { error: e } = await supabase.auth.exchangeCodeForSession(p.code);
      if (e) throw new Error(e.message);
    } else if (p.access_token && p.refresh_token) {
      await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    }
  }, []);

  const enviarCodigo = useCallback(async (telefone: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone: normalizarTelefone(telefone) });
    if (error) throw new Error(error.message);
  }, []);

  const confirmarCodigo = useCallback(async (telefone: string, codigo: string) => {
    const { error } = await supabase.auth.verifyOtp({
      phone: normalizarTelefone(telefone),
      token: codigo.trim(),
      type: 'sms',
    });
    if (error) throw new Error(error.message);
  }, []);

  const sair = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      carregando,
      session,
      profile,
      recarregarPerfil: () => carregarPerfil(session),
      entrarComGoogle,
      enviarCodigo,
      confirmarCodigo,
      sair,
    }),
    [carregando, session, profile, carregarPerfil, entrarComGoogle, enviarCodigo, confirmarCodigo, sair],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fora do AuthProvider');
  return v;
}
