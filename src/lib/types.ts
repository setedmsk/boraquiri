import type { Categoria } from './categorias';

export type Profile = {
  id: string;
  nome: string;
  avatar_url: string | null;
  is_admin: boolean;
};

/** Linha da view `roles_feed` */
export type Role = {
  id: string;
  titulo: string;
  categoria: Categoria;
  local: string;
  data: string | null; // 'YYYY-MM-DD'
  dia_semana: number | null; // 0 = domingo
  hora_inicio: string | null; // 'HH:MM:SS'
  hora_fim: string | null;
  preco: number;
  descricao: string;
  foto_url: string | null;
  autor_id: string;
  autor_nome: string;
  oculto: boolean;
  created_at: string;
  total_vao: number;
  eu_vou: boolean;
};

export type NovoRole = {
  titulo: string;
  categoria: Categoria;
  local: string;
  data: string | null;
  dia_semana: number | null;
  hora_inicio: string | null;
  hora_fim: string | null;
  preco: number;
  descricao: string;
  foto_url: string | null;
};

export type Lugar = {
  id: string;
  nome: string;
  categoria: Categoria;
  obs: string;
  autor_id: string;
  created_at: string;
};
