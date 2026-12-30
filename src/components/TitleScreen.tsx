import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trophy,
  Truck,
  User as UserIcon,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../game/i18n';
import {
  DifficultyMode,
  LanguageMode,
  MAP_PRESET_CONFIGS,
  MapPresetId,
  ModeCategory,
  PLAY_MODE_CONFIGS,
  PlayMode,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  stormLevel: number;
  coins: number;
  unclaimedQuests: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  isTouchDevice: boolean;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  mapPreset: MapPresetId;
  language: LanguageMode;
  accountLabel: string | null;
  isNativeApp?: boolean;
  onStart: () => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onChangeDifficulty: (diff: DifficultyMode) => void;
  onChangeMapPreset: (preset: MapPresetId) => void;
  onChangeLanguage: (lang: LanguageMode) => void;
  onOpenQuests: () => void;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenNewGame: () => void;
  onOpenAccount: () => void;
  playerName: string;
  jacketColor: string;
  coopRoomCode: string | null;
  coopPlayerCount: number;
  coopMaxPlayers: number;
  onOpenCharacter: () => void;
  onOpenCoop: () => void;
}

export function TitleScreen({
  stormLevel,
  coins,
  unclaimedQuests,
  achievementsUnlocked,
  achievementsTotal,
  isTouchDevice,
  playMode,
  difficulty,
  mapPreset,
  language,
  accountLabel,
  isNativeApp = false,
  onStart,
  onChangePlayMode,
  onChangeDifficulty,
  onChangeMapPreset,
  onChangeLanguage,
  onOpenQuests,
  onOpenAchievements,
  onOpenLeaderboard,
  onOpenSettings,
  onOpenNewGame,
  onOpenAccount,
  playerName,
  jacketColor,
  coopRoomCode,
  coopPlayerCount,
  coopMaxPlayers,
  onOpenCharacter,
  onOpenCoop,
}: TitleScreenProps) {
  const currentConfig = PLAY_MODE_CONFIGS.find((m) => m.id === playMode) || PLAY_MODE_CONFIGS[0];
  const [selectedCategory, setSelectedCategory] = useState<ModeCategory>(currentConfig.category);
  const [playSetupOpen, setPlaySetupOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(currentConfig.category);
  }, [currentConfig.category]);

  useEffect(() => {
    if (!playSetupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPlaySetupOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [playSetupOpen]);

  const modeLabel = (id: PlayMode) => {
    switch (id) {
      case 'shift':
        return t(language, 'modeShift');
      case 'zen':
        return t(language, 'modeZen');
      case 'timeAttack':
        return t(language, 'modeTimeAttack');
      case 'season':
        return t(language, 'modeSeason');
    }
  };
  const modeBadge = (id: PlayMode) => {
    switch (id) {
      case 'shift':
        return t(language, 'modeShiftBadge');
      case 'zen':
        return t(language, 'modeZenBadge');
      case 'timeAttack':
        return t(language, 'modeTimeAttackBadge');
      case 'season':
        return t(language, 'modeSeasonBadge');
    }
  };
  const modeGoal = (id: PlayMode) => {
    switch (id) {
      case 'shift':
        return t(language, 'modeShiftGoal');
      case 'zen':
        return t(language, 'modeZenGoal');
      case 'timeAttack':
        return t(language, 'modeTimeAttackGoal');
      case 'season':
        return t(language, 'modeSeasonGoal');
    }
  };
  const modeRules = (id: PlayMode) => {
    switch (id) {
      case 'shift':
        return t(language, 'modeShiftRules');
      case 'zen':
        return t(language, 'modeZenRules');
      case 'timeAttack':
        return t(language, 'modeTimeAttackRules');
      case 'season':
        return t(language, 'modeSeasonRules');
    }
  };
  const diffLabel = (id: DifficultyMode) =>
    id === 'easy' ? t(language, 'diffEasy') : id === 'hard' ? t(language, 'diffHard') : t(language, 'diffNormal');
  const mapLabel = (id: MapPresetId) =>
    id === 'alpine_village'
      ? t(language, 'mapAlpineVillage')
      : id === 'frozen_lake'
        ? t(language, 'mapFrozenLake')
        : id === 'arctic_harbor'
          ? t(language, 'mapArcticHarbor')
          : id === 'alpine_canyon'
            ? t(language, 'mapAlpineCanyon')
            : id === 'glacier_summit'
              ? t(language, 'mapGlacierSummit')
              : t(language, 'mapAuto');

  const startLabel =
    playMode === 'shift'
      ? stormLevel > 1 || coins > 0
        ? `${t(language, 'continueStorm')} ${stormLevel}`
        : t(language, 'startShift')
      : playMode === 'zen'
        ? t(language, 'startZen')
        : playMode === 'timeAttack'
          ? t(language, 'startTimeAttack')
          : t(language, 'startSeason');

  const handleStartNow = () => {
    setPlaySetupOpen(false);
    onStart();
  };

  return (
    <div className="title-safe-pad fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none">
      {/* Subtle bottom scrim so unboxed metadata and CTAs remain crisp over bright snow */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-44 sm:h-56 bg-gradient-to-t from-[#0E1822]/75 via-[#0E1822]/28 to-transparent"
        aria-hidden="true"
      />

      {/* Top row: crisp wordmark (left) + compact utility cluster (right) */}
      <div className="relative z-10 flex items-start justify-between gap-2 sm:gap-4">
        <div className="min-w-0 shrink">
          <svg
            viewBox="0 0 420 126"
            className="title-logo-svg w-[180px] sm:w-[240px] md:w-[330px] h-auto drop-shadow-[0_4px_18px_rgba(22,34,48,0.32)]"
            aria-label="Pinecrest Plow"
          >
            <g transform="translate(6, 12)">
              <path
                d="M8 62 L32 22 L50 48 L66 14 L92 62 Z"
                fill="#2B5B45"
                stroke="#162230"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M58 30 L66 14 L74 30 L66 25 Z" fill="#F5EFE4" />
              <path d="M24 36 L32 22 L40 36 L32 32 Z" fill="#F5EFE4" />
              <path
                d="M2 58 Q46 50 98 58 L93 70 Q46 62 7 70 Z"
                fill="#E07A22"
                stroke="#162230"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </g>
            <text
              x="116"
              y="58"
              fill="#162230"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="-1.2"
              stroke="#F5EFE4"
              strokeWidth="7"
              paintOrder="stroke"
            >
              Pinecrest
            </text>
            <text
              x="118"
              y="99"
              fill="#D95F2B"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="800"
              fontSize="40"
              letterSpacing="-0.8"
              stroke="#162230"
              strokeWidth="7"
              paintOrder="stroke"
            >
              Plow
            </text>
          </svg>
        </div>

        {/* Clean single-row top-right utility controls */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0">
          <div
            className="flex items-center rounded-xl bg-[rgba(22,34,48,0.88)] p-0.5 border border-white/20 shrink-0"
            role="group"
            aria-label={t(language, 'language')}
          >
            {(['id', 'en'] as LanguageMode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-[11px] font-display font-extrabold uppercase transition-colors ${
                  language === code
                    ? 'bg-[#E6A93B] text-[#162230]'
                    : 'text-[#C8DDF0] hover:text-[#F5EFE4]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {!isNativeApp && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              title={t(language, 'leaderboardGlobal')}
              aria-label={t(language, 'leaderboardGlobal')}
              className="title-top-icon flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#FFD452] rounded-xl border border-white/20 transition-colors shrink-0"
            >
              <Trophy className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAchievements}
            title={t(language, 'achievements')}
            aria-label={t(language, 'achievements')}
            className="title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-2.5 h-9 sm:h-10 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Award className="w-4 h-4 text-[#FFD452]" />
            <span className="hidden lg:inline text-xs tabular-nums">
              {achievementsUnlocked}/{achievementsTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenQuests}
            title={t(language, 'quests')}
            aria-label={t(language, 'quests')}
            className="relative title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-2.5 sm:px-3 h-9 sm:h-10 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="w-4 h-4 text-[#FFD452]" />
            <span className="hidden md:inline">{t(language, 'quests')}</span>
            {unclaimedQuests > 0 && (
              <span className="flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[#FFD452] text-[#162230] text-[10px] font-extrabold tabular-nums leading-none">
                {unclaimedQuests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t(language, 'settings')}
            title={t(language, 'settings')}
            className="title-top-icon flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] rounded-xl border border-white/20 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4 text-[#E6A93B]" />
          </button>

          {!isNativeApp && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-2.5 sm:px-3.5 h-9 sm:h-10 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-4 h-4 text-[#E6A93B]" />
              <span className="hidden sm:inline max-w-[120px] truncate">
                {accountLabel ? accountLabel : t(language, 'account')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom scenic focal bar: unboxed active summary + Start CTA + Play Setup trigger */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5 sm:gap-4">
        <div className="flex flex-col items-start min-w-0">
          {/* Clean unboxed metadata strip (zero-pill discipline) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-semibold text-[#F5EFE4] tabular-nums drop-shadow-[0_1px_4px_rgba(14,24,34,0.85)]">
            <span>{modeLabel(playMode)}</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span>{diffLabel(difficulty)}</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span>{mapLabel(mapPreset)}</span>
            {coins > 0 && (
              <>
                <span aria-hidden="true" className="text-white/45">
                  ·
                </span>
                <span className="text-[#FFD452] font-bold">${coins}</span>
              </>
            )}
          </div>

          {/* Primary Play Actions */}
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleStartNow}
              className="title-start-btn flex items-center gap-2 font-display font-bold text-sm sm:text-base tracking-tight bg-[#D95F2B] hover:bg-[#C65222] active:translate-y-[1px] text-[#FBF7F0] px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl border-2 border-[#162230] shadow-[0_4px_0_#162230] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD452] focus-visible:ring-offset-2 focus-visible:ring-offset-[#162230]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>{startLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setPlaySetupOpen(true)}
              className="title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFD452]" />
              <span>{t(language, 'playSetupBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCharacter}
              className="title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] px-3 sm:px-3.5 py-2.5 sm:py-3 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <span
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-white/50 shrink-0"
                style={{ backgroundColor: jacketColor }}
              />
              <span className="max-w-[100px] truncate">{playerName || t(language, 'characterBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCoop}
              className={`title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm px-3 sm:px-3.5 py-2.5 sm:py-3 rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                coopRoomCode
                  ? 'bg-[#1D4E6E]/92 hover:bg-[#235F85] text-[#E0F2FE] border-[#38BDF8]/65'
                  : 'bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#A6E1FA] border-white/20'
              }`}
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#38BDF8]" />
              <span>
                {coopRoomCode
                  ? `${coopRoomCode} (${coopPlayerCount}/${coopMaxPlayers})`
                  : t(language, 'coopBtn')}
              </span>
            </button>

            {playMode === 'shift' && (stormLevel > 1 || coins > 0) && (
              <button
                type="button"
                onClick={onOpenNewGame}
                title={t(language, 'newGame')}
                className="title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm bg-[rgba(22,34,48,0.82)] hover:bg-[rgba(32,48,66,0.95)] text-[#C8DDF0] hover:text-[#F5EFE4] px-3 sm:px-3.5 py-2.5 sm:py-3 rounded-xl border border-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E6A93B]" />
                <span className="hidden sm:inline">{t(language, 'newGame')}</span>
              </button>
            )}

            <PWAInstallButton variant="title" />
          </div>
        </div>

        {/* Quiet desktop-only key legend so mobile landscape stays 100% uncluttered */}
        {!isTouchDevice && (
          <p className="hidden lg:block text-xs font-medium text-[#E2EEF8]/90 text-right max-w-md drop-shadow-[0_1px_4px_rgba(14,24,34,0.85)] leading-snug">
            {t(language, 'hintDesktop')}
          </p>
        )}
      </div>

      {/* Play Setup Drawer Overlay (all modes, difficulty, and map presets preserved) */}
      {playSetupOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-[#0E1822]/60 backdrop-blur-[2px]"
          style={{
            paddingTop: 'max(10px, env(safe-area-inset-top))',
            paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(10px, env(safe-area-inset-left))',
            paddingRight: 'max(10px, env(safe-area-inset-right))',
          }}
          onClick={() => setPlaySetupOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t(language, 'playSetupTitle')}
            onClick={(e) => e.stopPropagation()}
            className="combo-pop w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-4 sm:p-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#FFD452]" />
                <h2 className="font-display font-extrabold text-base sm:text-lg text-[#F5EFE4]">
                  {t(language, 'playSetupTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPlaySetupOpen(false)}
                aria-label={t(language, 'closePanel')}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#223042] hover:bg-[#2B3D52] text-[#C8DDF0] hover:text-[#F5EFE4] border border-white/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Tabs + Mode Cards */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-[#14202D] p-1 border border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('adventure');
                    if (currentConfig.category !== 'adventure') {
                      onChangePlayMode('shift');
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'adventure'
                      ? 'bg-[#2B6E4E] text-[#FBF7F0]'
                      : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t(language, 'modeCategoryAdventure')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('challenge');
                    if (currentConfig.category !== 'challenge') {
                      onChangePlayMode('timeAttack');
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'challenge'
                      ? 'bg-[#D95F2B] text-[#FBF7F0]'
                      : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t(language, 'modeCategoryChallenge')}</span>
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PLAY_MODE_CONFIGS.filter((m) => m.category === selectedCategory).map((m) => {
                const active = playMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangePlayMode(m.id)}
                    className={`text-left rounded-xl p-3 transition-colors duration-150 ${
                      active
                        ? 'bg-[#223447] border-2 border-[#FFD452]'
                        : 'bg-[#14202D] border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                            active
                              ? m.category === 'challenge'
                                ? 'bg-[#D95F2B] text-white'
                                : 'bg-[#2B6E4E] text-white'
                              : 'bg-white/10 text-[#C8DDF0]'
                          }`}
                        >
                          {m.icon === 'truck' && <Truck className="w-4 h-4" />}
                          {m.icon === 'sparkles' && <Sparkles className="w-4 h-4" />}
                          {m.icon === 'timer' && <Timer className="w-4 h-4" />}
                          {m.icon === 'calendar' && <Calendar className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="font-display font-bold text-sm text-[#F5EFE4] leading-tight">
                            {modeLabel(m.id)}
                          </div>
                          <div className="text-[10px] text-[#A6E1FA] font-medium leading-none mt-0.5">
                            {modeBadge(m.id)}
                          </div>
                        </div>
                      </div>
                      {active ? (
                        <CheckCircle2 className="w-4 h-4 text-[#FFD452] shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-white/20 shrink-0" />
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-[#B8CCE0] leading-snug">
                      {m.id === 'shift'
                        ? t(language, 'modeShiftDesc')
                        : m.id === 'zen'
                          ? t(language, 'modeZenDesc')
                          : m.id === 'timeAttack'
                            ? t(language, 'modeTimeAttackDesc')
                            : t(language, 'modeSeasonDesc')}
                    </p>

                    <div className="mt-2 pt-1.5 border-t border-white/10 space-y-1 text-[10px]">
                      <div className="text-[#F5EFE4] font-medium leading-tight">
                        <span className="text-[#FFD452] font-bold">{t(language, 'goalTitle')}: </span>
                        <span className="text-[#E2EEF8]">{modeGoal(m.id)}</span>
                      </div>
                      <div className="text-[#9FC0DC] leading-tight">
                        <span className="text-[#89C7E8] font-bold">{t(language, 'rulesTitle')}: </span>
                        <span>{modeRules(m.id)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Difficulty Section */}
            <div className="mt-3.5 pt-3 border-t border-white/10">
              <div className="text-xs font-semibold text-[#C8DDF0] mb-1.5">
                {t(language, 'difficultySection')}
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#14202D] p-1 border border-white/15">
                {(['easy', 'normal', 'hard'] as DifficultyMode[]).map((id) => {
                  const active = difficulty === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeDifficulty(id)}
                      className={`px-2 py-2 rounded-lg text-xs font-display font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#E6A93B] text-[#162230]'
                          : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                      }`}
                    >
                      {diffLabel(id)}
                      {id === 'hard' ? ' +40%' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Map Preset Section */}
            <div className="mt-3.5 pt-3 border-t border-white/10">
              <div className="text-xs font-semibold text-[#C8DDF0] mb-1.5">
                {t(language, 'mapSection')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {MAP_PRESET_CONFIGS.map((m) => {
                  const active = mapPreset === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeMapPreset(m.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-display font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#2B6E4E] text-[#FBF7F0] border border-[#68D391]/50'
                          : 'bg-[#14202D] text-[#C8DDF0] border border-white/10 hover:text-[#F5EFE4] hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: m.accentHex }}
                      />
                      <span className="truncate">{mapLabel(m.id)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPlaySetupOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm border border-white/10 transition-colors whitespace-nowrap"
              >
                {t(language, 'closePanel')}
              </button>
              <button
                type="button"
                onClick={handleStartNow}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-xs sm:text-sm border border-[#162230]/40 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t(language, 'playSetupApplyStart')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
