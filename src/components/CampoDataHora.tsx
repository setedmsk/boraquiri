import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, useTheme } from '@/lib/theme';

type Props = {
  label: string;
  modo: 'date' | 'time';
  valor: Date | null;
  onChange: (d: Date | null) => void;
  opcional?: boolean;
};

const p = (n: number) => String(n).padStart(2, '0');
const fmt = (d: Date, modo: Props['modo']) =>
  modo === 'date' ? `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` : `${p(d.getHours())}:${p(d.getMinutes())}`;

const isoHoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Seletor nativo no iOS e Android; <input type="date|time"> no navegador. */
export function CampoDataHora({ label, modo, valor, onChange, opcional }: Props) {
  const t = useTheme();
  const base = valor ?? new Date();

  let campo;
  if (Platform.OS === 'ios') {
    campo = valor ? (
      <DateTimePicker
        value={valor}
        mode={modo}
        display="compact"
        locale="pt-BR"
        minimumDate={modo === 'date' ? new Date() : undefined}
        onChange={(_, d) => d && onChange(d)}
        style={{ alignSelf: 'flex-start' }}
      />
    ) : (
      <Pressable style={[st.caixa, { borderColor: t.line, backgroundColor: t.card }]} onPress={() => onChange(base)}>
        <Text style={{ color: t.mut, fontFamily: fonts.body }}>Escolher</Text>
      </Pressable>
    );
  } else if (Platform.OS === 'android') {
    campo = (
      <Pressable
        style={[st.caixa, { borderColor: t.line, backgroundColor: t.card }]}
        onPress={() =>
          DateTimePickerAndroid.open({
            value: base,
            mode: modo,
            is24Hour: true,
            minimumDate: modo === 'date' ? new Date() : undefined,
            onChange: (e, d) => e.type === 'set' && d && onChange(d),
          })
        }
      >
        <Text style={{ color: valor ? t.ink : t.mut, fontFamily: fonts.body, fontSize: 16 }}>
          {valor ? fmt(valor, modo) : 'Escolher'}
        </Text>
      </Pressable>
    );
  } else {
    // Web: input nativo do navegador (abre o seletor do celular)
    const iso = valor
      ? modo === 'date'
        ? `${valor.getFullYear()}-${p(valor.getMonth() + 1)}-${p(valor.getDate())}`
        : `${p(valor.getHours())}:${p(valor.getMinutes())}`
      : '';
    campo = createElement('input', {
      type: modo,
      value: iso,
      min: modo === 'date' ? isoHoje() : undefined,
      'aria-label': label,
      onChange: (e: { target: { value: string } }) => {
        const v = e.target.value;
        if (!v) return onChange(null);
        if (modo === 'date') {
          const [y, m, d] = v.split('-').map(Number);
          onChange(new Date(y, m - 1, d));
        } else {
          const [h, mi] = v.split(':').map(Number);
          const d = new Date();
          d.setHours(h, mi, 0, 0);
          onChange(d);
        }
      },
      style: {
        height: 46,
        borderRadius: 12,
        border: `1px solid ${t.line}`,
        background: t.card,
        color: t.ink,
        padding: '0 12px',
        fontSize: 16,
        fontFamily: 'Inter_400Regular, system-ui, sans-serif',
        width: '100%',
        boxSizing: 'border-box',
        colorScheme: 'light dark',
      },
    });
  }

  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={[st.label, { color: t.ink }]}>{label}</Text>
      {campo}
      {opcional && valor && (
        <Pressable onPress={() => onChange(null)}>
          <Text style={{ color: t.pinkDark, fontFamily: fonts.medium, fontSize: 13 }}>Limpar</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: fonts.semi, fontSize: 14 },
  caixa: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 46, justifyContent: 'center', fontSize: 16 },
});
