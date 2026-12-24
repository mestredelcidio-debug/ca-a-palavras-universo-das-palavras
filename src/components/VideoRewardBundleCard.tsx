import React from 'react';
import { Check, Coins, Palette, Play, RefreshCw, Sparkles, UserRound } from 'lucide-react';
import type { VideoRewardBundle } from '../data/shopBundles';
import type { VideoBundleEntryProgress } from '../utils/videoBundleProgress';

interface VideoRewardBundleCardProps {
  bundle: VideoRewardBundle;
  progress?: VideoBundleEntryProgress;
  isBusy: boolean;
  isActiveBundle: boolean;
  onWatch: (bundleId: string) => void;
  onDismiss?: () => void;
  compact?: boolean;
}

const formatCoins = (value: number) => value.toLocaleString('pt-BR');

export const VideoRewardBundleCard: React.FC<VideoRewardBundleCardProps> = ({
  bundle,
  progress,
  isBusy,
  isActiveBundle,
  onWatch,
  onDismiss,
  compact = false,
}) => {
  const initialClaimed = Boolean(progress?.initialClaimed);
  const currentVideos = Math.max(0, progress?.videos || 0);
  const required = initialClaimed ? bundle.repeatVideosRequired : bundle.firstVideosRequired;
  const clampedVideos = Math.min(currentVideos, required);
  const percent = Math.min(100, (clampedVideos / required) * 100);
  const coinsReward = initialClaimed ? bundle.repeatCoinsReward : bundle.firstCoinsReward;
  const contents = initialClaimed ? bundle.repeatContents : bundle.firstContents;
  const badgeText = initialClaimed ? bundle.repeatHighlight : bundle.highlight;
  const description = initialClaimed ? bundle.repeatDescription : bundle.description;

  return (
    <article
      className={`rounded-2xl border p-3.5 shadow-lg transition ${
        initialClaimed
          ? 'border-emerald-300/35 bg-gradient-to-b from-emerald-950/60 via-slate-950 to-[#07111a]'
          : 'border-cyan-300/30 bg-gradient-to-b from-indigo-950/90 via-slate-950 to-[#080b20]'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-black tracking-wider ${
            initialClaimed
              ? 'border-emerald-300/35 bg-emerald-400/15 text-emerald-200'
              : 'border-cyan-300/30 bg-cyan-300/10 text-cyan-200'
          }`}
        >
          {initialClaimed ? <RefreshCw size={10} /> : <Sparkles size={10} />}
          {badgeText}
        </span>
        {initialClaimed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-black text-emerald-300">
            <Check size={10} /> FASE 2
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-400/15 px-2 py-0.5 text-[9px] font-black text-fuchsia-200">
            SUPER COMBO
          </span>
        )}
      </div>

      <h5 className="text-sm font-black text-white">{bundle.name}</h5>
      <p className={`mt-1 text-[11px] leading-snug text-indigo-100/75 ${compact ? '' : 'min-h-8'}`}>
        {description}
      </p>

      {initialClaimed ? (
        <div className="my-2.5 rounded-xl border border-emerald-300/25 bg-emerald-500/10 px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
            <span className="inline-flex items-center gap-1 font-black text-amber-300">
              <Coins size={12} /> +{formatCoins(coinsReward)} moedas
            </span>
            <span className="text-[9px] font-bold text-emerald-200/90">
              Personagem e tema já desbloqueados
            </span>
          </div>
          <ul className="mt-1.5 space-y-0.5">
            {contents.map((content) => (
              <li key={content.itemId} className="text-[10px] font-medium text-emerald-50/90">
                • {content.label}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="my-2.5 rounded-xl border border-fuchsia-300/25 bg-fuchsia-500/10 px-3 py-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-fuchsia-100">
            <span className="inline-flex items-center gap-1">
              <UserRound size={11} className="text-fuchsia-300" /> {bundle.avatarName}
            </span>
            <span className="inline-flex items-center gap-1">
              <Palette size={11} className="text-cyan-300" /> {bundle.themeName}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Coins size={11} /> +{formatCoins(coinsReward)} moedas
            </span>
          </div>
          <ul className="mt-1.5 space-y-0.5">
            {contents.map((content) => (
              <li key={content.itemId} className="text-[10px] text-cyan-100/85">
                • {content.label}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 border-t border-white/10 pt-1.5 text-[9px] font-semibold text-cyan-200/85">
            Depois do resgate, atualiza para {bundle.repeatVideosRequired} vídeos (apenas moedas e itens).
          </p>
        </div>
      )}

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-cyan-100/80">
          <span>{initialClaimed ? 'Ciclo atualizado' : 'Sequência inicial'}</span>
          <span>
            {clampedVideos}/{required} vídeos
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all ${
              initialClaimed
                ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                : 'bg-gradient-to-r from-cyan-400 to-fuchsia-400'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="flex gap-2">
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            disabled={isBusy}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-[10px] font-black text-white disabled:opacity-40 cursor-pointer"
          >
            DEPOIS
          </button>
        )}
        <button
          type="button"
          onClick={() => onWatch(bundle.id)}
          disabled={isBusy}
          className={`flex-1 rounded-xl border px-2 py-2.5 text-[10px] font-black text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
            initialClaimed
              ? 'border-emerald-200/40 bg-gradient-to-r from-emerald-600 to-cyan-700'
              : 'border-cyan-200/40 bg-gradient-to-r from-cyan-700 to-indigo-700'
          }`}
        >
          <Play size={12} className="mr-1 inline fill-current" />
          {isActiveBundle ? 'AGUARDE...' : `ASSISTIR VÍDEO ${Math.min(clampedVideos + 1, required)}/${required}`}
        </button>
      </div>
    </article>
  );
};
