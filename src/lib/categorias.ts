import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type Categoria = 'som' | 'festa' | 'esporte' | 'comida' | 'lazer' | 'outro';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const CATEGORIAS: Record<Categoria, { nome: string; cor: [string, string]; icone: IconName }> = {
  som: { nome: 'Som automotivo', cor: ['#e0244f', '#ff7a3d'], icone: 'car-sport' },
  festa: { nome: 'Festa', cor: ['#7b2ff7', '#ff3d6e'], icone: 'musical-notes' },
  esporte: { nome: 'Esporte', cor: ['#0f8f5b', '#3cc47c'], icone: 'football' },
  comida: { nome: 'Gastronomia', cor: ['#c2410c', '#ffb020'], icone: 'restaurant' },
  lazer: { nome: 'Lazer e natureza', cor: ['#0e7490', '#38bdf8'], icone: 'sunny' },
  outro: { nome: 'Outro', cor: ['#5b4a6b', '#a78bfa'], icone: 'star' },
};

export const LISTA_CATEGORIAS = Object.keys(CATEGORIAS) as Categoria[];

export const cat = (k: string | null | undefined) => CATEGORIAS[(k as Categoria) ?? 'outro'] ?? CATEGORIAS.outro;
