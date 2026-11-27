import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { cat } from '@/lib/categorias';
import { fonts, useTheme } from '@/lib/theme';

export function CatIcone({
  categoria,
  tamanho = 68,
  redondo = true,
  largura,
  children,
}: {
  categoria: string;
  tamanho?: number;
  largura?: number | `${number}%`;
  redondo?: boolean;
  children?: ReactNode;
}) {
  const c = cat(categoria);
  return (
    <View style={{ width: largura ?? tamanho, height: tamanho }}>
      <LinearGradient
        colors={c.cor}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[s.icone, { borderRadius: redondo ? tamanho / 2 : Math.min(24, tamanho / 4) }]}
      >
        <Ionicons name={c.icone} size={Math.round(tamanho * (largura ? 0.38 : 0.44))} color="#fff" />
      </LinearGradient>
      {children}
    </View>
  );
}

export function Chip({ label, ativo, onPress }: { label: string; ativo: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      style={[
        s.chip,
        { borderColor: ativo ? t.ink : t.line, backgroundColor: ativo ? t.ink : t.card },
      ]}
    >
      <Text style={[s.chipTxt, { color: ativo ? t.bg : t.ink }]}>{label}</Text>
    </Pressable>
  );
}

type BotaoTipo = 'primario' | 'secundario' | 'zap' | 'perigo';
export function Botao({
  titulo,
  onPress,
  tipo = 'primario',
  icone,
  carregando,
  desativado,
  style,
}: {
  titulo: string;
  onPress: () => void;
  tipo?: BotaoTipo;
  icone?: ComponentProps<typeof Ionicons>['name'];
  carregando?: boolean;
  desativado?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = { primario: t.pink, secundario: t.card, zap: t.zap, perigo: 'transparent' }[tipo];
  const fg = { primario: '#fff', secundario: t.ink, zap: '#fff', perigo: t.pinkDark }[tipo];
  const borda = tipo === 'secundario' || tipo === 'perigo' ? t.line : bg;
  return (
    <Pressable
      onPress={onPress}
      disabled={desativado || carregando}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.botao,
        { backgroundColor: bg, borderColor: borda, opacity: desativado ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icone && <Ionicons name={icone} size={18} color={fg} />}
          <Text style={[s.botaoTxt, { color: fg }]}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Campo({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Text style={[s.label, { color: t.ink }]}>{label}</Text>
      <TextInput
        placeholderTextColor={t.mut}
        {...props}
        style={[
          s.input,
          { borderColor: t.line, backgroundColor: t.card, color: t.ink },
          props.multiline && { height: 96, paddingTop: 12, textAlignVertical: 'top' },
          props.style,
        ]}
      />
    </View>
  );
}

export function Rotulo({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={[s.label, { color: t.ink }]}>{children}</Text>;
}

export const s = StyleSheet.create({
  icone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chip: { height: 40, paddingHorizontal: 16, borderRadius: 99, borderWidth: 1, justifyContent: 'center' },
  chipTxt: { fontFamily: fonts.semi, fontSize: 14 },
  botao: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoTxt: { fontFamily: fonts.semi, fontSize: 15 },
  label: { fontFamily: fonts.semi, fontSize: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 46, fontSize: 16, fontFamily: fonts.body },
});
