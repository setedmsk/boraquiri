import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatIcone } from '@/components/ui';
import { apagarLugar } from '@/lib/api';
import { cat } from '@/lib/categorias';
import { fonts, useTheme } from '@/lib/theme';
import type { Lugar } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';
import { useDados } from '@/providers/DadosProvider';

export default function Lugares() {
  const t = useTheme();
  const { lugares, atualizando, atualizar, carregou } = useDados();
  const { session, profile } = useAuth();

  function opcoes(l: Lugar) {
    const podeApagar = l.autor_id === session?.user.id || profile?.is_admin;
    if (!podeApagar) return;
    Alert.alert(l.nome, 'Quer tirar esse lugar da lista?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () => apagarLugar(l.id).then(atualizar, () => Alert.alert('Ops', 'Não deu pra apagar.')),
      },
    ]);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        data={lugares.length % 2 ? [...lugares, null] : lugares}
        keyExtractor={(l) => l?.id ?? 'vazio'}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={atualizando && carregou} onRefresh={atualizar} tintColor={t.pink} />}
        ListHeaderComponent={
          <View style={{ gap: 4, marginBottom: 4 }}>
            <Text style={[st.h1, { color: t.ink }]}>Lugares massa</Text>
            <Text style={{ color: t.mut, fontFamily: fonts.body, fontSize: 15 }}>
              Os points de Quirinópolis indicados pela galera.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={[st.vazio, { color: t.mut }]}>
            {carregou ? 'Ninguém indicou lugar ainda. Seja o primeiro!' : 'Carregando…'}
          </Text>
        }
        renderItem={({ item: l }) => !l ? (
          <View style={{ flex: 1 }} />
        ) : (
          <Pressable style={{ flex: 1 }} onLongPress={() => opcoes(l)} delayLongPress={400}>
            <View style={st.art}>
              <CatIcone categoria={l.categoria} tamanho={120} largura="100%" redondo={false} />
            </View>
            <Text numberOfLines={1} style={[st.nome, { color: t.ink }]}>
              {l.nome}
            </Text>
            <Text numberOfLines={2} style={{ color: t.mut, fontFamily: fonts.body, fontSize: 13 }}>
              {l.obs || cat(l.categoria).nome}
            </Text>
          </Pressable>
        )}
      />
      <Pressable
        style={[st.fab, { backgroundColor: t.pink }]}
        onPress={() => router.push('/lugar/novo')}
        accessibilityRole="button"
        accessibilityLabel="Indicar um lugar"
      >
        <Ionicons name="add" size={34} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  h1: { fontFamily: fonts.title, fontSize: 28 },
  art: { height: 120, borderRadius: 18, overflow: 'hidden' },
  nome: { fontFamily: fonts.semi, fontSize: 15, marginTop: 6 },
  vazio: { textAlign: 'center', padding: 28, fontFamily: fonts.body },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});
