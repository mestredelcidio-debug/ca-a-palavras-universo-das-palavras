import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  AuthCredential,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  fetchSignInMethodsForEmail,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { trackMetaAppEvent } from './metaAppEvents';

export interface AuthActionError extends Error {
  code?: string;
  pendingEmail?: string;
  existingMethods?: string[];
  pendingCredential?: AuthCredential;
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function mapAuthErrorMessage(err: unknown): {
  message: string;
  code?: string;
  isConflict?: boolean;
} {
  const anyErr = err as { code?: string; message?: string };
  const code = anyErr?.code || '';
  const raw = anyErr?.message || '';

  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return { code, message: 'E-mail ou senha incorretos.' };
  }
  if (code === 'auth/email-already-in-use') {
    return {
      code,
      isConflict: true,
      message: 'Este e-mail já possui cadastro. Entre com sua senha ou faça login com Google para vincular os métodos.',
    };
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return {
      code,
      isConflict: true,
      message: 'Já existe uma conta com este mesmo e-mail usando outro método de login. Entre com o método original para vincular com segurança.',
    };
  }
  if (code === 'auth/credential-already-in-use') {
    return {
      code,
      isConflict: true,
      message: 'Esta credencial já está vinculada a outra conta.',
    };
  }
  if (code === 'auth/provider-already-linked') {
    return { code, message: 'Este método de login já está vinculado à sua conta.' };
  }
  if (code === 'auth/weak-password') {
    return { code, message: 'A senha deve ter pelo menos 6 caracteres.' };
  }
  if (code === 'auth/invalid-email') {
    return { code, message: 'Informe um endereço de e-mail válido.' };
  }
  if (code === 'auth/too-many-requests') {
    return { code, message: 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.' };
  }
  if (code === 'auth/popup-closed-by-user' || raw.includes('canceled') || raw.includes('cancelled')) {
    return { code, message: 'Login cancelado pelo usuário.' };
  }
  if (code === 'auth/network-request-failed') {
    return { code, message: 'Sem conexão com a internet. Você pode continuar jogando offline como convidado.' };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message: 'Este provedor de login ainda precisa ser habilitado no Firebase Console (Authentication → Sign-in method).',
    };
  }
  if (raw.includes('DEVELOPER_ERROR') || raw.includes('10:') || raw.includes('google-services')) {
    return {
      code: 'native-google-config-missing',
      message: 'Login Google nativo no Android requer google-services.json e SHA-1/SHA-256 configurados no Firebase Console.',
    };
  }
  return { code, message: raw || 'Não foi possível concluir a autenticação. Tente novamente.' };
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function getActiveIdToken(forceRefresh = false): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const trimmedName = name.trim() || 'Explorador';
  const trimmedEmail = email.trim();
  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  void trackMetaAppEvent('CompleteRegistration', { method: 'email' });
  await updateProfile(credential.user, { displayName: trimmedName });
  // Trigger verification email best-effort without blocking account usage.
  try {
    await sendEmailVerification(credential.user);
  } catch (verifyErr) {
    console.warn('Aviso ao enviar verificação de e-mail:', verifyErr);
  }
  return credential.user;
}

export async function loginWithEmail(
  email: string,
  password: string,
  pendingCredentialToLink?: AuthCredential | null
): Promise<User> {
  const trimmedEmail = email.trim();
  const result = await signInWithEmailAndPassword(auth, trimmedEmail, password);
  void trackMetaAppEvent('Login', { method: 'email' });
  if (pendingCredentialToLink) {
    try {
      await linkWithCredential(result.user, pendingCredentialToLink);
    } catch (linkErr: any) {
      if (linkErr?.code !== 'auth/provider-already-linked') {
        throw linkErr;
      }
    }
  }
  return result.user;
}

async function getGoogleCredentialNative(): Promise<{ user: User; credential: AuthCredential | null }> {
  const nativeResult = await FirebaseAuthentication.signInWithGoogle({
    useCredentialManager: true,
    scopes: ['profile', 'email'],
  });

  const idToken = nativeResult.credential?.idToken;
  if (!idToken) {
    throw new Error('O login Google nativo não retornou idToken. Verifique o Web Client ID e google-services.json.');
  }

  const googleCred = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, googleCred);
  return { user: result.user, credential: googleCred };
}

export async function loginWithGoogle(
  pendingCredentialToLink?: AuthCredential | null
): Promise<User> {
  try {
    let signedInUser: User;
    if (isNativeAndroid()) {
      const nativeRes = await getGoogleCredentialNative();
      signedInUser = nativeRes.user;
    } else {
      const result = await signInWithPopup(auth, googleProvider);
      signedInUser = result.user;
    }

    void trackMetaAppEvent('Login', { method: isNativeAndroid() ? 'google' : 'google_web' });

    if (pendingCredentialToLink) {
      try {
        await linkWithCredential(signedInUser, pendingCredentialToLink);
      } catch (linkErr: any) {
        if (linkErr?.code !== 'auth/provider-already-linked') {
          throw linkErr;
        }
      }
    }
    return signedInUser;
  } catch (err: any) {
    if (err?.code === 'auth/account-exists-with-different-credential') {
      const pendingCred = GoogleAuthProvider.credentialFromError(err) || undefined;
      const pendingEmail = (err?.customData?.email as string) || '';
      let existingMethods: string[] = [];
      if (pendingEmail) {
        try {
          existingMethods = await fetchSignInMethodsForEmail(auth, pendingEmail);
        } catch {
          existingMethods = [];
        }
      }
      const enriched: AuthActionError = new Error(mapAuthErrorMessage(err).message);
      enriched.code = err.code;
      enriched.pendingEmail = pendingEmail;
      enriched.existingMethods = existingMethods;
      enriched.pendingCredential = pendingCred;
      throw enriched;
    }
    throw err;
  }
}

export async function linkCurrentUserWithEmail(email: string, password: string): Promise<User> {
  const current = auth.currentUser;
  if (!current) throw new Error('Faça login primeiro para vincular um e-mail e senha.');
  const cred = EmailAuthProvider.credential(email.trim(), password);
  const result = await linkWithCredential(current, cred);
  return result.user;
}

export async function linkCurrentUserWithGoogle(): Promise<User> {
  const current = auth.currentUser;
  if (!current) throw new Error('Faça login primeiro para vincular sua conta Google.');

  if (isNativeAndroid()) {
    const nativeResult = await FirebaseAuthentication.signInWithGoogle({
      useCredentialManager: true,
      scopes: ['profile', 'email'],
    });
    const idToken = nativeResult.credential?.idToken;
    if (!idToken) {
      throw new Error('Não foi possível obter a credencial Google nativa.');
    }
    const cred = GoogleAuthProvider.credential(idToken);
    const linked = await linkWithCredential(current, cred);
    return linked.user;
  }

  const linked = await linkWithPopup(current, googleProvider);
  return linked.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('Usuário não autenticado.');
  await sendEmailVerification(auth.currentUser);
}

export async function logoutAccount(): Promise<void> {
  if (isNativeAndroid()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch {
      // Continue signing out JS SDK even if native signOut has no session.
    }
  }
  await signOut(auth);
}

export async function checkEmailSignInMethods(email: string): Promise<string[]> {
  try {
    return await fetchSignInMethodsForEmail(auth, email.trim());
  } catch {
    return [];
  }
}
