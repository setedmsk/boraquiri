# Bora Quiri

App de rolês e eventos para a galera de Quirinópolis‑GO.
Stack: **Expo SDK 58** (React Native + TypeScript + Expo Router) e **Supabase** (Postgres, Auth, Storage, Realtime).

## O que já tem (MVP)

- Login com **Google** ou **telefone** (código por SMS); no primeiro acesso por telefone o app pede o nome
- **Feed** de próximos rolês com filtros (todos, hoje, amanhã, fim de semana), categorias e busca
- Destaque **"Hoje é aqui"** no topo (o rolê de hoje com mais gente confirmada)
- **Marcar rolê**: título, categoria, local, data **ou** semanal fixo, horário de início e fim, preço, descrição e foto
- **"Eu vou"** com contagem e lista de quem vai (atualização otimista + realtime)
- **Lugares** indicados pela galera
- Convite pelo **WhatsApp**, pelo compartilhamento nativo ou copiado
- **Moderação**: denunciar (3 denúncias escondem o rolê), o autor apaga o próprio rolê, o admin oculta ou apaga qualquer um

## Estrutura

```
supabase/migrations/      schema SQL (tabelas, RLS, triggers, storage, realtime)
src/app/                  rotas (Expo Router; cada arquivo é uma tela)
  _layout.tsx             fontes, providers e proteção de rotas (login → boas-vindas → app)
  login.tsx               Google + SMS
  boas-vindas.tsx         pede o nome no 1º acesso
  (tabs)/                 Início · Eu vou · Lugares · Perfil
  role/[id].tsx           detalhe do rolê
  role/novo.tsx           marcar rolê (modal)
  lugar/novo.tsx          indicar lugar (modal)
  +native-intent.tsx      trata o retorno do login do Google (boraquiri://auth)
src/components/           Feed, RoleItem, LugaresCarrossel, CampoDataHora, ui (Botão, Chip…)
src/providers/            AuthProvider (sessão/perfil), DadosProvider (feed, lugares, presença, realtime)
src/lib/                  supabase, api, datas (filtros), categorias, tema, tipos
```

## Banco de dados

| Tabela | Para quê | Regras (RLS) |
|---|---|---|
| `profiles` | nome, avatar e `is_admin` (1:1 com `auth.users`, criado por trigger) | todo usuário logado lê; cada um edita o seu; ninguém se promove a admin |
| `roles` | os rolês; `data` **ou** `dia_semana` (constraint garante um dos dois) | lê os não ocultos; cria como autor; autor ou admin edita/apaga |
| `presencas` | "eu vou" (PK `role_id + user_id`) | todos leem; cada um marca/desmarca a sua |
| `lugares` | lugares indicados | lê/cria; autor ou admin apaga |
| `denuncias` | denúncias de rolê (1 por pessoa por rolê) | qualquer um denuncia; só admin lê. **3 denúncias → `oculto = true`** |
| `roles_feed` (view) | rolê + `total_vao` + `eu_vou` + `autor_nome` | `security_invoker`, então respeita o RLS |
| Storage `fotos` | fotos dos rolês (público, até 5 MB) | cada um envia/apaga só na pasta `<seu user id>/` |

## Configuração (uma vez)

### 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. **SQL Editor** → cole e rode `supabase/migrations/20261127000000_init.sql`
   (ou, com a CLI: `supabase link` e depois `supabase db push`).
3. **Project Settings → API**: copie a *Project URL* e a *anon public key*.
4. Na raiz do projeto, crie o `.env.local`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
   ```

### 2. Login com Google

1. No Google Cloud Console, crie um *OAuth Client ID* do tipo **Web application**,
   com o redirect `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
2. Supabase → **Authentication → Providers → Google**: ative e cole o Client ID e o Secret.
3. Supabase → **Authentication → URL Configuration → Redirect URLs**: adicione
   - `exp://**` (Expo Go)
   - `boraquiri://**` (build do app)

### 3. Login por telefone

1. Supabase → **Authentication → Providers → Phone**: ative e configure um provedor de SMS (Twilio, MessageBird, Vonage…).
2. Para testar sem pagar SMS, use **Test phone numbers** na mesma tela (ex.: `5564999999999=123456`).

### 4. Virar moderador

Faça login no app uma vez e rode no SQL Editor:
```sql
update public.profiles set is_admin = true where id = (select id from auth.users where email = 'seu@email.com');
```

## Rodar no Expo Go

```bash
npm install
```

```bash
npx expo start
```

Escaneie o QR code com o app **Expo Go** (Android) ou com a câmera (iPhone). Todas as bibliotecas usadas já vêm no Expo Go, então não precisa de build nativo.

## Verificações

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npx expo-doctor
```

## Próximos passos

- **Mapa** dos rolês e lugares (adicionar `lat`/`lng` em `roles` e `lugares`; `react-native-maps` funciona no Expo Go)
- **Notificações push** (`expo-notifications` + tabela `push_tokens` + Edge Function para avisar "seu rolê começa em 1h")
- **Chat** por rolê (tabela `mensagens` + Supabase Realtime)
- Tela de moderação para admins (listar `denuncias` não resolvidas)
