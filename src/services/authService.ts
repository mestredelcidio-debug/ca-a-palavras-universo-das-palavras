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
}

const unavailable = () => new Error('Contas e autenticação não estão disponíveis na versão Poki.');

export function isNativeAndroid(): boolean {
  return false;
}

export function mapAuthErrorMessage(err: unknown): { message: string; code?: string; isConflict?: boolean } {
  const message = err instanceof Error ? err.message : 'Autenticação indisponível nesta versão.';
  return { message };
}

export function subscribeAuthState(callback: (user: AppAuthUser | null) => void): () => void {
  callback(null);
  return () => {};
}

export async function getActiveIdToken(_forceRefresh = false): Promise<string | null> {
  return null;
}

export async function registerWithEmail(_name: string, _email: string, _password: string): Promise<AppAuthUser> {
  throw unavailable();
}

export async function loginWithEmail(_email: string, _password: string): Promise<AppAuthUser> {
  throw unavailable();
}

export async function loginWithGoogle(): Promise<AppAuthUser | null> {
  throw unavailable();
}

export async function linkCurrentUserWithEmail(_email: string, _password: string): Promise<AppAuthUser> {
  throw unavailable();
}

export async function linkCurrentUserWithGoogle(): Promise<AppAuthUser> {
  throw unavailable();
}

export async function requestPasswordReset(_email: string): Promise<void> {
  throw unavailable();
}

export async function resendVerificationEmail(): Promise<void> {
  throw unavailable();
}

export async function logoutAccount(): Promise<void> {}

export async function checkEmailSignInMethods(_email: string): Promise<string[]> {
  return [];
}
