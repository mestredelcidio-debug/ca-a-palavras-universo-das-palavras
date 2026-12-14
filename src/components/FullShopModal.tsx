import React, { useEffect, useState } from 'react';
import {
  X,
  Gem,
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
  RotateCcw,
  LogIn,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { IN_GAME_POWERUPS } from '../data/inGamePowerups';
import { GAME_MODES } from '../data/gameModes';
import { THEMES, AVATARS, PREMIUM_THEME_IDS, PREMIUM_AVATAR_IDS } from '../data/themes';
import { ShopItemArtwork, SHOP_COSMIC_HERO_IMAGE } from './ShopItemArtwork';
import { COIN_PACKS } from '../data/coinPacks';
import {
  getBillingProductForAvatar,
  getBillingProductForTheme,
} from '../data/billingProducts';
import {
  fetchStoreCatalog,
  isNativeAndroidBilling,
  purchasePlayProduct,
  restoreVerifiedPurchases,
  type StoreProductWithCatalog,
  type VerifiedPurchaseGrant,
} from '../services/BillingService';

type ShopCategory = 'destaques' | 'itens' | 'avatares' | 'temas' | 'moedas';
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
  authUid?: string | null;
  onOpenAuth?: () => void;
  onBillingGrant?: (grant: VerifiedPurchaseGrant) => void;
  onPurchase: (item: ShopPurchase) => void;
  onEquip: (category: 'theme' | 'avatar', id: string) => void;
}

const tabs: { id: ShopCategory; label: string; icon: React.ElementType }[] = [
  { id: 'destaques', label: 'Destaques', icon: Star },
  { id: 'itens', label: 'Itens', icon: Zap },
  { id: 'avatares', label: 'Avatares', icon: UserRound },
  { id: 'temas', label: 'Temas', icon: Palette },
  { id: 'moedas', label: 'Moedas', icon: Coins },
];

const money = (value: number) => value.toLocaleString('pt-BR');

