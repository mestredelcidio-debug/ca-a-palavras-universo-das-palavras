import React, { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { HomeView } from '../../components/HomeView';
import { GameView } from '../../components/GameView';
import { ChaptersView } from '../../components/ChaptersView';
import { SettingsModal } from '../../components/SettingsModal';
import { ProfileModal } from '../../components/ProfileModal';
import { DailyHubModal } from '../../components/DailyHubModal';
import { MissionsModal } from '../../components/MissionsModal';
import { ChapterRewardModal } from '../../components/ChapterRewardModal';
import { VictoryModal } from '../../components/VictoryModal';
import { RewardBoxesModal } from '../../components/RewardBoxesModal';
import { FullShopModal } from '../../components/FullShopModal';
import { BackgroundSelectorModal } from '../../components/BackgroundSelectorModal';
import { CHAPTERS, ChapterData, getChapterForLevel } from '../../data/chapters';
import { Difficulty, GameSettings, PuzzleData, UserProfile } from '../../types/game';
import {
  loadClaimedChapters,
  loadGameSettings,
  loadSavedChapterMissionsMap,
  loadSavedGlobalMissions,
  loadUserProfile,
  normalizeStoredProfile,
  saveChapterMissionsMap,
  saveClaimedChapters,
  saveGameSettings,
  saveGlobalMissions,
  saveUserProfile,
  touchProfileTimestamp,
} from '../../utils/storage';
import {
  VideoBundleProgress,
  VideoBundleWatchResult,
  applyVideoBundleReward,
  loadVideoBundleProgress,
  resolveVideoBundleStep,
  saveVideoBundleProgress,
} from '../../utils/videoBundleProgress';
import { generatePuzzle } from '../../utils/puzzleGenerator';
import { playVictoryFanfare, playHintSparkle, toggleAmbientMusic } from '../../utils/audio';
import { Mission, advanceMissionTier, generateChapterMissions } from '../../data/missions';
import { isGiftAvailableToday } from '../../data/dailyGifts';
import { GAME_MODES, GameModeDefinition, ConsumableItem } from '../../data/gameModes';
import { GameModesModal } from '../../components/GameModesModal';
import { getNatureBackgroundById } from '../../data/natureBackgrounds';
import { SHOP_BUNDLES, VIDEO_REWARD_BUNDLES } from '../../data/shopBundles';
import { trackMetaAppEvent, trackMetaAppOpen } from '../../services/metaAppEvents';
import { AdManager } from '../../services/AdManager';
import { isPlaygamaWeb, shouldUseAdMob } from '../../utils/platform';
import { playgamaService } from '../../services/playgamaService';

const MAX_CAMPAIGN_LEVEL = 456;

export const UniversoGameApp: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());

  useEffect(() => {
    trackMetaAppOpen();
  }, []);

  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());

  useEffect(() => {
    toggleAmbientMusic(settings.musicEnabled, settings.musicVolume ?? 0.18);
  }, [settings.musicEnabled, settings.musicVolume]);
  const [globalMissions, setGlobalMissions] = useState<Mission[]>(() => loadSavedGlobalMissions());
  const [chapterMissionsMap, setChapterMissionsMap] = useState<Record<number, Mission[]>>(() =>
    loadSavedChapterMissionsMap()
  );
  const [claimedChapters, setClaimedChapters] = useState<number[]>(() => loadClaimedChapters());
  const [videoBundleProgress, setVideoBundleProgress] = useState<VideoBundleProgress>(() =>
    loadVideoBundleProgress()
  );
  const videoBundleProgressRef = useRef<VideoBundleProgress>(videoBundleProgress);
  const isWatchingVideoBundleRef = useRef<boolean>(false);
  const playgamaStateLoadedRef = useRef<boolean>(false);
  useEffect(() => {
    videoBundleProgressRef.current = videoBundleProgress;
    saveVideoBundleProgress(videoBundleProgress);
  }, [videoBundleProgress]);

  // Navigation tab: 'home' | 'game' | 'chapters' | 'shop'
  const [currentTab, setCurrentTab] = useState<'home' | 'game' | 'chapters' | 'shop'>('home');
  const [isAdPaused, setIsAdPaused] = useState<boolean>(false);
  const [isGameViewActive, setIsGameViewActive] = useState<boolean>(true);
  const playgamaEnabled = isPlaygamaWeb();
  const adMobEnabled = shouldUseAdMob();

  useEffect(() => {
    if (!playgamaEnabled) return;
    const unsubscribePause = playgamaService.subscribeAdPause((paused) => {
      setIsAdPaused(paused);
    });
    let cancelled = false;
    void playgamaService.init().then((ready) => {
      if (!cancelled && ready) {
        playgamaService.gameLoadingFinished();
      }
    });
    return () => {
      cancelled = true;
      unsubscribePause();
      playgamaService.gameplayStop();
    };
  }, [playgamaEnabled]);

  useEffect(() => {
    if (!adMobEnabled) return;
    const ads = AdManager.getInstance();
    if (currentTab === 'home') void ads.loadBanner();
    else void ads.hideBanner();
    return () => {
      void ads.hideBanner();
    };
  }, [adMobEnabled, currentTab]);

  const [activeLevel, setActiveLevel] = useState<number>(profile.currentLevel || 1);
  const [gameSessionId, setGameSessionId] = useState<number>(0);
  const [activeSelectedLevel, setActiveSelectedLevel] = useState<number>(profile.currentLevel || 1);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [selectedGameMode, setSelectedGameMode] = useState<GameModeDefinition>(() => GAME_MODES[0]);
  const [activeGameMode, setActiveGameMode] = useState<GameModeDefinition | null>(null);

  const [currentChapter, setCurrentChapter] = useState<ChapterData>(() =>
    getChapterForLevel(profile.currentLevel || 1)
  );

  const [puzzle, setPuzzle] = useState<PuzzleData>(() => {
    const lvl = profile.currentLevel || 1;
    const chap = getChapterForLevel(lvl);
    const seed = 1000 + lvl * 47;
    return generatePuzzle(chap.themeCategory, 'medium', seed, lvl);
  });

  const [currentLevelHintsUsed, setCurrentLevelHintsUsed] = useState<number>(0);

  // Modals state
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showDaily, setShowDaily] = useState<boolean>(false);
  const [showMissions, setShowMissions] = useState<boolean>(false);
  const [showGameModesModal, setShowGameModesModal] = useState<boolean>(false);
  const [showVictory, setShowVictory] = useState<boolean>(false);
  const [showRewardBoxes, setShowRewardBoxes] = useState<boolean>(false);
  const [showFullShop, setShowFullShop] = useState<boolean>(false);
  const [showBackgroundSelector, setShowBackgroundSelector] = useState<boolean>(false);
  const [newChapterRewardModal, setNewChapterRewardModal] = useState<ChapterData | null>(null);

  // Persist locally immediately on every change
  useEffect(() => {
    saveUserProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveGameSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveChapterMissionsMap(chapterMissionsMap);
  }, [chapterMissionsMap]);

  useEffect(() => {
    saveGlobalMissions(globalMissions);
  }, [globalMissions]);

  useEffect(() => {
    saveClaimedChapters(claimedChapters);
  }, [claimedChapters]);

  // Restore progress from Playgama storage when it is newer than the local profile.
  useEffect(() => {
    if (!playgamaEnabled) return;
    let cancelled = false;

    const syncProgress = async () => {
      const ready = await playgamaService.init();
      if (!ready) {
        playgamaStateLoadedRef.current = true;
        return;
      }

      const remote = await playgamaService.loadProgress<{
        version?: number;
        savedAt?: string;
        profile?: UserProfile;
        settings?: GameSettings;
        globalMissions?: Mission[];
        chapterMissionsMap?: Record<number, Mission[]>;
        claimedChapters?: number[];
        videoBundleProgress?: VideoBundleProgress;
      }>();

      if (cancelled) return;

      const hasLocalProgress =
        profile.currentLevel > 1 ||
        profile.coins > 0 ||
        profile.stars > 0 ||
        Object.keys(profile.completedLevels || {}).length > 0;
      const localUpdatedAt = Date.parse(profile.clientUpdatedAt || '') || 0;
      const remoteUpdatedAt = Date.parse(remote?.savedAt || remote?.profile?.clientUpdatedAt || '') || 0;
      const restoreRemote = Boolean(
        remote?.profile && (!hasLocalProgress || (localUpdatedAt > 0 && remoteUpdatedAt > localUpdatedAt))
      );

      if (restoreRemote && remote?.profile) {
        setProfile(normalizeStoredProfile(remote.profile));
        if (remote.settings) setSettings({ ...remote.settings, musicEnabled: remote.settings.musicEnabled ?? true, musicVolume: remote.settings.musicVolume ?? 0.18 });
        if (Array.isArray(remote.globalMissions)) setGlobalMissions(remote.globalMissions);
        if (remote.chapterMissionsMap && typeof remote.chapterMissionsMap === 'object') {
          setChapterMissionsMap(remote.chapterMissionsMap);
        }
        if (Array.isArray(remote.claimedChapters)) setClaimedChapters(remote.claimedChapters);
        if (remote.videoBundleProgress && typeof remote.videoBundleProgress === 'object') {
          setVideoBundleProgress(remote.videoBundleProgress);
          videoBundleProgressRef.current = remote.videoBundleProgress;
        }
      } else {
        if (!remote?.settings) {
          const language = (playgamaService.getLanguage() || '').toLowerCase().slice(0, 2);
          const supported = ['pt', 'en', 'fr', 'es', 'de', 'it', 'id', 'ru', 'pl', 'tr'];
          if (supported.includes(language)) {
            setSettings((current) => ({ ...current, language: language as GameSettings['language'] }));
          }
        }

        await playgamaService.saveProgress({
          version: 1,
          savedAt: new Date().toISOString(),
          profile,
          settings,
          globalMissions,
          chapterMissionsMap,
          claimedChapters,
          videoBundleProgress,
        });
      }

      playgamaStateLoadedRef.current = true;
    };

    void syncProgress().catch((error) => {
      console.warn('[Playgama Bridge] Progress sync unavailable:', error);
      playgamaStateLoadedRef.current = true;
    });

    return () => {
      cancelled = true;
    };
  }, [playgamaEnabled]);

  // Keep platform progress synchronized while retaining the local save and backup.
  useEffect(() => {
    if (!playgamaEnabled || !playgamaStateLoadedRef.current) return;
    void playgamaService.saveProgress({
      version: 1,
      savedAt: new Date().toISOString(),
      profile,
      settings,
      globalMissions,
      chapterMissionsMap,
      claimedChapters,
      videoBundleProgress,
    });
  }, [
    playgamaEnabled,
    profile,
    settings,
    globalMissions,
    chapterMissionsMap,
    claimedChapters,
    videoBundleProgress,
  ]);

  const handleClaimRewardCoins = (amountOrItem: number | string) => {
    const addCoins = typeof amountOrItem === 'number' ? amountOrItem : 100;
    setProfile((p) => touchProfileTimestamp({ ...p, coins: p.coins + addCoins }));
    setShowRewardBoxes(false);
    setShowFullShop(false);
  };

  const handleWatchVideoBundle = async (bundleId: string): Promise<VideoBundleWatchResult> => {
    // Synchronous mutex prevents duplicate rewards from rapid clicks or concurrent calls.
    if (isWatchingVideoBundleRef.current) {
      return {
        rewarded: false,
        busy: true,
        message: 'Já existe um vídeo em andamento. Aguarde a conclusão antes de tentar novamente.',
      };
    }

    const bundle = VIDEO_REWARD_BUNDLES.find((entry) => entry.id === bundleId);
    if (!bundle) {
      return { rewarded: false, message: 'Combo não encontrado. Tente novamente.' };
    }

    const adManager = AdManager.getInstance();
    if (!playgamaEnabled && !adManager.isRewardedAvailable()) {
      return {
        rewarded: false,
        message:
          'Anúncio recompensado indisponível nesta versão. Seu progresso foi mantido e nenhuma recompensa foi entregue.',
      };
    }

    isWatchingVideoBundleRef.current = true;
    try {
      let rewarded = false;
      let unavailable = false;
      try {
        const result = playgamaEnabled
          ? await playgamaService.rewardedBreak()
          : await adManager.showRewarded('rewarded_coins');
        rewarded = result.rewarded === true;
        if (playgamaEnabled && 'available' in result && !result.available) {
          unavailable = true;
        }
      } catch {
        return {
          rewarded: false,
          message:
            'Não foi possível carregar o vídeo agora. Seu progresso foi mantido e nenhuma recompensa foi entregue.',
        };
      }

      if (!rewarded) {
        return {
          rewarded: false,
          message: unavailable
            ? 'Anúncio indisponível no momento (verifique bloqueadores de anúncio). Seu progresso foi mantido.'
            : 'O vídeo não foi concluído ou não está disponível. Seu progresso foi mantido e nenhuma recompensa foi entregue.',
        };
      }

      const step = resolveVideoBundleStep(bundle, videoBundleProgressRef.current[bundleId]);

      const updated: VideoBundleProgress = {
        ...videoBundleProgressRef.current,
        [bundleId]: step.nextEntry,
      };
      videoBundleProgressRef.current = updated;
      setVideoBundleProgress(updated);
      saveVideoBundleProgress(updated);

      if (step.completed) {
        setProfile((prev) => touchProfileTimestamp(applyVideoBundleReward(prev, step)));

        playVictoryFanfare(settings.soundEnabled, settings.sfxVolume);
        try {
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 } });
        } catch {
          // Confetti is decorative only.
        }

        return {
          rewarded: true,
          completed: true,
          isInitialReward: step.isInitialReward,
          nextVideos: step.nextVideos,
          required: step.required,
          message: step.isInitialReward
            ? `Super Combo desbloqueado! Você ganhou ${bundle.avatarName}, tema ${bundle.themeName}, +${step.coinsReward} moedas e itens. Este combo foi atualizado: agora bastam ${bundle.repeatVideosRequired} vídeos para ganhar mais moedas e itens!`
            : `Combo atualizado resgatado! +${step.coinsReward} moedas e itens adicionados. Repita em ${bundle.repeatVideosRequired} vídeos!`,
        };
      }

      return {
        rewarded: true,
        completed: false,
        isInitialReward: step.isInitialReward,
        nextVideos: step.nextVideos,
        required: step.required,
        message: `Vídeo confirmado! Progresso: ${step.nextVideos}/${step.required}. Seu avanço foi salvo.`,
      };
    } finally {
      isWatchingVideoBundleRef.current = false;
    }
  };

  const [victoryStats, setVictoryStats] = useState({
    level: 1,
    time: 0,
    words: 0,
    stars: 3,
    coins: 50,
  });

  useEffect(() => {
    const chap = getChapterForLevel(activeSelectedLevel);
    setCurrentChapter(chap);
  }, [activeSelectedLevel]);

  const handlePlayLevel = useCallback(
    (targetLvl?: number, diffOverride?: Difficulty) => {
      const lvl = targetLvl ?? activeSelectedLevel ?? profile.currentLevel ?? 1;
      const diff = diffOverride ?? selectedDifficulty;
      const chap = getChapterForLevel(lvl);
      const seed = 1000 + lvl * 47;

      const newPuzzle = generatePuzzle(chap.themeCategory, diff, seed, lvl);

      setActiveGameMode(null);
      setGameSessionId(previous => previous + 1);
      setActiveLevel(lvl);
      setActiveSelectedLevel(lvl);
      setCurrentChapter(chap);
      setPuzzle(newPuzzle);
      setCurrentLevelHintsUsed(0);
      setCurrentTab('game');
      void trackMetaAppEvent('LevelStart', { level_id: lvl, difficulty: diff });
    },
    [activeSelectedLevel, profile.currentLevel, selectedDifficulty]
  );

  const handlePlaySpecialMode = useCallback(
    (mode: GameModeDefinition) => {
      setActiveGameMode(mode);
      setGameSessionId((previous) => previous + 1);
      const lvl = profile.currentLevel || 1;
      const chap = getChapterForLevel(lvl);
      const seed = 1000 + lvl * 47;
      const newPuzzle = generatePuzzle(chap.themeCategory, 'medium', seed, lvl, mode.id);

      setActiveLevel(lvl);
      setActiveSelectedLevel(lvl);
      setCurrentChapter(chap);
      setPuzzle(newPuzzle);
      setCurrentLevelHintsUsed(0);
      setCurrentTab('game');
      void trackMetaAppEvent('LevelStart', { level_id: lvl, game_mode: mode.id });
    },
    [profile.currentLevel]
  );

  const handleSelectGameMode = (mode: GameModeDefinition) => {
    setSelectedGameMode(mode);
    setShowGameModesModal(false);
  };

  const handleSelectNatureBg = (bgId: string) => {
    setProfile((prev) =>
      touchProfileTimestamp({
        ...prev,
        activeNatureBg: bgId,
        bgMode: 'nature',
      })
    );
  };

  const handleLevelComplete = useCallback(
    (level: number, timeSpent: number) => {
      void trackMetaAppEvent('LevelComplete', { level_id: level, time_seconds: timeSpent });
      const earnedCoins = 3 + Math.floor(Math.random() * 3);
      const earnedStars = timeSpent < 90 ? 3 : timeSpent < 160 ? 2 : 1;

      const nextLvl = Math.min(level + 1, MAX_CAMPAIGN_LEVEL);
      const nextChap = getChapterForLevel(nextLvl);
      const isNewChapterUnlocked =
        nextChap.id !== currentChapter.id && !claimedChapters.includes(nextChap.id);

      setProfile((prev) => {
        const updatedLevels = {
          ...(prev.completedLevels || {}),
          [level]: {
            stars: Math.max(prev.completedLevels?.[level]?.stars || 0, earnedStars),
            time: timeSpent,
          },
        };

        const newLvl = Math.max(prev.currentLevel || 1, nextLvl);
        const totalStars = Object.values(updatedLevels).reduce(
          (sum, entry) => sum + (entry?.stars || 0),
          0
        );

        return touchProfileTimestamp({
          ...prev,
          coins: prev.coins + earnedCoins,
          stars: totalStars,
          currentLevel: newLvl,
          completedLevels: updatedLevels,
          stats: {
            ...prev.stats,
            puzzlesSolved: (prev.stats?.puzzlesSolved || 0) + 1,
            wordsFound: (prev.stats?.wordsFound || 0) + puzzle.words.length,
            timePlayedSeconds: (prev.stats?.timePlayedSeconds || 0) + timeSpent,
          },
        });
      });

      setChapterMissionsMap((prevMap) => {
        const cMissions =
          prevMap[currentChapter.id] ||
          generateChapterMissions(currentChapter.id, currentChapter.subtitle);

        const updated = cMissions.map((m) => {
          let add = 0;
          if (m.category === 'chapter' || m.category === 'levels') add = 1;
          if (m.category === 'words') add = puzzle.words.length;
          if (m.category === 'hints' && currentLevelHintsUsed === 0) add = 1;

          if (add > 0) {
            const nextP = m.currentProgress + add;
            return {
              ...m,
              currentProgress: nextP,
              isCompleted: nextP >= m.targetProgress,
            };
          }
          return m;
        });

        return { ...prevMap, [currentChapter.id]: updated };
      });

      setGlobalMissions((prevMissions) =>
        prevMissions.map((m) => {
          let add = 0;
          if (m.category === 'levels') add = 1;
          if (m.category === 'words') add = puzzle.words.length;

          if (add > 0) {
            const nextP = m.currentProgress + add;
            return {
              ...m,
              currentProgress: nextP,
              isCompleted: nextP >= m.targetProgress,
            };
          }
          return m;
        })
      );

      setVictoryStats({
        level,
        time: timeSpent,
        words: puzzle.words.length,
        stars: earnedStars,
        coins: earnedCoins,
      });

      setShowVictory(true);

      if (isNewChapterUnlocked) {
        setTimeout(() => {
          setNewChapterRewardModal(nextChap);
        }, 1200);
      }
    },
    [currentChapter, claimedChapters, currentLevelHintsUsed, puzzle.words.length]
  );

  const handleNextLevelFromVictory = () => {
    setShowVictory(false);
    const goNext = () => {
      if (activeLevel >= MAX_CAMPAIGN_LEVEL) {
        setCurrentTab('home');
        return;
      }
      handlePlayLevel(activeLevel + 1);
    };
    if (playgamaEnabled) {
      void playgamaService.commercialBreak({ resumeGameplay: true }).finally(goNext);
    } else {
      goNext();
    }
  };

  const handleGoHomeFromGame = useCallback(() => {
    // Returning to the main menu is navigation, not a commercial-break placement.
    playgamaService.gameplayStop();
    setCurrentTab('home');
  }, []);

  const anyModalBlockingGameplay =
    showProfile ||
    showSettings ||
    showDaily ||
    showMissions ||
    showGameModesModal ||
    showVictory ||
    showRewardBoxes ||
    showFullShop ||
    showBackgroundSelector ||
    Boolean(newChapterRewardModal);

  useEffect(() => {
    if (!playgamaEnabled) return;
    let cancelled = false;

    void playgamaService.init().then((ready) => {
      if (cancelled || !ready) return;
      if (currentTab === 'game') playgamaService.showBanner();
      else playgamaService.hideBanner();
    });

    return () => {
      cancelled = true;
    };
  }, [playgamaEnabled, currentTab]);

  useEffect(() => {
    if (!playgamaEnabled) return;
    let cancelled = false;

    void playgamaService.init().then((ready) => {
      if (cancelled || !ready) return;
      if (currentTab === 'game' && !anyModalBlockingGameplay && !isAdPaused && isGameViewActive) {
        playgamaService.gameplayStart();
      } else {
        playgamaService.gameplayStop();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [playgamaEnabled, currentTab, anyModalBlockingGameplay, isAdPaused, isGameViewActive]);

  const consumeOwnedShopItem = (itemId: string): boolean => {
    const quantity = profile.ownedShopItems?.[itemId] || 0;
    if (quantity <= 0) {
      setShowFullShop(true);
      return false;
    }

    setProfile((prev) => {
      const currentQuantity = prev.ownedShopItems?.[itemId] || 0;
      if (currentQuantity <= 0) return prev;
      return touchProfileTimestamp({
        ...prev,
        ownedShopItems: {
          ...(prev.ownedShopItems || {}),
          [itemId]: currentQuantity - 1,
        },
      });
    });
    return true;
  };

  const handleUseConsumable = (item: ConsumableItem): boolean => consumeOwnedShopItem(item.id);
  const handleUsePowerup = (item: { id: string }): boolean => consumeOwnedShopItem(item.id);

  const handleClaimMission = (missionId: string, isChapter: boolean) => {
    if (isChapter) {
      const cMissions = chapterMissionsMap[currentChapter.id] || [];
      const target = cMissions.find((m) => m.id === missionId);
      if (!target || target.isClaimed || target.currentProgress < target.targetProgress) return;

      playVictoryFanfare(settings.soundEnabled, settings.sfxVolume);

      setProfile((prev) =>
        touchProfileTimestamp({
          ...prev,
          coins: prev.coins + target.rewardCoins,
        })
      );

      setChapterMissionsMap((prevMap) => ({
        ...prevMap,
        [currentChapter.id]: prevMap[currentChapter.id].map((m) =>
          m.id === missionId ? { ...m, isClaimed: true, isCompleted: true } : m
        ),
      }));
    } else {
      const target = globalMissions.find((m) => m.id === missionId);
      if (!target || target.isClaimed || target.currentProgress < target.targetProgress) return;

      playVictoryFanfare(settings.soundEnabled, settings.sfxVolume);

      setProfile((prev) =>
        touchProfileTimestamp({
          ...prev,
          coins: prev.coins + target.rewardCoins,
        })
      );

      setGlobalMissions((prevMissions) =>
        prevMissions.map((m) => (m.id === missionId ? advanceMissionTier(m) : m))
      );
    }
  };

  const handleClaimChapterReward = (chapter: ChapterData) => {
    playVictoryFanfare(settings.soundEnabled, settings.sfxVolume);
    setProfile((prev) =>
      touchProfileTimestamp({
        ...prev,
        coins: prev.coins + chapter.rewardCoins,
      })
    );

    setClaimedChapters((prev) => Array.from(new Set([...prev, chapter.id])));
    setNewChapterRewardModal(null);
  };

  const handleUseHint = () => {
    setCurrentLevelHintsUsed((c) => c + 1);
    playHintSparkle(settings.soundEnabled, settings.sfxVolume);
  };

  const currentChapterMissions =
    chapterMissionsMap[currentChapter.id] ||
    generateChapterMissions(currentChapter.id, currentChapter.subtitle);

  const activeMission =
    currentChapterMissions.find((m) => !m.isClaimed) ||
    globalMissions.find((m) => !m.isCompleted || !m.isClaimed) ||
    currentChapterMissions[0];

  const hasUnclaimedMissions =
    currentChapterMissions.some((m) => m.currentProgress >= m.targetProgress && !m.isClaimed) ||
    globalMissions.some((m) => m.currentProgress >= m.targetProgress && !m.isClaimed);

  const isDailyGiftReady = isGiftAvailableToday(profile.lastClaimedGiftDate);

  const totalStars = Object.values(profile.completedLevels || {}).reduce(
    (sum, lvl) => sum + (lvl?.stars || 0),
    0
  );

  const activeBg = getNatureBackgroundById(profile.activeNatureBg || 'floresta');
  // Keep reference to CHAPTERS cleanly
  void CHAPTERS;

  return (
    <div
      className={`relative w-full flex flex-col items-center justify-start overflow-hidden bg-slate-950 font-body ${
        currentTab === 'home' ? 'h-[100dvh]' : 'min-h-[100dvh]'
      }`}
    >
      <div
        className="fixed inset-0 w-full h-full bg-cover bg-center transition-all duration-700 pointer-events-none"
        style={{
          backgroundImage: `url(${activeBg.image})`,
          filter: 'brightness(0.72) saturate(1.15)',
        }}
      />

      <div
        className="fixed inset-0 w-full h-full pointer-events-none transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 15%, transparent 15%, rgba(10, 15, 30, 0.75) 85%)`,
        }}
      />

      <div
        className={`relative z-10 w-full max-w-md flex-1 min-h-0 flex flex-col items-center justify-between ${
          currentTab === 'home' ? 'h-full p-0' : 'p-2 sm:p-4'
        }`}
      >
        {currentTab === 'home' && (
          <HomeView
            currentLevel={profile.currentLevel || 1}
            activeSelectedLevel={activeSelectedLevel}
            coins={profile.coins}
            chapter={currentChapter}
            completedLevels={profile.completedLevels || {}}
            difficulty={selectedDifficulty}
            selectedMode={selectedGameMode}
            activeMission={activeMission}
            hasUnclaimedMissions={hasUnclaimedMissions}
            hasDailyGiftReady={isDailyGiftReady}
            onSelectDifficulty={setSelectedDifficulty}
            onSelectMode={setSelectedGameMode}
            onOpenModesModal={() => setShowGameModesModal(true)}
            onSelectLevelNode={(lvl) => handlePlayLevel(lvl)}
            onOpenProfile={() => setShowProfile(true)}
            playerName={profile.playerName || 'Explorador'}
            currentAvatar={profile.currentAvatar}
            customProfilePhoto={profile.customProfilePhoto}
            profilePhotoMode={profile.profilePhotoMode}
            onOpenChapters={() => setCurrentTab('chapters')}
            onOpenDaily={() => setShowDaily(true)}
            onOpenMissions={() => setShowMissions(true)}
            onOpenRewardBoxes={() => setShowRewardBoxes(true)}
            onOpenFullShop={() => setShowFullShop(true)}
            onOpenBackgroundSelector={() => setShowBackgroundSelector(true)}
            onPlayLevel={() => handlePlayLevel()}
            onPlaySpecialMode={handlePlaySpecialMode}
          />
        )}

        {currentTab === 'game' && (
          <GameView
            key={gameSessionId}
            levelNumber={activeLevel}
            difficulty={selectedDifficulty}
            puzzle={puzzle}
            coins={profile.coins}
            currentAvatar={profile.currentAvatar}
            customProfilePhoto={profile.customProfilePhoto}
            profilePhotoMode={profile.profilePhotoMode}
            onAvatarReward={(amount) =>
              setProfile((prev) => touchProfileTimestamp({ ...prev, coins: prev.coins + amount }))
            }
            soundEnabled={settings.soundEnabled}
            soundVolume={settings.sfxVolume}
            activeMode={activeGameMode}
            onGoHome={handleGoHomeFromGame}
            onOpenProfile={() => setShowProfile(true)}
            onLevelComplete={handleLevelComplete}
            onUseHint={handleUseHint}
            onUseConsumable={handleUseConsumable}
            onUsePowerup={handleUsePowerup}
            ownedItems={profile.ownedShopItems || {}}
            isPaused={isAdPaused || anyModalBlockingGameplay}
            onGameplayStateChange={setIsGameViewActive}
          />
        )}

        {currentTab === 'chapters' && (
          <ChaptersView
            currentLevel={profile.currentLevel || 1}
            completedLevels={profile.completedLevels}
            coins={profile.coins}
            onGoBack={() => setCurrentTab('home')}
            onSelectLevel={(lvl) => {
              setActiveSelectedLevel(lvl);
              handlePlayLevel(lvl);
            }}
            onOpenBackgroundSelector={() => setShowBackgroundSelector(true)}
            globalMissions={globalMissions}
            chapterMissions={currentChapterMissions}
            currentChapter={currentChapter}
            onClaimMission={(missionId: string, isChapter?: boolean) =>
              handleClaimMission(missionId, !!isChapter)
            }
          />
        )}
      </div>

      {/* MODAL 0: PLAYER PROFILE (LOCAL) */}
      <ProfileModal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenShop={() => setShowFullShop(true)}
        playerName={profile.playerName || 'Explorador'}
        currentAvatar={profile.currentAvatar}
        unlockedAvatars={profile.unlockedAvatars || ['capivara']}
        customProfilePhoto={profile.customProfilePhoto}
        profilePhotoMode={profile.profilePhotoMode}
        currentLevel={profile.currentLevel || 1}
        totalStars={totalStars}
        wordsFound={profile.stats?.wordsFound || 0}
        coins={profile.coins}
        onUpdateName={(name) =>
          setProfile((prev) => touchProfileTimestamp({ ...prev, playerName: name }))
        }
        onSelectAvatarPhoto={(avatarId) =>
          setProfile((prev) =>
            touchProfileTimestamp({
              ...prev,
              currentAvatar: avatarId,
              profilePhotoMode: 'avatar',
            })
          )
        }
        onUploadCustomPhoto={(photoDataUrl) =>
          setProfile((prev) =>
            touchProfileTimestamp({
              ...prev,
              customProfilePhoto: photoDataUrl,
              profilePhotoMode: 'custom',
            })
          )
        }
        onRemoveCustomPhoto={() =>
          setProfile((prev) =>
            touchProfileTimestamp({
              ...prev,
              customProfilePhoto: undefined,
              profilePhotoMode: 'avatar',
            })
          )
        }
      />

      {/* MODAL 1: SETTINGS */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onUpdateSettings={(newSettings) => {
          setSettings((s) => ({ ...s, ...newSettings }));
          setProfile((p) => touchProfileTimestamp(p));
        }}
      />

      {/* MODAL 2: MISSIONS */}
      <MissionsModal
        isOpen={showMissions}
        onClose={() => setShowMissions(false)}
        globalMissions={globalMissions}
        chapterMissions={currentChapterMissions}
        currentChapter={currentChapter}
        onClaimMission={(missionId: string, isChapter?: boolean) =>
          handleClaimMission(missionId, !!isChapter)
        }
        onStartPlaying={() => handlePlayLevel()}
      />

      {/* MODAL 2.5: 15 EXCLUSIVE GAME MODES SELECTION */}
      <GameModesModal
        isOpen={showGameModesModal}
        onClose={() => setShowGameModesModal(false)}
        selectedModeId={selectedGameMode.id}
        onSelectMode={handleSelectGameMode}
      />

      {/* MODAL 3: NEW CHAPTER UNLOCKED BOUNTY */}
      {newChapterRewardModal && (
        <ChapterRewardModal
          isOpen={true}
          chapter={newChapterRewardModal}
          onClaim={() => handleClaimChapterReward(newChapterRewardModal)}
        />
      )}

      {/* MODAL 4: DAILY ACTIVITIES */}
      <DailyHubModal
        isOpen={showDaily}
        onClose={() => setShowDaily(false)}
        lastClaimedDate={profile.lastClaimedGiftDate}
        currentStreakDay={profile.giftStreakDay}
        dailyStreak={profile.dailyStreak}
        completedDates={profile.completedDailyDates}
        language={settings.language}
        onClaimGift={(_day, reward) => {
          setProfile((p) =>
            touchProfileTimestamp({
              ...p,
              coins: p.coins + reward,
              lastClaimedGiftDate: new Date().toISOString().split('T')[0],
              giftStreakDay: (p.giftStreakDay % 7) + 1,
            })
          );

          setGlobalMissions((prevMissions) =>
            prevMissions.map((m) => {
              if (m.category === 'streak') {
                const newP = m.currentProgress + 1;
                return { ...m, currentProgress: newP, isCompleted: newP >= m.targetProgress };
              }
              return m;
            })
          );
        }}
        onStartDailyChallenge={() => {
          setShowDaily(false);
          handlePlayLevel(profile.currentLevel || 1, 'hard');
        }}
      />

      {/* MODAL 5: VICTORY CELEBRATION */}
      <VictoryModal
        isOpen={showVictory}
        levelNumber={victoryStats.level}
        categoryTitle={puzzle.categoryTitle}
        completionTimeSeconds={victoryStats.time}
        wordsFoundCount={victoryStats.words}
        starsEarned={victoryStats.stars}
        coinsEarned={victoryStats.coins}
        isFinalLevel={victoryStats.level >= MAX_CAMPAIGN_LEVEL}
        language={settings.language}
        onNextLevel={handleNextLevelFromVictory}
        onReplay={() => {
          setShowVictory(false);
          if (playgamaEnabled) {
            void playgamaService.commercialBreak({ resumeGameplay: true }).finally(() => handlePlayLevel(activeLevel));
          } else {
            handlePlayLevel(activeLevel);
          }
        }}
      />

      {/* MODAL 6: SUPER COMBOS POR VÍDEO & RECOMPENSAS */}
      <RewardBoxesModal
        isOpen={showRewardBoxes}
        onClose={() => setShowRewardBoxes(false)}
        onClaimCoins={handleClaimRewardCoins}
        videoBundleProgress={videoBundleProgress}
        onWatchVideoBundle={handleWatchVideoBundle}
      />

      {/* MODAL 7: LOJA DE MOEDAS DO JOGO */}
      <FullShopModal
        isOpen={showFullShop}
        onClose={() => setShowFullShop(false)}
        coins={profile.coins}
        ownedItems={profile.ownedShopItems || {}}
        unlockedThemes={profile.unlockedThemes || []}
        unlockedAvatars={profile.unlockedAvatars || []}
        currentTheme={profile.currentTheme}
        currentAvatar={profile.currentAvatar}
        onPurchase={(item) => {
          if (profile.coins < item.cost) return;
          setProfile((prev) => {
            if (prev.coins < item.cost) return prev;
            const next = { ...prev, coins: prev.coins - item.cost };
            if (item.category === 'bundle') {
              const bundle = SHOP_BUNDLES.find((entry) => entry.id === item.id);
              if (!bundle) return prev;
              next.ownedShopItems = {
                ...(prev.ownedShopItems || {}),
                ...bundle.contents.reduce<Record<string, number>>((inventory, content) => {
                  inventory[content.itemId] =
                    ((prev.ownedShopItems || {})[content.itemId] || 0) + content.quantity;
                  return inventory;
                }, {}),
              };
              return touchProfileTimestamp(next);
            }
            if (item.category === 'theme') {
              next.unlockedThemes = Array.from(
                new Set([...(prev.unlockedThemes || []), item.id])
              );
            } else if (item.category === 'avatar') {
              next.unlockedAvatars = Array.from(
                new Set([...(prev.unlockedAvatars || []), item.id])
              );
            } else {
              next.ownedShopItems = {
                ...(prev.ownedShopItems || {}),
                [item.id]: ((prev.ownedShopItems || {})[item.id] || 0) + 1,
              };
            }
            return touchProfileTimestamp(next);
          });
        }}
        videoBundleProgress={videoBundleProgress}
        onWatchVideoBundle={handleWatchVideoBundle}
        onEquip={(category, id) =>
          setProfile((prev) =>
            touchProfileTimestamp(
              category === 'theme'
                ? { ...prev, currentTheme: id }
                : { ...prev, currentAvatar: id, profilePhotoMode: 'avatar' }
            )
          )
        }
      />

      <BackgroundSelectorModal
        isOpen={showBackgroundSelector}
        onClose={() => setShowBackgroundSelector(false)}
        totalStars={totalStars}
        activeNatureBgId={profile.activeNatureBg || 'floresta'}
        onSelectNatureBg={handleSelectNatureBg}
      />
    </div>
  );
};
