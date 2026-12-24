import React, { useState } from 'react';
import {
  X,
  Coins,
  Star,
  Zap,
  UserRound,
  Palette,
  Sparkles,
  Shield,
  Search,
  Compass,
  Check,
  Rocket,
  Gift,
  ShoppingBag,
  Play,
} from 'lucide-react';
import { IN_GAME_POWERUPS } from '../data/inGamePowerups';
import { GAME_MODES } from '../data/gameModes';
import { THEMES, AVATARS } from '../data/themes';
import { SHOP_BUNDLES, VIDEO_REWARD_BUNDLES } from '../data/shopBundles';
import { isPokiWeb } from '../utils/platform';
import { ShopItemArtwork, SHOP_COSMIC_HERO_IMAGE } from './ShopItemArtwork';

type ShopCategory = 'destaques' | 'itens' | 'avatares' | 'temas' | 'combos';
type PurchaseCategory = 'powerup' | 'mode' | 'theme' | 'avatar' | 'bundle';

interface ShopPurchase {
  id: string;
  name: string;
  cost: number;
  category: PurchaseCategory;
}

interface FullShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  ownedItems: Record<string, number>;
  unlockedThemes: string[];
  unlockedAvatars: string[];
  currentTheme: string;
  currentAvatar: string;
  onPurchase: (item: ShopPurchase) => void;
  onEquip: (category: 'theme' | 'avatar', id: string) => void;
  onWatchVideoBundle: (bundleId: string, completesBundle: boolean, isInitialReward: boolean) => Promise<boolean>;
}

const tabs: { id: ShopCategory; label: string; icon: React.ElementType }[] = [
  { id: 'destaques', label: 'Destaques', icon: Star },
  { id: 'itens', label: 'Itens', icon: Zap },
  { id: 'avatares', label: 'Avatares', icon: UserRound },
  { id: 'temas', label: 'Temas', icon: Palette },
  { id: 'combos', label: 'Combos', icon: Gift },
];

const money = (value: number) => value.toLocaleString('pt-BR');
const VIDEO_BUNDLE_PROGRESS_KEY = 'universo_palavras_video_bundle_progress_v1';
type VideoBundleProgress = Record<string, { videos: number; initialClaimed: boolean }>;
function loadVideoBundleProgress(): VideoBundleProgress {
  try {
    if (typeof window === 'undefined') return {};
    const parsed = JSON.parse(window.localStorage.getItem(VIDEO_BUNDLE_PROGRESS_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => value && typeof value === 'object' && Number.isFinite((value as any).videos) && (value as any).videos >= 0).map(([key, value]) => [key, { videos: Math.max(0, (value as any).videos), initialClaimed: Boolean((value as any).initialClaimed) }])) as VideoBundleProgress;
  } catch { return {}; }
}
function saveVideoBundleProgress(progress: VideoBundleProgress): void {
  try { if (typeof window !== 'undefined') window.localStorage.setItem(VIDEO_BUNDLE_PROGRESS_KEY, JSON.stringify(progress)); }
  catch { /* Progress remains available for the current session if storage is blocked. */ }
}

