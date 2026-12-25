import React, { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { AVATARS } from '../data/themes';
import { resolveAssetUrl } from '../utils/platform';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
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
  onClose,
  onOpenSettings,
  onOpenShop,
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(playerName || 'Explorador');
      setNameSaved(false);
      setPhotoError('');
    }
  }, [isOpen, playerName]);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pr-[max(1rem,env(safe-area-inset-right))] sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-md animate-fadeIn"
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
                Progresso salvo neste dispositivo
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
                        backgroundImage: `url(${resolveAssetUrl(activeAvatar.imagePath)})`,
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
                          backgroundImage: `url(${resolveAssetUrl(avatar.imagePath)})`,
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
