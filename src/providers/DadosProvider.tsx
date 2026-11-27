import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import * as api from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Lugar, Role } from '@/lib/types';
import { useAuth } from './AuthProvider';

type DadosCtx = {
  roles: Role[];
  lugares: Lugar[];
  carregou: boolean;
  erro: string | null;
  atualizando: boolean;
  atualizar: () => Promise<void>;
  alternarPresenca: (roleId: string) => Promise<void>;
};

const Ctx = createContext<DadosCtx | null>(null);

const buscarTudo = (): Promise<[Role[], Lugar[]] | Error> =>
  Promise.all([api.listarFeed(), api.listarLugares()]).catch((e) =>
    e instanceof Error ? e : new Error('Erro ao carregar'),
  );

/** Remonta o estado a cada login/logout (key = usuário), então nada vaza entre contas. */
export function DadosProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return (
    <DadosDoUsuario key={session?.user.id ?? 'deslogado'} logado={!!session}>
      {children}
    </DadosDoUsuario>
  );
}

function DadosDoUsuario({ children, logado }: { children: ReactNode; logado: boolean }) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [carregou, setCarregou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aplicar = useCallback((res: [Role[], Lugar[]] | Error) => {
    if (res instanceof Error) setErro(res.message);
    else {
      setRoles(res[0]);
      setLugares(res[1]);
      setErro(null);
    }
    setCarregou(true);
    setAtualizando(false);
  }, []);

  const carregar = useCallback(() => buscarTudo().then(aplicar), [aplicar]);

  /** Pull-to-refresh / após criar algo: mostra o spinner. */
  const atualizar = useCallback(async () => {
    setAtualizando(true);
    await carregar();
  }, [carregar]);

  useEffect(() => {
    if (!logado) return;
    buscarTudo().then(aplicar);

    // Realtime: qualquer mudança em rolês/presenças/lugares → recarrega (com debounce)
    const agendar = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(carregar, 600);
    };
    const canal = supabase
      .channel('feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roles' }, agendar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'presencas' }, agendar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lugares' }, agendar)
      .subscribe();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      supabase.removeChannel(canal);
    };
  }, [logado, carregar, aplicar]);

  const alternarPresenca = useCallback(
    async (roleId: string) => {
      const atual = roles.find((r) => r.id === roleId);
      if (!atual) return;
      const vou = !atual.eu_vou;
      const aplicar = (v: boolean) =>
        setRoles((rs) =>
          rs.map((r) =>
            r.id === roleId && r.eu_vou !== v ? { ...r, eu_vou: v, total_vao: r.total_vao + (v ? 1 : -1) } : r,
          ),
        );
      aplicar(vou); // otimista
      try {
        await api.marcarPresenca(roleId, vou);
      } catch (e) {
        aplicar(!vou);
        throw e;
      }
    },
    [roles],
  );

  const value = useMemo(
    () => ({ roles, lugares, carregou, erro, atualizando, atualizar, alternarPresenca }),
    [roles, lugares, carregou, erro, atualizando, atualizar, alternarPresenca],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDados() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDados fora do DadosProvider');
  return v;
}