export const FullShopModal: React.FC<FullShopModalProps> = ({
  isOpen,
  onClose,
  coins,
  ownedItems,
  unlockedThemes,
  unlockedAvatars,
  currentTheme,
  currentAvatar,
  onPurchase,
  onEquip,
  onWatchVideoBundle,
}) => {
  const [category, setCategory] = useState<ShopCategory>('destaques');
  const [claimingVideoBundle, setClaimingVideoBundle] = useState<string | null>(null);
  const [bundleFeedback, setBundleFeedback] = useState('');
  const [videoBundleProgress, setVideoBundleProgress] = useState<VideoBundleProgress>(loadVideoBundleProgress);

  if (!isOpen) return null;

  const powerups = IN_GAME_POWERUPS.map((item) => ({
    id: item.id,
    name: item.shortName,
    description: item.description,
    cost: item.coinsCost,
    icon: item.iconName === 'Search' ? Search : item.iconName === 'Compass' ? Compass : Zap,
    category: 'powerup' as const,
    detail: item.benefit,
    tag: 'EQUIPAMENTO',
  }));

  const modeItems = GAME_MODES.flatMap((mode) =>
    mode.consumableItem
      ? [
          {
            id: mode.consumableItem.id,
            name: mode.consumableItem.name,
            description: mode.consumableItem.description,
            cost: mode.consumableItem.coinsCost,
            icon: Gift,
            category: 'mode' as const,
            detail: mode.shortName,
            tag: 'ITEM EXCLUSIVO',
          },
        ]
      : []
  );

  const themes = THEMES.map((item, index) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    cost: item.price,
    icon: Sparkles,
    category: 'theme' as const,
    detail: 'Visual desbloqueável com moedas do jogo',
    tag: 'TEMA',
    imageIndex: index + 15,
  }));

  const avatars = AVATARS.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    cost: item.price,
    icon: UserRound,
    category: 'avatar' as const,
    detail: `${item.powerName}: ${item.powerDescription}`,
    tag: `${item.rarity} · AVATAR`,
    imagePath: item.imagePath,
    imageIndex: item.imageIndex,
  }));

  const allItems = [...powerups, ...modeItems].map((item, imageIndex) => ({
    ...item,
    imageIndex,
  }));

  const featured = [
    {
      id: 'featured-telescope',
      name: 'Telescópio Orbital',
      description: 'Ajuda a localizar letras escondidas.',
      cost: IN_GAME_POWERUPS.find((item) => item.id === 'radar_letras')!.coinsCost,
      icon: Search,
      category: 'powerup' as const,
      detail: 'BÔNUS DE EXPLORAÇÃO',
      tag: 'DESTAQUE',
      linkedId: 'radar_letras',
    },
    {
      id: 'featured-supernova',
      name: 'Clarão de Supernova',
      description: 'Revela as iniciais das palavras.',
      cost: IN_GAME_POWERUPS.find((item) => item.id === 'visao_raiox')!.coinsCost,
      icon: Star,
      category: 'powerup' as const,
      detail: 'PODER ESPECIAL',
      tag: 'POPULAR',
      linkedId: 'visao_raiox',
    },
    {
      id: 'featured-shield',
      name: 'Escudo Estelar',
      description: 'Uma proteção extra para sua jornada.',
      cost: IN_GAME_POWERUPS.find((item) => item.id === 'escudo_protecao')!.coinsCost,
      icon: Shield,
      category: 'powerup' as const,
      detail: 'DEFESA CÓSMICA',
      tag: 'PROTEÇÃO',
      linkedId: 'escudo_protecao',
    },
    {
      id: 'featured-magnet',
      name: 'Navegador Astral',
      description: 'Indica a direção da próxima palavra.',
      cost: IN_GAME_POWERUPS.find((item) => item.id === 'bussola_direcao')!.coinsCost,
      icon: Compass,
      category: 'powerup' as const,
      detail: 'ITEM ESPECIAL',
      tag: 'RARO',
      linkedId: 'bussola_direcao',
    },
  ];

  const visibleItems =
    category === 'itens'
      ? allItems
      : category === 'temas'
      ? themes
      : category === 'avatares'
      ? avatars
      : category === 'combos'
      ? []
      : featured;

  const handleWatchVideoBundle = async (bundleId: string) => {
    if (claimingVideoBundle) return;
    const bundle = VIDEO_REWARD_BUNDLES.find((entry) => entry.id === bundleId);
    if (!bundle) return;
    const current = videoBundleProgress[bundleId] || { videos: 0, initialClaimed: false };
    const required = current.initialClaimed ? bundle.repeatVideosRequired : bundle.firstVideosRequired;
    const nextProgress = current.videos + 1;
    const completesBundle = nextProgress >= required;
    const isInitialReward = !current.initialClaimed;
    setClaimingVideoBundle(bundleId); setBundleFeedback('');
    try {
      const rewarded = await onWatchVideoBundle(bundleId, completesBundle, isInitialReward);
      if (!rewarded) { setBundleFeedback('O vídeo não foi concluído ou não está disponível. Seu progresso foi mantido e nenhuma recompensa foi entregue.'); return; }
      const nextState = { ...videoBundleProgress };
      if (completesBundle) {
        nextState[bundleId] = { videos: 0, initialClaimed: true };
        setBundleFeedback(isInitialReward ? `Prêmio inicial desbloqueado! ${bundle.avatarName}, tema ${bundle.themeName}, moedas e equipamentos foram adicionados. A próxima recompensa exige ${bundle.repeatVideosRequired} vídeos.` : `Recompensa recorrente recebida! +${bundle.repeatCoinsReward} moedas e equipamentos adicionados. Repita após ${bundle.repeatVideosRequired} vídeos.`);
      } else {
        nextState[bundleId] = { videos: nextProgress, initialClaimed: current.initialClaimed };
        setBundleFeedback(`Vídeo confirmado! Progresso: ${nextProgress}/${required}. Seu avanço foi salvo.`);
      }
      setVideoBundleProgress(nextState); saveVideoBundleProgress(nextState);
    } catch { setBundleFeedback('Não foi possível confirmar o vídeo. Seu progresso foi mantido e nenhuma recompensa foi entregue.'); }
    finally { setClaimingVideoBundle(null); }
  };

  const renderItem = (item: any) => {
    const purchaseId = item.linkedId || item.id;
    const alreadyOwned =
      item.category === 'theme'
        ? unlockedThemes.includes(item.id)
        : item.category === 'avatar'
        ? unlockedAvatars.includes(item.id)
        : (ownedItems[purchaseId] || 0) > 0;

    const active =
      (item.category === 'theme' && currentTheme === item.id) ||
      (item.category === 'avatar' && currentAvatar === item.id);

    return (
      <article
        key={item.id}
        className="group relative overflow-hidden rounded-2xl border border-cyan-300/20 bg-gradient-to-b from-indigo-950/95 via-slate-950 to-[#080b20] p-3 shadow-[0_8px_25px_rgba(0,0,0,.35)] transition hover:border-cyan-300/60 hover:shadow-[0_0_22px_rgba(34,211,238,.18)]"
      >
        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-fuchsia-500/10 blur-2xl transition group-hover:bg-cyan-400/20" />
        <div className="relative flex items-start gap-3">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-fuchsia-300/35 bg-slate-950 text-cyan-200 shadow-inner">
            <ShopItemArtwork
              id={item.id}
              linkedId={item.linkedId}
              category={item.category}
              name={item.name}
              imagePath={item.imagePath}
              imageIndex={item.imageIndex}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-0.5 text-[9px] font-black tracking-widest text-amber-200">
                {item.tag}
              </span>
              {alreadyOwned && (
                <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-black text-emerald-300">
                  ADQUIRIDO
                </span>
              )}
            </div>
            <h3 className="text-sm font-black leading-tight text-white">{item.name}</h3>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-indigo-100/70">
              {item.description}
            </p>
            <p className="mt-1 text-[10px] font-bold text-cyan-200/80">{item.detail}</p>
          </div>
        </div>

        <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          <span className="flex items-center gap-1.5 text-sm font-black text-amber-300">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] text-amber-950">
              ¢
            </span>
            {item.cost === 0 ? 'Grátis' : money(item.cost)}
          </span>

          {active ? (
            <span className="flex items-center gap-1 rounded-lg bg-emerald-400/15 px-3 py-2 text-[10px] font-black text-emerald-300">
              <Check size={13} /> EQUIPADO
            </span>
          ) : (item.category === 'theme' || item.category === 'avatar') && alreadyOwned ? (
            <button
              type="button"
              onClick={() => onEquip(item.category, item.id)}
              className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-2 text-[10px] font-black text-white shadow-lg transition hover:brightness-110 active:scale-95 cursor-pointer"
            >
              EQUIPAR
            </button>
          ) : alreadyOwned ? (
            <button
              type="button"
              onClick={() =>
                onPurchase({ id: purchaseId, name: item.name, cost: item.cost, category: item.category })
              }
              disabled={coins < item.cost}
              className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-2 text-[10px] font-black text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-40 cursor-pointer"
            >
              +1 ({ownedItems[purchaseId] || 1} no inv.)
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onPurchase({ id: purchaseId, name: item.name, cost: item.cost, category: item.category })
              }
              disabled={coins < item.cost}
              className="rounded-lg bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 px-4 py-2 text-[10px] font-black text-slate-950 shadow-[0_3px_0_#a34b08] transition hover:brightness-110 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ShoppingBag size={12} className="mr-1 inline" />
              COMPRAR
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#02030b]/90 p-2 backdrop-blur-md sm:p-5">
      <div className="relative flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-[26px] border border-cyan-300/50 bg-[#070b20] text-white shadow-[0_0_70px_rgba(34,211,238,.18)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(109,40,217,.28),transparent_55%),radial-gradient(ellipse_at_100%_100%,rgba(8,145,178,.13),transparent_45%)]" />

        <header className="relative flex items-center justify-between border-b border-cyan-300/20 bg-gradient-to-r from-[#10163b] via-[#171044] to-[#071c38] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-fuchsia-300/40 bg-gradient-to-br from-fuchsia-500 to-violet-700 shadow-lg shadow-fuchsia-950/50">
              <ShoppingBag size={23} />
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-[.12em] text-white sm:text-2xl">
                Loja Cósmica <span className="text-amber-300">do Jogo</span>
              </h2>
              <p className="text-[10px] font-semibold tracking-wide text-cyan-100/70 sm:text-xs">
                Desbloqueie equipamentos, avatares e temas com moedas ou recompensas opcionais
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-black/30 px-2.5 py-1.5 text-xs font-black text-amber-200 sm:px-3 sm:text-sm">
              <Coins size={16} />
              {money(coins)}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar loja"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-rose-500/30 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="relative grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[170px_minmax(0,1fr)]">
          <nav className="flex gap-1 overflow-x-auto border-b border-white/10 bg-black/20 p-2 md:flex-col md:gap-2 md:border-b-0 md:border-r md:p-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-black transition md:w-full cursor-pointer ${
                    category === tab.id
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-950/40'
                      : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={17} />
                  {tab.label}
                  {category === tab.id && <span className="ml-auto hidden md:block">›</span>}
                </button>
              );
            })}
            <div className="mt-auto hidden rounded-xl border border-cyan-300/15 bg-cyan-950/30 p-3 md:block">
              <Rocket className="mb-2 text-cyan-300" size={23} />
              <p className="text-[11px] font-black text-cyan-100">MOEDAS E VÍDEOS</p>
              <p className="mt-1 text-[10px] leading-relaxed text-indigo-100/60">
                Ganhe moedas jogando ou escolha recompensas opcionais assistindo a vídeos.
              </p>
            </div>
          </nav>

          <main className="min-h-0 overflow-y-auto p-3 sm:p-5">
            {category === 'destaques' && (
              <section className="relative mb-4 overflow-hidden rounded-2xl border border-fuchsia-300/35 bg-[#120b2e] p-4 sm:p-5">
                <img
                  src={SHOP_COSMIC_HERO_IMAGE}
                  alt="Arsenal Cósmico"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0720]/95 via-[#140d36]/80 to-transparent" />
                <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="max-w-xl">
                    <span className="rounded-full border border-amber-300/40 bg-amber-300/15 px-2.5 py-1 text-[9px] font-black tracking-[.2em] text-amber-200">
                      100% MOEDAS DO JOGO
                    </span>
                    <h3 className="mt-2 text-xl font-black text-white sm:text-3xl">
                      Arsenal Cósmico
                    </h3>
                    <p className="mt-1 text-xs text-indigo-100/85 sm:text-sm">
                      Todos os equipamentos, avatares e cenários são desbloqueados com as moedas ganhas jogando.
                    </p>
                  </div>
                  <div className="h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-cyan-300/40 shadow-[0_0_25px_rgba(34,211,238,.25)] sm:h-28 sm:w-48">
                    <img
                      src={SHOP_COSMIC_HERO_IMAGE}
                      alt="Equipamentos em destaque da Loja Cósmica"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </section>
            )}

            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white sm:text-lg">
                  {tabs.find((t) => t.id === category)?.label} da Loja
                </h3>
                <p className="text-[10px] text-indigo-100/55">
                  {category === 'destaques'
                    ? 'Seleção especial para exploradores'
                    : 'Escolha seu próximo item com moedas do jogo'}
                </p>
              </div>
              <span className="rounded-full border border-cyan-300/20 bg-cyan-950/40 px-3 py-1 text-[10px] font-bold text-cyan-200">
                SALDO: {money(coins)} ¢
              </span>
            </div>

            {category !== 'combos' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {visibleItems.map(renderItem)}
              </div>
            ) : (
              <div className="space-y-6">
                <section>
                  <div className="mb-3">
                    <h4 className="text-sm font-black uppercase tracking-wider text-amber-200">Combos por moedas</h4>
                    <p className="text-[10px] text-indigo-100/60">Use o saldo que você ganhou jogando.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {SHOP_BUNDLES.map((bundle) => (
                      <article key={bundle.id} className="rounded-2xl border border-amber-300/25 bg-gradient-to-b from-amber-950/50 to-slate-950 p-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <Gift className="text-amber-300" size={22} />
                          <span className="rounded-full bg-amber-300/10 px-2 py-1 text-[9px] font-black text-amber-200">{bundle.highlight}</span>
                        </div>
                        <h5 className="text-sm font-black text-white">{bundle.name}</h5>
                        <p className="mt-1 text-[11px] text-indigo-100/70">{bundle.description}</p>
                        <ul className="my-3 space-y-1">
                          {bundle.contents.map((content) => (
                            <li key={content.itemId} className="text-[10px] text-cyan-100/80">• {content.label}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => onPurchase({ id: bundle.id, name: bundle.name, cost: bundle.cost, category: 'bundle' })}
                          disabled={coins < bundle.cost}
                          className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-2.5 text-xs font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          COMPRAR · {money(bundle.cost)} ¢
                        </button>
                      </article>
                    ))}
                  </div>
                </section>

                {isPokiWeb() && (
                  <section className="border-t border-cyan-300/15 pt-5">
                    <div className="mb-3">
                      <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-2.5 py-1 text-[9px] font-black tracking-wider text-cyan-200">RECOMPENSAS OPCIONAIS</span>
                      <h4 className="mt-2 text-sm font-black uppercase tracking-wider text-cyan-100">Super combos por vídeo</h4>
                      <p className="text-[10px] text-indigo-100/60">Na primeira sequência, cada combo libera personagem, tema, moedas e equipamentos. Depois, o mesmo combo pode ser repetido: bastam 2 ou 3 vídeos para receber mais moedas e itens.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {VIDEO_REWARD_BUNDLES.map((bundle) => (
                        <article key={bundle.id} className="rounded-2xl border border-cyan-300/25 bg-gradient-to-b from-indigo-950/90 via-slate-950 to-[#080b20] p-4 shadow-lg">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2 py-1 text-[9px] font-black text-cyan-200">{bundle.highlight}</span>
                            <Sparkles className="text-fuchsia-300" size={20} />
                          </div>
                          <h5 className="text-sm font-black text-white">{bundle.name}</h5>
                          <p className="mt-1 min-h-8 text-[11px] text-indigo-100/70">{bundle.description}</p>
                          <div className="my-2 rounded-xl border border-fuchsia-300/20 bg-fuchsia-300/10 px-3 py-2 text-[10px] text-fuchsia-100"><b>Prêmio inicial:</b> {bundle.avatarName} + {bundle.themeName} + {money(bundle.firstCoinsReward)} moedas + equipamentos.</div><div className="mb-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-[10px] text-cyan-100"><b>Depois:</b> a cada {bundle.repeatVideosRequired} vídeos, mais {money(bundle.repeatCoinsReward)} moedas e equipamentos. Personagem e tema são desbloqueados uma única vez.</div>
                          <ul className="my-3 space-y-1">
                            {(videoBundleProgress[bundle.id]?.initialClaimed ? bundle.repeatContents : bundle.firstContents).map((content) => (
                              <li key={content.itemId} className="text-[10px] text-cyan-100/80">• {content.label}</li>
                            ))}
                          </ul>
                          <div className="mb-3">
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-cyan-100/80">
                              <span>Progresso desta sequência</span>
                              <span>{videoBundleProgress[bundle.id]?.videos || 0}/{videoBundleProgress[bundle.id]?.initialClaimed ? bundle.repeatVideosRequired : bundle.firstVideosRequired} vídeos</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all" style={{ width: `${Math.min(100, ((videoBundleProgress[bundle.id]?.videos || 0) / (videoBundleProgress[bundle.id]?.initialClaimed ? bundle.repeatVideosRequired : bundle.firstVideosRequired)) * 100)}%` }} />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={onClose}
                              disabled={Boolean(claimingVideoBundle)}
                              className="flex-1 rounded-xl border border-white/20 bg-white/10 px-2 py-2.5 text-[10px] font-black text-white disabled:opacity-40"
                            >
                              DEPOIS
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleWatchVideoBundle(bundle.id)}
                              disabled={Boolean(claimingVideoBundle)}
                              className="flex-1 rounded-xl border border-cyan-200/40 bg-gradient-to-r from-cyan-700 to-indigo-700 px-2 py-2.5 text-[10px] font-black text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Play size={12} className="mr-1 inline fill-current" />
                              {claimingVideoBundle === bundle.id ? 'AGUARDE...' : `ASSISTIR VÍDEO ${(videoBundleProgress[bundle.id]?.videos || 0) + 1}/${videoBundleProgress[bundle.id]?.initialClaimed ? bundle.repeatVideosRequired : bundle.firstVideosRequired}`}
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
                {bundleFeedback && <p role="status" className="rounded-xl border border-cyan-300/20 bg-cyan-950/40 p-3 text-xs font-semibold text-cyan-100">{bundleFeedback}</p>}
              </div>
            )}
          </main>
        </div>

        <footer className="relative flex items-center justify-between border-t border-cyan-300/15 bg-black/30 px-4 py-2.5 text-[10px] text-indigo-100/60 sm:px-6">
          <span className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-fuchsia-300" /> Universo das Palavras · Loja Cósmica
          </span>
          <span className="hidden sm:inline">
            Progresso e itens salvos automaticamente neste dispositivo.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            Voltar ao jogo
          </button>
        </footer>
      </div>
    </div>
  );
};
