import type { Role } from './types';

export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export type FiltroQuando = 'todos' | 'hoje' | 'amanha' | 'fds';

export function inicioDoDia(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export const diffDias = (d: Date, base = inicioDoDia()) => Math.round((d.getTime() - base.getTime()) / 864e5);

/** 'YYYY-MM-DD' no fuso local (não usa toISOString, que é UTC) */
export function isoLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseIso(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Próxima ocorrência do rolê (hoje ou depois para semanais). */
export function proximaData(r: Pick<Role, 'data' | 'dia_semana'>, base = inicioDoDia()): Date | null {
  if (r.dia_semana !== null && r.dia_semana !== undefined) {
    const d = new Date(base);
    d.setDate(base.getDate() + ((r.dia_semana - base.getDay() + 7) % 7));
    return d;
  }
  return r.data ? parseIso(r.data) : null;
}

export const hhmm = (t: string | null) => (t ? t.slice(0, 5) : '');

export function quandoTxt(r: Pick<Role, 'data' | 'dia_semana' | 'hora_inicio' | 'hora_fim'>, base = inicioDoDia()) {
  const d = proximaData(r, base);
  if (!d) return '';
  const n = diffDias(d, base);
  const dia =
    n === 0
      ? 'Hoje'
      : n === 1
        ? 'Amanhã'
        : n < 7
          ? DIAS[d.getDay()].slice(0, 3)
          : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  const h = [hhmm(r.hora_inicio), hhmm(r.hora_fim)].filter(Boolean).join(' – ');
  return (r.dia_semana !== null ? 'Toda semana · ' : '') + dia + (h ? ' · ' + h : '');
}

export function preco(p: number | string) {
  const n = Number(p);
  return n > 0 ? 'R$ ' + n.toFixed(2).replace('.', ',') : 'Grátis';
}

export type RoleComData = Role & { _d: Date; _n: number };

/** Ordena e filtra o feed no cliente (mesma lógica do protótipo). */
export function filtrarFeed(
  roles: Role[],
  opts: { quando: FiltroQuando; categoria: string | null; busca: string; soEuVou?: boolean },
  base = inicioDoDia(),
): RoleComData[] {
  const ateDomingo = (7 - base.getDay()) % 7;
  const busca = opts.busca.trim().toLowerCase();
  return roles
    .map((r) => {
      const d = proximaData(r, base);
      return d ? { ...r, _d: d, _n: diffDias(d, base) } : null;
    })
    .filter((r): r is RoleComData => !!r && r._n >= 0)
    .filter((r) => {
      if (opts.soEuVou && !r.eu_vou) return false;
      if (opts.quando === 'hoje' && r._n !== 0) return false;
      if (opts.quando === 'amanha' && r._n !== 1) return false;
      if (opts.quando === 'fds' && !(r._n <= ateDomingo && [5, 6, 0].includes(r._d.getDay()))) return false;
      if (opts.categoria && r.categoria !== opts.categoria) return false;
      if (busca) {
        const s = `${r.titulo} ${r.local} ${r.descricao}`.toLowerCase();
        if (!s.includes(busca)) return false;
      }
      return true;
    })
    .sort((a, b) => a._d.getTime() - b._d.getTime() || (a.hora_inicio ?? '99').localeCompare(b.hora_inicio ?? '99'));
}

/** "Hoje é aqui": rolê de hoje com mais gente confirmada. */
export function destaqueDeHoje(roles: Role[], base = inicioDoDia()) {
  return filtrarFeed(roles, { quando: 'hoje', categoria: null, busca: '' }, base).sort(
    (a, b) => b.total_vao - a.total_vao,
  )[0];
}

export function convite(r: Role) {
  return `Bora? ${r.titulo} — ${quandoTxt(r)} em ${r.local}. ${preco(r.preco)}. Marca presença no Bora Quiri!`;
}
