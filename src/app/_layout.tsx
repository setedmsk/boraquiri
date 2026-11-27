import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { fonts, useTheme } from '@/lib/theme';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { DadosProvider } from '@/providers/DadosProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontesOk, erroFontes] = useFonts({
    Sora_600SemiBold,
    Sora_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  if (!fontesOk && !erroFontes) return null;

  return (
    <AuthProvider>
      <DadosProvider>
        <Navegacao />
      </DadosProvider>
    </AuthProvider>
  );
}

function Navegacao() {
  const t = useTheme();
  const { carregando, session, profile } = useAuth();

  useEffect(() => {
    if (!carregando) SplashScreen.hideAsync().catch(() => {});
  }, [carregando]);
  if (carregando) return null;

  const logado = !!session;
  const temNome = !!profile?.nome?.trim();

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.ink,
          headerTitleStyle: { fontFamily: fonts.titleSemi },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Protected guard={!logado}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={logado && !temNome}>
          <Stack.Screen name="boas-vindas" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={logado && temNome}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="role/[id]" options={{ title: '' }} />
          <Stack.Screen name="role/novo" options={{ title: 'Marcar um rolê', presentation: 'modal' }} />
          <Stack.Screen name="lugar/novo" options={{ title: 'Indica um lugar', presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
