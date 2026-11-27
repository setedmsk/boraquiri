import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { cat } from '@/lib/categorias';
import { fonts, useTheme } from '@/lib/theme';
import { useDados } from '@/providers/DadosProvider';
import { CatIcone } from './ui';

export function LugaresCarrossel() {
  const t = useTheme();
  const { lugares } = useDados();
  return (
    <View style={st.band}>
      <View style={st.row}>
        <Text style={[st.h2, { color: t.ink }]}>Lugares massa</Text>
        {lugares.length > 0 && (
          <Text style={{ color: t.mut, fontFamily: fonts.body }}>{lugares.length} indicados</Text>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {lugares.slice(0, 12).map((l) => (
          <View key={l.id} style={st.place}>
            <CatIcone categoria={l.categoria} tamanho={104} largura={150} redondo={false} />
            <Text numberOfLines={1} style={[st.nome, { color: t.ink }]}>
              {l.nome}
            </Text>
            <Text numberOfLines={1} style={{ color: t.mut, fontFamily: fonts.body, fontSize: 13 }}>
              {l.obs || cat(l.categoria).nome}
            </Text>
          </View>
        ))}
        <Pressable
          style={[st.add, { borderColor: t.line }]}
          onPress={() => router.push('/lugar/novo')}
          accessibilityRole="button"
        >
          <View style={[st.plus, { backgroundColor: t.pink }]}>
            <Text style={st.plusTxt}>+</Text>
          </View>
          <Text style={{ color: t.mut, fontFamily: fonts.semi, fontSize: 14 }}>Indica um lugar</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  band: { paddingTop: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  h2: { fontFamily: fonts.title, fontSize: 21 },
  place: { width: 150 },
  nome: { marginTop: 6, fontFamily: fonts.semi, fontSize: 15 },
  add: {
    width: 150,
    height: 104,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  plus: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  plusTxt: { color: '#fff', fontSize: 26, lineHeight: 30 },
});
