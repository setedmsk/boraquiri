import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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

/** Data/hora nativo no iOS e Android; campo de texto na web (só pra testar no navegador). */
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
    campo = (
      <TextInput
        style={[st.caixa, { borderColor: t.line, backgroundColor: t.card, color: t.ink }]}
        placeholder={modo === 'date' ? 'dd/mm/aaaa' : 'hh:mm'}
        placeholderTextColor={t.mut}
        defaultValue={valor ? fmt(valor, modo) : ''}
        onChangeText={(s) => {
          if (modo === 'date') {
            const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            onChange(m ? new Date(+m[3], +m[2] - 1, +m[1]) : null);
          } else {
            const m = s.match(/^(\d{1,2}):(\d{2})$/);
            if (!m) return onChange(null);
            const d = new Date();
            d.setHours(+m[1], +m[2], 0, 0);
            onChange(d);
          }
        }}
      />
    );
  }

  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={[st.label, { color: t.ink }]}>{label}</Text>
      {campo}
      {opcional && valor && Platform.OS !== 'web' && (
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
