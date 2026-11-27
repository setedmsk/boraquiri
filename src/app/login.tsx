import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabaseConfigurado } from '@/lib/supabase';
import { fonts, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/AuthProvider';

export default function Login() {
  const t = useTheme();
  const { entrarComGoogle, enviarCodigo, confirmarCodigo } = useAuth();
  const [telefone, setTelefone] = useState('');
  const [codigo, setCodigo] = useState('');
  const [etapa, setEtapa] = useState<'inicio' | 'codigo'>('inicio');
  const [ocupado, setOcupado] = useState<'google' | 'sms' | null>(null);
  const [erro, setErro] = useState('');

  async function rodar(qual: 'google' | 'sms', fn: () => Promise<void>) {
    setErro('');
    setOcupado(qual);
    try {
      await fn();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.');
    } finally {
      setOcupado(null);
    }
  }

  const telOk = telefone.replace(/\D/g, '').length >= 10;

  return (
    <View style={{ flex: 1, backgroundColor: t.pink }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
            <View style={st.topo}>
              <View style={st.cidade}>
                <Ionicons name="location-outline" size={20} color="#fff" />
                <Text style={st.cidadeTxt}>Quirinópolis · GO</Text>
              </View>
              <Text style={st.logo}>Bora Quiri</Text>
              <Text style={st.sub}>Qual é o rolê hoje? Descobre, marca presença e chama a galera.</Text>
            </View>

            <View style={[st.cartao, { backgroundColor: t.bg }]}>
              {!supabaseConfigurado && (
                <Text style={[st.aviso, { backgroundColor: t.chip, color: t.chipInk }]}>
                  Supabase não configurado. Crie o arquivo .env.local com EXPO_PUBLIC_SUPABASE_URL e
                  EXPO_PUBLIC_SUPABASE_ANON_KEY (veja .env.example) e reinicie o Expo.
                </Text>
              )}

              {etapa === 'inicio' ? (
                <>
                  <Pressable
                    style={[st.google, { borderColor: t.line, backgroundColor: t.card }]}
                    onPress={() => rodar('google', entrarComGoogle)}
                    disabled={!!ocupado}
                    accessibilityRole="button"
                  >
                    <Ionicons name="logo-google" size={20} color={t.ink} />
                    <Text style={[st.googleTxt, { color: t.ink }]}>
                      {ocupado === 'google' ? 'Abrindo o Google…' : 'Entrar com Google'}
                    </Text>
                  </Pressable>

                  <View style={st.ou}>
                    <View style={[st.linha, { backgroundColor: t.line }]} />
                    <Text style={{ color: t.mut, fontFamily: fonts.medium }}>ou pelo celular</Text>
                    <View style={[st.linha, { backgroundColor: t.line }]} />
                  </View>

                  <Text style={[st.label, { color: t.ink }]}>Seu número com DDD</Text>
                  <TextInput
                    value={telefone}
                    onChangeText={setTelefone}
                    placeholder="(64) 9 9999-9999"
                    placeholderTextColor={t.mut}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    style={[st.input, { borderColor: t.line, backgroundColor: t.card, color: t.ink }]}
                  />
                  <Pressable
                    style={[st.primario, { backgroundColor: t.pink, opacity: telOk ? 1 : 0.5 }]}
                    disabled={!telOk || !!ocupado}
                    onPress={() => rodar('sms', async () => {
                      await enviarCodigo(telefone);
                      setEtapa('codigo');
                    })}
                  >
                    <Text style={st.primarioTxt}>{ocupado === 'sms' ? 'Enviando…' : 'Receber código por SMS'}</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={[st.titulo, { color: t.ink }]}>Digita o código</Text>
                  <Text style={{ color: t.mut, fontFamily: fonts.body }}>Mandamos um SMS pra {telefone}.</Text>
                  <TextInput
                    value={codigo}
                    onChangeText={setCodigo}
                    placeholder="123456"
                    placeholderTextColor={t.mut}
                    keyboardType="number-pad"
                    autoComplete="sms-otp"
                    textContentType="oneTimeCode"
                    maxLength={6}
                    style={[st.input, st.codigo, { borderColor: t.line, backgroundColor: t.card, color: t.ink }]}
                  />
                  <Pressable
                    style={[st.primario, { backgroundColor: t.pink, opacity: codigo.length >= 6 ? 1 : 0.5 }]}
                    disabled={codigo.length < 6 || !!ocupado}
                    onPress={() => rodar('sms', () => confirmarCodigo(telefone, codigo))}
                  >
                    <Text style={st.primarioTxt}>{ocupado ? 'Conferindo…' : 'Entrar'}</Text>
                  </Pressable>
                  <Pressable onPress={() => { setEtapa('inicio'); setCodigo(''); }} style={{ padding: 8 }}>
                    <Text style={{ color: t.pinkDark, fontFamily: fonts.semi, textAlign: 'center' }}>
                      Trocar número
                    </Text>
                  </Pressable>
                </>
              )}

              {!!erro && <Text style={[st.erro, { color: t.pinkDark }]}>{erro}</Text>}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'space-between' },
  topo: { padding: 24, paddingTop: 40, gap: 10 },
  cidade: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cidadeTxt: { color: '#fff', fontFamily: fonts.semi },
  logo: { color: '#fff', fontFamily: fonts.title, fontSize: 44, marginTop: 24 },
  sub: { color: '#fff', fontFamily: fonts.medium, fontSize: 17, opacity: 0.95 },
  cartao: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 40, gap: 12 },
  aviso: { padding: 12, borderRadius: 12, fontFamily: fonts.medium, fontSize: 13 },
  google: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleTxt: { fontFamily: fonts.semi, fontSize: 16 },
  ou: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  linha: { flex: 1, height: 1 },
  label: { fontFamily: fonts.semi, fontSize: 14 },
  titulo: { fontFamily: fonts.title, fontSize: 24 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, height: 52, fontSize: 17, fontFamily: fonts.body },
  codigo: { letterSpacing: 8, textAlign: 'center', fontSize: 24 },
  primario: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primarioTxt: { color: '#fff', fontFamily: fonts.semi, fontSize: 16 },
  erro: { fontFamily: fonts.medium, fontSize: 14 },
});
