import React, { useState } from 'react';
import {
  ArrowLeft,
  Lock,
  Check,
  Star,
  Coins,
  Sparkles,
  Palette,
  Compass,
  ChevronDown,
  ChevronUp,
  Globe,
  Trees,
} from 'lucide-react';
import { CoinPill } from './CoinPill';
import { CHAPTERS, ChapterData } from '../data/chapters';
import { Mission } from '../data/missions';
import { PLANETA_TERRA_MISSIONS, PLANETA_TERRA_START_LEVEL } from '../data/planetEarthMissions';
import { PLANETA_NATUREZA_MISSIONS, PLANETA_NATUREZA_START_LEVEL } from '../data/planetNatureMissions';
import { PalavrasEspaciaisPanel } from './PalavrasEspaciaisPanel';

interface ChaptersViewProps {
  currentLevel: number;
  completedLevels: Record<number, { stars: number; time: number }>;
  coins: number;
  onGoBack: () => void;
  onSelectLevel: (lvl: number) => void;
  onOpenBackgroundSelector?: () => void;
  globalMissions?: Mission[];
  chapterMissions?: Mission[];
  currentChapter?: ChapterData;
  onClaimMission?: (missionId: string, isChapterMission?: boolean) => void;
}

export const ChaptersView: React.FC<ChaptersViewProps> = ({
  currentLevel,
  completedLevels,
  coins,
  onGoBack,
  onSelectLevel,
  onOpenBackgroundSelector,
  globalMissions = [],
  chapterMissions = [],
  currentChapter,
  onClaimMission
}) => {
  const spaceChapters = CHAPTERS.filter(chapter => chapter.id <= 9);
  const earthCompletedCount = PLANETA_TERRA_MISSIONS.filter(mission => Boolean(completedLevels[mission.level])).length;
  const natureCompletedCount = PLANETA_NATUREZA_MISSIONS.filter(mission => Boolean(completedLevels[mission.level])).length;
  const defaultSpaceChapter =
    spaceChapters.find(chapter => currentLevel >= chapter.startLevel && currentLevel <= chapter.endLevel) ??
    spaceChapters[spaceChapters.length - 1];

  const [isPalavrasOpen, setIsPalavrasOpen] = useState<boolean>(false);
  const [isPlanetaTerraOpen, setIsPlanetaTerraOpen] = useState<boolean>(false);
  const [isNaturezaOpen, setIsNaturezaOpen] = useState<boolean>(false);
  const [expandedChapterId, setExpandedChapterId] = useState<number | null>(
    () => defaultSpaceChapter?.id ?? 1
  );
  const [showMissionsSection, setShowMissionsSection] = useState<boolean>(false);

  const hasMissions = Boolean(
    currentChapter && currentChapter.id <= 9 && onClaimMission && (chapterMissions.length > 0 || globalMissions.length > 0)
  );
  const hasUnclaimedMissions =
    chapterMissions.some(m => m.currentProgress >= m.targetProgress && !m.isClaimed) ||
    globalMissions.some(m => m.currentProgress >= m.targetProgress && !m.isClaimed);

  const completedSpaceTotal = Object.keys(completedLevels || {}).filter(level => Number(level) <= 256).length;
  const totalCampaignLevels = spaceChapters[spaceChapters.length - 1]?.endLevel || 256;

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-start pb-[calc(4rem+env(safe-area-inset-bottom))] overflow-y-auto">
      {/* Top Header: Mundos do Universo */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 shrink-0 sticky top-0 bg-slate-900/75 backdrop-blur-md z-30 border-b border-white/15">
        <div className="flex items-center gap-2">
          <button
            onClick={onGoBack}
            className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg border border-white/40 active:scale-95 transition-transform cursor-pointer"
            title="Voltar ao Início"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          {onOpenBackgroundSelector && (
            <button
              onClick={onOpenBackgroundSelector}
              className="w-10 h-10 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 text-slate-950 flex items-center justify-center shadow-lg border border-white/40 active:scale-95 transition-transform cursor-pointer"
              title="Escolher Cenários e Fundos do Jogo"
            >
              <Palette className="w-5 h-5 stroke-[2.2]" />
            </button>
          )}
        </div>

        <h1 className="font-display font-black text-sm text-white uppercase tracking-wider">
          Mundos do Universo
        </h1>

        <CoinPill coins={coins} onOpenRewardBoxes={() => {}} />
      </header>

      {/* Conteúdo de Mundos do Universo */}
      <main className="w-full max-w-md mx-auto px-4 space-y-3 pt-4">
        {/* 1. Aba / Botão: Palavras Espaciais */}
        <button
          type="button"
          onClick={() => {
            setIsPalavrasOpen(prev => {
              const next = !prev;
              if (next) {
                setIsPlanetaTerraOpen(false);
                setIsNaturezaOpen(false);
              }
              return next;
            });
          }}
          className={`w-full text-left rounded-2xl p-3.5 border transition-all shadow-xl cursor-pointer relative ${
            isPalavrasOpen
              ? 'bg-gradient-to-r from-sky-950/95 via-slate-900/95 to-indigo-950/95 border-sky-400/70'
              : 'bg-slate-900/90 hover:bg-slate-900 border-white/25 hover:border-sky-400/60'
          }`}
        >
          {hasUnclaimedMissions && (
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping absolute -top-1 -right-1" />
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 via-cyan-400 to-amber-400 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Sparkles className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-black text-sm sm:text-base text-white tracking-wide uppercase truncate">
                    Mundo 1 · Palavras Espaciais
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-300 text-[10px] font-bold shrink-0">
                    {spaceChapters.length} Capítulos
                  </span>
                </div>
                <p className="text-[11px] text-sky-200/80 truncate mt-0.5">
                  Fases 1–256 · 9 capítulos da jornada espacial
                </p>
              </div>
            </div>

            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-display font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow">
              <span>{isPalavrasOpen ? 'Fechar' : 'Abrir'}</span>
              {isPalavrasOpen ? (
                <ChevronUp className="w-3.5 h-3.5 stroke-[3]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-white/65 font-semibold">
              <span>Progresso da Campanha</span>
              <span className="font-mono text-amber-300">
                {completedSpaceTotal} / {totalCampaignLevels} fases
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-400 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((completedSpaceTotal / totalCampaignLevels) * 100))}%`
                }}
              />
            </div>
          </div>
        </button>

        {/* Conteúdo expandido ao clicar em Palavras Espaciais */}
        {isPalavrasOpen && (
          <section className="w-full rounded-2xl bg-slate-950/75 backdrop-blur-md border border-sky-400/30 p-3 space-y-2.5 shadow-2xl animate-fadeIn">
            {/* Lista compacta de todos os Capítulos */}
            <div className="space-y-2">
              {spaceChapters.map(chapter => {
                const isChapterUnlocked = currentLevel >= chapter.startLevel;
                const isChapterCompleted = currentLevel > chapter.endLevel;
                const isExpanded = expandedChapterId === chapter.id;

                const chapterLevels: number[] = [];
                for (let lvl = chapter.startLevel; lvl <= chapter.endLevel; lvl++) {
                  chapterLevels.push(lvl);
                }

                let starsCount = 0;
                let doneCount = 0;
                chapterLevels.forEach(l => {
                  if (completedLevels[l]) {
                    doneCount += 1;
                    starsCount += completedLevels[l].stars;
                  }
                });

                return (
                  <div
                    key={chapter.id}
                    className={`w-full rounded-xl border transition-all overflow-hidden ${
                      isExpanded
                        ? 'bg-slate-900/95 border-sky-400/50 shadow-lg'
                        : 'bg-slate-900/75 border-white/15 hover:border-white/30'
                    } ${!isChapterUnlocked ? 'opacity-70' : ''}`}
                  >
                    {/* Linha compacta do Capítulo */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChapterId(prev => (prev === chapter.id ? null : chapter.id))
                      }
                      className="w-full p-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-display font-black text-xs shadow shrink-0"
                          style={{ backgroundColor: chapter.accentColor }}
                        >
                          {isChapterCompleted ? (
                            <Check className="w-4 h-4 stroke-[3]" />
                          ) : !isChapterUnlocked ? (
                            <Lock className="w-4 h-4" />
                          ) : (
                            chapter.id
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                              {chapter.title}
                            </span>
                            <span className="text-[10px] text-white/40">·</span>
                            <span className="text-[10px] text-sky-200/80 truncate">
                              Fases {chapter.startLevel}–{chapter.endLevel}
                            </span>
                          </div>
                          <h3 className="font-display font-black text-xs sm:text-sm text-white truncate">
                            {chapter.subtitle}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div className="text-[10px] font-mono font-bold text-sky-300">
                            {doneCount}/{chapterLevels.length}
                          </div>
                          {starsCount > 0 ? (
                            <div className="flex items-center justify-end gap-0.5 text-[10px] text-amber-300 font-bold">
                              <Star className="w-2.5 h-2.5 fill-amber-300" />
                              <span>{starsCount}</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-0.5 text-[10px] text-amber-300/80 font-mono">
                              <Coins className="w-2.5 h-2.5" />
                              <span>+{chapter.rewardCoins}</span>
                            </div>
                          )}
                        </div>

                        <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white/80">
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Grade compacta de fases (exibida somente para o capítulo aberto) */}
                    {isExpanded && (
                      <div className="px-2.5 pb-2.5 pt-1 border-t border-white/10 space-y-2 animate-fadeIn">
                        <div className="flex items-center justify-between text-[10px] text-white/65 px-0.5">
                          <span className="truncate">{chapter.biome}</span>
                          <span className="text-amber-300 font-semibold shrink-0">
                            Bônus: +{chapter.rewardCoins} moedas
                          </span>
                        </div>

                        <div className="grid grid-cols-6 gap-1.5 max-h-[175px] overflow-y-auto p-0.5 scrollbar-thin">
                          {chapterLevels.map(lvl => {
                            const isCompleted = !!completedLevels[lvl];
                            const isCurrent = lvl === currentLevel;
                            const isUnlocked = isCompleted || lvl <= currentLevel;

                            return (
                              <button
                                key={lvl}
                                onClick={() => isUnlocked && onSelectLevel(lvl)}
                                disabled={!isUnlocked}
                                className={`h-9 rounded-lg font-display font-black text-xs flex items-center justify-center gap-0.5 shadow-sm transition-all ${
                                  isCurrent
                                    ? 'bg-blue-600 text-white border border-amber-300 ring-2 ring-amber-400/50 active:scale-95 cursor-pointer'
                                    : isCompleted
                                    ? 'bg-emerald-600/90 text-white border border-emerald-400/60 active:scale-95 cursor-pointer'
                                    : isUnlocked
                                    ? 'bg-sky-600/80 text-white border border-sky-400/50 active:scale-95 cursor-pointer'
                                    : 'bg-slate-800/80 text-slate-500 border border-white/10 cursor-not-allowed'
                                }`}
                              >
                                {isCompleted ? (
                                  <>
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    <span className="text-[10px]">{lvl}</span>
                                  </>
                                ) : !isUnlocked ? (
                                  <Lock className="w-3 h-3" />
                                ) : (
                                  lvl
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Seção compacta e expansível de Jornada & Missões */}
            {hasMissions && currentChapter && onClaimMission && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowMissionsSection(prev => !prev)}
                  className="w-full p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 border border-amber-400/35 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors relative"
                >
                  {hasUnclaimedMissions && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping absolute -top-0.5 -right-0.5" />
                  )}
                  <div className="flex items-center gap-2 min-w-0">
                    <Compass className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="font-display font-black text-xs text-white uppercase tracking-wide truncate">
                      Jornada & Missões
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 shrink-0">
                    <span>{showMissionsSection ? 'Ocultar' : 'Abrir'}</span>
                    {showMissionsSection ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>

                {showMissionsSection && (
                  <div className="mt-2.5 animate-fadeIn">
                    <PalavrasEspaciaisPanel
                      globalMissions={globalMissions}
                      chapterMissions={chapterMissions}
                      currentChapter={currentChapter}
                      onClaimMission={onClaimMission}
                      onStartPlaying={() => onSelectLevel(currentLevel)}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 2. Aba / Botão abaixo de Palavras Espaciais: Planeta Terra */}
        <button
          type="button"
          onClick={() => {
            setIsPlanetaTerraOpen(prev => {
              const next = !prev;
              if (next) {
                setIsPalavrasOpen(false);
                setIsNaturezaOpen(false);
              }
              return next;
            });
          }}
          className={`w-full text-left rounded-2xl p-3.5 border transition-all shadow-xl cursor-pointer relative ${
            isPlanetaTerraOpen
              ? 'bg-gradient-to-r from-emerald-950/95 via-slate-900/95 to-teal-950/95 border-emerald-400/70'
              : 'bg-slate-900/90 hover:bg-slate-900 border-white/25 hover:border-emerald-400/60'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-400 to-sky-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Globe className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-black text-sm sm:text-base text-white tracking-wide uppercase truncate">
                  Mundo 2 · Planeta Terra
                </h2>
                <p className="text-[11px] text-emerald-200/80 truncate mt-0.5">
                  100 missões para explorar a geografia do nosso planeta
                </p>
              </div>
            </div>

            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-display font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow">
              <span>{isPlanetaTerraOpen ? 'Fechar' : 'Abrir'}</span>
              {isPlanetaTerraOpen ? (
                <ChevronUp className="w-3.5 h-3.5 stroke-[3]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />
              )}
            </div>
          </div>
        </button>

        {/* Conteúdo expandido: 100 missões exclusivas do Planeta Terra */}
        {isPlanetaTerraOpen && (
          <section className="w-full rounded-2xl bg-slate-950/80 backdrop-blur-md border border-emerald-400/30 p-3.5 space-y-3 shadow-2xl animate-fadeIn">
            <header className="rounded-xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 border border-emerald-300/25 p-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/35 flex items-center justify-center text-emerald-300">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-black text-sm text-white">Mundo 2 · Planeta Terra</h3>
                  <p className="text-[10px] text-emerald-100/75">100 missões · 600 palavras exclusivas</p>
                </div>
                <strong className="text-xs font-mono text-emerald-300">{earthCompletedCount}/100</strong>
              </div>
              <div className="mt-3 h-2 rounded-full bg-black/40 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300 transition-all duration-500"
                  style={{ width: `${earthCompletedCount}%` }}
                />
              </div>
              {currentLevel < PLANETA_TERRA_START_LEVEL && (
                <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/70">
                  Conclua as 256 fases da jornada espacial para liberar a primeira missão terrestre.
                </p>
              )}
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[620px] overflow-y-auto pr-1">
              {PLANETA_TERRA_MISSIONS.map((mission) => {
                const lvl = mission.level;
                const isCompleted = Boolean(completedLevels[lvl]);
                const isCurrent = lvl === currentLevel;
                const isUnlocked = isCompleted || lvl <= currentLevel;

                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => isUnlocked && onSelectLevel(lvl)}
                    disabled={!isUnlocked}
                    aria-label={`Missão ${mission.id}: ${mission.title} — ${isCompleted ? 'concluída' : isCurrent ? 'atual' : isUnlocked ? 'disponível' : 'bloqueada'}`}
                    className={`w-full min-w-0 rounded-xl border p-3 text-left transition-all ${isCurrent
                      ? 'bg-emerald-900/70 border-amber-300/80 ring-2 ring-amber-400/30 shadow-lg shadow-emerald-950/50'
                      : isCompleted
                      ? 'bg-emerald-950/65 border-emerald-400/45'
                      : isUnlocked
                      ? 'bg-slate-900/90 border-teal-400/35 hover:border-emerald-300/70'
                      : 'bg-slate-950/70 border-white/10 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-black tracking-[0.14em] uppercase text-emerald-300">
                        Missão {String(mission.id).padStart(2, '0')} · Fase {lvl}
                      </span>
                      {isCompleted ? (
                        <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                      ) : isUnlocked ? (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrent ? 'bg-amber-300 animate-pulse' : 'bg-sky-300'}`} />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </div>
                    <strong className="block mt-1 text-xs font-display font-black text-white leading-snug">
                      {mission.title}
                    </strong>
                    <span className="block mt-1 text-[10px] text-emerald-100/65 leading-snug">
                      {mission.area}
                    </span>
                    <span className="block mt-2 text-[9px] text-white/45">
                      {mission.words.length} palavras · {isCompleted ? 'Concluída' : isCurrent ? 'Sua missão atual' : isUnlocked ? 'Disponível para jogar' : 'Bloqueada'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. Aba / Botão: Mundo 3 — Natureza */}
        <button
          type="button"
          onClick={() => {
            setIsNaturezaOpen(prev => {
              const next = !prev;
              if (next) {
                setIsPalavrasOpen(false);
                setIsPlanetaTerraOpen(false);
              }
              return next;
            });
          }}
          className={`w-full text-left rounded-2xl p-3.5 border transition-all shadow-xl cursor-pointer relative ${
            isNaturezaOpen
              ? 'bg-gradient-to-r from-lime-950/95 via-green-950/95 to-emerald-950/95 border-lime-400/70'
              : 'bg-slate-900/90 hover:bg-slate-900 border-white/25 hover:border-lime-400/60'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-lime-300 via-green-400 to-emerald-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Trees className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-black text-sm sm:text-base text-white tracking-wide uppercase truncate">
                  Mundo 3 · Natureza
                </h2>
                <p className="text-[11px] text-lime-200/80 truncate mt-0.5">
                  100 missões sobre ecologia, biomas e vida natural
                </p>
              </div>
            </div>
            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-lime-300 to-green-400 text-slate-950 font-display font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow">
              <span>{isNaturezaOpen ? 'Fechar' : 'Abrir'}</span>
              {isNaturezaOpen ? <ChevronUp className="w-3.5 h-3.5 stroke-[3]" /> : <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
          </div>
        </button>

        {/* Conteúdo expandido: 100 missões jogáveis do Mundo 3 — Natureza */}
        {isNaturezaOpen && (
          <section className="w-full rounded-2xl bg-slate-950/80 backdrop-blur-md border border-lime-400/30 p-3.5 space-y-3 shadow-2xl animate-fadeIn">
            <header className="rounded-xl bg-gradient-to-br from-lime-950 via-green-950 to-slate-950 border border-lime-300/25 p-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-lime-400/15 border border-lime-300/35 flex items-center justify-center text-lime-300">
                  <Trees className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-black text-sm text-white">Mundo 3 · Natureza</h3>
                  <p className="text-[10px] text-lime-100/75">100 missões · 600 palavras</p>
                </div>
                <strong className="text-xs font-mono text-lime-300">{natureCompletedCount}/100</strong>
              </div>
              <div className="mt-3 h-2 rounded-full bg-black/40 overflow-hidden border border-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-lime-400 via-green-300 to-emerald-300 transition-all duration-500" style={{ width: `${natureCompletedCount}%` }} />
              </div>
              {currentLevel < PLANETA_NATUREZA_START_LEVEL && (
                <p className="mt-2 text-[10px] leading-relaxed text-lime-100/70">
                  Conclua as 100 missões do Planeta Terra (fases 257–356) para liberar a primeira missão da Natureza.
                </p>
              )}
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[620px] overflow-y-auto pr-1">
              {PLANETA_NATUREZA_MISSIONS.map(mission => {
                const lvl = mission.level;
                const isCompleted = Boolean(completedLevels[lvl]);
                const isCurrent = lvl === currentLevel;
                const isUnlocked = isCompleted || lvl <= currentLevel;

                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => isUnlocked && onSelectLevel(lvl)}
                    disabled={!isUnlocked}
                    aria-label={`Missão ${mission.id}: ${mission.title} — ${isCompleted ? 'concluída' : isCurrent ? 'atual' : isUnlocked ? 'disponível' : 'bloqueada'}`}
                    className={`w-full min-w-0 rounded-xl border p-3 text-left transition-all ${
                      isCurrent
                        ? 'bg-lime-900/70 border-amber-300/80 ring-2 ring-amber-400/30 shadow-lg shadow-green-950/50'
                        : isCompleted
                        ? 'bg-green-950/65 border-lime-400/45'
                        : isUnlocked
                        ? 'bg-slate-900/90 border-green-400/35 hover:border-lime-300/70'
                        : 'bg-slate-950/70 border-white/10 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-black tracking-[0.14em] uppercase text-lime-300">
                        Missão {String(mission.id).padStart(2, '0')} · Fase {lvl}
                      </span>
                      {isCompleted ? (
                        <Check className="w-4 h-4 text-lime-300 shrink-0" />
                      ) : isUnlocked ? (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrent ? 'bg-amber-300 animate-pulse' : 'bg-lime-300'}`} />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </div>
                    <strong className="block mt-1 text-xs font-display font-black text-white leading-snug">
                      {mission.title}
                    </strong>
                    <span className="block mt-1 text-[10px] text-lime-100/65 leading-snug">
                      {mission.area}
                    </span>
                    <span className="block mt-2 text-[9px] text-white/45">
                      {mission.words.length} palavras · {isCompleted ? 'Concluída' : isCurrent ? 'Sua missão atual' : isUnlocked ? 'Disponível para jogar' : 'Bloqueada'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
