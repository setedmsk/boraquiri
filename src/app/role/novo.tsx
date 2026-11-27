import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CampoDataHora } from '@/components/CampoDataHora';
import { Botao, Campo, Chip, Rotulo } from '@/components/ui';
import * as api from '@/lib/api';
import { CATEGORIAS, LISTA_CATEGORIAS, type Categoria } from '@/lib/categorias';
import { DIAS, isoLocal } from '@/lib/datas';
import { fonts, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';
import { useDados } from '@/providers/DadosProvider';

const hora = (d: Date | null) =>
  d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : null;

function horaPadrao() {
  const d = new Date();
  d.setHours(20, 0, 0, 0);
  return d;
}

export default function NovoRole() {
  const t = useTheme();
  const { session } = useAuth();
  const { atualizar } = useDados();

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('festa');
  const [local, setLocal] = useState('');
  const [semanal, setSemanal] = useState(false);
  const [data, setData] = useState<Date | null>(new Date());
  const [diaSemana, setDiaSemana] = useState(new Date().getDay());
  const [ini, setIni] = useState<Date | null>(horaPadrao());
  const [fim, setFim] = useState<Date | null>(null);
  const [precoTxt, setPrecoTxt] = useState('');
  const [descricao, setDescricao] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function escolherFoto() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setFoto(res.assets[0]);
  }

  async function publicar() {
    setErro('');
    if (titulo.trim().length < 3) return setErro('Dá um nome pro rolê (mín. 3 letras).');
    if (local.trim().length < 2) return setErro('Fala onde vai ser.');
    if (!semanal && !data) return setErro('Escolhe a data.');
    const preco = Number(precoTxt.replace(',', '.')) || 0;
    if (preco < 0) return setErro('Preço inválido.');
    if (!session) return;

    setSalvando(true);
    try {
      const foto_url = foto ? await api.enviarFoto(session.user.id, foto.uri, foto.mimeType ?? 'image/jpeg') : null;
      const { id } = await api.criarRole({
        titulo: titulo.trim(),
        categoria,
        local: local.trim(),
        data: semanal ? null : isoLocal(data!),
        dia_semana: semanal ? diaSemana : null,
        hora_inicio: hora(ini),
        hora_fim: hora(fim),
        preco,
        descricao: descricao.trim(),
        foto_url,
      });
      await atualizar();
      router.replace({ pathname: '/role/[id]', params: { id } });
    } catch (e) {
      setErro(e instanceof Error ? `Não deu pra publicar: ${e.message}` : 'Não deu pra publicar agora.');
      setSalvando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={escolherFoto}
          style={[st.foto, { borderColor: t.line, backgroundColor: t.card }]}
          accessibilityRole="button"
          accessibilityLabel="Escolher foto"
        >
          {foto ? (
            <Image source={foto.uri} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Ionicons name="image-outline" size={32} color={t.mut} />
              <Text style={{ color: t.mut, fontFamily: fonts.semi }}>Adicionar foto (opcional)</Text>
            </View>
          )}
        </Pressable>
        {foto && (
          <Pressable onPress={() => setFoto(null)}>
            <Text style={{ color: t.pinkDark, fontFamily: fonts.medium }}>Remover foto</Text>
          </Pressable>
        )}

        <Campo
          label="Qual é o rolê?"
          value={titulo}
          onChangeText={setTitulo}
          maxLength={80}
          placeholder="Ex.: Encontro de som automotivo"
        />

        <View style={{ gap: 6 }}>
          <Rotulo>Tipo</Rotulo>
          <View style={st.wrap}>
            {LISTA_CATEGORIAS.map((k) => (
              <Chip key={k} label={CATEGORIAS[k].nome} ativo={categoria === k} onPress={() => setCategoria(k)} />
            ))}
          </View>
        </View>

        <Campo label="Onde?" value={local} onChangeText={setLocal} maxLength={80} placeholder="Ex.: Lago Sol Nascente" />

        <View style={{ gap: 6 }}>
          <Rotulo>Quando?</Rotulo>
          <View style={st.wrap}>
            <Chip label="Dia específico" ativo={!semanal} onPress={() => setSemanal(false)} />
            <Chip label="Toda semana" ativo={semanal} onPress={() => setSemanal(true)} />
          </View>
        </View>

        {semanal ? (
          <View style={st.wrap}>
            {DIAS.map((d, i) => (
              <Chip key={d} label={d.slice(0, 3)} ativo={diaSemana === i} onPress={() => setDiaSemana(i)} />
            ))}
          </View>
        ) : (
          <CampoDataHora label="Data" modo="date" valor={data} onChange={setData} />
        )}

        <View style={st.dois}>
          <CampoDataHora label="Começa" modo="time" valor={ini} onChange={setIni} opcional />
          <CampoDataHora label="Termina" modo="time" valor={fim} onChange={setFim} opcional />
        </View>

        <Campo
          label="Entrada (R$)"
          value={precoTxt}
          onChangeText={setPrecoTxt}
          keyboardType="decimal-pad"
          placeholder="Vazio = grátis"
        />

        <Campo
          label="Detalhes"
          value={descricao}
          onChangeText={setDescricao}
          maxLength={400}
          multiline
          placeholder="Leva o quê? Tem som? Tem bar?"
        />

        {!!erro && <Text style={{ color: t.pinkDark, fontFamily: fonts.medium }}>{erro}</Text>}
        <Botao titulo="Publicar rolê" onPress={publicar} carregando={salvando} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  foto: {
    aspectRatio: 16 / 9,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dois: { flexDirection: 'row', gap: 10 },
});
