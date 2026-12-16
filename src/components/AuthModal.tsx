import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  LogIn,
  UserPlus,
  Sparkles,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  Link2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { AppAuthUser } from '../services/authService';
import {
  AuthActionError,
  loginWithEmail,
  loginWithGoogle,
  mapAuthErrorMessage,
  registerWithEmail,
  requestPasswordReset,
} from '../services/authService';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: AuthMode;
  initialPlayerName?: string;
  hasGuestProgress?: boolean;
  onAuthenticated: (user: AppAuthUser) => Promise<void> | void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'login',
  initialPlayerName = '',
  hasGuestProgress = false,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [playerName, setPlayerName] = useState(initialPlayerName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Holds a pending credential when two auth methods collide on the same e-mail.
  const [pendingLinkEmail, setPendingLinkEmail] = useState('');
  const [pendingCredential, setPendingCredential] = useState<unknown>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(defaultMode);
    setPlayerName(initialPlayerName && initialPlayerName !== 'Explorador' ? initialPlayerName : '');
    setError('');
    setInfoMessage('');
    setPassword('');
    setConfirmPassword('');
    setPendingCredential(null);
    setPendingLinkEmail('');
  }, [isOpen, defaultMode, initialPlayerName]);

  if (!isOpen) return null;

  const handleSuccess = async (user: AppAuthUser) => {
    await onAuthenticated(user);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Informe seu endereço de e-mail.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await requestPasswordReset(trimmedEmail);
        setInfoMessage(
          'Enviamos um link de recuperação para o seu e-mail. Verifique também a caixa de spam.'
        );
      } catch (err) {
        setError(mapAuthErrorMessage(err).message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!playerName.trim()) {
        setError('Informe seu nome de explorador.');
        return;
      }
      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas digitadas não coincidem.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const user = await registerWithEmail(playerName, trimmedEmail, password);
        await handleSuccess(user);
      } else {
        const user = await loginWithEmail(trimmedEmail, password, pendingCredential);
        setPendingCredential(null);
        setPendingLinkEmail('');
        await handleSuccess(user);
      }
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      if (mapped.code === 'auth/email-not-confirmed') {
        setInfoMessage(mapped.message);
        setMode('login');
      } else if (mode === 'register' && mapped.code === 'auth/email-already-in-use') {
        setMode('login');
        setInfoMessage(
          'Este e-mail já está cadastrado. Entre com sua senha ou use o Google para acessar sua conta.'
        );
      } else {
        setError(mapped.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const user = await loginWithGoogle(pendingCredential);
      setPendingCredential(null);
      setPendingLinkEmail('');
      if (user) await handleSuccess(user);
      else setInfoMessage('Conclua o acesso à sua conta Google na janela aberta. O jogo será conectado automaticamente ao retornar.');
    } catch (err) {
      const authErr = err as AuthActionError;
      if (authErr?.code === 'auth/account-exists-with-different-credential' && authErr.pendingCredential) {
        setPendingCredential(authErr.pendingCredential);
        setPendingLinkEmail(authErr.pendingEmail || email);
        if (authErr.pendingEmail) setEmail(authErr.pendingEmail);
        setMode('login');
        setInfoMessage(
          'Já existe uma conta com este e-mail usando senha. Digite sua senha abaixo para entrar e vincular sua conta Google automaticamente.'
        );
      } else {
        setError(mapAuthErrorMessage(err).message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md flex flex-col overflow-hidden rounded-3xl border-2 border-cyan-300/45 bg-[#090e24] text-white shadow-[0_0_50px_rgba(34,211,238,.22)] animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-cyan-300/20 bg-gradient-to-r from-[#111942] via-[#1a1349] to-[#0b2342] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-300">
              {mode === 'reset' ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="font-display text-base font-black uppercase tracking-wide text-white">
                {mode === 'register'
                  ? 'Criar Conta na Nuvem'
                  : mode === 'reset'
                  ? 'Recuperar Senha'
                  : 'Entrar na Conta'}
              </h3>
              <p className="text-[11px] font-medium text-cyan-200/80">
                {mode === 'reset'
                  ? 'Receba o link de redefinição no seu e-mail'
                  : 'Salve fases, moedas, avatares e compras em segurança'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de conta"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-rose-500/30 active:scale-90 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-3.5 overflow-y-auto p-5">
          {hasGuestProgress && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-xs text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                Seu progresso atual como convidado será preservado e mesclado automaticamente à sua conta ao entrar.
              </span>
            </div>
          )}

          {pendingCredential && pendingLinkEmail && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3 text-xs text-amber-100">
              <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Vinculação segura pendente para <strong>{pendingLinkEmail}</strong>. Faça login com a senha desta conta para unir os dois acessos sem duplicar perfis.
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/20 p-3 text-xs font-medium text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 p-3 text-xs font-medium text-cyan-100">
              {infoMessage}
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <UserIcon className="h-3.5 w-3.5 text-amber-400" />
                Nome do Jogador
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Ex: ExploradorEstelar"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <Mail className="h-3.5 w-3.5 text-amber-400" />
              E-mail
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  Senha
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfoMessage('');
                      setMode('reset');
                    }}
                    className="text-[11px] font-semibold text-cyan-300 hover:underline cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Confirmar Senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita sua senha"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 py-3 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
            ) : mode === 'register' ? (
              <>
                <UserPlus className="h-4 w-4 stroke-[2.5]" />
                <span>Criar Conta e Salvar Progresso</span>
              </>
            ) : mode === 'reset' ? (
              <>
                <Mail className="h-4 w-4 stroke-[2.5]" />
                <span>Enviar Link de Recuperação</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 stroke-[2.5]" />
                <span>Entrar com E-mail e Senha</span>
              </>
            )}
          </button>

          {mode !== 'reset' ? (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-800" />
                <span className="mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  ou
                </span>
                <div className="flex-grow border-t border-slate-800" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 font-display text-xs font-black text-slate-900 shadow-md transition hover:bg-slate-100 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                  />
                </svg>
                <span>Entrar com Google</span>
              </button>

              <div className="flex flex-col items-center gap-2 pt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMessage('');
                    setMode(mode === 'register' ? 'login' : 'register');
                  }}
                  className="text-xs font-semibold text-amber-300 hover:underline cursor-pointer"
                >
                  {mode === 'register'
                    ? 'Já tem uma conta? Entre aqui'
                    : 'Não tem conta ainda? Cadastre-se grátis'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[11px] font-medium text-slate-400 hover:text-white cursor-pointer"
                >
                  Continuar jogando como Convidado
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfoMessage('');
                setMode('login');
              }}
              className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar para o login</span>
            </button>
          )}
        </form>

        <footer className="flex items-center justify-center gap-1.5 border-t border-white/10 bg-slate-950 px-4 py-2.5 text-[10px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>Autenticação protegida via Firebase Authentication</span>
        </footer>
      </div>
    </div>
  );
};
