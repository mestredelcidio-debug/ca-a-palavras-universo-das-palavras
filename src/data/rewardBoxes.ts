export interface RewardBox {
  id: number;
  title: string;
  subtitle: string;
  coinsReward: number;
  iconType: 'wood' | 'bronze' | 'silver';
  gradient: string;
  border: string;
  badge: string;
  accentColor: string;
}

export const REWARD_BOXES: RewardBox[] = [
  { id: 1, title: 'Caixa de Bronze', subtitle: 'Recompensa pequena · 1 anúncio', coinsReward: 15, iconType: 'wood', gradient: 'from-amber-800 to-amber-950', border: 'border-amber-600', badge: '+15', accentColor: '#b45309' },
  { id: 2, title: 'Caixa de Prata', subtitle: 'Recompensa média · 1 anúncio', coinsReward: 25, iconType: 'bronze', gradient: 'from-slate-600 to-slate-900', border: 'border-cyan-400', badge: '+25', accentColor: '#0ea5e9' },
  { id: 3, title: 'Caixa de Ouro', subtitle: 'Recompensa especial · 1 anúncio', coinsReward: 35, iconType: 'silver', gradient: 'from-amber-500 to-yellow-600', border: 'border-yellow-300', badge: '+35', accentColor: '#eab308' }
];
