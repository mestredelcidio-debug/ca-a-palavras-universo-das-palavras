import React, { useEffect, useRef, useState } from 'react';
import type { AppAuthUser } from '../services/authService';
import {
  X,
  Settings,
  Camera,
  Check,
  Sparkles,
  UserRound,
  Trash2,
  Star,
  BookOpen,
  Coins,
  ShoppingBag,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  RefreshCw,
  Link2,
  ShieldCheck,
  MailCheck,
  AlertCircle,
} from 'lucide-react';
import { AVATARS } from '../data/themes';
import {
  linkCurrentUserWithEmail,
  linkCurrentUserWithGoogle,
  mapAuthErrorMessage,
  resendVerificationEmail,
} from '../services/authService';

interface ProfileModalProps {
  isOpen: boolean;
  hideAccountCard?: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  authUser: AppAuthUser | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  lastSyncedAt?: string;
  onSyncNow: () => Promise<void> | void;
  onLogout: () => Promise<void> | void;
  onAccountUpdated: (user: AppAuthUser) => Promise<void> | void;
  playerName: string;
  currentAvatar: string;
  unlockedAvatars: string[];
  customProfilePhoto?: string;
  profilePhotoMode?: 'avatar' | 'custom';
  currentLevel: number;
  totalStars: number;
  wordsFound: number;
  coins: number;
  onUpdateName: (name: string) => void;
  onSelectAvatarPhoto: (avatarId: string) => void;
  onUploadCustomPhoto: (photoDataUrl: string) => void;
  onRemoveCustomPhoto: () => void;
}

