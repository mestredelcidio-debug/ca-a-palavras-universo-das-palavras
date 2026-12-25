import React, { useEffect, useState } from 'react';
import { Coins, Play, ShieldCheck } from 'lucide-react';
import { AdManager } from '../services/AdManager';
import { playgamaService } from '../services/playgamaService';
import { isPlaygamaWeb } from '../utils/platform';

const DAILY_LIMIT = 3;
const DAILY_REWARD = 200;
const STORAGE_KEY = 'caca_palavras_rewarded_coins_daily_v1';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readDailyClaims(): number {
  try {
    const saved = JSON.parse(getSafeLocalStorage()?.getItem(STORAGE_KEY) || '{}');
    return saved.date === getTodayKey() && Number.isFinite(saved.claims)
      ? Math.max(0, Math.min(DAILY_LIMIT, saved.claims))
      : 0;
  } catch {
    return 0;
  }
}

interface GameplayRewardAdProps {
  onReward: (coins: number) => void;
}

export const GameplayRewardAd: React.FC<GameplayRewardAdProps> = ({ onReward }) => {
  const adManager = AdManager.getInstance();
  const playgamaEnabled = isPlaygamaWeb();
  const [claims, setClaims] = useState(() => playgamaEnabled ? 0 : readDailyClaims());
  const [rewardedSupported, setRewardedSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const available = playgamaEnabled ? rewardedSupported : adManager.isRewardedAvailable();
  const limitReached = claims >= DAILY_LIMIT;

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (playgamaEnabled) {
        const ready = await playgamaService.init();
        if (!ready) {
          if (!cancelled) setRewardedSupported(false);
          return;
        }
        const supported = playgamaService.isRewardedSupported();
        const dailyClaims = await playgamaService.loadDailyRewardClaims(getTodayKey());
        if (!cancelled) {
          setRewardedSupported(supported);
          setClaims(dailyClaims);
        }
      } else if (!cancelled) {
        setClaims(readDailyClaims());
      }
    };

    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [playgamaEnabled]);

  const handleWatchAd = async () => {
    if (loading || limitReached || !available) return;
    setLoading(true);
    setMessage('');
    try {
      const result = playgamaEnabled
        ? await playgamaService.rewardedBreak()
        : await adManager.showRewarded('rewarded_coins');
      if (!result.rewarded) {
        setMessage(
          playgamaEnabled && 'available' in result && !result.available
            ? 'Anúncio indisponível no momento (verifique bloqueadores de anúncio).'
            : 'O vídeo não foi concluído. Nenhuma moeda foi adicionada.'
        );
        return;
      }

      const nextClaims = claims + 1;
      if (playgamaEnabled) {
        await playgamaService.saveDailyRewardClaims(getTodayKey(), nextClaims);
      } else {
        try {
          getSafeLocalStorage()?.setItem(STORAGE_KEY, JSON.stringify({ date: getTodayKey(), claims: nextClaims }));
        } catch {
          // Ignore storage quota issues in the standard web build.
        }
      }
      setClaims(nextClaims);
      onReward(DAILY_REWARD);
      setMessage('Recompensa confirmada: 200 moedas adicionadas!');
    } catch {
      setMessage('Não foi possível confirmar o anúncio. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full max-w-[370px] mx-auto px-2 pb-1 z-30" aria-label="Moedas grátis por vídeo">
      <button
        type="button"
        onClick={handleWatchAd}
        disabled={!available || loading || limitReached}
        className="w-full min-h-11 rounded-xl border border-amber-300/50 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 px-3 py-2 text-left text-white shadow-lg flex items-center gap-3 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        <span className="h-8 w-8 shrink-0 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
          {loading ? <span className="animate-spin">◌</span> : <Play className="h-4 w-4 fill-current" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-black uppercase tracking-wide text-amber-200">
            {limitReached ? 'Recompensa diária utilizada' : 'Assista a um vídeo e ganhe'}
          </span>
          <span className="block text-sm font-black">
            +200 moedas <span className="text-[10px] font-semibold text-white/70">· {claims}/{DAILY_LIMIT} hoje</span>
          </span>
        </span>
        <span className="flex items-center gap-1 rounded-lg bg-amber-400 px-2 py-1 text-[10px] font-black text-slate-950">
          <Coins className="h-3.5 w-3.5" /> {available ? (loading ? 'AGUARDE' : 'ASSISTIR') : 'EM CONFIGURAÇÃO'}
        </span>
      </button>
      {message ? (
        <p role="status" className="mt-1 px-1 text-[10px] font-semibold text-amber-100">{message}</p>
      ) : !available ? (
        <p className="mt-1 px-1 text-[9px] text-white/60">
          O vídeo recompensado ficará disponível quando o sistema de anúncios estiver pronto.
        </p>
      ) : (
        <p className="mt-1 flex items-center gap-1 px-1 text-[9px] text-white/60">
          <ShieldCheck className="h-3 w-3" /> As moedas só são creditadas após a confirmação do anúncio.
        </p>
      )}
    </section>
  );
};
