import React, { useEffect, useMemo, useState } from 'react';
import { X, Play, Sparkles, Check, Film, Gift, Coins, Lock } from 'lucide-react';
import confetti from 'canvas-confetti';
import { REWARD_BOXES, RewardBox } from '../data/rewardBoxes';
import { AdManager } from '../services/AdManager';
import { pokiService } from '../services/pokiService';
import { isPokiWeb } from '../utils/platform';

interface RewardBoxesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaimCoins: (amount: number) => void;
}

const DAILY_AD_LIMIT = 3;
const getTodayKey = () => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
};
const getStorageKey = () => `cosmic_rewarded_ads_${getTodayKey()}`;

const readClaims = (): number[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(getStorageKey()) || '[]');
    return Array.isArray(parsed) ? parsed.filter((id: unknown) => typeof id === 'number') : [];
  } catch {
    return [];
  }
};

export const RewardBoxesModal: React.FC<RewardBoxesModalProps> = ({ isOpen, onClose, onClaimCoins }) => {
  const [claimedBoxes, setClaimedBoxes] = useState<number[]>(readClaims);
  const [loadingBoxId, setLoadingBoxId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const adManager = useMemo(() => AdManager.getInstance(), []);
  const pokiEnabled = isPokiWeb();
  const remaining = Math.max(0, DAILY_AD_LIMIT - claimedBoxes.length);

  useEffect(() => {
    if (isOpen) setClaimedBoxes(readClaims());
  }, [isOpen]);

  if (!isOpen) return null;

  const handleWatchAd = async (box: RewardBox) => {
    if (loadingBoxId !== null || claimedBoxes.includes(box.id) || remaining <= 0) return;
    if (!pokiEnabled && !adManager.isRewardedAvailable()) {
      setMessage('A integração nativa de anúncios ainda não está instalada nesta versão. Nenhuma moeda será liberada por simulação.');
      return;
    }
    setLoadingBoxId(box.id);
    setMessage('Conectando ao anúncio recompensado...');
    try {
      const result = pokiEnabled
        ? await pokiService.rewardedBreak()
        : await adManager.showRewarded('rewarded_coins');
      if (!result.rewarded) {
        setMessage(
          pokiEnabled && 'available' in result && !result.available
            ? 'Anúncio indisponível no momento (verifique bloqueadores de anúncio).'
            : 'O anúncio não foi concluído ou não havia anúncio disponível. Nenhuma moeda foi adicionada.'
        );
        return;
      }
      const nextClaims = [...claimedBoxes, box.id];
      setClaimedBoxes(nextClaims);
      try { localStorage.setItem(getStorageKey(), JSON.stringify(nextClaims)); } catch {}
      onClaimCoins(box.coinsReward);
      setMessage(`Recompensa liberada: +${box.coinsReward} moedas!`);
      try { confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } }); } catch {}
    } catch {
      setMessage('Não foi possível carregar o anúncio agora. Tente novamente mais tarde.');
    } finally {
      setLoadingBoxId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md" onClick={onClose}>
      <div className="w-full max-w-[430px] rounded-3xl bg-slate-950 border-2 border-amber-400/50 p-4 shadow-2xl flex flex-col max-h-[92vh] text-white relative overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-amber-500/15 to-transparent pointer-events-none" />
        <header className="relative flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center"><Gift className="w-5 h-5" /></div>
            <div>
              <h3 className="font-black text-base tracking-wide">CÁPSULAS DE RECOMPENSA</h3>
              <p className="text-[11px] text-amber-300 font-bold">Até 3 anúncios recompensados por dia</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center"><X size={16}/></button>
        </header>

        <div className="relative flex items-center justify-between mt-3 p-3 rounded-xl bg-slate-900 border border-white/10">
          <span className="text-xs text-slate-300">Recompensas disponíveis hoje</span>
          <strong className="text-sm text-amber-300">{remaining}/{DAILY_AD_LIMIT}</strong>
        </div>

        <div className="relative flex-1 overflow-y-auto space-y-3 py-3">
          {REWARD_BOXES.map(box => {
            const claimed = claimedBoxes.includes(box.id);
            const loading = loadingBoxId === box.id;
            return (
              <article key={box.id} className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 bg-gradient-to-r ${box.gradient} ${box.border} ${claimed ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border border-white/30" style={{ backgroundColor: box.accentColor }}>
                    {box.iconType === 'wood' ? '📦' : box.iconType === 'bronze' ? '💠' : '👑'}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-sm">{box.title}</h4>
                    <p className="text-[10px] text-white/75">{box.subtitle}</p>
                    <strong className="text-xs text-amber-200">+{box.coinsReward} moedas</strong>
                  </div>
                </div>
                <button disabled={claimed || remaining <= 0 || loadingBoxId !== null} onClick={() => handleWatchAd(box)} className="shrink-0 rounded-xl bg-amber-300 px-3 py-2 text-[10px] font-black text-slate-950 disabled:opacity-40 flex items-center gap-1">
                  {claimed ? <><Check size={13}/> RESGATADO</> : loading ? <><Film size={13}/> CARREGANDO</> : remaining <= 0 ? <><Lock size={13}/> LIMITE</> : <><Play size={13}/> ASSISTIR</>}
                </button>
              </article>
            );
          })}
        </div>

        {message && <p role="status" className="text-xs text-center text-cyan-200 bg-cyan-950/40 rounded-xl p-2">{message}</p>}
        <p className="text-[10px] text-slate-400 text-center mt-2">
          {pokiEnabled
            ? 'As moedas só são creditadas quando a Poki confirma que o anúncio foi assistido até o final.'
            : 'As moedas só são creditadas quando o SDK confirma que o anúncio foi recompensado. A versão web não simula anúncios.'}
        </p>
        <button onClick={onClose} className="mt-3 w-full rounded-xl bg-white/10 py-2.5 text-xs font-bold">VOLTAR AO JOGO</button>
      </div>
    </div>
  );
};
