import React, { useEffect, useState } from 'react';
import { Coins, Play, ShieldCheck, Check } from 'lucide-react';
import { AdManager } from '../services/AdManager';
import { playgamaService } from '../services/playgamaService';
import { isPlaygamaWeb } from '../utils/platform';

const DAILY_LIMIT = 4;
const COINS_PER_VIDEO = 25;
const TOTAL_DAILY_COINS = DAILY_LIMIT * COINS_PER_VIDEO; // 100 moedas
const STORAGE_KEY = 'caca_palavras_rewarded_coins_daily_v2';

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
      ? Math.max(0, Math.min(DAILY_LIMIT, Number(saved.claims)))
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
  const [claims, setClaims] = useState(() => (playgamaEnabled ? 0 : readDailyClaims()));
  const [rewardedSupported, setRewardedSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const available = playgamaEnabled ? rewardedSupported : adManager.isRewardedAvailable();
  const limitReached = claims >= DAILY_LIMIT;
  const earnedToday = claims * COINS_PER_VIDEO;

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
          setClaims(Math.max(0, Math.min(DAILY_LIMIT, dailyClaims)));
        }
      } else if (!cancelled) {
        setClaims(readDailyClaims());
      }
    };

    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 60_000);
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

      const nextClaims = Math.min(DAILY_LIMIT, claims + 1);
      if (playgamaEnabled) {
        await playgamaService.saveDailyRewardClaims(getTodayKey(), nextClaims);
      } else {
        try {
          getSafeLocalStorage()?.setItem(
            STORAGE_KEY,
            JSON.stringify({ date: getTodayKey(), claims: nextClaims })
          );
        } catch {
          // Ignore storage quota issues in the standard web build.
        }
      }
      setClaims(nextClaims);
      onReward(COINS_PER_VIDEO);
      setMessage(
        `Vídeo confirmado: +${COINS_PER_VIDEO} moedas adicionadas! (${nextClaims}/${DAILY_LIMIT} vídeos · ${nextClaims * COINS_PER_VIDEO}/${TOTAL_DAILY_COINS} moedas hoje)`
      );
    } catch {
      setMessage('Não foi possível confirmar o anúncio. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="mb-4 rounded-2xl border border-amber-300/40 bg-gradient-to-r from-amber-950/70 via-slate-900/90 to-orange-950/60 p-3.5 shadow-lg"
      aria-label="Moedas grátis por vídeo"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-md">
            {limitReached ? <Check className="h-5 w-5 stroke-[3]" /> : <Play className="h-5 w-5 fill-current" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200">
                Somente 25 moedas por vídeo
              </span>
              <span className="text-[10px] font-bold text-amber-100/80">
                {claims}/{DAILY_LIMIT} vídeos hoje
              </span>
            </div>
            <h4 className="mt-1 text-sm font-black text-white">
              {limitReached
                ? `Limite diário concluído (${TOTAL_DAILY_COINS}/${TOTAL_DAILY_COINS} moedas)`
                : `Assista a 4 vídeos e ganhe ${TOTAL_DAILY_COINS} moedas`}
            </h4>
            <p className="mt-0.5 text-[11px] text-amber-100/80">
              Você recebe <strong>apenas {COINS_PER_VIDEO} moedas por vídeo</strong> assistido até o final ({earnedToday}/{TOTAL_DAILY_COINS} coletadas hoje).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleWatchAd}
          disabled={!available || loading || limitReached}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-md transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Coins className="h-4 w-4" />
          {limitReached
            ? 'CONCLUÍDO'
            : !available
            ? 'INDISPONÍVEL'
            : loading
            ? 'AGUARDE...'
            : `ASSISTIR (${claims + 1}/${DAILY_LIMIT})`}
        </button>
      </div>

      {/* 4-step progress indicator (25 coins each = 100 total) */}
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {Array.from({ length: DAILY_LIMIT }, (_, idx) => {
          const done = idx < claims;
          return (
            <div
              key={idx}
              className={`rounded-lg border px-1 py-1 text-center text-[10px] font-black transition ${
                done
                  ? 'border-emerald-300/60 bg-emerald-500/25 text-emerald-200'
                  : 'border-white/15 bg-black/30 text-white/60'
              }`}
            >
              {done ? '✓ ' : ''}
              +{COINS_PER_VIDEO} ¢
            </div>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="mt-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-100">
          {message}
        </p>
      ) : !available ? (
        <p className="mt-2 text-[10px] text-white/60">
          O vídeo recompensado ficará disponível quando o sistema de anúncios estiver pronto.
        </p>
      ) : (
        <p className="mt-2 flex items-center gap-1 text-[10px] text-white/60">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> Cada vídeo confirmado paga exatamente {COINS_PER_VIDEO} moedas (máx. {TOTAL_DAILY_COINS} moedas/dia em {DAILY_LIMIT} vídeos).
        </p>
      )}
    </section>
  );
};
