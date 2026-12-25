import React, { useEffect, useMemo, useState } from 'react';
import { X, Play, Check, Film, Gift, Lock, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { REWARD_BOXES, RewardBox } from '../data/rewardBoxes';
import { VIDEO_REWARD_BUNDLES } from '../data/shopBundles';
import { AdManager } from '../services/AdManager';
import { playgamaService } from '../services/playgamaService';
import { isPlaygamaWeb } from '../utils/platform';
import { VideoRewardBundleCard } from './VideoRewardBundleCard';
import type { VideoBundleProgress, VideoBundleWatchResult } from '../utils/videoBundleProgress';

interface RewardBoxesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaimCoins: (amount: number) => void;
  videoBundleProgress: VideoBundleProgress;
  onWatchVideoBundle: (bundleId: string) => Promise<VideoBundleWatchResult>;
}

const DAILY_AD_LIMIT = 3;
const getTodayKey = () => {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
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

export const RewardBoxesModal: React.FC<RewardBoxesModalProps> = ({
  isOpen,
  onClose,
  onClaimCoins,
  videoBundleProgress,
  onWatchVideoBundle,
}) => {
  const [claimedBoxes, setClaimedBoxes] = useState<number[]>(readClaims);
  const [loadingBoxId, setLoadingBoxId] = useState<number | null>(null);
  const [claimingBundleId, setClaimingBundleId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const adManager = useMemo(() => AdManager.getInstance(), []);
  const playgamaEnabled = isPlaygamaWeb();
  const remaining = Math.max(0, DAILY_AD_LIMIT - claimedBoxes.length);
  const isBusy = loadingBoxId !== null || claimingBundleId !== null;

  useEffect(() => {
    if (isOpen) {
      setClaimedBoxes(readClaims());
      setMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleWatchBundle = async (bundleId: string) => {
    if (isBusy) return;
    setClaimingBundleId(bundleId);
    setMessage('Conectando ao vídeo recompensado...');
    try {
      const result = await onWatchVideoBundle(bundleId);
      setMessage(result.message);
    } catch {
      setMessage(
        'Não foi possível confirmar o vídeo. Seu progresso foi mantido e nenhuma recompensa foi entregue.'
      );
    } finally {
      setClaimingBundleId(null);
    }
  };

  const handleWatchAd = async (box: RewardBox) => {
    if (isBusy || claimedBoxes.includes(box.id) || remaining <= 0) return;
    if (!playgamaEnabled && !adManager.isRewardedAvailable()) {
      setMessage(
        'A integração nativa de anúncios ainda não está instalada nesta versão. Nenhuma moeda será liberada por simulação.'
      );
      return;
    }
    setLoadingBoxId(box.id);
    setMessage('Conectando ao anúncio recompensado...');
    try {
      const result = playgamaEnabled
        ? await playgamaService.rewardedBreak()
        : await adManager.showRewarded('rewarded_coins');
      if (!result.rewarded) {
        setMessage(
          playgamaEnabled && 'available' in result && !result.available
            ? 'Anúncio indisponível no momento (verifique bloqueadores de anúncio).'
            : 'O anúncio não foi concluído ou não havia anúncio disponível. Nenhuma moeda foi adicionada.'
        );
        return;
      }
      const nextClaims = [...claimedBoxes, box.id];
      setClaimedBoxes(nextClaims);
      try {
        localStorage.setItem(getStorageKey(), JSON.stringify(nextClaims));
      } catch {
        // Ignore storage write failure.
      }
      onClaimCoins(box.coinsReward);
      setMessage(`Recompensa liberada: +${box.coinsReward} moedas!`);
      try {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
      } catch {
        // Confetti is decorative only.
      }
    } catch {
      setMessage('Não foi possível carregar o anúncio agora. Tente novamente mais tarde.');
    } finally {
      setLoadingBoxId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center pt-[max(0.625rem,env(safe-area-inset-top))] pr-[max(0.625rem,env(safe-area-inset-right))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pr-[max(1rem,env(safe-area-inset-right))] sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pl-[max(1rem,env(safe-area-inset-left))] bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-slate-950 border-2 border-amber-400/50 p-4 shadow-2xl flex flex-col max-h-[92vh] text-white relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-amber-500/15 to-transparent pointer-events-none" />

        <header className="relative flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base tracking-wide">SUPER COMBOS POR VÍDEO</h3>
              <p className="text-[11px] text-amber-300 font-bold">
                1ª vez: 5 a 10 vídeos (personagem + tema + moedas + itens) · Depois: 2 a 3 vídeos (moedas + itens)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </header>

        <div className="relative flex-1 overflow-y-auto space-y-5 py-3 pr-0.5">
          <section>
            <div className="mb-2.5 flex items-center gap-1.5 text-cyan-200">
              <Sparkles size={14} className="text-fuchsia-300" />
              <h4 className="text-xs font-black uppercase tracking-wider">
                Todos os Super Combos
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VIDEO_REWARD_BUNDLES.map((bundle) => (
                <VideoRewardBundleCard
                  key={bundle.id}
                  bundle={bundle}
                  progress={videoBundleProgress[bundle.id]}
                  isBusy={isBusy}
                  isActiveBundle={claimingBundleId === bundle.id}
                  onWatch={(id) => void handleWatchBundle(id)}
                  compact
                />
              ))}
            </div>
          </section>

          <section className="border-t border-white/10 pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-200">
                  Cápsulas rápidas de moedas
                </h4>
                <p className="text-[10px] text-slate-400">
                  Até {DAILY_AD_LIMIT} anúncios rápidos por dia
                </p>
              </div>
              <strong className="rounded-full bg-slate-900 border border-white/10 px-2.5 py-1 text-xs text-amber-300">
                {remaining}/{DAILY_AD_LIMIT}
              </strong>
            </div>

            <div className="space-y-2.5">
              {REWARD_BOXES.map((box) => {
                const claimed = claimedBoxes.includes(box.id);
                const loading = loadingBoxId === box.id;
                return (
                  <article
                    key={box.id}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 bg-gradient-to-r ${box.gradient} ${box.border} ${claimed ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-xl border border-white/30"
                        style={{ backgroundColor: box.accentColor }}
                      >
                        {box.iconType === 'wood' ? '📦' : box.iconType === 'bronze' ? '💠' : '👑'}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-black text-sm">{box.title}</h4>
                        <p className="text-[10px] text-white/75">{box.subtitle}</p>
                        <strong className="text-xs text-amber-200">+{box.coinsReward} moedas</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={claimed || remaining <= 0 || isBusy}
                      onClick={() => void handleWatchAd(box)}
                      className="shrink-0 rounded-xl bg-amber-300 px-3 py-2 text-[10px] font-black text-slate-950 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      {claimed ? (
                        <>
                          <Check size={13} /> RESGATADO
                        </>
                      ) : loading ? (
                        <>
                          <Film size={13} /> CARREGANDO
                        </>
                      ) : remaining <= 0 ? (
                        <>
                          <Lock size={13} /> LIMITE
                        </>
                      ) : (
                        <>
                          <Play size={13} /> ASSISTIR
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {message && (
          <p
            role="status"
            className="mt-2 text-xs text-center text-cyan-100 bg-cyan-950/50 border border-cyan-300/20 rounded-xl p-2.5 font-semibold"
          >
            {message}
          </p>
        )}
        <p className="text-[10px] text-slate-400 text-center mt-2">
          {playgamaEnabled
            ? 'As recompensas só são liberadas quando o Playgama Bridge confirma que o vídeo foi assistido até o final.'
            : 'As recompensas só são liberadas quando o SDK confirma que o vídeo foi recompensado. A versão web não simula anúncios.'}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-2.5 w-full rounded-xl bg-white/10 py-2.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
        >
          VOLTAR AO JOGO
        </button>
      </div>
    </div>
  );
};
