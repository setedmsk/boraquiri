import { supabase } from './supabase';
import { isoLocal } from './datas';
import type { Lugar, NovoRole, Profile, Role } from './types';

function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ── Rolês ───────────────────────────────────────────────────
export async function listarFeed(): Promise<Role[]> {
  const hoje = isoLocal(new Date());
  return ok(
    await supabase
      .from('roles_feed')
      .select('*')
      .eq('oculto', false)
      .or(`dia_semana.not.is.null,data.gte.${hoje}`)
      .limit(300),
  );
}

export async function buscarRole(id: string): Promise<Role | null> {
  return ok(await supabase.from('roles_feed').select('*').eq('id', id).maybeSingle());
}

export async function criarRole(r: NovoRole): Promise<{ id: string }> {
  return ok(await supabase.from('roles').insert(r).select('id').single()) as { id: string };
}

export async function apagarRole(id: string) {
  ok(await supabase.from('roles').delete().eq('id', id));
}

export async function ocultarRole(id: string, oculto: boolean) {
  ok(await supabase.from('roles').update({ oculto }).eq('id', id));
}

export async function denunciarRole(roleId: string, motivo: string) {
  const res = await supabase.from('denuncias').insert({ role_id: roleId, motivo });
  if (res.error?.code === '23505') throw new Error('Você já denunciou esse rolê.');
  ok(res);
}

// ── Presença ────────────────────────────────────────────────
export async function marcarPresenca(roleId: string, vou: boolean) {
  if (vou) {
    const res = await supabase.from('presencas').insert({ role_id: roleId });
    if (res.error && res.error.code !== '23505') throw new Error(res.error.message);
  } else {
    const { data } = await supabase.auth.getUser();
    ok(await supabase.from('presencas').delete().eq('role_id', roleId).eq('user_id', data.user?.id ?? ''));
  }
}

export type Pessoa = { user_id: string; nome: string; avatar_url: string | null };

export async function quemVai(roleId: string): Promise<Pessoa[]> {
  const rows = ok(
    await supabase
      .from('presencas')
      .select('user_id, profiles(nome, avatar_url)')
      .eq('role_id', roleId)
      .order('created_at')
      .limit(200),
  ) as unknown as { user_id: string; profiles: { nome: string; avatar_url: string | null } | null }[];
  return rows.map((r) => ({
    user_id: r.user_id,
    nome: r.profiles?.nome || 'Alguém',
    avatar_url: r.profiles?.avatar_url ?? null,
  }));
}

// ── Lugares ─────────────────────────────────────────────────
export async function listarLugares(): Promise<Lugar[]> {
  return ok(await supabase.from('lugares').select('*').eq('oculto', false).order('created_at', { ascending: false }));
}

export async function criarLugar(l: Pick<Lugar, 'nome' | 'categoria' | 'obs'>) {
  ok(await supabase.from('lugares').insert(l));
}

export async function apagarLugar(id: string) {
  ok(await supabase.from('lugares').delete().eq('id', id));
}

// ── Perfil ──────────────────────────────────────────────────
export async function meuPerfil(uid: string): Promise<Profile | null> {
  return ok(await supabase.from('profiles').select('id, nome, avatar_url, is_admin').eq('id', uid).maybeSingle());
}

export async function salvarNome(uid: string, nome: string) {
  ok(await supabase.from('profiles').update({ nome }).eq('id', uid));
}

// ── Fotos ───────────────────────────────────────────────────
export async function enviarFoto(uid: string, uri: string, mimeType = 'image/jpeg') {
  const ext = mimeType.split('/')[1] === 'png' ? 'png' : mimeType.split('/')[1] === 'webp' ? 'webp' : 'jpg';
  const path = `${uid}/${Date.now()}.${ext}`;
  const body = await fetch(uri).then((r) => r.arrayBuffer());
  ok(await supabase.storage.from('fotos').upload(path, body, { contentType: mimeType, upsert: false }));
  return supabase.storage.from('fotos').getPublicUrl(path).data.publicUrl;
}
