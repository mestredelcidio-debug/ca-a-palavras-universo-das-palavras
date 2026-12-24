import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HomeView } from '../../components/HomeView';
import { GameView } from '../../components/GameView';
import { ChaptersView } from '../../components/ChaptersView';
import { SettingsModal } from '../../components/SettingsModal';
import { ProfileModal } from '../../components/ProfileModal';
import { AuthModal } from '../../components/AuthModal';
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
  DEFAULT_PROFILE,
  hasAccountBeenMigrated,
  loadClaimedChapters,
  loadGameSettings,
  loadSavedChapterMissionsMap,
  loadSavedGlobalMissions,
  loadUserProfile,
  markAccountMigrated,
  saveChapterMissionsMap,
  saveClaimedChapters,
  saveGameSettings,
  saveGlobalMissions,
  saveUserProfile,
  touchProfileTimestamp,
} from '../../utils/storage';
import { generatePuzzle } from '../../utils/puzzleGenerator';
import { playVictoryFanfare, playHintSparkle } from '../../utils/audio';
import { Mission, advanceMissionTier, generateChapterMissions } from '../../data/missions';
import { isGiftAvailableToday } from '../../data/dailyGifts';
import { GAME_MODES, GameModeDefinition, ConsumableItem } from '../../data/gameModes';
import { GameModesModal } from '../../components/GameModesModal';
import { getNatureBackgroundById } from '../../data/natureBackgrounds';
import { SHOP_BUNDLES } from '../../data/shopBundles';
import { PREMIUM_THEME_IDS, PREMIUM_AVATAR_IDS } from '../../data/themes';
import { initPokiSdk, pokiGameLoadingFinished, pokiGameplayStart, pokiGameplayStop, pokiCommercialBreak, pokiResumeGameplay, isPokiAdPlaying } from '../../services/pokiSdk';
import { logoutAccount, subscribeAuthState, type AppAuthUser } from '../../services/authService';
import {
  loadCloudPlayerState,
  mergeLocalAndCloudState,
  saveCloudPlayerState,
  type FullPlayerState,
} from '../../services/cloudSyncService';
import {
  restoreVerifiedPurchases,
  subscribePendingPurchases,
  type VerifiedPurchaseGrant,
} from '../../services/BillingService';

const MAX_CAMPAIGN_LEVEL = 456;
const POKI_BUILD = true;

