import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Check, Coffee, Eye, EyeOff, Flame, Heart, Home, Mail, Maximize2, Minus, RotateCw, Star, X } from 'lucide-react';
import { AccountModal, SyncStatus } from './components/AccountModal';
import { AchievementsModal } from './components/AchievementsModal';
import { CharacterModal } from './components/CharacterModal';
import { CoopModal } from './components/CoopModal';
import { HudOverlay } from './components/HudOverlay';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoadingScreen } from './components/LoadingScreen';
import { NewGameModal } from './components/NewGameModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuestsModal } from './components/QuestsModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StoryDialogueModal } from './components/StoryDialogueModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { getStoryPhaseLabel } from './game/storyLife';
import { auth, googleProvider } from './firebase';
import {
  buildCloudPayload,
  buildDailyPayload,
  dailyPayloadHash,
  loadCloudDaily,
  loadCloudSave,
  mergeSaves,
  payloadHash,
  saveCloudDaily,
  saveCloudProgress,
} from './game/cloudSave';
import {
  DailyQuestState,
  getDailyQuestsForDate,
  loadDailyQuestState,
  mergeDailyStates,
} from './game/dailyQuests';
import {
  ACHIEVEMENT_DEFS,
  AchievementState,
  loadAchievementState,
} from './game/achievements';
import { submitLeaderboardRecord } from './game/leaderboard';
import { t } from './game/i18n';
import { isNativeApp } from './game/platform';
import { CoopClient, CoopRoomInfo, CoopSnowDelta } from './game/coopClient';
import { PinecrestGameEngine } from './game/engine';
import {
  AccessoryId,
  DEFAULT_SAVE,
  DifficultyMode,
  GameSettings,
  GarageCameraAngle,
  HudSnapshot,
  LanguageMode,
  LoadingState,
  loadPlayerAppearance,
  loadSettings,
  MapPresetId,
  PLAY_MODE_CONFIGS,
  PlayerAppearance,
  PlayMode,
  SaveData,
  savePlayerAppearance,
  UpgradeKey,
  VEHICLE_DEFS,
  VehicleId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  playMode: 'shift',
  timeRemainingSec: null,
  achievementsUnlocked: 0,
  achievementsTotal: ACHIEVEMENT_DEFS.length,
  coins: DEFAULT_SAVE.coins,
  pendingShiftCoins: 0,
  stormLevel: 1,
  stormName: 'Light Flurry',
  mapPreset: 'auto',
  mapArchetypeLabel: 'Plaza Jam · Desa Pinus',
  biomeLabel: 'Desa Pinus',
  timeOfDayLabel: 'Pagi',
  difficulty: 'normal',
  cameraView: 'iso',
  clearedPct: 0,
  targetPct: 82,
  speedKmh: 0,
  turbo: 55,
  isTurboActive: false,
  isDrifting: false,
  driftCombo: 1,
  driftTimerPct: 0,
  driftPendingCoins: 0,
  nearGarage: false,
  affordableUpgrade: false,
  upgrades: { ...DEFAULT_SAVE.upgrades },
  paintId: DEFAULT_SAVE.paintId,
  unlockedPaints: [...DEFAULT_SAVE.unlockedPaints],
  muted: false,
  cameraZoom: 'normal',
  showMinimap: true,
  minimapMode: 'always',
  progressBarMode: 'always',
  radioPlaying: false,
  radioStationId: 'lofi-pine',
  radioStationName: 'Pinecrest Lo-Fi',
  vehicleId: 'utility',
  unlockedVehicles: ['utility'],
  accessoryId: 'none',
  unlockedAccessories: ['none'],
  activeRescues: 0,
  rescuesCompleted: 0,
  snowmenBumpedShift: 0,
  bonfiresVisitedShift: 0,
  autoThrottle: false,
  hapticsEnabled: true,
  language: 'id',
  onFoot: false,
  nearTruck: false,
  truckCondition: 100,
  truckFuel: 100,
  stallReason: 'none',
  refuelCost: 0,
  fuelCanCost: 5,
  repairCost: 0,
  isEmergencyService: false,
  carryingFuelCan: false,
  nearFuelPump: false,
  sidewalksRemaining: 0,
  obstaclesRemaining: 0,
  nearObstacleKind: null,
  shiftReady: false,
  shiftTime: 0,
  bestCombo: 1,
  totalCoinsEarned: 0,
  bestComboCash: 0,
  pointerAngleDeg: null,
  guideArrows: [],
  activeJob: null,
  weather: {
    weatherType: 'clear',
    onIce: false,
    windActive: false,
    windDirLabel: 'Timur',
    squallActive: false,
    alertActive: false,
    alertTitle: '',
    alertDesc: '',
    intensity: 0,
    durationLeft: 0,
  },
  jobsCompleted: 0,
  unclaimedQuests: 0,
  shiftSummary: null,
  remoteMinimapActors: [],
  remoteLabels: [],
  popups: [],
};

