import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cat } from '@/lib/categorias';
import { preco, quandoTxt, type RoleComData } from '@/lib/datas';
import { avisar } from '@/lib/dialogo';
import { fonts, useTheme } from '@/lib/theme';
import { useDados } from '@/providers/DadosProvider';
import { CatIcone } from './ui';

export function RoleItem({ r }: { r: RoleComData }) {
  const t = useTheme();
  const { alternarPresenca } = useDados();
  const c = cat(r.categoria);

  return (
    <View style={[st.linha, { borderBottomColor: t.line }]}>
      <Pressable
        style={st.abrir}
        onPress={() => router.push({ pathname: '/role/[id]', params: { id: r.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${r.titulo}`}
      >
        <CatIcone categoria={r.categoria}>
          {r._n === 0 && (
            <View style={[st.badge, { borderColor: t.bg, backgroundColor: t.pink }]}>
              <Text style={st.badgeTxt}>HOJE</Text>
            </View>
          )}
        </CatIcone>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[st.titulo, { color: t.ink }]}>
            {r.titulo}
          </Text>
          <Text numberOfLines={1} style={[st.meta, { color: t.mut }]}>
            <Text style={{ color: c.cor[0], fontFamily: fonts.semi }}>{c.nome}</Text> · {r.local} · {preco(r.preco)}
          </Text>
          <Text style={[st.quando, { color: t.pink }]}>{quandoTxt(r)}</Text>
          {r.total_vao > 0 && (
            <View style={[st.go, { backgroundColor: t.chip }]}>
              <Text style={[st.goTxt, { color: t.chipInk }]}>
                {r.total_vao} {r.total_vao === 1 ? 'vai' : 'vão'}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
      <Pressable
        onPress={() => alternarPresenca(r.id).catch(() => avisar('Ops', 'Não deu agora. Tenta de novo.'))}
        style={st.coracao}
        accessibilityRole="button"
        accessibilityLabel="Eu vou"
        accessibilityState={{ selected: r.eu_vou }}
        hitSlop={6}
      >
        <Ionicons name={r.eu_vou ? 'heart' : 'heart-outline'} size={28} color={r.eu_vou ? t.pink : t.ink} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, gap: 6 },
  abrir: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  titulo: { fontFamily: fonts.titleSemi, fontSize: 17 },
  meta: { fontFamily: fonts.body, fontSize: 14, marginTop: 1 },
  quando: { fontFamily: fonts.semi, fontSize: 14, marginTop: 1 },
  go: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 1, marginTop: 4 },
  goTxt: { fontFamily: fonts.semi, fontSize: 13 },
  coracao: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    paddingHorizontal: 8,
    borderRadius: 99,
    borderWidth: 2,
  },
  badgeTxt: { color: '#fff', fontSize: 11, fontFamily: fonts.title },
});
