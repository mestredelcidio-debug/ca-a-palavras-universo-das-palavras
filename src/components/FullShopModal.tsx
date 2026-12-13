import React, { useState } from 'react';
import {
  X, Gem, Coins, Star, Package, Zap, UserRound, Palette,
  Sparkles, Shield, Search, Compass, Check,
  Rocket, Gift, ShoppingBag
} from 'lucide-react';
import { IN_GAME_POWERUPS } from '../data/inGamePowerups';
import { GAME_MODES } from '../data/gameModes';
import { THEMES, AVATARS } from '../data/themes';
import { SHOP_BUNDLES } from '../data/shopBundles';

type ShopCategory = 'destaques' | 'itens' | 'caixas' | 'avatares' | 'temas' | 'moedas';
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
}

const tabs: { id: ShopCategory; label: string; icon: React.ElementType }[] = [
  { id: 'destaques', label: 'Destaques', icon: Star },
  { id: 'itens', label: 'Itens', icon: Zap },
  { id: 'caixas', label: 'Caixas', icon: Package },
  { id: 'avatares', label: 'Avatares', icon: UserRound },
  { id: 'temas', label: 'Temas', icon: Palette },
  { id: 'moedas', label: 'Moedas', icon: Coins }
];

const money = (value: number) => value.toLocaleString('pt-BR');

