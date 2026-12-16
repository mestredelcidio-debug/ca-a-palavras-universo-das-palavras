import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { trackMetaAppEvent } from './metaAppEvents';

export interface AppAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  providerData: { providerId: string; email: string | null }[];
}
export interface AuthActionError extends Error {
  code?: string;
  pendingEmail?: string;
  existingMethods?: string[];
  pendingCredential?: unknown;
}
function toAppAuthUser(user: SupabaseUser | null): AppAuthUser | null {
  if (!user) return null;
  const providers = new Set<string>();
  const appProviders = user.app_metadata?.providers;
  if (Array.isArray(appProviders)) appProviders.forEach((p) => providers.add(String(p)));
  if (user.app_metadata?.provider) providers.add(String(user.app_metadata.provider));
  user.identities?.forEach((identity) => providers.add(identity.provider));
  if (user.email && providers.size === 0) providers.add('email');
  return {
    uid: user.id,
    email: user.email || null,
    displayName: (user.user_metadata?.display_name || user.user_metadata?.full_name || null) as string | null,
    photoURL: (user.user_metadata?.avatar_url || user.user_metadata?.picture || null) as string | null,
    emailVerified: Boolean(user.email_confirmed_at),
    providerData: Array.from(providers).map((providerId) => ({
      providerId: providerId === 'email' ? 'password' : providerId === 'google' ? 'google.com' : providerId,
      email: user.email || null,
    })),
  };
}
export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}
export function mapAuthErrorMessage(err: unknown): { message: string; code?: string; isConflict?: boolean } {
  const anyErr = err as { code?: string; status?: number; message?: string };
  const code = anyErr?.code || '';
  const raw = anyErr?.message || '';
  if (code === 'auth/email-not-confirmed') return { code, message: 'Conta criada! Confirme seu e-mail pelo link enviado para entrar no jogo.' };
  if (/Invalid login credentials|invalid_credentials/i.test(raw)) return { code, message: 'E-mail ou senha incorretos.' };
  if (/User already registered|already registered/i.test(raw)) return { code: 'auth/email-already-in-use', isConflict: true, message: 'Este e-mail já possui cadastro. Entre com sua senha.' };
  if (/Password should be at least|weak password/i.test(raw)) return { code: 'auth/weak-password', message: 'A senha deve ter pelo menos 6 caracteres.' };
  if (/Email not confirmed/i.test(raw)) return { code: 'auth/email-not-confirmed', message: 'Confirme seu e-mail antes de entrar.' };
  if (/provider is not enabled|Unsupported provider/i.test(raw)) return { code: 'auth/operation-not-allowed', message: 'Ative o provedor Google em Supabase → Authentication → Sign In / Providers.' };
  if (/rate limit|too many requests/i.test(raw)) return { code, message: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' };
  if (/network|fetch failed|Failed to fetch/i.test(raw)) return { code, message: 'Sem conexão com a internet. Você pode continuar jogando offline como convidado.' };
  return { code, message: raw || 'Não foi possível concluir a autenticação. Tente novamente.' };
}
const NATIVE_REDIRECT = 'com.universodaspalavras://auth/callback';
let nativeRedirectSetup: Promise<void> | null = null;
async function ensureNativeOAuthListener(): Promise<void> {
  if (!isNativeAndroid() || nativeRedirectSetup) return nativeRedirectSetup || Promise.resolve();
  nativeRedirectSetup = (async () => {
    await App.addListener('appUrlOpen', async ({ url }) => {
      if (!url.startsWith(NATIVE_REDIRECT)) return;
      try {
        const callbackCode = new URL(url).searchParams.get('code');
        if (!callbackCode) throw new Error('Código de retorno do Google não encontrado.');
        const { error } = await supabase.auth.exchangeCodeForSession(callbackCode);
        if (error) throw error;
        await Browser.close();
      } catch (error) {
        console.error('Falha ao concluir retorno do login Google:', error);
      }
    });
  })();
  return nativeRedirectSetup;
}
export function subscribeAuthState(callback: (user: AppAuthUser | null) => void): () => void {
  void ensureNativeOAuthListener();
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(toAppAuthUser(session?.user || null)));
  return () => data.subscription.unsubscribe();
}
export async function getActiveIdToken(forceRefresh = false): Promise<string | null> {
  if (forceRefresh) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error) throw refreshed.error;
    return refreshed.data.session?.access_token || null;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.access_token || null;
}
export async function registerWithEmail(name: string, email: string, password: string): Promise<AppAuthUser> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(), password,
    options: { data: { display_name: name.trim() || 'Explorador' } },
  });
  if (error) throw error;
  if (!data.session) {
    const confirmationError = new Error('Conta criada. Confirme seu e-mail para ativar o acesso.');
    (confirmationError as AuthActionError).code = 'auth/email-not-confirmed';
    throw confirmationError;
  }
  const user = toAppAuthUser(data.user);
  if (!user) throw new Error('O Supabase não retornou os dados da conta.');
  void trackMetaAppEvent('CompleteRegistration', { method: 'email' });
  return user;
}
export async function loginWithEmail(email: string, password: string, _pendingCredential?: unknown): Promise<AppAuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  const user = toAppAuthUser(data.user);
  if (!user) throw new Error('Não foi possível carregar a conta.');
  void trackMetaAppEvent('Login', { method: 'email' });
  return user;
}
export async function loginWithGoogle(_pendingCredential?: unknown): Promise<AppAuthUser | null> {
  await ensureNativeOAuthListener();
  const redirectTo = isNativeAndroid() ? NATIVE_REDIRECT : window.location.origin;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google', options: { redirectTo },
  });
  if (error) throw error;
  if (!data.url) throw new Error('O Supabase não retornou a URL de autenticação Google.');
  if (isNativeAndroid()) await Browser.open({ url: data.url, presentationStyle: 'popover' });
  else window.location.assign(data.url);
  void trackMetaAppEvent('Login', { method: isNativeAndroid() ? 'google' : 'google_web' });
  return null;
}
export async function linkCurrentUserWithEmail(email: string, password: string): Promise<AppAuthUser> {
  const current = (await supabase.auth.getUser()).data.user;
  if (!current) throw new Error('Faça login primeiro para vincular um e-mail e senha.');
  const payload: { email?: string; password: string } = { password };
  if (email.trim() && email.trim() !== current.email) payload.email = email.trim();
  const { data, error } = await supabase.auth.updateUser(payload);
  if (error) throw error;
  const user = toAppAuthUser(data.user);
  if (!user) throw new Error('Não foi possível atualizar a conta.');
  return user;
}
export async function linkCurrentUserWithGoogle(): Promise<AppAuthUser> {
  await ensureNativeOAuthListener();
  const redirectTo = isNativeAndroid() ? NATIVE_REDIRECT : window.location.origin;
  const { data, error } = await supabase.auth.linkIdentity({
    provider: 'google', options: { redirectTo, skipBrowserRedirect: isNativeAndroid() },
  });
  if (error) throw error;
  if (data.url) {
    if (isNativeAndroid()) await Browser.open({ url: data.url, presentationStyle: 'popover' });
    else window.location.assign(data.url);
  }
  const user = toAppAuthUser((await supabase.auth.getUser()).data.user);
  if (!user) throw new Error('Não foi possível carregar a conta atual.');
  return user;
}
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: isNativeAndroid() ? NATIVE_REDIRECT : window.location.origin,
  });
  if (error) throw error;
}
export async function resendVerificationEmail(): Promise<void> {
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!data.user?.email) throw new Error('Usuário não autenticado.');
  const { error } = await supabase.auth.resend({ type: 'signup', email: data.user.email });
  if (error) throw error;
}
export async function logoutAccount(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
export async function checkEmailSignInMethods(_email: string): Promise<string[]> {
  return [];
}
