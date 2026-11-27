import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao, Campo } from '@/components/ui';
import { salvarNome } from '@/lib/api';
import { avisar } from '@/lib/dialogo';
import { fonts, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';
import { useDados } from '@/providers/DadosProvider';

export default function Perfil() {
  const t = useTheme();
  const { session, profile, recarregarPerfil, sair } = useAuth();
  const { roles } = useDados();
  const [nome, setNome] = useState(profile?.nome ?? '');
  const [salvando, setSalvando] = useState(false);

  const meus = roles.filter((r) => r.autor_id === session?.user.id).length;
  const vou = roles.filter((r) => r.eu_vou).length;
  const contato = session?.user.email || session?.user.phone || '';

  async function salvar() {
    if (!session) return;
    setSalvando(true);
    try {
      await salvarNome(session.user.id, nome.trim());
      await recarregarPerfil();
      avisar('Pronto', 'Nome atualizado.');
    } catch {
      avisar('Ops', 'Não deu pra salvar agora.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <View style={st.topo}>
          {profile?.avatar_url ? (
            <Image source={profile.avatar_url} style={st.avatar} />
          ) : (
            <View style={[st.avatar, { backgroundColor: t.pink, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={st.inicial}>{(profile?.nome || '?').slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[st.nome, { color: t.ink }]}>{profile?.nome}</Text>
            {!!contato && <Text style={{ color: t.mut, fontFamily: fonts.body }}>{contato}</Text>}
            {profile?.is_admin && <Text style={[st.admin, { color: t.pinkDark }]}>Moderador</Text>}
          </View>
        </View>

        <View style={st.stats}>
          <View style={[st.stat, { backgroundColor: t.card, borderColor: t.line }]}>
            <Text style={[st.num, { color: t.pink }]}>{meus}</Text>
            <Text style={{ color: t.mut, fontFamily: fonts.medium }}>rolês marcados</Text>
          </View>
          <View style={[st.stat, { backgroundColor: t.card, borderColor: t.line }]}>
            <Text style={[st.num, { color: t.pink }]}>{vou}</Text>
            <Text style={{ color: t.mut, fontFamily: fonts.medium }}>vou em breve</Text>
          </View>
        </View>

        <Campo label="Como a galera te chama" value={nome} onChangeText={setNome} maxLength={60} />
        <Botao
          titulo="Salvar nome"
          tipo="secundario"
          onPress={salvar}
          carregando={salvando}
          desativado={nome.trim().length < 2 || nome.trim() === profile?.nome}
        />
        <Botao titulo="Sair da conta" tipo="perigo" icone="log-out-outline" onPress={sair} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  inicial: { color: '#fff', fontFamily: fonts.title, fontSize: 30 },
  nome: { fontFamily: fonts.title, fontSize: 24 },
  admin: { fontFamily: fonts.semi, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 16 },
  num: { fontFamily: fonts.title, fontSize: 28 },
});
