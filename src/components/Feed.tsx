import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CATEGORIAS, LISTA_CATEGORIAS } from '@/lib/categorias';
import { destaqueDeHoje, filtrarFeed, quandoTxt, type FiltroQuando } from '@/lib/datas';
import { fonts, useTheme } from '@/lib/theme';
import { useDados } from '@/providers/DadosProvider';
import { LugaresCarrossel } from './LugaresCarrossel';
import { RoleItem } from './RoleItem';
import { CatIcone, Chip } from './ui';

const QUANDO: [FiltroQuando, string][] = [
  ['todos', 'Todos'],
  ['hoje', 'Hoje'],
  ['amanha', 'Amanhã'],
  ['fds', 'Fim de semana'],
];

export function Feed({ soEuVou = false }: { soEuVou?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { roles, carregou, erro, atualizando, atualizar } = useDados();
  const [quando, setQuando] = useState<FiltroQuando>('todos');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const lista = useMemo(
    () => filtrarFeed(roles, { quando, categoria, busca, soEuVou }),
    [roles, quando, categoria, busca, soEuVou],
  );
  const hoje = useMemo(() => destaqueDeHoje(roles), [roles]);
  const destaque = soEuVou ? undefined : (hoje ?? filtrarFeed(roles, { quando: 'todos', categoria: null, busca: '' })[0]);

  const dataHoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const cabecalho = (
    <View>
      <View style={[st.header, { backgroundColor: t.pink, paddingTop: insets.top + 14 }]}>
        <View style={st.topo}>
          <View style={st.cidade}>
            <Ionicons name="location-outline" size={22} color="#fff" />
            <View>
              <Text style={st.cidadeTxt}>Quirinópolis</Text>
              <Text style={st.data}>{dataHoje}</Text>
            </View>
          </View>
          <Text style={st.marca}>Bora Quiri</Text>
        </View>
        <Text style={st.h1}>{soEuVou ? 'Os rolês que eu vou' : 'Qual é o rolê hoje?'}</Text>
        <View style={st.busca}>
          <Ionicons name="search" size={20} color="#fff" />
          <TextInput
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar rolê, lugar..."
            placeholderTextColor="rgba(255,255,255,.85)"
            style={st.buscaInput}
            returnKeyType="search"
            accessibilityLabel="Buscar"
          />
        </View>
      </View>

      <View style={[st.hero, !destaque && !soEuVou && { marginTop: -52 }, soEuVou && { marginTop: -40 }]}>
        {destaque ? (
          <Pressable
            style={[st.big, { backgroundColor: t.card }]}
            onPress={() => router.push({ pathname: '/role/[id]', params: { id: destaque.id } })}
            accessibilityRole="button"
          >
            <CatIcone categoria={destaque.categoria} tamanho={88} redondo={false} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={st.tag}>{hoje ? 'Hoje é aqui' : 'Próximo rolê'}</Text>
              <Text style={[st.bigTitulo, { color: t.ink }]} numberOfLines={2}>
                {destaque.titulo}
              </Text>
              <Text style={{ color: t.mut, fontFamily: fonts.body }} numberOfLines={1}>
                {destaque.local}
              </Text>
              <Text style={{ color: t.pink, fontFamily: fonts.semi }}>{quandoTxt(destaque)}</Text>
              <View style={[st.go, { backgroundColor: t.chip }]}>
                <Text style={{ color: t.chipInk, fontFamily: fonts.semi, fontSize: 13 }}>
                  {destaque.total_vao} {destaque.total_vao === 1 ? 'vai' : 'vão'}
                </Text>
              </View>
            </View>
          </Pressable>
        ) : !soEuVou && carregou ? (
          <View style={[st.big, { backgroundColor: t.card }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={st.tag}>Tá parado hoje</Text>
              <Text style={[st.bigTitulo, { color: t.ink }]}>Ninguém marcou rolê ainda.</Text>
              <Text style={{ color: t.mut, fontFamily: fonts.body }}>Toca no + e marca o primeiro.</Text>
            </View>
          </View>
        ) : null}
      </View>

      {!soEuVou && <LugaresCarrossel />}

      <View style={st.band}>
        <View style={st.row}>
          <Text style={[st.h2, { color: t.ink }]}>{soEuVou ? 'Minha agenda' : 'Próximos rolês'}</Text>
          {lista.length > 0 && (
            <Text style={{ color: t.mut, fontFamily: fonts.body }}>
              {lista.length} {lista.length === 1 ? 'rolê' : 'rolês'}
            </Text>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          {QUANDO.map(([k, n]) => (
            <Chip key={k} label={n} ativo={quando === k} onPress={() => setQuando(k)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[st.chips, { marginTop: 8 }]}>
          {LISTA_CATEGORIAS.map((k) => (
            <Chip
              key={k}
              label={CATEGORIAS[k].nome}
              ativo={categoria === k}
              onPress={() => setCategoria(categoria === k ? null : k)}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        data={lista}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={cabecalho}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            <RoleItem r={item} />
          </View>
        )}
        ListEmptyComponent={
          <Text style={[st.vazio, { color: t.mut }]}>
            {!carregou
              ? 'Carregando os rolês…'
              : erro
                ? 'Não deu pra carregar os rolês. Puxa pra baixo pra tentar de novo.'
                : soEuVou
                  ? 'Você ainda não marcou presença em nenhum rolê. Toca no coração de um rolê.'
                  : 'Nenhum rolê com esse filtro.'}
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={atualizando && carregou} onRefresh={atualizar} tintColor={t.pink} />}
        keyboardShouldPersistTaps="handled"
      />
      {!soEuVou && (
        <Pressable
          style={[st.fab, { backgroundColor: t.pink }]}
          onPress={() => router.push('/role/novo')}
          accessibilityRole="button"
          accessibilityLabel="Marcar um rolê"
        >
          <Ionicons name="add" size={34} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  header: { paddingHorizontal: 18, paddingBottom: 70, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cidade: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cidadeTxt: { color: '#fff', fontFamily: fonts.semi, fontSize: 16 },
  data: { color: '#fff', opacity: 0.85, fontFamily: fonts.body, fontSize: 13 },
  marca: { color: '#fff', fontFamily: fonts.titleSemi, fontSize: 16 },
  h1: { color: '#fff', fontFamily: fonts.title, fontSize: 30, marginTop: 18 },
  busca: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,.2)',
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  buscaInput: { flex: 1, color: '#fff', height: 46, fontSize: 16, fontFamily: fonts.body },
  hero: { marginTop: -52, marginHorizontal: 14 },
  big: {
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    shadowColor: '#78143c',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  bigTitulo: { fontFamily: fonts.title, fontSize: 21 },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffc93c',
    color: '#1b1028',
    fontFamily: fonts.semi,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 4,
  },
  go: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 1, marginTop: 4 },
  band: { paddingHorizontal: 16, paddingTop: 22 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  h2: { fontFamily: fonts.title, fontSize: 21 },
  chips: { gap: 8 },
  vazio: { textAlign: 'center', padding: 28, fontFamily: fonts.body, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#d81e52',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
});