export const FullShopModal: React.FC<FullShopModalProps> = ({
  isOpen, onClose, coins, ownedItems, unlockedThemes, unlockedAvatars,
  currentTheme, currentAvatar, onPurchase, onEquip
}) => {
  const [category, setCategory] = useState<ShopCategory>('destaques');
  if (!isOpen) return null;

  const powerups = IN_GAME_POWERUPS.map(item => ({
    id: item.id, name: item.shortName, description: item.description,
    cost: item.coinsCost, icon: item.iconName === 'Search' ? Search : item.iconName === 'Compass' ? Compass : Zap,
    category: 'powerup' as const, detail: item.benefit, tag: 'EQUIPAMENTO'
  }));
  // Todos os consumíveis exclusivos são vendidos na loja pelo preço definido no próprio modo.
  const modeItems = GAME_MODES.flatMap(mode => mode.consumableItem ? [{
    id: mode.consumableItem.id,
    name: mode.consumableItem.name,
    description: mode.consumableItem.description,
    cost: mode.consumableItem.coinsCost,
    icon: Gift,
    category: 'mode' as const,
    detail: mode.shortName,
    tag: 'ITEM EXCLUSIVO'
  }] : []);
  const themes = THEMES.map((item, index) => ({
    id: item.id, name: item.name, description: item.description, cost: item.price,
    icon: Sparkles, category: 'theme' as const, detail: 'Visual do universo', tag: 'TEMA', imageIndex: index + 15
  }));
  const avatars = AVATARS.map(item => ({
    id: item.id, name: item.name, description: item.description, cost: item.price,
    icon: UserRound, category: 'avatar' as const, detail: `${item.powerName}: ${item.powerDescription}`, tag: `${item.rarity} · AVATAR`, imagePath: item.imagePath, imageIndex: item.imageIndex
  }));
  const allItems = [...powerups, ...modeItems].map((item, imageIndex) => ({ ...item, imageIndex }));
  const bundles = SHOP_BUNDLES.map(bundle => ({ id: bundle.id, name: bundle.name, description: bundle.description, cost: bundle.cost, icon: Package, category: 'bundle' as const, detail: bundle.highlight, tag: 'CONTEÚDO GARANTIDO', contentsLabel: bundle.contents.map(item => item.label).join(' + ') }));

  // Ofertas em destaque usam o mesmo preço e o mesmo saldo do item real.
  const featured = [
    { id: 'featured-telescope', name: 'Telescópio Orbital', description: 'Ajuda a localizar letras escondidas.', cost: IN_GAME_POWERUPS.find(item => item.id === 'radar_letras')!.coinsCost, icon: Search, category: 'powerup' as const, detail: 'BÔNUS DE EXPLORAÇÃO', tag: 'DESTAQUE', linkedId: 'radar_letras' },
    { id: 'featured-supernova', name: 'Clarão de Supernova', description: 'Revela as iniciais das palavras.', cost: IN_GAME_POWERUPS.find(item => item.id === 'visao_raiox')!.coinsCost, icon: Star, category: 'powerup' as const, detail: 'PODER ESPECIAL', tag: 'POPULAR', linkedId: 'visao_raiox' },
    { id: 'featured-shield', name: 'Escudo Estelar', description: 'Uma proteção extra para sua jornada.', cost: IN_GAME_POWERUPS.find(item => item.id === 'escudo_protecao')!.coinsCost, icon: Shield, category: 'powerup' as const, detail: 'DEFESA CÓSMICA', tag: 'PROTEÇÃO', linkedId: 'escudo_protecao' },
    { id: 'featured-magnet', name: 'Navegador Astral', description: 'Indica a direção da próxima palavra.', cost: IN_GAME_POWERUPS.find(item => item.id === 'bussola_direcao')!.coinsCost, icon: Compass, category: 'powerup' as const, detail: 'ITEM ESPECIAL', tag: 'RARO', linkedId: 'bussola_direcao' }
  ];

  const visibleItems = category === 'itens' ? allItems
    : category === 'caixas' ? bundles
    : category === 'temas' ? themes
    : category === 'avatares' ? avatars
    : category === 'destaques' ? featured : [];

  const renderItem = (item: any) => {
    const purchaseId = item.linkedId || item.id;
    const alreadyOwned = item.category === 'bundle' ? false : item.category === 'theme'
      ? unlockedThemes.includes(item.id)
      : item.category === 'avatar'
        ? unlockedAvatars.includes(item.id)
        : (ownedItems[purchaseId] || 0) > 0;
    const active = (item.category === 'theme' && currentTheme === item.id) ||
      (item.category === 'avatar' && currentAvatar === item.id);
    const Icon = item.icon || Package;
    return (
      <article key={item.id} className="group relative overflow-hidden rounded-2xl border border-cyan-300/20 bg-gradient-to-b from-indigo-950/95 via-slate-950 to-[#080b20] p-3 shadow-[0_8px_25px_rgba(0,0,0,.35)] transition hover:border-cyan-300/60 hover:shadow-[0_0_22px_rgba(34,211,238,.18)]">
        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-fuchsia-500/10 blur-2xl transition group-hover:bg-cyan-400/20" />
        <div className="relative flex items-start gap-3">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-gradient-to-br from-violet-600/40 to-cyan-500/20 text-cyan-200 shadow-inner">
            {item.category === 'avatar' && item.imagePath
              ? <div role="img" aria-label={item.name} className="h-full w-full bg-no-repeat" style={{ backgroundImage: `url(${item.imagePath})`, backgroundSize: '500% 400%', backgroundPosition: `${(item.imageIndex % 5) * 25}% ${Math.floor(item.imageIndex / 5) * (100 / 3)}%` }} />
              : (item.category === 'theme' || item.category === 'powerup' || item.category === 'mode')
                ? <div role="img" aria-label={item.name} className="h-full w-full bg-no-repeat" style={{ backgroundImage: 'url(/images/cinematic-catalog-atlas.svg)', backgroundSize: '600% 500%', backgroundPosition: `${((item.imageIndex ?? 0) % 6) * 20}% ${Math.floor((item.imageIndex ?? 0) / 6) * 25}%` }} />
                : <Icon size={27} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-0.5 text-[9px] font-black tracking-widest text-amber-200">{item.tag}</span>
              {alreadyOwned && <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-black text-emerald-300">ADQUIRIDO</span>}
            </div>
            <h3 className="text-sm font-black leading-tight text-white">{item.name}</h3>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-indigo-100/70">{item.description}</p>
            <p className="mt-1 text-[10px] font-bold text-cyan-200/80">{item.detail}</p>
            {item.category === 'bundle' && <p className="mt-1 text-[10px] leading-snug text-emerald-200">{item.contentsLabel}</p>}
          </div>
        </div>
        <div className="relative mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          <span className="flex items-center gap-1.5 text-sm font-black text-amber-300"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] text-amber-950">¢</span>{money(item.cost)}</span>
          {active ? (
            <span className="flex items-center gap-1 rounded-lg bg-emerald-400/15 px-3 py-2 text-[10px] font-black text-emerald-300"><Check size={13}/> EQUIPADO</span>
          ) : (item.category === 'theme' || item.category === 'avatar') && alreadyOwned ? (
            <button onClick={() => onEquip(item.category, item.id)} className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-2 text-[10px] font-black text-white shadow-lg transition hover:brightness-110 active:scale-95">EQUIPAR</button>
          ) : alreadyOwned ? (
            <span className="rounded-lg bg-slate-700/70 px-3 py-2 text-[10px] font-bold text-slate-300">NO INVENTÁRIO: {ownedItems[purchaseId] || 1}</span>
          ) : (
            <button onClick={() => onPurchase({ id: purchaseId, name: item.name, cost: item.cost, category: item.category })} disabled={coins < item.cost} className="rounded-lg bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 px-4 py-2 text-[10px] font-black text-slate-950 shadow-[0_3px_0_#a34b08] transition hover:brightness-110 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"><ShoppingBag size={12} className="mr-1 inline"/>COMPRAR</button>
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
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-fuchsia-300/40 bg-gradient-to-br from-fuchsia-500 to-violet-700 shadow-lg shadow-fuchsia-950/50"><ShoppingBag size={23}/></div>
            <div><h2 className="text-lg font-black uppercase tracking-[.12em] text-white sm:text-2xl">Loja Cósmica <span className="text-amber-300">Premium</span></h2><p className="text-[10px] font-semibold tracking-wide text-cyan-100/70 sm:text-xs">Equipamentos, visuais e tesouros para sua jornada</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-fuchsia-300/40 bg-black/30 px-2.5 py-1.5 text-xs font-black text-fuchsia-200 sm:px-3 sm:text-sm"><Gem size={16}/>PREMIUM</div>
            <div className="flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-black/30 px-2.5 py-1.5 text-xs font-black text-amber-200 sm:px-3 sm:text-sm"><Coins size={16}/>{money(coins)} <span className="hidden sm:inline">+</span></div>
            <button onClick={onClose} aria-label="Fechar loja" className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-rose-500/30"><X size={20}/></button>
          </div>
        </header>

        <div className="relative grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[170px_minmax(0,1fr)]">
          <nav className="flex gap-1 overflow-x-auto border-b border-white/10 bg-black/20 p-2 md:flex-col md:gap-2 md:border-b-0 md:border-r md:p-3">
            {tabs.map(tab => { const Icon = tab.icon; return <button key={tab.id} onClick={() => setCategory(tab.id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-black transition md:w-full ${category === tab.id ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-950/40' : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'}`}><Icon size={17}/>{tab.label}{category === tab.id && <span className="ml-auto hidden md:block">›</span>}</button>; })}
            <div className="mt-auto hidden rounded-xl border border-cyan-300/15 bg-cyan-950/30 p-3 md:block"><Rocket className="mb-2 text-cyan-300" size={23}/><p className="text-[11px] font-black text-cyan-100">EXPLORE MAIS</p><p className="mt-1 text-[10px] leading-relaxed text-indigo-100/60">Cada conquista aproxima você de novos tesouros.</p></div>
          </nav>

          <main className="min-h-0 overflow-y-auto p-3 sm:p-5">
            {category === 'destaques' && <section className="mb-4 overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-[radial-gradient(circle_at_80%_30%,rgba(236,72,153,.28),transparent_35%),linear-gradient(110deg,#25104f,#10143b_55%,#082c4a)] p-4 sm:p-5"><div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"><div className="max-w-xl"><span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1 text-[9px] font-black tracking-[.2em] text-amber-200">OFERTA EM DESTAQUE</span><h3 className="mt-2 text-xl font-black text-white sm:text-3xl">Pacote Cósmico</h3><p className="mt-1 text-xs text-indigo-100/80 sm:text-sm">Tudo o que você precisa para ir mais longe na exploração do universo.</p></div><div className="text-5xl drop-shadow-[0_0_18px_rgba(250,204,21,.6)]">🚀✨</div></div></section>}
            <div className="mb-3 flex items-center justify-between"><div><h3 className="text-base font-black text-white sm:text-lg">{tabs.find(t => t.id === category)?.label} da Loja</h3><p className="text-[10px] text-indigo-100/55">{category === 'destaques' ? 'Seleção especial para exploradores' : category === 'moedas' ? 'Recompensas de moedas' : category === 'caixas' ? 'Combos com conteúdo fixo e desconto' : 'Escolha seu próximo item'}</p></div><span className="rounded-full border border-cyan-300/20 bg-cyan-950/40 px-3 py-1 text-[10px] font-bold text-cyan-200">SALDO: {money(coins)} ¢</span></div>
            {category === 'moedas' ? <div className="rounded-2xl border border-amber-300/20 bg-slate-950/60 p-5 text-center"><div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300"><Coins size={34}/></div><h3 className="text-lg font-black">Recompensas de moedas</h3><p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-300">As opções de recompensa por anúncio continuam previstas, mas o provedor de anúncios ainda não está conectado. Para não simular um vídeo assistido, os resgates ficam indisponíveis até a integração real.</p><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">{[100,150,200,300,400,500,700,1000,1500,2500].map(value => <div key={value} className="rounded-xl border border-white/10 bg-white/5 p-3"><Coins className="mx-auto mb-1 text-amber-300" size={19}/><p className="text-sm font-black text-amber-200">+{money(value)}</p><span className="mt-1 block text-[9px] font-bold text-slate-400">ANÚNCIO NÃO CONECTADO</span></div>)}</div></div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{visibleItems.map(renderItem)}</div>}
          </main>
        </div>
        <footer className="relative flex items-center justify-between border-t border-cyan-300/15 bg-black/30 px-4 py-2.5 text-[10px] text-indigo-100/60 sm:px-6"><span className="flex items-center gap-1.5"><Sparkles size={13} className="text-fuchsia-300"/> Universo das Palavras · Loja Premium</span><span className="hidden sm:inline">Seus itens e moedas ficam salvos no seu progresso.</span><button onClick={onClose} className="rounded-lg bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20">Voltar ao jogo</button></footer>
      </div>
    </div>
  );
};
