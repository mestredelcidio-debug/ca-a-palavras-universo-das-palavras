import React, { useState, useEffect, useMemo } from 'react';
import {
  Check,
  Coins,
  Award,
  Sparkles,
  Flame,
  Compass,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Mission } from '../data/missions';
import { ChapterData } from '../data/chapters';
import MissionJourney, { MissionStage } from './MissionJourney';

interface PalavrasEspaciaisPanelProps {
  globalMissions: Mission[];
  chapterMissions: Mission[];
  currentChapter: ChapterData;
  onClaimMission: (missionId: string, isChapterMission?: boolean) => void;
  onStartPlaying?: () => void;
}

const STAGES_PER_PAGE = 7;

export const PalavrasEspaciaisPanel: React.FC<PalavrasEspaciaisPanelProps> = ({
  globalMissions,
  chapterMissions,
  currentChapter,
  onClaimMission,
  onStartPlaying,
}) => {
  const [journeyPage, setJourneyPage] = useState<number>(0);
  const [selectedStageInfo, setSelectedStageInfo] = useState<Mission | null>(null);
  const [showChapterList, setShowChapterList] = useState<boolean>(false);
  const [showGlobalList, setShowGlobalList] = useState<boolean>(false);

  const currentMissionIndex = useMemo(() => {
    const idx = chapterMissions.findIndex(
      m => m.currentProgress < m.targetProgress || !m.isClaimed
    );
    return idx >= 0 ? idx : Math.max(0, chapterMissions.length - 1);
  }, [chapterMissions]);

  const totalPages = Math.max(1, Math.ceil(chapterMissions.length / STAGES_PER_PAGE));

  useEffect(() => {
    setJourneyPage(Math.floor(currentMissionIndex / STAGES_PER_PAGE));
    setSelectedStageInfo(chapterMissions[currentMissionIndex] || null);
  }, [currentMissionIndex, chapterMissions]);

  const handleClaim = (mission: Mission, isChapter: boolean) => {
    try {
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a855f7'],
      });
    } catch {
      // Ignore
    }
    onClaimMission(mission.id, isChapter);
  };

  const pageStart = journeyPage * STAGES_PER_PAGE;
  const pageMissions = chapterMissions.slice(pageStart, pageStart + STAGES_PER_PAGE);

  const journeyStages: MissionStage[] = pageMissions.map((m, idx) => ({
    id: m.id,
    title: `${m.missionNumber || pageStart + idx + 1}. ${m.title}`,
    subtitle: `${Math.min(m.currentProgress, m.targetProgress)}/${m.targetProgress}${m.rewardCoins > 0 ? ` · marco +${m.rewardCoins} moedas` : ''}`,
    icon: '✦',
    isReadyToClaim: m.currentProgress >= m.targetProgress && !m.isClaimed,
  }));

  const completedStageIds = chapterMissions
    .filter(m => m.currentProgress >= m.targetProgress && m.isClaimed)
    .map(m => m.id);

  const currentStageId =
    chapterMissions[currentMissionIndex]?.id ?? pageMissions[0]?.id ?? '';

  const totalCompletedChapter = chapterMissions.filter(
    m => m.currentProgress >= m.targetProgress
  ).length;

  const totalCompletedGlobal = globalMissions.filter(
    m => m.currentProgress >= m.targetProgress
  ).length;

  const handleSelectJourneyStage = (stage: MissionStage) => {
    const targetMission = chapterMissions.find(m => m.id === stage.id);
    if (!targetMission) return;

    setSelectedStageInfo(targetMission);

    if (targetMission.currentProgress >= targetMission.targetProgress && !targetMission.isClaimed) {
      handleClaim(targetMission, true);
    }
  };

  const renderMissionCard = (m: Mission, idx: number, isChapter: boolean) => {
    const isReadyToClaim = m.currentProgress >= m.targetProgress && !m.isClaimed;
    const isClaimed = m.isClaimed;
    const percent = Math.min(Math.round((m.currentProgress / m.targetProgress) * 100), 100);

    return (
      <div
        key={m.id}
        className={`p-3 rounded-2xl border transition-all ${
          isReadyToClaim
            ? 'bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-teal-500/25 border-amber-400 shadow-lg shadow-amber-500/10'
            : isClaimed
            ? 'bg-emerald-950/25 border-emerald-500/30 opacity-75'
            : 'bg-slate-900/80 border-white/15 hover:border-white/25'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-white/10 text-[10px] font-black text-sky-300 flex items-center justify-center shrink-0">
                {m.missionNumber || idx + 1}
              </span>
              <h4 className="font-display font-black text-xs sm:text-sm text-white truncate">
                {m.title}
              </h4>
            </div>
            <p className="text-[11px] text-white/70 leading-snug mt-0.5 pl-6">
              {m.description}
            </p>
          </div>

          <div className="flex items-center gap-1 px-2 py-0.5 rounded-xl bg-amber-400/20 text-amber-300 text-xs font-black shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span>{m.rewardCoins > 0 ? `+${m.rewardCoins}` : "SEM BÔNUS"}</span>
          </div>
        </div>

        <div className="mt-2 pl-6 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-white/60 font-bold">
            <span>Progresso</span>
            <span className="font-mono text-sky-300">
              {Math.min(m.currentProgress, m.targetProgress)} / {m.targetProgress} ({percent}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-white/10 relative">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isReadyToClaim
                  ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                  : 'bg-gradient-to-r from-sky-500 to-cyan-400'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="mt-2.5 flex justify-end pl-6">
          {isReadyToClaim ? (
            <button
              onClick={() => handleClaim(m, isChapter)}
              className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 hover:brightness-105 active:scale-95 text-slate-950 font-display font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
              <span>{m.rewardCoins > 0 ? `RESGATAR (+${m.rewardCoins} MOEDAS)` : "CONCLUIR MISSÃO"}</span>
            </button>
          ) : isClaimed ? (
            <div className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>Missão Concluída</span>
            </div>
          ) : (
            <div className="text-[10px] font-bold text-sky-200/60">
              <span>Em andamento</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-3 text-white">
      {/* Paginação de blocos de 7 etapas */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-slate-900/80 border border-white/15">
          <button
            onClick={() => setJourneyPage(p => Math.max(0, p - 1))}
            disabled={journeyPage === 0}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            title="Etapas anteriores"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-[11px] font-bold text-amber-300 tracking-wide">
            Etapas {pageStart + 1} a {Math.min(pageStart + STAGES_PER_PAGE, chapterMissions.length)} de {chapterMissions.length}
          </span>

          <button
            onClick={() => setJourneyPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={journeyPage >= totalPages - 1}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            title="Próximas etapas"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mapa da Jornada */}
      <MissionJourney
        stages={journeyStages}
        currentStageId={currentStageId}
        completedStageIds={completedStageIds}
        onSelectStage={handleSelectJourneyStage}
        eyebrow={`CAPÍTULO ${currentChapter.id} · ${currentChapter.biome.toUpperCase()}`}
        heading={`Palavras Espaciais · ${currentChapter.subtitle}`}
        description="Todas as missões da sua jornada em um só lugar."
        totalCount={chapterMissions.length}
        completedCount={totalCompletedChapter}
      />

      {selectedStageInfo && (
        <div className="p-3 rounded-2xl bg-slate-950/90 border border-sky-400/30 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-display font-black text-white truncate">
              {selectedStageInfo.missionNumber}. {selectedStageInfo.title}
            </div>
            <div className="text-[11px] text-sky-200/80 truncate">
              {selectedStageInfo.description}
            </div>
          </div>
          {selectedStageInfo.currentProgress >= selectedStageInfo.targetProgress &&
          !selectedStageInfo.isClaimed ? (
            <button
              onClick={() => handleClaim(selectedStageInfo, true)}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-display font-black text-[11px] cursor-pointer"
            >
              {selectedStageInfo.rewardCoins > 0 ? `RESGATAR +${selectedStageInfo.rewardCoins}` : "CONCLUIR"}
            </button>
          ) : !selectedStageInfo.isClaimed && onStartPlaying ? (
            <button
              onClick={onStartPlaying}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 font-display font-black text-[11px] transition-all cursor-pointer"
            >
              JOGAR
            </button>
          ) : (
            <span className="shrink-0 px-2.5 py-1 rounded-xl bg-amber-400/15 text-amber-300 font-mono text-[11px] font-bold">
              +{selectedStageInfo.rewardCoins} moedas
            </span>
          )}
        </div>
      )}

      {/* Missões do Capítulo (expansível) */}
      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={() => setShowChapterList(prev => !prev)}
          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-sky-950/80 via-blue-900/60 to-slate-900/90 border border-sky-400/35 flex items-center justify-between gap-2 cursor-pointer hover:border-sky-300/60 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="text-xs font-bold text-white truncate">
              Missões de {currentChapter.subtitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-300 font-mono text-[10px] font-black">
              {totalCompletedChapter} / {chapterMissions.length}
            </span>
            {showChapterList ? (
              <ChevronUp className="w-4 h-4 text-sky-300" />
            ) : (
              <ChevronDown className="w-4 h-4 text-sky-300" />
            )}
          </div>
        </button>

        {showChapterList && (
          <div className="space-y-2 animate-fadeIn">
            {chapterMissions.map((m, idx) => renderMissionCard(m, idx, true))}
          </div>
        )}
      </div>

      {/* Metas Globais (expansível) */}
      <div className="space-y-2 pt-0.5">
        <button
          type="button"
          onClick={() => setShowGlobalList(prev => !prev)}
          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-950/70 via-slate-900/85 to-slate-900/90 border border-amber-400/35 flex items-center justify-between gap-2 cursor-pointer hover:border-amber-300/60 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-bold text-white truncate">
              Metas Globais do Universo
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-mono text-[10px] font-black flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              {totalCompletedGlobal} / {globalMissions.length}
            </span>
            {showGlobalList ? (
              <ChevronUp className="w-4 h-4 text-amber-300" />
            ) : (
              <ChevronDown className="w-4 h-4 text-amber-300" />
            )}
          </div>
        </button>

        {showGlobalList && (
          <div className="space-y-2 animate-fadeIn">
            {globalMissions.map((m, idx) => renderMissionCard(m, idx, false))}
          </div>
        )}
      </div>
    </div>
  );
};
