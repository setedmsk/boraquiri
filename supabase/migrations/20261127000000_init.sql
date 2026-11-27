-- Bora Quiri — schema inicial (MVP)
-- Tabelas: profiles, roles, presencas, lugares, denuncias
-- Storage: bucket público "fotos" (fotos de rolês)

-- ─────────────────────────────────────────────────────────────
-- Tipos
-- ─────────────────────────────────────────────────────────────
create type public.categoria as enum ('som', 'festa', 'esporte', 'comida', 'lazer', 'outro');

-- ─────────────────────────────────────────────────────────────
-- Perfis (1:1 com auth.users)
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null default '' check (char_length(nome) <= 60),
  avatar_url  text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Cria o perfil automaticamente no cadastro (Google traz nome e foto; telefone vem vazio)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuário comum não pode se promover a admin
create function public.protect_is_admin()
returns trigger
language plpgsql
as $$
begin
  if new.is_admin is distinct from old.is_admin and current_user = 'authenticated' then
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_is_admin
  before update on public.profiles
  for each row execute function public.protect_is_admin();

create function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ─────────────────────────────────────────────────────────────
-- Rolês
-- Um rolê é em uma data específica (data) OU semanal fixo (dia_semana 0=domingo … 6=sábado)
-- ─────────────────────────────────────────────────────────────
create table public.roles (
  id           uuid primary key default gen_random_uuid(),
  titulo       text not null check (char_length(titulo) between 3 and 80),
  categoria    public.categoria not null default 'outro',
  local        text not null check (char_length(local) between 2 and 80),
  data         date,
  dia_semana   smallint check (dia_semana between 0 and 6),
  hora_inicio  time,
  hora_fim     time,
  preco        numeric(8, 2) not null default 0 check (preco >= 0),
  descricao    text not null default '' check (char_length(descricao) <= 400),
  foto_url     text,
  autor_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  oculto       boolean not null default false, -- escondido pela moderação
  created_at   timestamptz not null default now(),
  constraint roles_data_ou_semanal check ((data is null) <> (dia_semana is null))
);

create index roles_data_idx on public.roles (data) where not oculto;
create index roles_semanal_idx on public.roles (dia_semana) where not oculto;
create index roles_autor_idx on public.roles (autor_id);

-- ─────────────────────────────────────────────────────────────
-- Presenças ("Eu vou")
-- ─────────────────────────────────────────────────────────────
create table public.presencas (
  role_id     uuid not null references public.roles (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (role_id, user_id)
);

create index presencas_user_idx on public.presencas (user_id);

-- ─────────────────────────────────────────────────────────────
-- Lugares indicados
-- ─────────────────────────────────────────────────────────────
create table public.lugares (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(nome) between 2 and 60),
  categoria   public.categoria not null default 'outro',
  obs         text not null default '' check (char_length(obs) <= 60),
  autor_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  oculto      boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Denúncias (moderação básica)
-- 3 denúncias distintas escondem o rolê automaticamente até um admin revisar.
-- ─────────────────────────────────────────────────────────────
create table public.denuncias (
  id          uuid primary key default gen_random_uuid(),
  role_id     uuid not null references public.roles (id) on delete cascade,
  autor_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  motivo      text not null check (char_length(motivo) between 3 and 300),
  resolvida   boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (role_id, autor_id)
);

create function public.auto_ocultar_role()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.denuncias where role_id = new.role_id and not resolvida) >= 3 then
    update public.roles set oculto = true where id = new.role_id;
  end if;
  return new;
end;
$$;

create trigger denuncias_auto_ocultar
  after insert on public.denuncias
  for each row execute function public.auto_ocultar_role();

-- ─────────────────────────────────────────────────────────────
-- View do feed: rolê + contagem de quem vai + se eu vou
-- security_invoker = respeita o RLS de quem consulta
-- ─────────────────────────────────────────────────────────────
create view public.roles_feed
with (security_invoker = true)
as
select
  r.*,
  p.nome as autor_nome,
  (select count(*) from public.presencas x where x.role_id = r.id)::int as total_vao,
  exists (select 1 from public.presencas x where x.role_id = r.id and x.user_id = auth.uid()) as eu_vou
from public.roles r
join public.profiles p on p.id = r.autor_id;

-- ─────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────
alter table public.profiles  enable row level security;
alter table public.roles     enable row level security;
alter table public.presencas enable row level security;
alter table public.lugares   enable row level security;
alter table public.denuncias enable row level security;

-- profiles: qualquer logado vê nomes; cada um edita o seu
create policy "profiles: logado lê" on public.profiles
  for select to authenticated using (true);
create policy "profiles: edita o próprio" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- roles: logado vê os não ocultos (autor e admin veem os seus/ todos)
create policy "roles: lê" on public.roles
  for select to authenticated using (not oculto or autor_id = auth.uid() or public.is_admin());
create policy "roles: cria como autor" on public.roles
  for insert to authenticated with check (autor_id = auth.uid());
create policy "roles: autor edita" on public.roles
  for update to authenticated using (autor_id = auth.uid() or public.is_admin())
  with check (autor_id = auth.uid() or public.is_admin());
create policy "roles: autor ou admin apaga" on public.roles
  for delete to authenticated using (autor_id = auth.uid() or public.is_admin());

-- presencas: todos veem quem vai; cada um marca/desmarca a sua
create policy "presencas: lê" on public.presencas
  for select to authenticated using (true);
create policy "presencas: marca a própria" on public.presencas
  for insert to authenticated with check (user_id = auth.uid());
create policy "presencas: desmarca a própria" on public.presencas
  for delete to authenticated using (user_id = auth.uid());

-- lugares
create policy "lugares: lê" on public.lugares
  for select to authenticated using (not oculto or autor_id = auth.uid() or public.is_admin());
create policy "lugares: cria" on public.lugares
  for insert to authenticated with check (autor_id = auth.uid());
create policy "lugares: autor ou admin apaga" on public.lugares
  for delete to authenticated using (autor_id = auth.uid() or public.is_admin());
create policy "lugares: admin modera" on public.lugares
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- denuncias: qualquer logado denuncia; só admin lê/resolve
create policy "denuncias: cria" on public.denuncias
  for insert to authenticated with check (autor_id = auth.uid());
create policy "denuncias: admin lê" on public.denuncias
  for select to authenticated using (public.is_admin());
create policy "denuncias: admin resolve" on public.denuncias
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Bloqueia o acesso anônimo
revoke all on public.profiles, public.roles, public.presencas, public.lugares, public.denuncias, public.roles_feed from anon;

-- ─────────────────────────────────────────────────────────────
-- Storage: bucket "fotos" (público para leitura, escrita na pasta do próprio usuário)
-- Caminho: fotos/<user_id>/<arquivo>.jpg
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos: envia na própria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: apaga as próprias" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ─────────────────────────────────────────────────────────────
-- Realtime (o app recarrega o feed quando algo muda)
-- ─────────────────────────────────────────────────────────────
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.roles, public.presencas, public.lugares;
  end if;
end;
$$;
