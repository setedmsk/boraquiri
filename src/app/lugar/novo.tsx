import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Botao, Campo, Chip, Rotulo } from '@/components/ui';
import { criarLugar } from '@/lib/api';
import { CATEGORIAS, LISTA_CATEGORIAS, type Categoria } from '@/lib/categorias';
import { fonts, useTheme } from '@/lib/theme';
import { useDados } from '@/providers/DadosProvider';

export default function NovoLugar() {
  const t = useTheme();
  const { atualizar } = useDados();
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('lazer');
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (nome.trim().length < 2) return setErro('Fala o nome do lugar.');
    setSalvando(true);
    setErro('');
    try {
      await criarLugar({ nome: nome.trim(), categoria, obs: obs.trim() });
      await atualizar();
      router.back();
    } catch {
      setErro('Não deu pra salvar agora.');
      setSalvando(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 18, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Campo label="Nome do lugar" value={nome} onChangeText={setNome} maxLength={60} placeholder="Ex.: Lago Sol Nascente" />
      <View style={{ gap: 6 }}>
        <Rotulo>Tipo</Rotulo>
        <View style={st.wrap}>
          {LISTA_CATEGORIAS.map((k) => (
            <Chip key={k} label={CATEGORIAS[k].nome} ativo={categoria === k} onPress={() => setCategoria(k)} />
          ))}
        </View>
      </View>
      <Campo label="Por que é massa?" value={obs} onChangeText={setObs} maxLength={60} placeholder="Ex.: pôr do sol, som alto" />
      {!!erro && <Text style={{ color: t.pinkDark, fontFamily: fonts.medium }}>{erro}</Text>}
      <Botao titulo="Indicar" onPress={salvar} carregando={salvando} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
