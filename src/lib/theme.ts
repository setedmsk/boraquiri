import { useColorScheme } from 'react-native';

const light = {
  bg: '#fff7f2',
  card: '#ffffff',
  ink: '#1b1028',
  mut: '#6d6178',
  line: '#f0e2da',
  chip: '#ffe9ef',
  chipInk: '#d81e52',
};

const dark: typeof light = {
  bg: '#140c1d',
  card: '#21162d',
  ink: '#f6eefb',
  mut: '#b3a6bf',
  line: '#33263f',
  chip: '#3a1f33',
  chipInk: '#ff9ab5',
};

export const brand = {
  pink: '#ff3d6e',
  pinkDark: '#d81e52',
  sun: '#ffc93c',
  zap: '#1faa59',
  white: '#ffffff',
};

export const fonts = {
  title: 'Sora_800ExtraBold',
  titleSemi: 'Sora_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
};

export type Palette = typeof light & typeof brand;

export function useTheme(): Palette {
  const scheme = useColorScheme();
  return { ...(scheme === 'dark' ? dark : light), ...brand };
}