export const UniversoGameApp: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());

  useEffect(() => {
    let mounted = true;
    void initPokiSdk().finally(() => {
      if (mounted) requestAnimationFrame(() => pokiGameLoadingFinished());
    });
    return () => { mounted = false; };
  }, []);
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [globalMissions, setGlobalMissions] = useState<Mission[]>(() => loadSavedGlobalMissions());
  const [chapterMissionsMap, setChapterMissionsMap] = useState<Record<number, Mission[]>>(() =>
    loadSavedChapterMissionsMap()
  );
  const [claimedChapters, setClaimedChapters] = useState<number[]>(() => loadClaimedChapters());

  // Supabase Authentication & Cloud Sync State
  const [authUser, setAuthUser] = useState<AppAuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline' | 'error'>(
    'idle'
  );
  const [showAuth, setShowAuth] = useState<boolean>(false);
  const [authDefaultMode, setAuthDefaultMode] = useState<'login' | 'register'>('login');

  // Navigation tab: 'home' | 'game' | 'chapters' | 'shop'
  const [currentTab, setCurrentTab] = useState<'home' | 'game' | 'chapters' | 'shop'>('home');

  const pokiGameplayInputStartedRef = useRef(false);
  const pokiInputBlockedRef = useRef(false);
  useEffect(() => {
    if (currentTab !== 'game') {
      pokiGameplayStop();
      pokiGameplayInputStartedRef.current = false;
    }
  }, [currentTab]);
  const handlePokiGameplayInput = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isPokiAdPlaying()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (POKI_BUILD && currentTab === 'game' && !pokiInputBlockedRef.current && !pokiGameplayInputStartedRef.current) {
      pokiGameplayInputStartedRef.current = true;
      void pokiResumeGameplay();
    }
  };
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

  useEffect(() => {
    const hasBlockingOverlay =
      showProfile || showSettings || showDaily || showMissions || showGameModesModal ||
      showVictory || showRewardBoxes || showFullShop || showBackgroundSelector ||
      Boolean(newChapterRewardModal);

    pokiInputBlockedRef.current = currentTab !== 'game' || hasBlockingOverlay;
    if (pokiInputBlockedRef.current) {
      pokiGameplayStop();
      pokiGameplayInputStartedRef.current = false;
    }
  }, [
    currentTab, showProfile, showSettings, showDaily, showMissions, showGameModesModal,
    showVictory, showRewardBoxes, showFullShop, showBackgroundSelector, newChapterRewardModal,
  ]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        pokiGameplayStop();
        pokiGameplayInputStartedRef.current = false;
      }
    };
    const onBlur = () => {
      pokiGameplayStop();
      pokiGameplayInputStartedRef.current = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (isPokiAdPlaying()) { event.preventDefault(); return; }
      const target = event.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
    };
    const onWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('.overflow-y-auto, .overflow-auto')) event.preventDefault();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Track latest full state in refs for async sync & pending purchase callbacks
  const latestStateRef = useRef<FullPlayerState>({
    profile,
    settings,
    globalMissions,
    chapterMissionsMap,
    claimedChapters,
  });
  latestStateRef.current = {
    profile,
    settings,
    globalMissions,
    chapterMissionsMap,
    claimedChapters,
  };

  const hydratedUidRef = useRef<string | null>(null);
  const hydratingUidRef = useRef<string | null>(null);
  const cloudExistsRef = useRef<boolean>(false);
  const existingCloudPremiumRef = useRef<{ themes: string[]; avatars: string[] }>({
    themes: [],
    avatars: [],
  });
  const authUserRef = useRef<AppAuthUser | null>(authUser);
  const restoredUidRef = useRef<string | null>(null);
  authUserRef.current = authUser;

  const hydrateUserFromCloud = useCallback(async (user: AppAuthUser) => {
    // Prevent the Auth listener and the modal callback from hydrating the same UID concurrently.
    if (hydratingUidRef.current === user.uid || hydratedUidRef.current === user.uid) return;
    hydratingUidRef.current = user.uid;
    setSyncStatus('syncing');
    try {
      const localSnapshot = latestStateRef.current;
      // On the first Supabase sign-in, preserve local progress left by the previous
      // Firebase account as well as true guest progress. Premium purchases are still
      // re-verified with Google Play before being restored.
      const isUnmigratedGuest =
        localSnapshot.profile.uid !== user.uid && !hasAccountBeenMigrated(user.uid);

      const cloudResult = await loadCloudPlayerState(user.uid, localSnapshot.profile);
      cloudExistsRef.current = cloudResult.existsInCloud;

      if (cloudResult.cloudState) {
        existingCloudPremiumRef.current = {
          themes: (cloudResult.cloudState.profile.unlockedThemes || []).filter((id) =>
            PREMIUM_THEME_IDS.includes(id)
          ),
          avatars: (cloudResult.cloudState.profile.unlockedAvatars || []).filter((id) =>
            PREMIUM_AVATAR_IDS.includes(id)
          ),
        };
      } else {
        existingCloudPremiumRef.current = { themes: [], avatars: [] };
      }

      const providerLabel = user.providerData?.map((p) => p.providerId).join(',') || 'password';
      const { merged, needsCloudWrite } = mergeLocalAndCloudState(
        localSnapshot,
        cloudResult.cloudState,
        {
          uid: user.uid,
          email: user.email,
          authProvider: providerLabel,
          photoUrl: user.photoURL,
          isUnmigratedGuest,
        }
      );

      setProfile(merged.profile);
      setSettings(merged.settings);
      setGlobalMissions(merged.globalMissions);
      setChapterMissionsMap(merged.chapterMissionsMap);
      setClaimedChapters(merged.claimedChapters);

      hydratedUidRef.current = user.uid;

      if (needsCloudWrite || !cloudResult.existsInCloud) {
        await saveCloudPlayerState(user, merged, {
          isCreate: !cloudResult.existsInCloud,
          existingCloudThemes: existingCloudPremiumRef.current.themes,
          existingCloudAvatars: existingCloudPremiumRef.current.avatars,
        });
        cloudExistsRef.current = true;
      }

      markAccountMigrated(user.uid);
      setProfile((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
      setSyncStatus(cloudResult.fromCache && !navigator.onLine ? 'offline' : 'synced');
    } catch (err) {
      console.error('Erro ao hidratar perfil da nuvem:', err);
      // Do not mark the account hydrated after a failed read/write. Otherwise the
      // autosync path can write an incomplete local profile over an existing cloud account.
      setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    } finally {
      if (hydratingUidRef.current === user.uid) hydratingUidRef.current = null;
    }
  }, []);

  const syncNow = useCallback(async () => {
    const user = authUserRef.current;
    if (!user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    try {
      await saveCloudPlayerState(user, latestStateRef.current, {
        isCreate: !cloudExistsRef.current,
        existingCloudThemes: existingCloudPremiumRef.current.themes,
        existingCloudAvatars: existingCloudPremiumRef.current.avatars,
      });
      cloudExistsRef.current = true;
      markAccountMigrated(user.uid);
      setProfile((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
      setSyncStatus('synced');
    } catch (err) {
      console.error('Erro ao sincronizar na nuvem:', err);
      setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    }
  }, []);

  // Listen for Supabase Auth state across reloads and app restarts
  useEffect(() => {
    if (POKI_BUILD) return;
    const unsubscribe = subscribeAuthState((user) => {
      setAuthUser(user);
      if (user) {
        void hydrateUserFromCloud(user);
      } else {
        hydratedUidRef.current = null;
        cloudExistsRef.current = false;
        existingCloudPremiumRef.current = { themes: [], avatars: [] };
        setSyncStatus('idle');
      }
    });
    return () => unsubscribe();
  }, [hydrateUserFromCloud]);

  // Apply backend-verified Google Play Billing entitlements
  const applyVerifiedBillingGrant = useCallback((grant: VerifiedPurchaseGrant) => {
    if (grant.themeIds.length > 0) {
      existingCloudPremiumRef.current.themes = Array.from(
        new Set([...existingCloudPremiumRef.current.themes, ...grant.themeIds])
      );
    }
    if (grant.avatarIds.length > 0) {
      existingCloudPremiumRef.current.avatars = Array.from(
        new Set([...existingCloudPremiumRef.current.avatars, ...grant.avatarIds])
      );
    }

    setProfile((prev) => {
      const nextOwned = { ...(prev.ownedShopItems || {}) };
      for (const bonus of grant.bonusItems) {
        nextOwned[bonus.itemId] = (nextOwned[bonus.itemId] || 0) + bonus.quantity;
      }

      return touchProfileTimestamp({
        ...prev,
        coins: prev.coins + (grant.coins || 0),
        ownedShopItems: nextOwned,
        unlockedAvatars: Array.from(
          new Set([...(prev.unlockedAvatars || ['capivara']), ...grant.avatarIds])
        ),
        unlockedThemes: Array.from(
          new Set([...(prev.unlockedThemes || ['tropical']), ...grant.themeIds])
        ),
      });
    });
  }, []);

  // Restore verified purchases automatically after the player's cloud profile is loaded.
  // The Supabase purchase ledger makes repeated checks idempotent and prevents double-crediting coin packs.
  useEffect(() => {
    if (POKI_BUILD || !authUser || syncStatus !== 'synced' || restoredUidRef.current === authUser.uid) return;
    restoredUidRef.current = authUser.uid;
    let active = true;
    void restoreVerifiedPurchases(authUser.uid).then((result) => {
      if (!active) return;
      if (result.status === 'success') {
        result.grants.forEach((grant) => applyVerifiedBillingGrant(grant));
      } else if (result.status === 'error') {
        console.warn('Restauração automática de compras não concluída:', result.message);
      }
    });
    return () => { active = false; };
  }, [authUser, syncStatus, applyVerifiedBillingGrant]);

  // Recover pending Play Store transactions automatically (e.g., delayed approvals)
  useEffect(() => {
    if (POKI_BUILD) return;
    let cleanup: (() => Promise<void>) | undefined;
    void subscribePendingPurchases(
      () => authUserRef.current?.uid,
      (grant) => applyVerifiedBillingGrant(grant)
    ).then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) void cleanup();
    };
  }, [applyVerifiedBillingGrant]);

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

  // Debounced cloud auto-sync whenever connected player state changes
  useEffect(() => {
    if (POKI_BUILD || !authUser || hydratedUidRef.current !== authUser.uid) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    const timer = window.setTimeout(() => {
      void syncNow();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [
    authUser,
    profile.coins,
    profile.currentLevel,
    profile.completedLevels,
    profile.playerName,
    profile.currentAvatar,
    profile.currentTheme,
    profile.activeNatureBg,
    profile.profilePhotoMode,
    profile.unlockedAvatars,
    profile.unlockedThemes,
    profile.ownedShopItems,
    profile.lastClaimedGiftDate,
    profile.giftStreakDay,
    profile.dailyStreak,
    profile.stats.puzzlesSolved,
    profile.stats.wordsFound,
    settings,
    globalMissions,
    chapterMissionsMap,
    claimedChapters,
    syncNow,
  ]);

  // Flush sync on reconnect or app backgrounding
  useEffect(() => {
    const handleOnline = () => {
      const user = authUserRef.current;
      if (!user) return;
      if (hydratedUidRef.current !== user.uid) void hydrateUserFromCloud(user);
      else void syncNow();
    };
    const handleOffline = () => {
      if (authUserRef.current) setSyncStatus('offline');
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && authUserRef.current) {
        const user = authUserRef.current;
        if (hydratedUidRef.current !== user.uid) void hydrateUserFromCloud(user);
        else void syncNow();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncNow, hydrateUserFromCloud]);

  const handleLogout = useCallback(async () => {
    try {
      await syncNow();
    } catch {
      // Proceed with local sign-out cleanly even if offline
    }
    await logoutAccount();
    hydratedUidRef.current = null;
    restoredUidRef.current = null;
    cloudExistsRef.current = false;
    existingCloudPremiumRef.current = { themes: [], avatars: [] };
    // Detach account wallet so a subsequent user cannot inherit the previous account's coins/unlocks
    setProfile(touchProfileTimestamp({ ...DEFAULT_PROFILE }));
    setClaimedChapters([1]);
    setSyncStatus('idle');
    setShowProfile(false);
  }, [syncNow]);

  const handleClaimRewardCoins = (amountOrItem: number | string) => {
    const addCoins = typeof amountOrItem === 'number' ? amountOrItem : 100;
    setProfile((p) => touchProfileTimestamp({ ...p, coins: p.coins + addCoins }));
    setShowRewardBoxes(false);
    setShowFullShop(false);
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
      if (POKI_BUILD) {
        pokiGameplayInputStartedRef.current = true;
        pokiGameplayStart();
      }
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
      if (POKI_BUILD) {
        pokiGameplayInputStartedRef.current = true;
        pokiGameplayStart();
      }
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
      if (POKI_BUILD) {
        pokiGameplayStop();
        pokiGameplayInputStartedRef.current = false;
      }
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

  const handleNextLevelFromVictory = async () => {
    setShowVictory(false);
    if (activeLevel >= MAX_CAMPAIGN_LEVEL) {
      setCurrentTab('home');
      return;
    }
    if (POKI_BUILD) await pokiCommercialBreak();
    handlePlayLevel(activeLevel + 1);
  };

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

  const hasGuestProgress =
    !authUser &&
    (profile.coins > 0 ||
      (profile.currentLevel || 1) > 1 ||
      Object.keys(profile.completedLevels || {}).length > 0 ||
      (profile.stats?.puzzlesSolved || 0) > 0);

  const activeBg = getNatureBackgroundById(profile.activeNatureBg || 'floresta');
  // Keep reference to CHAPTERS cleanly
  void CHAPTERS;

  return (
    <div onPointerDownCapture={handlePokiGameplayInput} className="relative h-full min-h-0 w-full flex flex-col items-center justify-start overflow-hidden bg-slate-950 font-body">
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

      <div className="relative z-10 w-full max-w-md lg:max-w-6xl flex-1 flex flex-col items-center justify-between p-2 sm:p-4">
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
            activeMode={activeGameMode}
            onGoHome={() => setCurrentTab('home')}
            onOpenProfile={() => setShowProfile(true)}
            onLevelComplete={handleLevelComplete}
            onUseHint={handleUseHint}
            onUseConsumable={handleUseConsumable}
            onUsePowerup={handleUsePowerup}
            ownedItems={profile.ownedShopItems || {}}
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

      {/* MODAL 0: PLAYER PROFILE + CLOUD ACCOUNT */}
      <ProfileModal
        hideAccountCard={POKI_BUILD}
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenShop={() => setShowFullShop(true)}
        onOpenAuth={(mode = 'login') => {
          setAuthDefaultMode(mode);
          setShowAuth(true);
        }}
        authUser={authUser}
        syncStatus={syncStatus}
        lastSyncedAt={profile.lastSyncedAt}
        onSyncNow={syncNow}
        onLogout={handleLogout}
        onAccountUpdated={async (updatedUser) => {
          setAuthUser(updatedUser);
          await hydrateUserFromCloud(updatedUser);
        }}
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

      {/* MODAL 0.5: AUTHENTICATION (GOOGLE + EMAIL/PASSWORD + RESET + LINKING) */}
      {!POKI_BUILD && <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        defaultMode={authDefaultMode}
        initialPlayerName={profile.playerName}
        hasGuestProgress={hasGuestProgress}
        onAuthenticated={async (user) => {
          setAuthUser(user);
          await hydrateUserFromCloud(user);
        }}
      />}

      {/* MODAL 1: SETTINGS */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onUpdateSettings={(newSettings) => {
          setSettings((s) => ({ ...s, ...newSettings, musicEnabled: false }));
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
        onReplay={async () => {
          setShowVictory(false);
          if (POKI_BUILD) await pokiCommercialBreak();
          handlePlayLevel(activeLevel);
        }}
      />

      {/* MODAL 6: 5 CAIXAS DE RECOMPENSA */}
      <RewardBoxesModal
        isOpen={showRewardBoxes}
        onClose={() => setShowRewardBoxes(false)}
        onClaimCoins={handleClaimRewardCoins}
      />

      {/* MODAL 7: FULL SHOP + GOOGLE PLAY BILLING */}
      <FullShopModal
        pokiMode={POKI_BUILD}
        isOpen={showFullShop}
        onClose={() => setShowFullShop(false)}
        coins={profile.coins}
        ownedItems={profile.ownedShopItems || {}}
        unlockedThemes={profile.unlockedThemes || []}
        unlockedAvatars={profile.unlockedAvatars || []}
        currentTheme={profile.currentTheme}
        currentAvatar={profile.currentAvatar}
        authUid={authUser?.uid}
        onOpenAuth={() => {
          setAuthDefaultMode('login');
          setShowAuth(true);
        }}
        onBillingGrant={applyVerifiedBillingGrant}
        onPurchase={(item) => {
          if (!POKI_BUILD && (
            (item.category === 'theme' && PREMIUM_THEME_IDS.includes(item.id)) ||
            (item.category === 'avatar' && PREMIUM_AVATAR_IDS.includes(item.id))
          )) {
            return;
          }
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