export const FullShopModal: React.FC<FullShopModalProps> = ({
  isOpen,
  onClose,
  coins,
  ownedItems,
  unlockedThemes,
  unlockedAvatars,
  currentTheme,
  currentAvatar,
  authUid,
  onOpenAuth,
  onBillingGrant,
  onPurchase,
  onEquip,
}) => {
  const [category, setCategory] = useState<ShopCategory>('destaques');
  const [highlightedPackId, setHighlightedPackId] = useState<string | null>(null);
  const [storeCatalog, setStoreCatalog] = useState<Record<string, StoreProductWithCatalog>>({});
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [billingFeedback, setBillingFeedback] = useState<{
    tone: 'success' | 'pending' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setBillingFeedback(null);
    let mounted = true;
    fetchStoreCatalog().then((products) => {
      if (!mounted) return;
      const map: Record<string, StoreProductWithCatalog> = {};
      for (const p of products) {
        map[p.productId] = p;
      }
      setStoreCatalog(map);
    });
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (category !== 'moedas' || !highlightedPackId) return;
    document
      .getElementById(`coin-pack-${highlightedPackId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [category, highlightedPackId]);

  const openPremiumOffer = (item: { id: string; category: string }) => {
    const matchingPack = COIN_PACKS.find((pack) =>
      item.category === 'avatar'
        ? pack.avatarIds.includes(item.id)
        : (pack.themeIds || []).includes(item.id)
    );
    if (!matchingPack) return;
    setHighlightedPackId(matchingPack.id);
    setCategory('moedas');
  };

  const handleRealPurchase = async (productId: string) => {
    setBillingFeedback(null);
    if (!authUid) {
      setBillingFeedback({
        tone: 'warning',
        message: 'Entre na sua conta antes de comprar para vincular e proteger suas compras.',
      });
      onOpenAuth?.();
      return;
    }

    setBusyProductId(productId);
    try {
      const storeEntry = storeCatalog[productId];
      const result = await purchasePlayProduct(productId, authUid, storeEntry?.offerToken);

      if (result.status === 'success' && result.grant) {
        onBillingGrant?.(result.grant);
        setBillingFeedback({
          tone: 'success',
          message: result.message,
        });
      } else if (result.status === 'pending') {
        setBillingFeedback({
          tone: 'pending',
          message: result.message,
        });
      } else if (result.status === 'canceled') {
        setBillingFeedback({
          tone: 'warning',
          message: result.message,
        });
      } else if (result.status === 'unauthenticated') {
        setBillingFeedback({
          tone: 'warning',
          message: result.message,
        });
        onOpenAuth?.();
      } else {
        setBillingFeedback({
          tone: 'error',
          message: result.message,
        });
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRestorePurchases = async () => {
    setBillingFeedback(null);
    if (!authUid) {
      setBillingFeedback({
        tone: 'warning',
        message: 'Entre na sua conta para restaurar compras permanentes da Google Play.',
      });
      onOpenAuth?.();
      return;
    }

    setRestoring(true);
    try {
      const res = await restoreVerifiedPurchases(authUid);
      if (res.status === 'success') {
        for (const grant of res.grants) {
          onBillingGrant?.(grant);
        }
        setBillingFeedback({ tone: 'success', message: res.message });
      } else if (res.status === 'empty') {
        setBillingFeedback({ tone: 'warning', message: res.message });
      } else {
        setBillingFeedback({ tone: 'error', message: res.message });
      }
    } finally {
      setRestoring(false);
    }
  };

  if (!isOpen) return null;

  const isAndroidNative = isNativeAndroidBilling();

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
    detail: PREMIUM_THEME_IDS.includes(item.id)
      ? 'Permanente via Google Play'
      : 'Visual do universo',
    tag: PREMIUM_THEME_IDS.includes(item.id) ? 'TEMA PREMIUM' : 'TEMA',
    premiumOnly: PREMIUM_THEME_IDS.includes(item.id),
    playProduct: PREMIUM_THEME_IDS.includes(item.id) ? getBillingProductForTheme(item.id) : undefined,
    imageIndex: index + 15,
  }));

  const avatars = AVATARS.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    cost: item.price,
    icon: UserRound,
    category: 'avatar' as const,
    detail: PREMIUM_AVATAR_IDS.includes(item.id)
      ? `Permanente via Google Play · ${item.powerName}`
      : `${item.powerName}: ${item.powerDescription}`,
    tag: PREMIUM_AVATAR_IDS.includes(item.id) ? 'AVATAR PREMIUM' : `${item.rarity} · AVATAR`,
    premiumOnly: PREMIUM_AVATAR_IDS.includes(item.id),
    playProduct: PREMIUM_AVATAR_IDS.includes(item.id)
      ? getBillingProductForAvatar(item.id)
      : undefined,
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
      : category === 'destaques'
      ? featured
      : [];

  const renderItem = (item: any) => {
    const purchaseId = item.linkedId || item.id;
    const alreadyOwned =
      item.category === 'theme'
        ? unlockedThemes.includes(item.id)
        : item.category === 'avatar'
        ? unlockedAvatars.includes(item.id)
        : (ownedItems[purchaseId] || 0) > 0;
    const premiumOnly = item.premiumOnly === true;
    const playProduct = item.playProduct as ReturnType<typeof getBillingProductForTheme>;
    const liveStoreEntry = playProduct ? storeCatalog[playProduct.productId] : undefined;
    const realPriceLabel =
      liveStoreEntry?.storePriceLabel || playProduct?.fallbackPriceLabel || 'Google Play';
    const isBuyingThis = playProduct ? busyProductId === playProduct.productId : false;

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
          {premiumOnly ? (
            <span className="rounded-lg border border-fuchsia-300/30 bg-fuchsia-300/10 px-2.5 py-1.5 text-[10px] font-black text-fuchsia-200">
              {realPriceLabel}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-sm font-black text-amber-300">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] text-amber-950">
                ¢
              </span>
              {money(item.cost)}
            </span>
          )}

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
          ) : premiumOnly && playProduct ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openPremiumOffer(item)}
                className="rounded-lg border border-fuchsia-300/35 bg-fuchsia-500/15 px-2.5 py-2 text-[10px] font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25 cursor-pointer"
              >
                PACOTE
              </button>
              <button
                type="button"
                disabled={isBuyingThis || restoring}
                onClick={() => handleRealPurchase(playProduct.productId)}
                className="rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-600 px-3 py-2 text-[10px] font-black text-white shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {isBuyingThis ? 'VALIDANDO...' : 'COMPRAR'}
              </button>
            </div>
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
                Loja Cósmica <span className="text-amber-300">Premium</span>
              </h2>
              <p className="text-[10px] font-semibold tracking-wide text-cyan-100/70 sm:text-xs">
                Equipamentos com moedas e ofertas reais verificadas na Google Play
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleRestorePurchases}
              disabled={restoring || Boolean(busyProductId)}
              className="hidden items-center gap-1.5 rounded-full border border-cyan-300/40 bg-cyan-500/15 px-3 py-1.5 text-[11px] font-black text-cyan-100 transition hover:bg-cyan-500/25 disabled:opacity-50 sm:flex cursor-pointer"
            >
              <RotateCcw size={14} className={restoring ? 'animate-spin' : ''} />
              <span>{restoring ? 'Restaurando...' : 'Restaurar Compras'}</span>
            </button>
            <div className="flex items-center gap-1.5 rounded-full border border-fuchsia-300/40 bg-black/30 px-2.5 py-1.5 text-xs font-black text-fuchsia-200 sm:px-3 sm:text-sm">
              <Gem size={16} />
              PREMIUM
            </div>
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
            <button
              type="button"
              onClick={handleRestorePurchases}
              disabled={restoring || Boolean(busyProductId)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-cyan-300/30 bg-cyan-500/15 px-3 py-2.5 text-left text-[11px] font-black text-cyan-100 md:hidden cursor-pointer"
            >
              <RotateCcw size={14} className={restoring ? 'animate-spin' : ''} />
              <span>Restaurar</span>
            </button>
            <div className="mt-auto hidden rounded-xl border border-cyan-300/15 bg-cyan-950/30 p-3 md:block">
              <Rocket className="mb-2 text-cyan-300" size={23} />
              <p className="text-[11px] font-black text-cyan-100">EXPLORE MAIS</p>
              <p className="mt-1 text-[10px] leading-relaxed text-indigo-100/60">
                Todas as compras reais passam por validação segura no servidor antes da entrega.
              </p>
            </div>
          </nav>

          <main className="min-h-0 overflow-y-auto p-3 sm:p-5">
            {billingFeedback && (
              <div
                className={`mb-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
                  billingFeedback.tone === 'success'
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                    : billingFeedback.tone === 'pending'
                    ? 'border-amber-400/45 bg-amber-500/15 text-amber-100'
                    : billingFeedback.tone === 'warning'
                    ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-100'
                    : 'border-rose-400/45 bg-rose-500/15 text-rose-100'
                }`}
              >
                {billingFeedback.tone === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                ) : billingFeedback.tone === 'pending' ? (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                )}
                <span>{billingFeedback.message}</span>
              </div>
            )}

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
                      OFERTA EM DESTAQUE
                    </span>
                    <h3 className="mt-2 text-xl font-black text-white sm:text-3xl">
                      Arsenal Cósmico
                    </h3>
                    <p className="mt-1 text-xs text-indigo-100/85 sm:text-sm">
                      Equipamentos com moedas do jogo ou pacotes completos pela Google Play.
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
                    : category === 'moedas'
                    ? 'Pacotes oficiais na Google Play Store'
                    : 'Escolha seu próximo item'}
                </p>
              </div>
              <span className="rounded-full border border-cyan-300/20 bg-cyan-950/40 px-3 py-1 text-[10px] font-bold text-cyan-200">
                SALDO: {money(coins)} ¢
              </span>
            </div>

            {category === 'moedas' ? (
              <section className="space-y-4">
                <div className="rounded-2xl border border-amber-300/25 bg-gradient-to-r from-[#21133e] via-[#111a3d] to-[#102b43] p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="text-[9px] font-black tracking-[.22em] text-amber-200">
                        CENTRAL DE RECARGA GOOGLE PLAY
                      </span>
                      <h3 className="mt-1 text-xl font-black text-white sm:text-2xl">
                        Escolha seu pacote oficial
                      </h3>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-indigo-100/75">
                        Os pacotes incluem moedas, equipamentos consumíveis e personagens/temas exclusivos com validação no servidor.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-300/30 bg-black/25 px-3 py-2 text-amber-200">
                      <Coins size={22} />
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-amber-100/60">
                          Seu saldo
                        </p>
                        <p className="text-lg font-black">{money(coins)} moedas</p>
                      </div>
                    </div>
                  </div>
                </div>

                {!authUid && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-xs text-amber-100">
                    <span>
                      Faça login na sua conta antes de comprar pacotes reais para vincular seus itens permanentes ao seu UID.
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAuth?.()}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:brightness-110 cursor-pointer"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Entrar Agora</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {COIN_PACKS.map((pack) => {
                    const packAvatars = pack.avatarIds
                      .map((id) => AVATARS.find((avatar) => avatar.id === id))
                      .filter(Boolean);
                    const packThemes = (pack.themeIds || [])
                      .map((id) => THEMES.find((theme) => theme.id === id))
                      .filter(Boolean);
                    const featuredPack = pack.featured === true;
                    const storeEntry = storeCatalog[pack.id];
                    const displayPrice = storeEntry?.storePriceLabel || pack.priceLabel;
                    const isBuying = busyProductId === pack.id;

                    return (
                      <article
                        id={`coin-pack-${pack.id}`}
                        key={pack.id}
                        className={`relative flex flex-col overflow-hidden rounded-2xl border p-4 shadow-[0_8px_28px_rgba(0,0,0,.3)] ${
                          highlightedPackId === pack.id
                            ? 'border-fuchsia-300 bg-gradient-to-b from-[#3b1857] via-[#171535] to-[#090d20] ring-2 ring-fuchsia-300/70 shadow-[0_0_30px_rgba(217,70,239,.25)]'
                            : featuredPack
                            ? 'border-amber-300/60 bg-gradient-to-b from-[#38214f] via-[#171535] to-[#090d20] ring-1 ring-amber-300/20'
                            : 'border-cyan-300/20 bg-gradient-to-b from-indigo-950/90 via-slate-950 to-[#080b20]'
                        }`}
                      >
                        {pack.ribbon && (
                          <span className="absolute right-3 top-3 rounded-full border border-amber-200/35 bg-amber-300/15 px-2.5 py-1 text-[9px] font-black tracking-wider text-amber-200">
                            {pack.ribbon}
                          </span>
                        )}
                        <div className="mb-3">
                          <p className="text-[9px] font-black tracking-[.2em] text-cyan-200/75">
                            PACOTE {pack.number} · {pack.id}
                          </p>
                          <h4 className="mt-1 pr-20 text-lg font-black leading-tight text-white">
                            {pack.name}
                          </h4>
                          <p className="mt-1 min-h-8 text-[11px] leading-relaxed text-indigo-100/65">
                            {pack.description}
                          </p>
                        </div>

                        <div className="rounded-xl border border-amber-300/20 bg-amber-300/[.07] px-3 py-3">
                          <div className="flex items-end justify-between gap-2">
                            <div>
                              <p className="text-[9px] font-bold uppercase tracking-wider text-amber-100/65">
                                Você recebe
                              </p>
                              <p className="text-2xl font-black tabular-nums text-amber-300">
                                {money(pack.coins)}
                              </p>
                              <p className="text-[10px] font-bold text-amber-100/70">
                                MOEDAS CÓSMICAS
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[9px] font-bold uppercase tracking-wider text-indigo-100/50">
                                {storeEntry?.availableOnStore ? 'Google Play' : 'Valor'}
                              </p>
                              <p className="text-xl font-black text-white">{displayPrice}</p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex-1 space-y-3">
                          <div>
                            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-100">
                              <Gift size={13} /> Itens de bônus
                            </p>
                            <ul className="space-y-1">
                              {pack.bonusItems.map((item) => (
                                <li
                                  key={item.itemId}
                                  className="flex items-center justify-between gap-2 text-[10px] text-indigo-100/80"
                                >
                                  <span>{item.label}</span>
                                  <span className="shrink-0 rounded-md bg-cyan-300/10 px-1.5 py-0.5 font-black text-cyan-200">
                                    ×{item.quantity}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-fuchsia-100">
                              <UserRound size={13} /> Personagens incluídos ({packAvatars.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {packAvatars.map((avatar) => (
                                <div
                                  key={avatar!.id}
                                  title={avatar!.name}
                                  className="flex items-center gap-1.5 rounded-lg border border-fuchsia-300/20 bg-fuchsia-300/[.07] py-1 pl-1 pr-2"
                                >
                                  <div className="h-8 w-8 overflow-hidden rounded-md border border-fuchsia-200/30 bg-slate-950">
                                    <ShopItemArtwork
                                      id={avatar!.id}
                                      category="avatar"
                                      name={avatar!.name}
                                      imagePath={avatar!.imagePath}
                                      imageIndex={avatar!.imageIndex}
                                    />
                                  </div>
                                  <span className="max-w-[88px] text-[9px] font-bold leading-tight text-fuchsia-100/90">
                                    {avatar!.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {packThemes.length > 0 && (
                            <div className="mt-3">
                              <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-100">
                                <Palette size={13} /> Temas premium incluídos ({packThemes.length})
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {packThemes.map((theme) => (
                                  <div
                                    key={theme!.id}
                                    title={theme!.name}
                                    className="flex items-center gap-1.5 rounded-lg border border-amber-300/20 bg-amber-300/[.07] py-1 pl-1 pr-2"
                                  >
                                    <div className="h-8 w-8 overflow-hidden rounded-md border border-amber-200/30 bg-slate-950">
                                      <ShopItemArtwork
                                        id={theme!.id}
                                        category="theme"
                                        name={theme!.name}
                                        imageIndex={
                                          THEMES.findIndex((entry) => entry.id === theme!.id) + 15
                                        }
                                      />
                                    </div>
                                    <span className="max-w-[100px] text-[9px] font-bold leading-tight text-amber-100/90">
                                      {theme!.name}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 border-t border-white/10 pt-3">
                          <button
                            type="button"
                            disabled={isBuying || restoring}
                            onClick={() => handleRealPurchase(pack.id)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 px-4 py-3 text-[11px] font-black tracking-wider text-slate-950 shadow-[0_3px_0_#a34b08] transition hover:brightness-110 active:translate-y-0.5 active:shadow-none disabled:opacity-50 cursor-pointer"
                          >
                            <ShoppingBag size={14} />
                            <span>
                              {isBuying
                                ? 'PROCESSANDO NA GOOGLE PLAY...'
                                : !authUid
                                ? 'ENTRAR PARA COMPRAR'
                                : `COMPRAR · ${displayPrice}`}
                            </span>
                          </button>
                          <p className="mt-1.5 text-center text-[9px] leading-relaxed text-slate-400">
                            {isAndroidNative
                              ? 'Compra via Google Play Store com validação oficial antes da entrega.'
                              : 'No navegador a cobrança nativa da Google Play é bloqueada; finalize no app Android.'}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-slate-500/20 bg-slate-950/50 p-4">
                  <div className="flex items-center gap-2">
                    <Gift size={17} className="text-emerald-300" />
                    <h4 className="text-sm font-black text-white">Moedas grátis por anúncios</h4>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-300">
                    As recompensas por anúncios continuam separadas dos pacotes pagos e da Google Play Billing.
                  </p>
                </div>
              </section>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {visibleItems.map(renderItem)}
              </div>
            )}
          </main>
        </div>

        <footer className="relative flex items-center justify-between border-t border-cyan-300/15 bg-black/30 px-4 py-2.5 text-[10px] text-indigo-100/60 sm:px-6">
          <span className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-fuchsia-300" /> Universo das Palavras · Loja Oficial
          </span>
          <span className="hidden sm:inline">
            Compras vinculadas ao seu UID Firebase e validadas pela Google Play Developer API.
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
