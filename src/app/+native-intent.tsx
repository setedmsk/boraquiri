/**
 * O login com Google volta pro app em boraquiri://auth?code=… (ou exp://…/--/auth no Expo Go).
 * Quem troca o código pela sessão é o AuthProvider; aqui só evitamos cair numa rota inexistente.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    const semEsquema = path.replace(/^[a-z][a-z0-9+.-]*:\/\//i, ''); // tira boraquiri:// ou exp://
    const caminho = semEsquema.replace(/^[^/]*\/--/, ''); // tira o host:porta/-- do Expo Go
    if (/^\/*auth(\?|#|\/?$)/.test(caminho)) return '/';
  } catch {}
  return path;
}