const MAX_PHOTO_SIZE = 256;

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = MAX_PHOTO_SIZE;
        canvas.height = MAX_PHOTO_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar imagem.'));
          return;
        }
        ctx.drawImage(img, sx, sy, size, size, 0, 0, MAX_PHOTO_SIZE, MAX_PHOTO_SIZE);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  hideAccountCard = false,
  onClose,
  onOpenSettings,
  onOpenShop,
  onOpenAuth,
  authUser,
  syncStatus,
  lastSyncedAt,
  onSyncNow,
  onLogout,
  onAccountUpdated,
  playerName,
  currentAvatar,
  unlockedAvatars,
  customProfilePhoto,
  profilePhotoMode = 'avatar',
  currentLevel,
  totalStars,
  wordsFound,
  coins,
  onUpdateName,
  onSelectAvatarPhoto,
  onUploadCustomPhoto,
  onRemoveCustomPhoto,
}) => {
  const [nameInput, setNameInput] = useState(playerName);
  const [nameSaved, setNameSaved] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [accountFeedback, setAccountFeedback] = useState('');
  const [accountError, setAccountError] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  const [showLinkEmailForm, setShowLinkEmailForm] = useState(false);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(playerName || 'Explorador');
      setNameSaved(false);
      setPhotoError('');
      setAccountError('');
      setAccountFeedback('');
      setShowLinkEmailForm(false);
      setLinkEmail(authUser?.email || '');
      setLinkPassword('');
    }
  }, [isOpen, playerName, authUser?.email]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ownedAvatars = AVATARS.filter((avatar) => unlockedAvatars.includes(avatar.id));
  const activeAvatar = AVATARS.find((avatar) => avatar.id === currentAvatar) || AVATARS[0];
  const usingCustomPhoto = profilePhotoMode === 'custom' && Boolean(customProfilePhoto);

  const providerIds = authUser?.providerData.map((p) => p.providerId) || [];
  const hasGoogleLinked = providerIds.includes('google.com');
  const hasPasswordLinked = providerIds.includes('password');

  const handleSaveName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = nameInput.trim() || 'Explorador';
    setNameInput(cleaned);
    onUpdateName(cleaned);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Escolha um arquivo de imagem da sua galeria.');
      return;
    }
    try {
      setPhotoError('');
      const compressedDataUrl = await compressImageFileToDataUrl(file);
      onUploadCustomPhoto(compressedDataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Não foi possível carregar essa foto.');
    }
  };

  const handleLinkGoogle = async () => {
    setAccountError('');
    setAccountFeedback('');
    setAccountBusy(true);
    try {
      const updated = await linkCurrentUserWithGoogle();
      await onAccountUpdated(updated);
      setAccountFeedback('Conta Google vinculada com sucesso ao seu perfil.');
    } catch (err) {
      setAccountError(mapAuthErrorMessage(err).message);
    } finally {
      setAccountBusy(false);
    }
  };

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    setAccountFeedback('');
    if (linkPassword.length < 6) {
      setAccountError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setAccountBusy(true);
    try {
      const updated = await linkCurrentUserWithEmail(linkEmail, linkPassword);
      await onAccountUpdated(updated);
      setShowLinkEmailForm(false);
      setLinkPassword('');
      setAccountFeedback('Acesso com e-mail e senha vinculado à sua conta.');
    } catch (err) {
      setAccountError(mapAuthErrorMessage(err).message);
    } finally {
      setAccountBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setAccountError('');
    setAccountFeedback('');
    setAccountBusy(true);
    try {
      await resendVerificationEmail();
      setAccountFeedback('E-mail de verificação enviado! Verifique sua caixa de entrada.');
    } catch (err) {
      setAccountError(mapAuthErrorMessage(err).message);
    } finally {
      setAccountBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md animate-fadeIn sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border-2 border-cyan-300/45 bg-[#090e24] text-white shadow-[0_0_50px_rgba(34,211,238,.2)] animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(56,189,248,.18),transparent_45%),radial-gradient(circle_at_90%_95%,rgba(168,85,247,.16),transparent_45%)]" />

        <header className="relative flex items-center justify-between border-b border-cyan-300/20 bg-gradient-to-r from-[#111942] via-[#1a1349] to-[#0b2342] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/35 bg-cyan-400/15 text-cyan-200">
              <UserRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-black uppercase tracking-wider text-white">
                Meu Perfil
              </h2>
              <p className="text-[10px] font-semibold text-cyan-200/75">
                {authUser ? 'Conta conectada à nuvem' : 'Modo Convidado (Local)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 text-[11px] font-black text-amber-200 transition hover:bg-amber-400/25 active:scale-95 cursor-pointer"
              title="Abrir Configurações (Efeitos, Idioma, Suporte)"
              aria-label="Abrir Configurações"
            >
              <Settings className="h-4 w-4" />
              <span>Config.</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar perfil"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-rose-500/30 active:scale-95 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="relative flex-1 space-y-4 overflow-y-auto p-4 scrollbar-none">
          {!hideAccountCard && (
          <>
          {/* Cloud Account & Sync Card */}
          <section className="rounded-2xl border border-indigo-300/30 bg-slate-900/85 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {authUser ? (
                  syncStatus === 'offline' ? (
                    <CloudOff className="h-4 w-4 shrink-0 text-amber-300" />
                  ) : (
                    <Cloud className="h-4 w-4 shrink-0 text-emerald-300" />
                  )
                ) : (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
                )}
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    {authUser ? 'Conta na Nuvem' : 'Salvar Progresso na Nuvem'}
                  </h3>
                  <p className="text-[10px] text-indigo-100/75">
                    {authUser
                      ? authUser.email || `UID: ${authUser.uid.slice(0, 12)}...`
                      : 'Entre com Google ou E-mail para sincronizar entre celulares.'}
                  </p>
                </div>
              </div>

              {authUser && (
                <button
                  type="button"
                  onClick={() => onSyncNow()}
                  disabled={syncStatus === 'syncing'}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-cyan-300/35 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-black text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                  title="Sincronizar agora"
                >
                  <RefreshCw className={`h-3 w-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>{syncStatus === 'syncing' ? 'Salvando' : 'Sincronizar'}</span>
                </button>
              )}
            </div>

            {authUser ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/35 px-3 py-2 text-[10px]">
                  <span className="text-slate-300">
                    UID:{' '}
                    <code className="font-mono text-cyan-200">
                      {authUser.uid.slice(0, 10)}…{authUser.uid.slice(-4)}
                    </code>
                  </span>
                  <span
                    className={`font-bold ${
                      syncStatus === 'error'
                        ? 'text-rose-300'
                        : syncStatus === 'offline'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {syncStatus === 'syncing'
                      ? 'Sincronizando...'
                      : syncStatus === 'offline'
                      ? 'Modo offline (fila local ativa)'
                      : syncStatus === 'error'
                      ? 'Atenção na sincronização'
                      : lastSyncedAt
                      ? `Salvo ${new Date(lastSyncedAt).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Sincronizado'}
                  </span>
                </div>

                {authUser.email && !authUser.emailVerified && hasPasswordLinked && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[10px] text-amber-100">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      E-mail ainda não verificado
                    </span>
                    <button
                      type="button"
                      disabled={accountBusy}
                      onClick={handleResendVerification}
                      className="shrink-0 font-black text-amber-300 hover:underline cursor-pointer"
                    >
                      Reenviar link
                    </button>
                  </div>
                )}

                {authUser.emailVerified && (
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                    <MailCheck className="h-3.5 w-3.5" />
                    <span>E-mail verificado</span>
                  </div>
                )}

                {accountError && (
                  <p className="rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-medium text-rose-200">
                    {accountError}
                  </p>
                )}
                {accountFeedback && (
                  <p className="rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200">
                    {accountFeedback}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {!hasGoogleLinked && (
                    <button
                      type="button"
                      disabled={accountBusy}
                      onClick={handleLinkGoogle}
                      className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black text-white hover:bg-white/20 disabled:opacity-50 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5 text-cyan-300" />
                      <span>Vincular Google</span>
                    </button>
                  )}
                  {!hasPasswordLinked && (
                    <button
                      type="button"
                      disabled={accountBusy}
                      onClick={() => setShowLinkEmailForm((v) => !v)}
                      className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black text-white hover:bg-white/20 disabled:opacity-50 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5 text-amber-300" />
                      <span>Vincular E-mail/Senha</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={accountBusy}
                    onClick={onLogout}
                    className="ml-auto flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-[10px] font-black text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sair da conta</span>
                  </button>
                </div>

                {showLinkEmailForm && !hasPasswordLinked && (
                  <form
                    onSubmit={handleLinkEmail}
                    className="space-y-2 rounded-xl border border-amber-300/30 bg-black/35 p-3"
                  >
                    <p className="text-[10px] font-bold text-amber-200">
                      Adicione login com senha à mesma conta:
                    </p>
                    <input
                      type="email"
                      required
                      value={linkEmail}
                      onChange={(e) => setLinkEmail(e.target.value)}
                      placeholder="E-mail"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-amber-300 focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={linkPassword}
                      onChange={(e) => setLinkPassword(e.target.value)}
                      placeholder="Nova senha (mín. 6 caracteres)"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-amber-300 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={accountBusy}
                      className="w-full rounded-lg bg-amber-400 py-1.5 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      Confirmar Vinculação
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-2 text-xs font-black text-slate-950 shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Entrar / Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-500/20 px-3 py-2 text-xs font-black text-cyan-100 transition hover:bg-cyan-500/30 active:scale-95 cursor-pointer"
                >
                  <span>Criar Conta</span>
                </button>
              </div>
            )}
          </section>
          </>
          )}

          {/* Active Profile Card */}
          <section className="rounded-2xl border border-cyan-300/25 bg-slate-900/75 p-4">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="h-24 w-24 overflow-hidden rounded-full border-[3px] border-cyan-300/80 bg-slate-950 shadow-[0_0_25px_rgba(34,211,238,.3)]">
                  {usingCustomPhoto && customProfilePhoto ? (
                    <img
                      src={customProfilePhoto}
                      alt={playerName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={activeAvatar.name}
                      className="h-full w-full bg-no-repeat"
                      style={{
                        backgroundImage: `url(${activeAvatar.imagePath})`,
                        backgroundSize: '500% 400%',
                        backgroundPosition: `${(activeAvatar.imageIndex % 5) * 25}% ${
                          Math.floor(activeAvatar.imageIndex / 5) * (100 / 3)
                        }%`,
                      }}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-950 bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-lg transition hover:brightness-110 active:scale-90 cursor-pointer"
                  title="Escolher foto da galeria"
                  aria-label="Escolher foto da galeria"
                >
                  <Camera className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <p className="mt-2 text-xs font-bold text-cyan-200">
                {usingCustomPhoto ? 'Foto personalizada da galeria' : `Avatar: ${activeAvatar.name}`}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-black text-cyan-100 transition hover:bg-cyan-500/30 active:scale-95 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Foto da Galeria</span>
                </button>
                {customProfilePhoto && (
                  <button
                    type="button"
                    onClick={onRemoveCustomPhoto}
                    className="flex items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/25 active:scale-95 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remover Foto</span>
                  </button>
                )}
              </div>

              {photoError && (
                <p className="mt-2 text-[11px] font-semibold text-rose-300">{photoError}</p>
              )}
            </div>

            <form onSubmit={handleSaveName} className="mt-4">
              <label
                htmlFor="player-profile-name"
                className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-indigo-200/75"
              >
                Seu Nome no Jogo
              </label>
              <div className="flex gap-2">
                <input
                  id="player-profile-name"
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (nameSaved) setNameSaved(false);
                  }}
                  placeholder="Digite seu nome..."
                  className="min-w-0 flex-1 rounded-xl border border-cyan-300/30 bg-slate-950/90 px-3 py-2 text-sm font-bold text-white outline-none transition focus:border-amber-300"
                />
                <button
                  type="submit"
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer"
                >
                  {nameSaved ? (
                    <>
                      <Check className="h-4 w-4 stroke-[3]" />
                      <span>Salvo</span>
                    </>
                  ) : (
                    <span>Salvar</span>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
              <div className="rounded-xl bg-white/5 px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-sky-300">
                  <Sparkles className="h-3 w-3" />
                  <span>Nível</span>
                </div>
                <p className="mt-0.5 text-sm font-black text-white">{currentLevel}</p>
              </div>
              <div className="rounded-xl bg-white/5 px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-300">
                  <Star className="h-3 w-3 fill-amber-300" />
                  <span>Estrelas</span>
                </div>
                <p className="mt-0.5 text-sm font-black text-white">{totalStars}</p>
              </div>
              <div className="rounded-xl bg-white/5 px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-300">
                  <BookOpen className="h-3 w-3" />
                  <span>Palavras</span>
                </div>
                <p className="mt-0.5 text-sm font-black text-white">{wordsFound}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-fuchsia-300/25 bg-slate-900/75 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  Avatares Desbloqueados ({ownedAvatars.length}/{AVATARS.length})
                </h3>
                <p className="text-[10px] text-indigo-100/65">
                  Toque em qualquer avatar seu para usar como foto de perfil
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="flex shrink-0 items-center gap-1 rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1.5 text-[10px] font-black text-amber-200 transition hover:bg-amber-400/25 cursor-pointer"
              >
                <ShoppingBag className="h-3 w-3" />
                <span>Loja</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ownedAvatars.map((avatar) => {
                const isSelected = !usingCustomPhoto && currentAvatar === avatar.id;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => onSelectAvatarPhoto(avatar.id)}
                    className={`group flex flex-col items-center rounded-xl border p-2 text-center transition active:scale-95 cursor-pointer ${
                      isSelected
                        ? 'border-cyan-300 bg-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,.25)]'
                        : 'border-white/10 bg-white/5 hover:border-cyan-300/45 hover:bg-white/10'
                    }`}
                  >
                    <div className="relative h-14 w-14 overflow-hidden rounded-full border border-white/25 bg-slate-950">
                      <div
                        role="img"
                        aria-label={avatar.name}
                        className="h-full w-full bg-no-repeat"
                        style={{
                          backgroundImage: `url(${avatar.imagePath})`,
                          backgroundSize: '500% 400%',
                          backgroundPosition: `${(avatar.imageIndex % 5) * 25}% ${
                            Math.floor(avatar.imageIndex / 5) * (100 / 3)
                          }%`,
                        }}
                      />
                      {isSelected && (
                        <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border border-slate-950 bg-emerald-400 text-slate-950">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="mt-1.5 line-clamp-1 text-[10px] font-bold text-white">
                      {avatar.name}
                    </span>
                    <span className="text-[9px] font-semibold text-cyan-200/75">
                      {isSelected ? 'Em uso' : avatar.rarity}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="relative flex items-center justify-between border-t border-white/10 bg-black/30 px-4 py-2.5 text-[11px] text-indigo-100/70">
          <span className="flex items-center gap-1.5 font-bold text-amber-300">
            <Coins className="h-3.5 w-3.5" />
            {coins.toLocaleString('pt-BR')} moedas
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            Voltar ao jogo
          </button>
        </footer>
      </div>
    </div>
  );
};
