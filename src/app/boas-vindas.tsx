import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao, Campo } from '@/components/ui';
import { salvarNome } from '@/lib/api';
import { fonts, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

/** Primeiro acesso por telefone: o Supabase não traz nome, então pedimos aqui. */
export default function BoasVindas() {
  const t = useTheme();
  const { session, recarregarPerfil, sair } = useAuth();
  const [nome, setNome] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  async function salvar() {
    if (!session) return;
    setSalvando(true);
    setErro('');
    try {
      await salvarNome(session.user.id, nome.trim());
      await recarregarPerfil();
    } catch {
      setErro('Não deu pra salvar agora. Tenta de novo.');
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={[st.wrap, { backgroundColor: t.bg }]}>
      <View style={{ gap: 16 }}>
        <Text style={[st.titulo, { color: t.ink }]}>Como a galera te chama?</Text>
        <Text style={{ color: t.mut, fontFamily: fonts.body, fontSize: 16 }}>
          Esse nome aparece na lista de quem vai nos rolês.
        </Text>
        <Campo label="Seu nome ou apelido" value={nome} onChangeText={setNome} maxLength={60} autoFocus />
        {!!erro && <Text style={{ color: t.pinkDark }}>{erro}</Text>}
        <Botao titulo="Bora!" onPress={salvar} carregando={salvando} desativado={nome.trim().length < 2} />
        <Botao titulo="Sair" tipo="perigo" onPress={sair} />
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, padding: 22, justifyContent: 'center' },
  titulo: { fontFamily: fonts.title, fontSize: 28 },
});