function formatTime(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export default function App() {
  const nativeApp = isNativeApp();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PinecrestGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [loadingState, setLoadingState] = useState<LoadingState>({
    active: true,
    progress: 8,
    stage: 'initEngine',
    kind: 'boot',
    stormLevel: 1,
    targetLabel: '',
  });
  const [dailyState, setDailyState] = useState<DailyQuestState>(() => loadDailyQuestState());
  const [achievements, setAchievements] = useState<AchievementState>(() => loadAchievementState());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [deviceHasTouch, setDeviceHasTouch] = useState(false);
  const [isPortrait, setIsPortrait] = useState(() => window.innerHeight > window.innerWidth);
  const [landscapeHintDismissed, setLandscapeHintDismissed] = useState(false);
  const [showNewGame, setShowNewGame] = useState(false);
  const [showCharacter, setShowCharacter] = useState(false);
  const [showCoop, setShowCoop] = useState(false);
  const [playerAppearance, setPlayerAppearance] = useState<PlayerAppearance>(() => loadPlayerAppearance());
  const [coopRoom, setCoopRoom] = useState<CoopRoomInfo | null>(null);
  const [coopPlayerId, setCoopPlayerId] = useState<string | null>(null);
  const [coopBusy, setCoopBusy] = useState(false);
  const [coopError, setCoopError] = useState<string | null>(null);
  const [initialCoopCode, setInitialCoopCode] = useState<string>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('room') || '';
      return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    } catch {
      return '';
    }
  });
  const [hideSummaryCard, setHideSummaryCard] = useState(false);
  const lastLandscapeAttemptRef = useRef(0);
  const coopClientRef = useRef<CoopClient | null>(null);
  const pendingSnowLogRef = useRef<CoopSnowDelta[] | null>(null);
  const hudModeRef = useRef(INITIAL_HUD.mode);
  const settingsRef = useRef(settings);

  // Firebase Auth & Cloud Save state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);

  const userRef = useRef<User | null>(null);
  const cloudExistsRef = useRef(false);
  const lastHashRef = useRef<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(false);

  const dailyCloudExistsRef = useRef<string | null>(null);
  const dailyLastHashRef = useRef<string | null>(null);
  const dailySyncTimerRef = useRef<number | null>(null);
  const dailySyncInFlightRef = useRef(false);

  const pushToCloud = useCallback(async (save: SaveData, force = false) => {
    const activeUser = userRef.current;
    if (!activeUser || !activeUser.emailVerified || syncInFlightRef.current) return;
    const candidate = buildCloudPayload(save, activeUser.displayName);
    const hash = payloadHash(candidate);
    if (!force && hash === lastHashRef.current) return;

    syncInFlightRef.current = true;
    setSyncStatus('syncing');
    setAuthError(null);
    try {
      const saved = await saveCloudProgress(
        activeUser.uid,
        activeUser.displayName,
        save,
        cloudExistsRef.current,
      );
      cloudExistsRef.current = true;
      lastHashRef.current = payloadHash(saved);
      setSyncStatus('saved');
      setLastSyncedLabel(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      );
    } catch {
      setSyncStatus('error');
      setAuthError('Gagal menyimpan progres ke cloud. Progres tetap aman tersimpan di perangkat.');
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const pushDailyToCloud = useCallback(async (state: DailyQuestState, force = false) => {
    const activeUser = userRef.current;
    if (
      !activeUser ||
      !activeUser.emailVerified ||
      !cloudExistsRef.current ||
      dailySyncInFlightRef.current
    ) {
      return;
    }
    const candidate = buildDailyPayload(state);
    const hash = dailyPayloadHash(state.dateKey, candidate);
    if (!force && hash === dailyLastHashRef.current) return;

    const exists = dailyCloudExistsRef.current === state.dateKey;
    dailySyncInFlightRef.current = true;
    try {
      const saved = await saveCloudDaily(activeUser.uid, state, exists);
      dailyCloudExistsRef.current = state.dateKey;
      dailyLastHashRef.current = dailyPayloadHash(state.dateKey, saved);
    } catch {
      // Keep local quest progress safely stored even if cloud sync momentarily fails
    } finally {
      dailySyncInFlightRef.current = false;
    }
  }, []);

  const scheduleDailyCloudSave = useCallback(
    (state: DailyQuestState, immediate: boolean) => {
      if (!userRef.current) return;
      if (dailySyncTimerRef.current !== null) {
        window.clearTimeout(dailySyncTimerRef.current);
        dailySyncTimerRef.current = null;
      }
      if (immediate) {
        void pushDailyToCloud(state, false);
      } else {
        dailySyncTimerRef.current = window.setTimeout(() => {
          dailySyncTimerRef.current = null;
          void pushDailyToCloud(state, false);
        }, 4000);
      }
    },
    [pushDailyToCloud],
  );

  const scheduleCloudSave = useCallback(
    (save: SaveData, immediate: boolean) => {
      if (!userRef.current) return;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      if (immediate) {
        void pushToCloud(save, false);
      } else {
        // Quota-friendly 4s debounce during active gameplay
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          void pushToCloud(save, false);
        }, 4000);
      }
    },
    [pushToCloud],
  );

  const tryEnterLandscapeFullscreen = useCallback(
    (force = false) => {
      if (nativeApp) return;
      const now = performance.now();
      if (!force && now - lastLandscapeAttemptRef.current < 600) return;
      lastLandscapeAttemptRef.current = now;

      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      const root = document.documentElement as HTMLElement & {
        requestFullscreen?: () => Promise<void>;
        webkitRequestFullscreen?: () => Promise<void>;
      };

      const lockLandscape = () => {
        orient?.lock?.('landscape')?.catch(() => {});
      };

      if (document.fullscreenElement) {
        lockLandscape();
        return;
      }

      const reqFs = root.requestFullscreen ?? root.webkitRequestFullscreen;
      if (reqFs) {
        try {
          Promise.resolve(reqFs.call(root))
            .then(lockLandscape)
            .catch(lockLandscape);
        } catch {
          lockLandscape();
        }
      } else {
        lockLandscape();
      }
    },
    [nativeApp],
  );

  // Detect touch device, orientation changes, and auto-lock landscape on PWA / first tap
  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const touchCapable = coarse || hasTouch || nativeApp;
    setDeviceHasTouch(touchCapable);

    const updateOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);

    // If opened as an installed fullscreen/standalone PWA, attempt orientation lock right away
    const isStandalone =
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!nativeApp && touchCapable && isStandalone) {
      const orient = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      orient?.lock?.('landscape')?.catch(() => {});
    }

    // Trigger fullscreen + landscape lock automatically on the very first tap on mobile web
    const handleFirstTouch = () => {
      if (!nativeApp && touchCapable) {
        tryEnterLandscapeFullscreen(false);
      }
    };
    if (!nativeApp && touchCapable) {
      window.addEventListener('pointerdown', handleFirstTouch, { once: true, passive: true });
    }

    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      window.removeEventListener('pointerdown', handleFirstTouch);
    };
  }, [nativeApp, tryEnterLandscapeFullscreen]);

  useEffect(() => {
    hudModeRef.current = hud.mode;
  }, [hud.mode]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new PinecrestGameEngine(
      el,
      (snap) => setHud(snap),
      (save, immediate) => scheduleCloudSave(save, immediate),
      (daily, immediate) => {
        setDailyState(daily);
        scheduleDailyCloudSave(daily, immediate);
      },
      (entry) => {
        const activeUser = userRef.current;
        if (!activeUser || !activeUser.emailVerified) return;
        void submitLeaderboardRecord({
          displayName: activeUser.displayName,
          vehicleId: entry.vehicleId,
          bestCombo: entry.bestCombo,
          bestComboCash: entry.bestComboCash,
          timeAttackSec: entry.timeAttackSec,
          medal: entry.medal,
          stormLevel: entry.stormLevel,
        }).catch(() => {});
      },
      (nextLoading) => setLoadingState(nextLoading),
    );
    engineRef.current = engine;
    engine.setPlayerAppearance(loadPlayerAppearance());

    const coopClient = new CoopClient({
      onStatusChange: (_connected, pid) => {
        setCoopPlayerId(pid);
      },
      onRoomUpdate: (room) => {
        setCoopBusy(false);
        setCoopError(null);
        setCoopRoom(room ? { ...room, players: [...room.players] } : null);
        if (!room) {
          engine.clearCoopSession();
        } else if (room.started && hudModeRef.current === 'playing') {
          engine.syncRemotePlayers(room.players, coopClient.playerId);
        }
      },
      onGameStarted: (room) => {
        setCoopBusy(false);
        setCoopError(null);
        setShowCoop(false);
        setCoopRoom({ ...room, players: [...room.players] });
        const replay = pendingSnowLogRef.current ?? undefined;
        pendingSnowLogRef.current = null;
        const mapPreset: MapPresetId =
          room.mapPreset === 'alpine_village' ||
          room.mapPreset === 'frozen_lake' ||
          room.mapPreset === 'arctic_harbor' ||
          room.mapPreset === 'alpine_canyon' ||
          room.mapPreset === 'glacier_summit'
            ? room.mapPreset
            : 'auto';
        const difficulty: DifficultyMode =
          room.difficulty === 'easy' || room.difficulty === 'hard' ? room.difficulty : 'normal';
        const playMode: PlayMode = room.playMode === 'zen' ? 'zen' : 'shift';
        void engine.startCoopMatch({
          playMode,
          mapPreset,
          difficulty,
          stormLevel: room.stormLevel || 1,
          players: room.players,
          localId: coopClient.playerId,
          snowLog: replay,
        });
      },
      onRemotePlayerMoved: (player) => {
        engine.updateRemotePlayerTarget(player);
      },
      onRemotePlayerLeft: (_pid, room) => {
        setCoopRoom({ ...room, players: [...room.players] });
        engine.syncRemotePlayers(room.players, coopClient.playerId);
      },
      onRemoteSnowClear: (delta) => {
        engine.applyRemoteSnowClear(delta);
      },
      onSnowLogReplay: (log) => {
        pendingSnowLogRef.current = log;
      },
      onRemoteSnowReset: (room) => {
        setCoopRoom({ ...room, players: [...room.players] });
        const mapPreset: MapPresetId =
          room.mapPreset === 'alpine_village' ||
          room.mapPreset === 'frozen_lake' ||
          room.mapPreset === 'arctic_harbor' ||
          room.mapPreset === 'alpine_canyon' ||
          room.mapPreset === 'glacier_summit'
            ? room.mapPreset
            : 'auto';
        void engine.applyCoopStormReset({
          stormLevel: room.stormLevel || 1,
          mapPreset,
          players: room.players,
          localId: coopClient.playerId,
        });
      },
      onError: (code, message) => {
        setCoopBusy(false);
        const l = settingsRef.current.language;
        if (code === 'NOT_FOUND') {
          setCoopError(t(l, 'coopErrNotFound'));
        } else if (code === 'ROOM_FULL') {
          setCoopError(t(l, 'coopErrFull'));
        } else {
          setCoopError(message);
        }
      },
    });
    coopClientRef.current = coopClient;
    engine.setCoopClient(coopClient);

    setDailyState(engine.getDailySnapshot());
    setSettings(engine.getSettingsSnapshot());
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      if (dailySyncTimerRef.current !== null) {
        window.clearTimeout(dailySyncTimerRef.current);
      }
      coopClient.dispose();
      coopClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, [scheduleCloudSave, scheduleDailyCloudSave]);

  // Open Co-op modal automatically if page was opened with ?room=CODE
  useEffect(() => {
    if (initialCoopCode) {
      setShowCoop(true);
    }
  }, [initialCoopCode]);

  // Sync vehicle/paint updates in shop to co-op teammates
  useEffect(() => {
    const client = coopClientRef.current;
    if (!client?.room) return;
    client.updateProfile({
      playerName: playerAppearance.name.trim() || 'Ranger',
      appearance: playerAppearance,
      vehicleId: hud.vehicleId,
      paintId: hud.paintId,
    });
  }, [hud.vehicleId, hud.paintId, playerAppearance]);

  // Callback ref handler for live minimap canvas (supports always / auto-hide / hidden cleanly)
  const handleMinimapCanvasChange = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  useEffect(() => {
    if (hud.mode !== 'playing' || hud.minimapMode === 'hidden') {
      engineRef.current?.setMinimapCanvas(null);
    }
  }, [hud.mode, hud.minimapMode]);

  // Reset flyover hide toggle whenever leaving shiftComplete
  useEffect(() => {
    if (hud.mode !== 'shiftComplete') {
      setHideSummaryCard(false);
    }
  }, [hud.mode]);

  // Keep local settings UI synced when engine changes camera/difficulty/radio/language via hotkeys
  useEffect(() => {
    setSettings((prev) =>
      prev.cameraZoom === hud.cameraZoom &&
      prev.cameraView === hud.cameraView &&
      prev.difficulty === hud.difficulty &&
      prev.radioStationId === hud.radioStationId &&
      prev.language === hud.language
        ? prev
        : {
            ...prev,
            cameraZoom: hud.cameraZoom,
            cameraView: hud.cameraView,
            difficulty: hud.difficulty,
            radioStationId: hud.radioStationId,
            language: hud.language,
          },
    );
  }, [hud.cameraZoom, hud.cameraView, hud.difficulty, hud.radioStationId, hud.language]);

  // Auth Readiness Gate (skipped in offline native Android APK mode)
  useEffect(() => {
    if (nativeApp) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);

      if (!nextUser) {
        cloudExistsRef.current = false;
        lastHashRef.current = null;
        dailyCloudExistsRef.current = null;
        dailyLastHashRef.current = null;
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        return;
      }

      if (!nextUser.emailVerified) {
        setSyncStatus('error');
        setAuthError('Email akun belum terverifikasi untuk menyimpan ke cloud.');
        return;
      }

      // Load and merge cloud progress once on sign-in
      setSyncStatus('syncing');
      try {
        const result = await loadCloudSave(nextUser.uid);
        cloudExistsRef.current = result.exists;
        const engine = engineRef.current;
        if (engine) {
          const localSave = engine.getSaveSnapshot();
          const merged = result.data ? mergeSaves(localSave, result.data) : localSave;
          engine.applyCloudSave(merged);
          await pushToCloud(merged, true);

          // Load & merge today's daily quests only after parent save exists
          if (cloudExistsRef.current) {
            const localDaily = engine.getDailySnapshot();
            const dailyResult = await loadCloudDaily(nextUser.uid, localDaily.dateKey);
            dailyCloudExistsRef.current = dailyResult.exists ? localDaily.dateKey : null;
            const mergedDaily = dailyResult.data
              ? mergeDailyStates(localDaily, dailyResult.data)
              : localDaily;
            engine.applyCloudDaily(mergedDaily);
            setDailyState(mergedDaily);
            await pushDailyToCloud(mergedDaily, true);
          }
        }
      } catch {
        setSyncStatus('error');
        setAuthError('Tidak bisa memuat progres cloud saat ini. Anda masih bisa bermain offline.');
      }
    });
    return unsub;
  }, [nativeApp, pushToCloud, pushDailyToCloud]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        setAuthError('Gagal masuk dengan Google. Pastikan pop-up tidak diblokir browser.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (dailySyncTimerRef.current !== null) {
      window.clearTimeout(dailySyncTimerRef.current);
      dailySyncTimerRef.current = null;
    }
    try {
      const engine = engineRef.current;
      if (engine && userRef.current) {
        await pushToCloud(engine.getSaveSnapshot(), false);
        await pushDailyToCloud(engine.getDailySnapshot(), false);
      }
      await signOut(auth);
      setShowAccount(false);
    } catch {
      setAuthError('Gagal keluar dari akun.');
    }
  };

  const handleManualSync = () => {
    const engine = engineRef.current;
    if (!engine) return;
    void pushToCloud(engine.getSaveSnapshot(), true).then(() => {
      void pushDailyToCloud(engine.getDailySnapshot(), true);
    });
  };

  const handleStart = () => {
    const isTouch = deviceHasTouch || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
    if (isTouch) {
      tryEnterLandscapeFullscreen(true);
    }
    engineRef.current?.startGame();
  };

  const handleToggleShop = () => engineRef.current?.toggleShop();
  const handleToggleQuests = () => engineRef.current?.toggleQuests();
  const handleToggleAchievements = () => {
    const engine = engineRef.current;
    if (!engine) return;
    setAchievements(engine.getAchievementSnapshot());
    engine.toggleAchievements();
  };
  const handleToggleLeaderboard = () => engineRef.current?.toggleLeaderboard();
  const handleToggleSettings = () => engineRef.current?.toggleSettings();
  const handleTogglePause = () => engineRef.current?.togglePause();
  const handleReturnToTitle = () => {
    coopClientRef.current?.leaveRoom();
    engineRef.current?.clearCoopSession();
    setCoopRoom(null);
    engineRef.current?.returnToTitle();
  };
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleCameraView = () => engineRef.current?.toggleCameraView();
  const handleCycleCamera = () => engineRef.current?.cycleCameraZoom();
  const handleHorn = () => engineRef.current?.playHorn();
  const handleToggleOnFoot = () => engineRef.current?.toggleOnFoot();
  const handleShovel = () => engineRef.current?.shovelSnowManual();
  const handleShovelHold = useCallback((held: boolean) => {
    engineRef.current?.setShovelHeld(held);
  }, []);
  const handleAppearanceChange = (next: PlayerAppearance) => {
    setPlayerAppearance(next);
    savePlayerAppearance(next);
    engineRef.current?.setPlayerAppearance(next);
  };
  const handleCreateCoopRoom = async (opts: {
    playMode: 'shift' | 'zen';
    mapPreset: MapPresetId;
    difficulty: DifficultyMode;
  }) => {
    const client = coopClientRef.current;
    if (!client) return;
    setCoopBusy(true);
    setCoopError(null);
    try {
      await client.createRoom({
        playerName: playerAppearance.name.trim() || 'Ranger',
        appearance: playerAppearance,
        playMode: opts.playMode,
        mapPreset: opts.mapPreset,
        difficulty: opts.difficulty,
        stormLevel: hud.stormLevel || 1,
        vehicleId: hud.vehicleId,
        paintId: hud.paintId,
      });
    } catch {
      setCoopBusy(false);
      setCoopError(t(settings.language, 'coopErrConn'));
    }
  };
  const handleJoinCoopRoom = async (code: string) => {
    const client = coopClientRef.current;
    if (!client) return;
    setCoopBusy(true);
    setCoopError(null);
    setInitialCoopCode('');
    try {
      await client.joinRoom({
        code,
        playerName: playerAppearance.name.trim() || 'Ranger',
        appearance: playerAppearance,
        vehicleId: hud.vehicleId,
        paintId: hud.paintId,
      });
    } catch {
      setCoopBusy(false);
      setCoopError(t(settings.language, 'coopErrConn'));
    }
  };
  const handleStartCoopMatch = () => {
    const client = coopClientRef.current;
    if (!client || !client.room) return;
    if (client.room.started) {
      setShowCoop(false);
      void engineRef.current?.startCoopMatch({
        playMode: client.room.playMode === 'zen' ? 'zen' : 'shift',
        mapPreset: (client.room.mapPreset as MapPresetId) || 'auto',
        difficulty: (client.room.difficulty as DifficultyMode) || 'normal',
        stormLevel: client.room.stormLevel || 1,
        players: client.room.players,
        localId: client.playerId,
      });
      return;
    }
    setCoopBusy(true);
    client.startRoom({
      playMode: client.room.playMode,
      mapPreset: client.room.mapPreset,
      difficulty: client.room.difficulty,
      stormLevel: client.room.stormLevel,
    });
  };
  const handleLeaveCoopRoom = () => {
    coopClientRef.current?.leaveRoom();
    engineRef.current?.clearCoopSession();
    setCoopRoom(null);
    setCoopError(null);
    if (hud.mode === 'playing') {
      engineRef.current?.returnToTitle();
    }
  };
  const handleRepairTruck = () => engineRef.current?.repairTruckManual();
  const handleRefuel = () => engineRef.current?.refuelTruckManual();
  const handleFuelCanAction = () => engineRef.current?.fuelCanAction();
  const handleChangePlayMode = (m: PlayMode) => engineRef.current?.setPlayMode(m);
  const handleRestartMode = () => engineRef.current?.restartCurrentMode();
  const handleSpinGarage = (deltaRad: number) => engineRef.current?.spinGaragePreview(deltaRad);
  const handleGarageCamera = (opts: {
    angle?: GarageCameraAngle;
    zoomDelta?: number;
    zoomReset?: boolean;
    toggleSpin?: boolean;
  }) => engineRef.current?.setGarageCamera(opts);
  const handleGaragePreview = (opts: {
    vehicleId?: VehicleId | null;
    paintId?: string | null;
    accessoryId?: AccessoryId | null;
  }) => engineRef.current?.previewGarageItem(opts);
  const handleGarageHornTest = () => engineRef.current?.triggerGarageHornTest();
  const handleChangeDifficulty = (diff: DifficultyMode) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setDifficulty(diff);
    setSettings(engine.getSettingsSnapshot());
  };
  const handleChangeMapPreset = (mapPreset: MapPresetId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.updateSettings({ mapPreset });
    setSettings(engine.getSettingsSnapshot());
  };
  const handleChangeLanguage = (language: LanguageMode) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.updateSettings({ language });
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRadioToggle = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleRadio();
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRadioPrev = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.prevRadioStation();
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRadioNext = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.nextRadioStation();
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRadioSelect = (id: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.selectRadioStation(id);
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRadioVolume = (vol: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setRadioVolume(vol);
    setSettings(engine.getSettingsSnapshot());
  };
  const handleNextStorm = () => engineRef.current?.startNextStorm();
  const handleBuyUpgrade = (k: UpgradeKey) => engineRef.current?.buyUpgrade(k);
  const handleSelectPaint = (id: string) => engineRef.current?.selectOrBuyPaint(id);
  const handleSelectVehicle = (id: VehicleId) => engineRef.current?.buyOrSelectVehicle(id);
  const handleSelectAccessory = (id: AccessoryId) => engineRef.current?.buyOrSelectAccessory(id);
  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.updateSettings(partial);
    setSettings(engine.getSettingsSnapshot());
  };
  const handleRegenerateMap = () => {
    engineRef.current?.regenerateCurrentMap();
  };
  const handleConfirmNewGame = (resetDaily: boolean) => {
    const engine = engineRef.current;
    setShowNewGame(false);
    if (!engine) return;
    engine.startNewGame(resetDaily);
    setDailyState(engine.getDailySnapshot());
  };
  const handleClaimQuest = (index: number) => {
    const engine = engineRef.current;
    if (engine && engine.claimQuest(index)) {
      setDailyState(engine.getDailySnapshot());
    }
  };
  const handleClaimDailyBonus = () => {
    const engine = engineRef.current;
    if (engine && engine.claimDailyBonus()) {
      setDailyState(engine.getDailySnapshot());
    }
  };
  const handleRespawn = () => {
    engineRef.current?.respawnTruck();
    engineRef.current?.startGame();
  };

  const handleTouchChange = useCallback(
    (state: { throttle?: number; steer?: number; drift?: boolean; turbo?: boolean }) => {
      engineRef.current?.setTouchInput(state);
    },
    [],
  );

  const handleTouchClear = useCallback(() => {
    engineRef.current?.clearTouchInput();
  }, []);

  const touchEnabled =
    settings.touchMode === 'on' || (settings.touchMode === 'auto' && deviceHasTouch);
  const lang = settings.language;
  const accountLabel = authReady && user ? user.displayName || user.email || t(lang, 'account') : null;
  const dailyDefs = getDailyQuestsForDate(dailyState.dateKey);

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#C8DDF0]">
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full touch-none" />

      {/* Title Screen */}
      {hud.mode === 'title' && (
        <TitleScreen
          stormLevel={hud.stormLevel}
          coins={hud.coins}
          unclaimedQuests={hud.unclaimedQuests}
          achievementsUnlocked={hud.achievementsUnlocked}
          achievementsTotal={hud.achievementsTotal}
          isTouchDevice={touchEnabled}
          isNativeApp={nativeApp}
          playMode={hud.playMode}
          difficulty={settings.difficulty}
          mapPreset={settings.mapPreset}
          language={settings.language}
          accountLabel={accountLabel}
          onStart={handleStart}
          onChangePlayMode={handleChangePlayMode}
          onChangeDifficulty={handleChangeDifficulty}
          onChangeMapPreset={handleChangeMapPreset}
          onChangeLanguage={handleChangeLanguage}
          onOpenQuests={handleToggleQuests}
          onOpenAchievements={handleToggleAchievements}
          onOpenLeaderboard={handleToggleLeaderboard}
          onOpenSettings={handleToggleSettings}
          onOpenNewGame={() => setShowNewGame(true)}
          onOpenAccount={() => setShowAccount(true)}
          playerName={playerAppearance.name}
          jacketColor={playerAppearance.jacketColor}
          coopRoomCode={coopRoom?.code ?? null}
          coopPlayerCount={coopRoom?.players.length ?? 0}
          coopMaxPlayers={coopRoom?.maxPlayers ?? 4}
          onOpenCharacter={() => setShowCharacter(true)}
          onOpenCoop={() => setShowCoop(true)}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.mode === 'playing' && (
        <HudOverlay
          hud={hud}
          touchActive={touchEnabled}
          isNativeApp={nativeApp}
          radioEnabled={settings.radioEnabled}
          radioVolume={settings.radioVolume}
          onMinimapCanvasChange={handleMinimapCanvasChange}
          onToggleShop={handleToggleShop}
          onToggleQuests={handleToggleQuests}
          onToggleAchievements={handleToggleAchievements}
          onToggleLeaderboard={handleToggleLeaderboard}
          onToggleSettings={handleToggleSettings}
          onToggleCameraView={handleToggleCameraView}
          onCycleCamera={handleCycleCamera}
          onHorn={handleHorn}
          onToggleOnFoot={handleToggleOnFoot}
          onShovel={handleShovel}
          onShovelHold={handleShovelHold}
          onRepairTruck={handleRepairTruck}
          onRefuel={handleRefuel}
          onFuelCanAction={handleFuelCanAction}
          onRadioToggle={handleRadioToggle}
          onRadioPrev={handleRadioPrev}
          onRadioNext={handleRadioNext}
          onRadioSelect={handleRadioSelect}
          onRadioVolume={handleRadioVolume}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onNextStorm={handleNextStorm}
          onRestartMode={handleRestartMode}
          coopRoomCode={coopRoom?.code ?? null}
          coopPlayerCount={coopRoom?.players.length ?? 0}
          coopMaxPlayers={coopRoom?.maxPlayers ?? 4}
          onOpenCharacter={() => setShowCharacter(true)}
          onOpenCoop={() => setShowCoop(true)}
        />
      )}

      {/* Story Life Daily Phase Strip (only in Shift mode, discreet & zero-clutter) */}
      {hud.mode === 'playing' && hud.playMode === 'shift' && hud.storyPhase && !hud.storyDialogue && (
        <div className="pointer-events-none fixed top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2 rounded-xl bg-[rgba(18,28,40,0.88)] border border-[#FFD452]/30 px-2.5 py-1 text-[10px] sm:text-xs font-display font-bold text-[#F5EFE4] shadow-md max-w-[92vw]">
          <span className="truncate text-[#FFD452]">
            {getStoryPhaseLabel(hud.storyPhase, hud.storyDay ?? hud.stormLevel, lang)}
          </span>
          {hud.storyPhase === 'morning_home' && (
            <>
              <span className="text-white/25">·</span>
              <span className="text-[#C8DDF0] tabular-nums shrink-0">
                {hud.storyDoneCount ?? 0}/{hud.storyTotalCount ?? 3}
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.skipMorningHome()}
                className="pointer-events-auto ml-1 rounded-lg bg-[#E6A93B]/25 hover:bg-[#E6A93B]/40 border border-[#FFD452]/40 px-2 py-0.5 text-[10px] font-bold text-[#FFF3D1] transition-colors shrink-0"
              >
                {lang === 'en' ? 'Head Out' : 'Berangkat'}
              </button>
            </>
          )}
          {hud.storyPhase === 'evening_home' && hud.storyReadyToReturn && (
            <button
              type="button"
              onClick={() => engineRef.current?.finishShiftNow()}
              className="pointer-events-auto ml-1 rounded-lg bg-[#4EA876]/30 hover:bg-[#4EA876]/45 border border-[#68D391]/45 px-2 py-0.5 text-[10px] font-bold text-[#E6FFEF] transition-colors shrink-0"
            >
              {lang === 'en' ? 'Finish Now' : 'Selesai Cepat'}
            </button>
          )}
        </div>
      )}

      {/* Contextual interactive home hotspot button (morning porch / evening door) */}
      {hud.mode === 'playing' && hud.storyHomeSpot && !hud.storyDialogue && (() => {
        const SpotIcon =
          hud.storyHomeSpot.kind === 'coffee'
            ? Coffee
            : hud.storyHomeSpot.kind === 'mail'
              ? Mail
              : hud.storyHomeSpot.kind === 'hearth'
                ? Flame
                : Home;
        return (
          <div className="fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-30">
            <button
              type="button"
              onClick={() => engineRef.current?.interactStorySpot()}
              className="flex items-center gap-2 rounded-2xl bg-[#E6A93B] hover:bg-[#F0B84B] text-[#1A1308] font-display font-extrabold text-xs sm:text-sm px-4 py-2.5 shadow-[0_8px_28px_rgba(230,169,59,0.5)] border-2 border-[#FFF3D1]/70 transition-transform active:scale-95"
            >
              <SpotIcon className="w-4 h-4 shrink-0" />
              <span>{hud.storyHomeSpot.label}</span>
              <span className="hidden sm:inline-block rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-bold">
                E
              </span>
            </button>
          </div>
        );
      })()}

      {/* Cozy Story Life Dialogue Modal */}
      {hud.mode === 'playing' && hud.storyDialogue && (
        <StoryDialogueModal
          dialogue={hud.storyDialogue}
          warmth={hud.storyWarmth ?? 0}
          language={lang}
          onChoose={(choiceId) => engineRef.current?.chooseStoryOption(choiceId)}
        />
      )}

      {/* Mobile Multi-Touch Controls (adaptive Drive D-pad / Walk 360° analog modes) */}
      <TouchControls
        visible={hud.mode === 'playing' && touchEnabled && !hud.storyDialogue && !showAccount && !showNewGame && !showCharacter && !showCoop && !loadingState.active}
        turboActive={hud.isTurboActive}
        driftActive={hud.isDrifting}
        onFoot={hud.onFoot}
        nearTruck={hud.nearTruck}
        nearGarage={hud.nearGarage}
        nearFuelPump={hud.nearFuelPump}
        nearObstacleKind={hud.nearObstacleKind}
        carryingFuelCan={hud.carryingFuelCan}
        truckCondition={hud.truckCondition}
        truckFuel={hud.truckFuel}
        stallReason={hud.stallReason}
        refuelCost={hud.refuelCost}
        fuelCanCost={hud.fuelCanCost}
        repairCost={hud.repairCost}
        touchScale={settings.touchScale}
        touchOpacity={settings.touchOpacity}
        language={settings.language}
        onChange={handleTouchChange}
        onClear={handleTouchClear}
        onToggleOnFoot={handleToggleOnFoot}
        onHorn={handleHorn}
        onShovel={handleShovel}
        onShovelHold={handleShovelHold}
        onRepairTruck={handleRepairTruck}
        onRefuel={handleRefuel}
        onFuelCanAction={handleFuelCanAction}
      />

      {/* Pause Modal */}
      {hud.mode === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-[#0E1822]/55"
          style={{
            paddingTop: 'max(10px, env(safe-area-inset-top))',
            paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(10px, env(safe-area-inset-left))',
            paddingRight: 'max(10px, env(safe-area-inset-right))',
          }}
        >
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-4 sm:p-6 text-center">
            <h2 className="font-display font-extrabold text-xl sm:text-2xl">{t(lang, 'paused')}</h2>
            <p className="text-[11px] sm:text-xs text-[#B8CCE0] mt-0.5 sm:mt-1 tabular-nums">
              Storm {hud.stormLevel} · {Math.round(hud.clearedPct)}% {t(lang, 'cleared')} · ${hud.coins}
              {hud.pendingShiftCoins > 0 ? ` · +$${hud.pendingShiftCoins} ${t(lang, 'pendingShiftShort')}` : ''}
            </p>
            <p className="text-[10px] sm:text-[11px] text-[#9FC0DC] mt-0.5">{hud.mapArchetypeLabel}</p>
            {hud.pendingShiftCoins > 0 && (
              <p className="mt-1.5 text-[10px] sm:text-[11px] text-[#FFD452]/90">
                {t(lang, 'unbankedWarning')}
              </p>
            )}
            <div className="mt-3 sm:mt-5 flex flex-col gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2 sm:py-2.5 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-xs sm:text-sm transition-colors"
              >
                {t(lang, 'resumePlowing')}
              </button>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleToggleQuests}
                  className="py-2 sm:py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-xs border border-white/10 transition-colors"
                >
                  {hud.unclaimedQuests > 0
                    ? `${t(lang, 'quests')} (${hud.unclaimedQuests})`
                    : t(lang, 'dailyQuests')}
                </button>
                <button
                  type="button"
                  onClick={handleToggleShop}
                  className="py-2 sm:py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-xs border border-white/10 transition-colors"
                >
                  {t(lang, 'openGarage')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleToggleSettings}
                  className="py-2 sm:py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-xs border border-white/10 transition-colors"
                >
                  {t(lang, 'settings')}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateMap}
                  className="py-2 sm:py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#C8DDF0] font-semibold text-xs border border-white/10 transition-colors"
                >
                  {t(lang, 'shuffleMap')}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#121B26] p-1 border border-white/10">
                {PLAY_MODE_CONFIGS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChangePlayMode(m.id)}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-display font-bold transition-colors ${
                      hud.playMode === m.id
                        ? 'bg-[#D95F2B] text-[#FBF7F0]'
                        : 'text-[#B8CCE0] hover:bg-white/5'
                    }`}
                  >
                    {m.id === 'shift' ? t(lang, 'modeShift') : m.id === 'zen' ? t(lang, 'modeZen') : t(lang, 'modeTimeAttack')}
                  </button>
                ))}
              </div>
              <div className={`grid gap-1.5 sm:gap-2 ${nativeApp ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={handleToggleAchievements}
                  className="py-1.5 sm:py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#FFD452] font-display font-bold text-xs border border-white/10 transition-colors"
                >
                  {t(lang, 'badges')} ({hud.achievementsUnlocked}/{hud.achievementsTotal})
                </button>
                {!nativeApp && (
                  <button
                    type="button"
                    onClick={handleToggleLeaderboard}
                    className="py-1.5 sm:py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#FFD452] font-display font-bold text-xs border border-white/10 transition-colors"
                  >
                    {t(lang, 'leaderboard')}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShowCharacter(true)}
                  className="py-1.5 sm:py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-xs border border-white/10 transition-colors"
                >
                  {t(lang, 'characterBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCoop(true)}
                  className="py-1.5 sm:py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#A6E1FA] font-display font-bold text-xs border border-[#38BDF8]/30 transition-colors"
                >
                  {coopRoom ? `${coopRoom.code} (${coopRoom.players.length}/${coopRoom.maxPlayers})` : t(lang, 'coopBtn')}
                </button>
              </div>
              {!nativeApp && (
                <button
                  type="button"
                  onClick={() => setShowAccount(true)}
                  className="w-full py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#FFD452] font-display font-bold text-xs sm:text-sm border border-[#E6A93B]/35 transition-colors"
                >
                  {user ? `${t(lang, 'account')}: ${user.displayName || t(lang, 'accountConnected')}` : t(lang, 'signInCloud')}
                </button>
              )}
              <button
                type="button"
                onClick={handleRespawn}
                className="w-full py-1.5 sm:py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#C8DDF0] font-semibold text-xs border border-white/10 transition-colors"
              >
                {t(lang, 'resetTruck')}
              </button>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#2B3D52] hover:bg-[#354B63] text-[#F5EFE4] font-display font-bold text-xs border border-white/15 transition-colors"
                >
                  <Home className="w-3.5 h-3.5 text-[#FFD452]" />
                  <span>{t(lang, 'mainMenu')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewGame(true)}
                  className="py-2 rounded-xl bg-[#4A2525] hover:bg-[#5E2D2D] text-[#FFD0C4] font-display font-bold text-xs border border-[#D95F2B]/40 transition-colors"
                >
                  {t(lang, 'newGame')}
                </button>
              </div>
              <PWAInstallButton variant="modal" />
            </div>
          </div>
        </div>
      )}

      {/* Garage Shop Modal with live 3D spinning truck showroom */}
      {hud.mode === 'shop' && (
        <ShopModal
          hud={hud}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectPaint={handleSelectPaint}
          onSelectVehicle={handleSelectVehicle}
          onSelectAccessory={handleSelectAccessory}
          onSpinDelta={handleSpinGarage}
          onCameraControl={handleGarageCamera}
          onPreviewItem={handleGaragePreview}
          onTestHorn={handleGarageHornTest}
          onClose={handleToggleShop}
        />
      )}

      {/* Achievements (Lencana Prestasi) Modal */}
      {hud.mode === 'achievements' && (
        <AchievementsModal
          state={achievements}
          coins={hud.coins}
          language={settings.language}
          onClose={handleToggleAchievements}
        />
      )}

      {/* Global Leaderboard Modal */}
      {hud.mode === 'leaderboard' && (
        <LeaderboardModal
          currentUserId={user?.uid ?? null}
          language={settings.language}
          onClose={handleToggleLeaderboard}
        />
      )}

      {/* Daily Quests Modal */}
      {hud.mode === 'quests' && (
        <QuestsModal
          defs={dailyDefs}
          state={dailyState}
          coins={hud.coins}
          language={settings.language}
          onClaimQuest={handleClaimQuest}
          onClaimBonus={handleClaimDailyBonus}
          onClose={handleToggleQuests}
        />
      )}

      {/* Settings Modal */}
      {hud.mode === 'settings' && (
        <SettingsModal
          settings={settings}
          hud={hud}
          onUpdate={handleUpdateSettings}
          onToggleMute={handleToggleMute}
          onRadioToggle={handleRadioToggle}
          onRadioPrev={handleRadioPrev}
          onRadioNext={handleRadioNext}
          onRadioSelect={handleRadioSelect}
          onRadioVolume={handleRadioVolume}
          onTestAudio={() => engineRef.current?.playAudioPreview()}
          onRegenerateMap={handleRegenerateMap}
          onOpenNewGame={() => setShowNewGame(true)}
          onClose={handleToggleSettings}
        />
      )}

      {/* Shift Complete / Time Attack Medal Modal + Unobstructed Victory Flyover Toggle */}
      {hud.mode === 'shiftComplete' && hud.shiftSummary && (() => {
        const s = hud.shiftSummary;
        const timePass = !s.failed && s.timeSeconds <= s.parTimeSec;
        const healthPass = !s.failed && s.truckConditionPct >= 75;
        const missionsPass = !s.failed && s.missionsDone >= s.missionsTarget;
        const nextPlow = VEHICLE_DEFS.find((v) => !hud.unlockedVehicles.includes(v.id)) ?? null;
        return (
          <>
            {!s.failed && (
              <button
                type="button"
                onClick={() => setHideSummaryCard((v) => !v)}
                className="fixed top-4 right-4 z-40 flex items-center gap-2 rounded-xl bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-3.5 py-2 border border-white/20 transition-colors shadow-lg"
              >
                {hideSummaryCard ? (
                  <>
                    <Eye className="w-4 h-4 text-[#FFD452]" />
                    <span>{t(lang, 'showSummary')}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4 text-[#E6A93B]" />
                    <span>{t(lang, 'hideCardFlyover')}</span>
                  </>
                )}
              </button>
            )}

            {!hideSummaryCard && (
              <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-[#0E1822]/45">
                <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#192432]/96 text-[#F5EFE4] border border-[#E6A93B]/50 shadow-2xl p-4 sm:p-6 text-center">
                  <p className="text-[11px] sm:text-xs font-semibold text-[#E6A93B]">
                    {s.playMode === 'timeAttack'
                      ? s.failed
                        ? t(lang, 'timeAttackFailed')
                        : `${t(lang, 'timeAttackMedal')} ${
                            s.medal === 'gold'
                              ? t(lang, 'medalGold')
                              : s.medal === 'silver'
                                ? t(lang, 'medalSilver')
                                : t(lang, 'medalBronze')
                          }`
                      : `Storm ${s.stormLevel} ${t(lang, 'stormCleared')} · ${hud.mapArchetypeLabel}`}
                  </p>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl mt-0.5">
                    {s.failed ? t(lang, 'tryAgain') : s.stormName}
                  </h2>

                  {/* 1-3 Star Showcase */}
                  {!s.failed && (
                    <div className="mt-2.5 flex flex-col items-center gap-1">
                      <div className="flex items-center justify-center gap-2" aria-label={`${s.stars}/3 ${t(lang, 'starRatingTitle')}`}>
                        {[1, 2, 3].map((idx) => {
                          const earned = idx <= s.stars;
                          return (
                            <Star
                              key={idx}
                              className={`w-7 h-7 sm:w-8 sm:h-8 transition-transform ${
                                earned
                                  ? 'text-[#FFD452] fill-[#FFD452] drop-shadow-[0_2px_8px_rgba(255,212,82,0.45)]'
                                  : 'text-white/20 fill-white/5'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#B8CCE0] tabular-nums">
                        <span>
                          {t(lang, 'starRatingTitle')} {s.stars}/3
                        </span>
                        {s.starBonus > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#FFD452]">
                              {t(lang, 'starBonusLabel')} +${s.starBonus}
                            </span>
                          </>
                        )}
                        {s.bestStarsForLevel > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {t(lang, 'bestStarsLabel')} {s.bestStarsForLevel}/3
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {s.failed && (
                    <p className="text-xs text-[#9FC0DC] mt-1">{t(lang, 'failedHint')}</p>
                  )}

                  {/* Cozy Story Life Journal Recap */}
                  {!s.failed && s.storyNote && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#E6A93B]/10 border border-[#FFD452]/25 px-3 py-1.5 text-left">
                      <p className="text-[11px] text-[#F5EFE4]/90 leading-snug line-clamp-2">
                        {s.storyNote}
                      </p>
                      <span className="flex items-center gap-1 shrink-0 rounded-lg bg-[#E6A93B]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFD452] tabular-nums">
                        <Heart className="w-3 h-3 fill-[#FFD452]" />
                        {s.storyWarmth ?? 0}
                      </span>
                    </div>
                  )}

                  {/* 3-Criteria Mastery Checklist */}
                  {!s.failed && (
                    <div className="mt-3.5 grid grid-cols-3 gap-1.5 text-left">
                      <div
                        className={`rounded-xl px-2.5 py-2 border ${
                          timePass
                            ? 'bg-[#1D352B]/65 border-[#68D391]/40'
                            : 'bg-[#223042]/75 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] text-[#B8CCE0]">
                          <span className="truncate">{t(lang, 'criteriaTime')}</span>
                          {timePass ? (
                            <Check className="w-3 h-3 text-[#68D391] shrink-0" />
                          ) : (
                            <Minus className="w-3 h-3 text-white/35 shrink-0" />
                          )}
                        </div>
                        <div
                          className={`font-display font-bold text-xs tabular-nums mt-0.5 ${
                            timePass ? 'text-[#68D391]' : 'text-[#F5EFE4]'
                          }`}
                        >
                          {formatTime(s.timeSeconds)}
                          <span className="text-[10px] font-normal text-[#9FC0DC]">
                            /{formatTime(s.parTimeSec)}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`rounded-xl px-2.5 py-2 border ${
                          healthPass
                            ? 'bg-[#1D352B]/65 border-[#68D391]/40'
                            : 'bg-[#223042]/75 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] text-[#B8CCE0]">
                          <span className="truncate">{t(lang, 'criteriaHealth')}</span>
                          {healthPass ? (
                            <Check className="w-3 h-3 text-[#68D391] shrink-0" />
                          ) : (
                            <Minus className="w-3 h-3 text-white/35 shrink-0" />
                          )}
                        </div>
                        <div
                          className={`font-display font-bold text-xs tabular-nums mt-0.5 ${
                            healthPass ? 'text-[#68D391]' : 'text-[#F5EFE4]'
                          }`}
                        >
                          {s.truckConditionPct}%
                          <span className="text-[10px] font-normal text-[#9FC0DC]">/75%</span>
                        </div>
                      </div>

                      <div
                        className={`rounded-xl px-2.5 py-2 border ${
                          missionsPass
                            ? 'bg-[#1D352B]/65 border-[#68D391]/40'
                            : 'bg-[#223042]/75 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] text-[#B8CCE0]">
                          <span className="truncate">{t(lang, 'criteriaMissions')}</span>
                          {missionsPass ? (
                            <Check className="w-3 h-3 text-[#68D391] shrink-0" />
                          ) : (
                            <Minus className="w-3 h-3 text-white/35 shrink-0" />
                          )}
                        </div>
                        <div
                          className={`font-display font-bold text-xs tabular-nums mt-0.5 ${
                            missionsPass ? 'text-[#68D391]' : 'text-[#F5EFE4]'
                          }`}
                        >
                          {s.missionsDone}
                          <span className="text-[10px] font-normal text-[#9FC0DC]">
                            /{s.missionsTarget}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Total Shift Earnings Ledger */}
                  <div className="mt-3 rounded-xl bg-[#14202D] px-3.5 py-2.5 border border-[#E6A93B]/30 text-left">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#C8DDF0]">
                        {t(lang, 'totalShiftCoinsLabel')}
                      </span>
                      <span className="font-display font-extrabold text-lg sm:text-xl tabular-nums text-[#FFD452]">
                        +${s.coinsEarnedThisShift}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#9FC0DC] tabular-nums">
                      <span>
                        {s.salvagePct ? t(lang, 'salvageCoinsLabel') : t(lang, 'shiftWorkCoinsLabel')} +$
                        {s.pendingWorkCoins}
                      </span>
                      {s.shiftBonus > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {s.playMode === 'timeAttack' ? t(lang, 'medalBonus') : t(lang, 'shiftBonus')} +$
                            {s.shiftBonus}
                          </span>
                        </>
                      )}
                      {s.starBonus > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#FFD452]">
                            {t(lang, 'starBonusLabel')} +${s.starBonus}
                          </span>
                        </>
                      )}
                      {s.spotlessBonus > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#68D391]">Spotless +${s.spotlessBonus}</span>
                        </>
                      )}
                    </div>
                    <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#9FC0DC]">{t(lang, 'walletAfterLabel')}</span>
                      <span className="font-bold text-[#F5EFE4]">${hud.coins}</span>
                    </div>
                  </div>

                  {/* Core Stats & Village Mission Breakdown */}
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-left">
                    <div className="rounded-xl bg-[#223042] px-3 py-2 border border-white/10">
                      <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'townCleared')}</div>
                      <div className="font-display font-bold text-base sm:text-lg tabular-nums text-[#F5EFE4]">
                        {Math.round(s.clearedPct)}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#223042] px-3 py-2 border border-white/10">
                      <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'bestDriftCombo')}</div>
                      <div className="font-display font-bold text-base sm:text-lg tabular-nums text-[#F5EFE4]">
                        {s.bestCombo}x
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#223042] px-3 py-2 border border-white/10">
                      <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'time')}</div>
                      <div className="font-display font-bold text-base sm:text-lg tabular-nums text-[#F5EFE4]">
                        {formatTime(s.timeSeconds)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 rounded-xl bg-[#223042]/75 px-3 py-2 border border-white/10 text-left">
                    <div className="flex items-center justify-between text-[10px] text-[#B8CCE0]">
                      <span>{t(lang, 'missionsBreakdown')}</span>
                      <span className="font-bold text-[#F5EFE4] tabular-nums">{s.missionsDone}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#C8DDF0] tabular-nums">
                      <span>
                        {t(lang, 'rescuesShort')} {s.rescuesCount}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t(lang, 'sidewalksShort')} {s.sidewalksCount}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t(lang, 'obstaclesShort')} {s.obstaclesCount}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t(lang, 'jobsShort')} {s.jobsCount}
                      </span>
                    </div>
                  </div>

                  {/* Next Storm Preview & Garage Progress */}
                  {!s.failed && (s.nextStormPreview || nextPlow || hud.affordableUpgrade) && (
                    <div className="mt-2.5 rounded-xl bg-[#14202D] px-3.5 py-2.5 border border-white/10 text-left space-y-2">
                      {s.nextStormPreview && (
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#FFD452]">
                            <span>
                              {t(lang, 'nextStormPreviewLabel')} {s.nextStormPreview.level} ·{' '}
                              {s.nextStormPreview.name}
                            </span>
                            <span className="text-[#68D391] tabular-nums shrink-0">
                              {t(lang, 'targetClearLabel')} {s.nextStormPreview.targetPct}%
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#9FC0DC]">
                            <span className="truncate">
                              {s.nextStormPreview.biomeLabel} · {s.nextStormPreview.archetypeLabel}
                            </span>
                            <span className="text-[#E6A93B] font-semibold tabular-nums shrink-0">
                              {s.nextStormPreview.coinMultiplier}x Koin
                            </span>
                          </div>
                        </div>
                      )}

                      {nextPlow ? (
                        <div className={s.nextStormPreview ? 'pt-1.5 border-t border-white/10' : ''}>
                          <div className="flex items-center justify-between text-[10px] text-[#B8CCE0] tabular-nums">
                            <span>
                              {t(lang, 'nextPlowLabel')}:{' '}
                              <strong className="text-[#F5EFE4]">{nextPlow.name}</strong>
                            </span>
                            <span className={hud.coins >= nextPlow.cost ? 'text-[#68D391] font-bold' : ''}>
                              ${hud.coins}/${nextPlow.cost}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#E6A93B] origin-left transition-transform duration-300"
                              style={{
                                width: '100%',
                                transform: `scaleX(${Math.min(1, hud.coins / Math.max(1, nextPlow.cost))})`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        hud.affordableUpgrade && (
                          <div className="text-[11px] font-semibold text-[#68D391]">
                            {t(lang, 'garageMilestoneReady')}
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex flex-col gap-2">
                    {s.playMode === 'timeAttack' ? (
                      <button
                        type="button"
                        onClick={handleRestartMode}
                        className="w-full py-2.5 sm:py-3 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-sm sm:text-base transition-colors"
                      >
                        {t(lang, 'retryTimeAttack')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextStorm}
                        className="w-full py-2.5 sm:py-3 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-sm sm:text-base transition-colors"
                      >
                        {t(lang, 'startStorm')} {s.stormLevel + 1}
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleToggleShop}
                        className="relative flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm transition-colors"
                      >
                        <span>{t(lang, 'openGarage')}</span>
                        {hud.affordableUpgrade && (
                          <span className="w-2 h-2 rounded-full bg-[#FFD452]" aria-label="Upgrade ready" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleQuests}
                        className="py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#FFD452] font-display font-bold text-xs sm:text-sm border border-[#E6A93B]/35 transition-colors"
                      >
                        {hud.unclaimedQuests > 0
                          ? `${t(lang, 'quests')} (${hud.unclaimedQuests})`
                          : t(lang, 'dailyQuests')}
                      </button>
                    </div>
                    {!s.failed && (
                      <button
                        type="button"
                        onClick={handleStart}
                        className="w-full py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-semibold text-xs sm:text-sm border border-white/10 transition-colors"
                      >
                        {t(lang, 'keepPlowing')}
                      </button>
                    )}
                    {!nativeApp && !user && (
                      <button
                        type="button"
                        onClick={() => setShowAccount(true)}
                        className="py-1.5 rounded-xl text-xs font-semibold text-[#FFD452] hover:bg-white/5 transition-colors"
                      >
                        {t(lang, 'signInPrompt')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Account & Cloud Save Modal */}
      {!nativeApp && showAccount && (
        <AccountModal
          user={user}
          authBusy={authBusy}
          authError={authError}
          syncStatus={syncStatus}
          lastSyncedLabel={lastSyncedLabel}
          hud={hud}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onManualSync={handleManualSync}
          onClose={() => setShowAccount(false)}
        />
      )}

      {/* New Game Confirmation Modal */}
      {showNewGame && (
        <NewGameModal
          stormLevel={hud.stormLevel}
          coins={hud.coins}
          onConfirm={handleConfirmNewGame}
          onCancel={() => setShowNewGame(false)}
        />
      )}

      {/* Character Customization Studio Modal */}
      <CharacterModal
        open={showCharacter}
        appearance={playerAppearance}
        language={settings.language}
        onChange={handleAppearanceChange}
        onClose={() => setShowCharacter(false)}
      />

      {/* Online Co-op Room Lobby Modal */}
      <CoopModal
        open={showCoop}
        language={settings.language}
        room={coopRoom}
        localPlayerId={coopPlayerId}
        busy={coopBusy}
        errorMsg={coopError}
        initialJoinCode={initialCoopCode}
        defaultPlayMode={hud.playMode}
        defaultMapPreset={settings.mapPreset}
        defaultDifficulty={settings.difficulty}
        onCreateRoom={handleCreateCoopRoom}
        onJoinRoom={handleJoinCoopRoom}
        onStartMatch={handleStartCoopMatch}
        onLeaveRoom={handleLeaveCoopRoom}
        onClose={() => setShowCoop(false)}
      />

      {/* Mobile portrait hint + one-tap Landscape Fullscreen button */}
      {!nativeApp &&
        touchEnabled &&
        isPortrait &&
        !landscapeHintDismissed &&
        !showAccount &&
        !showNewGame &&
        !showCharacter &&
        !showCoop &&
        (hud.mode === 'title' || hud.mode === 'playing') && (
          <div
            className={`fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-[#162230]/92 text-[#F5EFE4] border border-[#E6A93B]/45 shadow-xl px-3.5 py-2.5 flex items-center gap-2.5 ${
              hud.mode === 'playing' ? 'top-16' : 'bottom-14'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D95F2B]/20 text-[#FFD452] border border-[#E6A93B]/30">
              <RotateCw className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-xs text-[#F5EFE4] truncate">
                {t(lang, 'rotateLandscapeTitle')}
              </div>
              <div className="text-[10px] text-[#B8CCE0] truncate">
                {t(lang, 'rotateLandscapeHint')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => tryEnterLandscapeFullscreen(true)}
              className="shrink-0 flex items-center gap-1 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-[11px] px-2.5 py-1.5 transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
              <span>{t(lang, 'rotateLandscapeBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setLandscapeHintDismissed(true)}
              aria-label={t(lang, 'close')}
              className="shrink-0 p-1 rounded-lg text-[#B8CCE0] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      {/* Animated Snowplow Loading Screen (initial boot + new map builds) */}
      <LoadingScreen loading={loadingState} language={settings.language} />

      {/* Offline status notice */}
      <OfflineIndicator />
    </div>
  );
}
