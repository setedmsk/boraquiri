import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Botao, CatIcone } from '@/components/ui';
import * as api from '@/lib/api';
import { cat } from '@/lib/categorias';
import { avisar } from '@/lib/dialogo';
import { convite, preco, quandoTxt } from '@/lib/datas';
import { fonts, useTheme } from '@/lib/theme';
import type { Role } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';
import { useDados } from '@/providers/DadosProvider';

const MOTIVOS = ['Rolê falso ou spam', 'Conteúdo impróprio', 'Informação errada', 'Perigo / ilegal'];

export default function DetalheRole() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { roles, alternarPresenca, atualizar } = useDados();
  const { session, profile } = useAuth();
  const doFeed = roles.find((r) => r.id === id);
  const [avulso, setAvulso] = useState<Role | null>(null);
  const [buscou, setBuscou] = useState(false);
  const [pessoas, setPessoas] = useState<api.Pessoa[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [confirmaApagar, setConfirmaApagar] = useState(false);
  const [denunciando, setDenunciando] = useState(false);

  const r = doFeed ?? avulso;

  // Rolê aberto por link ou que saiu do feed (ex.: oculto): busca direto
  useEffect(() => {
    if (doFeed || !id) return;
    api.buscarRole(id).then(setAvulso).catch(() => {}).finally(() => setBuscou(true));
  }, [doFeed, id]);

  const carregarPessoas = useCallback(() => {
    if (id) api.quemVai(id).then(setPessoas).catch(() => {});
  }, [id]);
  useEffect(carregarPessoas, [carregarPessoas, r?.total_vao]);

  if (!r) {
    return (
      <View style={[st.centro, { backgroundColor: t.bg }]}>
        {buscou ? <Text style={{ color: t.mut }}>Esse rolê não existe mais.</Text> : <ActivityIndicator color={t.pink} />}
      </View>
    );
  }

  const c = cat(r.categoria);
  const souAutor = r.autor_id === session?.user.id;
  const admin = !!profile?.is_admin;
  const texto = convite(r);

  async function presenca() {
    setOcupado(true);
    try {
      if (doFeed) await alternarPresenca(r!.id);
      else {
        await api.marcarPresenca(r!.id, !r!.eu_vou);
        setAvulso(await api.buscarRole(r!.id));
      }
    } catch {
      avisar('Ops', 'Não deu agora. Tenta de novo.');
    } finally {
      setOcupado(false);
    }
  }

  // Link do rolê: na web aponta pro próprio site, assim quem recebe já abre o rolê
  const link = Platform.OS === 'web' ? `${window.location.origin}/role/${r.id}` : null;
  const textoCompleto = link ? `${texto}\n${link}` : texto;

  async function zap() {
    const web = `https://wa.me/?text=${encodeURIComponent(textoCompleto)}`;
    if (Platform.OS === 'web') return void window.open(web, '_blank', 'noopener');
    try {
      await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(textoCompleto)}`);
    } catch {
      await Linking.openURL(web);
    }
  }

  async function compartilhar() {
    try {
      await Share.share({ message: textoCompleto });
    } catch {
      await copiar(); // navegador sem compartilhamento nativo
    }
  }

  async function copiar() {
    await Clipboard.setStringAsync(textoCompleto);
    avisar('Copiado', 'Convite copiado. É só colar no grupo!');
  }

  async function denunciar(motivo: string) {
    setDenunciando(false);
    try {
      await api.denunciarRole(r!.id, motivo);
      avisar('Valeu!', 'Denúncia enviada. Com 3 denúncias o rolê sai do ar até a revisão.');
    } catch (e) {
      avisar('Ops', e instanceof Error ? e.message : 'Não deu pra denunciar agora.');
    }
  }

  async function apagar() {
    if (!confirmaApagar) return setConfirmaApagar(true);
    setOcupado(true);
    try {
      await api.apagarRole(r!.id);
      await atualizar();
      router.back();
    } catch {
      avisar('Ops', 'Não deu pra apagar.');
      setOcupado(false);
    }
  }

  async function moderar() {
    try {
      await api.ocultarRole(r!.id, !r!.oculto);
      await atualizar();
      setAvulso(await api.buscarRole(r!.id));
    } catch {
      avisar('Ops', 'Não deu pra mudar a visibilidade.');
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: c.nome }} />
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        {r.foto_url ? (
          <Image source={r.foto_url} style={st.foto} contentFit="cover" transition={200} />
        ) : (
          <CatIcone categoria={r.categoria} tamanho={64} redondo={false} />
        )}

        {r.oculto && (
          <Text style={[st.aviso, { backgroundColor: t.chip, color: t.chipInk }]}>
            Esse rolê está oculto pela moderação.
          </Text>
        )}

        <Text style={[st.titulo, { color: t.ink }]}>{r.titulo}</Text>

        <View style={st.info}>
          <Linha rotulo="Quando" valor={quandoTxt(r)} destaque />
          <Linha rotulo="Onde" valor={r.local} />
          <Linha rotulo="Tipo" valor={c.nome} />
          <Linha rotulo="Entrada" valor={preco(r.preco)} />
          <Linha rotulo="Quem marcou" valor={r.autor_nome || 'Alguém'} />
        </View>

        {!!r.descricao && <Text style={[st.desc, { color: t.ink }]}>{r.descricao}</Text>}

        <Text style={[st.h3, { color: t.ink }]}>
          {r.total_vao} {r.total_vao === 1 ? 'pessoa vai' : 'pessoas vão'}
        </Text>
        <View style={st.ppl}>
          {pessoas.map((p) => (
            <View key={p.user_id} style={[st.pessoa, { backgroundColor: t.chip }]}>
              {p.avatar_url && <Image source={p.avatar_url} style={st.mini} />}
              <Text style={{ color: t.ink, fontFamily: fonts.medium, fontSize: 14 }}>{p.nome}</Text>
            </View>
          ))}
        </View>

        <View style={st.btns}>
          <Botao
            titulo={r.eu_vou ? 'Não vou mais' : 'Eu vou!'}
            icone={r.eu_vou ? 'heart-dislike-outline' : 'heart'}
            onPress={presenca}
            carregando={ocupado}
            tipo={r.eu_vou ? 'secundario' : 'primario'}
          />
          <Botao titulo="Chamar no Zap" icone="logo-whatsapp" tipo="zap" onPress={zap} />
          <Botao titulo="Compartilhar" icone="share-outline" tipo="secundario" onPress={compartilhar} />
          <Botao
            titulo="Copiar convite"
            icone="copy-outline"
            tipo="secundario"
            onPress={copiar}
          />
        </View>

        <View style={[st.btns, { marginTop: 28 }]}>
          {!souAutor && (
            <Botao
              titulo={denunciando ? 'Cancelar denúncia' : 'Denunciar'}
              icone="flag-outline"
              tipo="perigo"
              onPress={() => setDenunciando(!denunciando)}
            />
          )}
          {admin && (
            <Botao
              titulo={r.oculto ? 'Reexibir rolê' : 'Ocultar rolê'}
              icone={r.oculto ? 'eye-outline' : 'eye-off-outline'}
              tipo="perigo"
              onPress={moderar}
            />
          )}
          {(souAutor || admin) && (
            <Botao
              titulo={confirmaApagar ? 'Toca de novo pra apagar' : 'Apagar rolê'}
              icone="trash-outline"
              tipo="perigo"
              onPress={apagar}
            />
          )}
        </View>
        {denunciando && (
          <View style={[st.denuncia, { backgroundColor: t.card, borderColor: t.line }]}>
            <Text style={[st.h3, { color: t.ink, marginTop: 0 }]}>Qual o problema?</Text>
            <Text style={{ color: t.mut, fontFamily: fonts.body }}>A moderação vai revisar.</Text>
            {MOTIVOS.map((m) => (
              <Botao key={m} titulo={m} tipo="secundario" onPress={() => denunciar(m)} />
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}

function Linha({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: boolean }) {
  const t = useTheme();
  return (
    <View style={st.linha}>
      <Text style={[st.rotulo, { color: t.mut }]}>{rotulo}</Text>
      <Text style={{ flex: 1, color: destaque ? t.pink : t.ink, fontFamily: destaque ? fonts.semi : fonts.body, fontSize: 16 }}>
        {valor}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foto: { width: '100%', aspectRatio: 16 / 9, borderRadius: 20 },
  aviso: { marginTop: 12, padding: 10, borderRadius: 12, fontFamily: fonts.medium },
  titulo: { fontFamily: fonts.title, fontSize: 26, marginTop: 14 },
  info: { marginVertical: 14, gap: 8 },
  linha: { flexDirection: 'row', gap: 10, alignItems: 'baseline' },
  rotulo: { width: 96, fontFamily: fonts.medium, fontSize: 14 },
  desc: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  h3: { fontFamily: fonts.titleSemi, fontSize: 16, marginTop: 16 },
  ppl: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  mini: { width: 20, height: 20, borderRadius: 10 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  denuncia: { marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, gap: 8 },
});
