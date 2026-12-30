import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  ChevronRight,
  ClipboardCheck,
  CloudSnow,
  Eye,
  Footprints,
  Fuel,
  LayoutGrid,
  Map as MapIcon,
  Megaphone,
  Pause,
  RotateCcw,
  Settings,
  Snowflake,
  Trophy,
  Truck,
  User,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { t } from '../game/i18n';
import { HudSnapshot } from '../game/types';
import { RadioWidget } from './RadioWidget';

interface HudOverlayProps {
  hud: HudSnapshot;
  touchActive: boolean;
  isNativeApp?: boolean;
  radioEnabled: boolean;
  radioVolume: number;
  onMinimapCanvasChange: (canvas: HTMLCanvasElement | null) => void;
  onToggleShop: () => void;
  onToggleQuests: () => void;
  onToggleAchievements: () => void;
  onToggleLeaderboard: () => void;
  onToggleSettings: () => void;
  onToggleCameraView: () => void;
  onCycleCamera: () => void;
  onHorn: () => void;
  onToggleOnFoot: () => void;
  onShovel: () => void;
  onShovelHold: (held: boolean) => void;
  onRepairTruck: () => void;
  onRefuel: () => void;
  onFuelCanAction: () => void;
  onRadioToggle: () => void;
  onRadioPrev: () => void;
  onRadioNext: () => void;
  onRadioSelect: (id: string) => void;
  onRadioVolume: (vol: number) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onNextStorm: () => void;
  onRestartMode: () => void;
  coopRoomCode?: string | null;
  coopPlayerCount?: number;
  coopMaxPlayers?: number;
  onOpenCharacter: () => void;
  onOpenCoop: () => void;
}

export function HudOverlay({
  hud,
  touchActive,
  isNativeApp = false,
  radioEnabled,
  radioVolume,
  onMinimapCanvasChange,
  onToggleShop,
  onToggleQuests,
  onToggleAchievements,
  onToggleLeaderboard,
  onToggleSettings,
  onToggleCameraView,
  onCycleCamera,
  onHorn,
  onToggleOnFoot,
  onShovel,
  onShovelHold,
  onRepairTruck,
  onRefuel,
  onFuelCanAction,
  onRadioToggle,
  onRadioPrev,
  onRadioNext,
  onRadioSelect,
  onRadioVolume,
  onToggleMute,
  onTogglePause,
  onNextStorm,
  onRestartMode,
  coopRoomCode = null,
  coopPlayerCount = 0,
  coopMaxPlayers = 4,
  onOpenCharacter,
  onOpenCoop,
}: HudOverlayProps) {
  const pctClamped = Math.min(100, Math.round(hud.clearedPct));
  const goalPct = Math.round(hud.targetPct);
  const goalReached = hud.clearedPct >= hud.targetPct;
  const lang = hud.language;
  const diffLabel =
    hud.difficulty === 'easy'
      ? t(lang, 'diffEasy')
      : hud.difficulty === 'hard'
        ? t(lang, 'diffHard')
        : t(lang, 'diffNormal');
  const isFpv = hud.cameraView === 'fpv';
  const conditionColor =
    hud.truckCondition >= 50
      ? '#68D391'
      : hud.truckCondition >= 20
        ? '#FFD452'
        : '#FF6B4A';
  const fuelColor =
    hud.truckFuel >= 50
      ? '#68D391'
      : hud.truckFuel >= 20
        ? '#FFD452'
        : '#FF6B4A';
  const refuelPriceText = hud.refuelCost === 0 ? t(lang, 'emergencyFree') : `$${hud.refuelCost}`;
  const fuelCanPriceText = hud.fuelCanCost === 0 ? t(lang, 'emergencyFree') : `$${hud.fuelCanCost}`;
  const repairPriceText = hud.repairCost === 0 ? t(lang, 'emergencyFree') : `$${hud.repairCost}`;
  const [menuOpen, setMenuOpen] = useState(false);

  // Auto-hide state for Mission Progress Bar
  const [progressExpanded, setProgressExpanded] = useState(true);
  const progressTimerRef = useRef<number | null>(null);
  const lastPctRef = useRef(pctClamped);
  const lastJobKeyRef = useRef('');

  const revealProgress = useCallback((ms = 4500) => {
    setProgressExpanded(true);
    if (progressTimerRef.current !== null) {
      window.clearTimeout(progressTimerRef.current);
    }
    progressTimerRef.current = window.setTimeout(() => {
      progressTimerRef.current = null;
      setProgressExpanded(false);
    }, ms);
  }, []);

  useEffect(() => {
    if (hud.progressBarMode === 'auto') {
      revealProgress(4500);
    } else {
      if (progressTimerRef.current !== null) {
        window.clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      setProgressExpanded(hud.progressBarMode === 'always');
    }
    return () => {
      if (progressTimerRef.current !== null) {
        window.clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [hud.progressBarMode, revealProgress]);

  useEffect(() => {
    const jobKey = `${hud.activeJob?.kind ?? ''}-${hud.activeRescues}-${goalReached ? 1 : 0}`;
    if (hud.progressBarMode === 'auto') {
      if (pctClamped !== lastPctRef.current || jobKey !== lastJobKeyRef.current) {
        revealProgress(4500);
      }
    }
    lastPctRef.current = pctClamped;
    lastJobKeyRef.current = jobKey;
  }, [pctClamped, hud.activeJob?.kind, hud.activeRescues, goalReached, hud.progressBarMode, revealProgress]);

  // Auto-hide state for Minimap
  const [minimapExpanded, setMinimapExpanded] = useState(true);
  const minimapTimerRef = useRef<number | null>(null);

  // Compact single-row mobile progress detail peek state
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const mobileDetailsTimerRef = useRef<number | null>(null);

  const toggleMobileDetails = useCallback(() => {
    setMobileDetailsOpen((prev) => {
      const next = !prev;
      if (mobileDetailsTimerRef.current !== null) {
        window.clearTimeout(mobileDetailsTimerRef.current);
        mobileDetailsTimerRef.current = null;
      }
      if (next) {
        mobileDetailsTimerRef.current = window.setTimeout(() => {
          mobileDetailsTimerRef.current = null;
          setMobileDetailsOpen(false);
        }, 4200);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (mobileDetailsTimerRef.current !== null) {
        window.clearTimeout(mobileDetailsTimerRef.current);
        mobileDetailsTimerRef.current = null;
      }
    };
  }, []);

  const revealMinimap = useCallback((ms = 5000) => {
    setMinimapExpanded(true);
    if (minimapTimerRef.current !== null) {
      window.clearTimeout(minimapTimerRef.current);
    }
    minimapTimerRef.current = window.setTimeout(() => {
      minimapTimerRef.current = null;
      setMinimapExpanded(false);
    }, ms);
  }, []);

  useEffect(() => {
    if (hud.minimapMode === 'auto') {
      revealMinimap(5000);
    } else {
      if (minimapTimerRef.current !== null) {
        window.clearTimeout(minimapTimerRef.current);
        minimapTimerRef.current = null;
      }
      setMinimapExpanded(hud.minimapMode === 'always');
    }
    return () => {
      if (minimapTimerRef.current !== null) {
        window.clearTimeout(minimapTimerRef.current);
        minimapTimerRef.current = null;
      }
    };
  }, [hud.minimapMode, revealMinimap]);

  const showProgressCard =
    hud.progressBarMode === 'always' || (hud.progressBarMode === 'auto' && progressExpanded);
  const showMinimapCanvas =
    hud.minimapMode === 'always' || (hud.minimapMode === 'auto' && minimapExpanded);
  const progressBarColor =
    hud.playMode === 'zen' ? '#4FA8E8' : goalReached ? '#4EA876' : '#E6A93B';
  const compactLevelLabel =
    hud.playMode === 'zen'
      ? 'Zen'
      : hud.playMode === 'timeAttack'
        ? `TA·${hud.stormLevel}`
        : hud.playMode === 'season'
          ? `H${((hud.stormLevel - 1) % 7) + 1}/7`
          : `S${hud.stormLevel}`;

  const minimapCallbackRef = useCallback(
    (node: HTMLCanvasElement | null) => {
      onMinimapCanvasChange(node);
    },
    [onMinimapCanvasChange],
  );

  const radioProps = {
    stationId: hud.radioStationId,
    playing: hud.radioPlaying,
    enabled: radioEnabled,
    muted: hud.muted,
    volume: radioVolume,
    onTogglePlay: onRadioToggle,
    onPrev: onRadioPrev,
    onNext: onRadioNext,
    onSelectStation: onRadioSelect,
    onVolumeChange: onRadioVolume,
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Soft frost corner vignette in First-Person View (3D cab pillars, wheel & wipers render in WebGL) */}
      {isFpv && (
        <div
          className="pointer-events-none fixed inset-0"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 92% 86% at 50% 48%, rgba(255,255,255,0) 68%, rgba(215,232,248,0.22) 94%, rgba(22,34,48,0.34) 100%)',
          }}
        />
      )}
      {/* Projected floating score / combo popups */}
      {hud.popups.map((p) => (
        <div
          key={p.id}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            color: p.color,
            textShadow: '0 2px 0 #162230, 0 0 8px rgba(22,34,48,0.5)',
          }}
          className={`popup-float fixed font-display font-extrabold whitespace-nowrap tabular-nums ${
            p.size === 'lg' ? 'text-2xl' : p.size === 'md' ? 'text-lg' : 'text-sm'
          }`}
        >
          {p.text}
        </div>
      ))}

      {/* Projected online co-op teammate nametags */}
      {hud.remoteLabels?.map((rl) => (
        <div
          key={`remote-label-${rl.id}`}
          style={{
            left: `${rl.sx}%`,
            top: `${rl.sy}%`,
            transform: 'translate(-50%, -100%)',
          }}
          className="pointer-events-none fixed z-10 flex items-center gap-1 rounded-md bg-[rgba(16,24,36,0.82)] border border-white/20 px-1.5 py-0.5 text-[10px] font-display font-bold text-[#F5EFE4] shadow-md whitespace-nowrap"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0 border border-white/40"
            style={{ backgroundColor: rl.color }}
          />
          <span className="max-w-[90px] truncate">{rl.name}</span>
        </div>
      ))}

      {/* Dynamic Storm Warning & Extreme Weather Banner */}
      {hud.weather.alertActive && hud.weather.alertTitle && (
        <div className="pointer-events-none fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[92vw] sm:max-w-md">
          <div className="flex items-center gap-2.5 rounded-xl bg-[rgba(26,18,14,0.95)] border-2 border-[#FF8A38] shadow-[0_6px_24px_rgba(255,138,56,0.4)] px-4 py-2.5 text-center text-[#F5EFE4]">
            <AlertTriangle className="w-5 h-5 text-[#FF8A38] shrink-0 animate-bounce" />
            <div className="flex flex-col items-center">
              <span className="font-display font-black text-xs sm:text-sm text-[#FFD452] tracking-wider uppercase leading-tight">
                {hud.weather.alertTitle}
              </span>
              <span className="text-[10px] sm:text-[11px] text-[#E2EEF8] font-medium leading-tight mt-0.5">
                {hud.weather.alertDesc}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Multi-target color-coded guiding perimeter arrows (shown when off-screen) */}
      {hud.guideArrows
        .filter((a) => a.offscreen !== false)
        .map((arrow) => {
          const theme =
            arrow.kind === 'rescue'
              ? { border: '#38BDF8', text: '#38BDF8', bg: 'rgba(14, 30, 44, 0.92)' }
              : arrow.kind === 'sidewalk'
                ? { border: '#A6E1FA', text: '#A6E1FA', bg: 'rgba(16, 36, 52, 0.92)' }
                : arrow.kind === 'tow'
                  ? { border: '#FF8A38', text: '#FF8A38', bg: 'rgba(38, 22, 16, 0.92)' }
                  : arrow.kind === 'delivery'
                    ? { border: '#4EA876', text: '#68D391', bg: 'rgba(16, 36, 26, 0.92)' }
                    : arrow.kind === 'truck'
                      ? { border: '#E6A93B', text: '#FFE4A8', bg: 'rgba(38, 29, 14, 0.92)' }
                      : arrow.kind === 'obstacle'
                        ? { border: '#F97316', text: '#FDBA74', bg: 'rgba(42, 22, 12, 0.92)' }
                        : arrow.kind === 'fuel'
                          ? { border: '#FF6B4A', text: '#FFD452', bg: 'rgba(46, 20, 14, 0.94)' }
                          : { border: '#E6A93B', text: '#FFD452', bg: 'rgba(22, 34, 48, 0.9)' };
          return (
            <div
              key={`${arrow.kind}-${arrow.label}`}
              className="fixed left-1/2 top-1/2"
              style={{
                transform: `translate(-50%, -50%) rotate(${-arrow.angleDeg}deg) translateX(min(34vw, 35dvh, 300px))`,
              }}
            >
              <div
                className="flex flex-col items-center gap-0.5"
                style={{ transform: `rotate(${arrow.angleDeg}deg)` }}
              >
                <div
                  className="flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 shadow-md"
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.border,
                    color: theme.text,
                    transform: `rotate(${-arrow.angleDeg}deg)`,
                  }}
                >
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span
                  className="px-1 sm:px-1.5 py-0.5 rounded bg-[rgba(16,24,36,0.9)] text-[8px] sm:text-[9px] font-bold tabular-nums whitespace-nowrap border border-white/15"
                  style={{ color: theme.text }}
                >
                  {arrow.label} {arrow.distanceM}m
                </span>
              </div>
            </div>
          );
        })}

      {/* Top perimeter bar: compact progress (left) & coins/actions (right) */}
      <div
        className="flex items-start justify-between gap-1.5 sm:gap-2 p-2 sm:p-4 md:p-5"
        style={{
          paddingTop: 'max(8px, env(safe-area-inset-top))',
          paddingLeft: 'max(8px, env(safe-area-inset-left))',
          paddingRight: 'max(8px, env(safe-area-inset-right))',
        }}
      >
        {/* Top-left Storm progress & live minimap cluster */}
        <div className="flex flex-col items-start gap-1 sm:gap-2">
          {/* Top single row on mobile (compact 1-line progress + minimap peek) and auto-hide peek chips on desktop */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {/* Compact peek chip when progress bar is auto-hidden */}
            {hud.progressBarMode === 'auto' && !progressExpanded && (
              <button
                type="button"
                onClick={() => revealProgress(5000)}
                className="flex items-center gap-1.5 h-8 rounded-lg bg-[rgba(22,34,48,0.86)] hover:bg-[rgba(32,48,66,0.92)] border border-white/15 px-2 text-[11px] font-display font-bold text-[#F5EFE4] tabular-nums transition-colors whitespace-nowrap"
                title={t(lang, 'progressBar')}
              >
                <span>{compactLevelLabel}</span>
                <span className="text-[#B8CCE0]/60">·</span>
                <span>{pctClamped}%</span>
              </button>
            )}

            {/* Mobile / touch compact single-row progress bar (1 sleek horizontal line) */}
            {showProgressCard && (
              <div
                onClick={toggleMobileDetails}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') toggleMobileDetails();
                }}
                aria-expanded={mobileDetailsOpen}
                aria-label={t(lang, 'progressBar')}
                className={`${touchActive ? 'flex' : 'flex sm:hidden'} items-center gap-2 h-8 rounded-lg bg-[rgba(22,34,48,0.86)] border border-white/15 px-2.5 text-[#F5EFE4] cursor-pointer whitespace-nowrap select-none`}
              >
                <span className="text-[11px] font-display font-bold text-[#C8DDF0] shrink-0">
                  {compactLevelLabel}
                </span>
                <div className="relative w-14 h-1.5 rounded-full bg-white/15 overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full transition-transform duration-150 origin-left"
                    style={{
                      width: '100%',
                      transform: `scaleX(${Math.min(1, hud.clearedPct / 100)})`,
                      backgroundColor: progressBarColor,
                    }}
                  />
                  {hud.playMode !== 'zen' && (
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#F5EFE4]"
                      style={{ left: `${goalPct}%` }}
                    />
                  )}
                </div>
                <span className="font-display font-bold text-xs tabular-nums text-[#F5EFE4] shrink-0">
                  {pctClamped}%
                </span>
                {hud.playMode === 'timeAttack' && hud.timeRemainingSec !== null && (
                  <span
                    className={`text-[10px] font-display font-extrabold tabular-nums shrink-0 ${
                      hud.timeRemainingSec <= 15 ? 'text-[#FF8A38]' : 'text-[#FFD452]'
                    }`}
                  >
                    {Math.floor(hud.timeRemainingSec / 60)}:
                    {(hud.timeRemainingSec % 60).toString().padStart(2, '0')}
                  </span>
                )}
                {hud.playMode === 'zen' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestartMode();
                    }}
                    aria-label={t(lang, 'refreshSnow')}
                    title={t(lang, 'refreshSnow')}
                    className="flex items-center justify-center text-[#A6E1FA] hover:text-white shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {/* Inline auto-hide minimap peek button */}
            {hud.minimapMode === 'auto' && !minimapExpanded && (
              <button
                type="button"
                onClick={() => revealMinimap(5500)}
                aria-label={t(lang, 'minimap')}
                title={t(lang, 'minimap')}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[rgba(22,34,48,0.86)] hover:bg-[rgba(32,48,66,0.92)] border border-white/15 text-[#A6E1FA] transition-colors shrink-0"
              >
                <MapIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile expandable progress details popover (only when tapped) */}
          {showProgressCard && mobileDetailsOpen && (
            <div
              onClick={() => setMobileDetailsOpen(false)}
              className={`${touchActive ? 'block' : 'block sm:hidden'} pointer-events-auto cursor-pointer bg-[rgba(22,34,48,0.92)] text-[#F5EFE4] rounded-lg px-2.5 py-1.5 border border-white/15 min-w-[178px] text-[10px] space-y-0.5`}
            >
              <div className="flex items-center justify-between gap-3 font-bold text-[#C8DDF0]">
                <span className="truncate max-w-[130px]">{hud.stormName}</span>
                <span className="text-[#FFD452] shrink-0">{diffLabel}</span>
              </div>
              <div className="flex items-center justify-between text-[#B8CCE0] tabular-nums">
                <span>{t(lang, 'goal')} {goalPct}%</span>
                <span>{t(lang, 'best')} {hud.bestCombo}x</span>
              </div>
              <div className="text-[#9FC0DC] truncate">
                {hud.biomeLabel} · {hud.mapArchetypeLabel}
              </div>
              {hud.activeRescues > 0 && (
                <div className="flex items-center justify-between font-bold text-[#38BDF8] tabular-nums">
                  <span>{t(lang, 'drivewayHelp')}</span>
                  <span>{hud.activeRescues} {t(lang, 'remaining')}</span>
                </div>
              )}
              {hud.obstaclesRemaining > 0 && (
                <div className="flex items-center justify-between font-bold text-[#FDBA74] tabular-nums">
                  <span>{t(lang, 'obstacleLabel')}</span>
                  <span>{hud.obstaclesRemaining} {t(lang, 'remaining')}</span>
                </div>
              )}
              {hud.activeJob && (
                <div
                  className={`flex items-center justify-between font-bold tabular-nums ${
                    hud.activeJob.kind.startsWith('tow') ? 'text-[#FF8A38]' : 'text-[#68D391]'
                  }`}
                >
                  <span>{hud.activeJob.label}</span>
                  <span>
                    {hud.activeJob.timeLeftSec !== undefined
                      ? `${hud.activeJob.timeLeftSec}s`
                      : t(lang, 'active')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Full Desktop progress card (non-touch viewports >= sm) */}
          {showProgressCard && !touchActive && (
            <div
              onClick={hud.progressBarMode === 'auto' ? () => setProgressExpanded(false) : undefined}
              className={`hidden sm:block bg-[rgba(22,34,48,0.86)] text-[#F5EFE4] rounded-xl px-3.5 py-2 border border-white/15 min-w-[180px] md:min-w-[208px] ${
                hud.progressBarMode === 'auto' ? 'pointer-events-auto cursor-pointer' : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-bold text-[#C8DDF0] whitespace-nowrap">
                  {hud.playMode === 'zen'
                    ? `${t(lang, 'modeZen')}`
                    : hud.playMode === 'timeAttack'
                      ? `Time Attack · S${hud.stormLevel}`
                      : hud.playMode === 'season'
                        ? `${t(lang, 'seasonDay')} ${((hud.stormLevel - 1) % 7) + 1}/7`
                        : `Storm ${hud.stormLevel} · ${hud.stormName}`}
                </span>
                <span className="font-display font-bold text-base tabular-nums text-[#F5EFE4]">
                  {pctClamped}%
                </span>
              </div>
              {hud.playMode === 'timeAttack' && hud.timeRemainingSec !== null && (
                <div
                  className={`mt-1 flex items-center justify-between text-xs font-display font-extrabold tabular-nums ${
                    hud.timeRemainingSec <= 15 ? 'text-[#FF8A38]' : 'text-[#FFD452]'
                  }`}
                >
                  <span>{t(lang, 'timeLeft')}</span>
                  <span>
                    {Math.floor(hud.timeRemainingSec / 60)}:
                    {(hud.timeRemainingSec % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              )}
              <div className="relative mt-2 h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full transition-transform duration-150 origin-left"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.min(1, hud.clearedPct / 100)})`,
                    backgroundColor: progressBarColor,
                  }}
                />
                {hud.playMode !== 'zen' && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#F5EFE4]"
                    style={{ left: `${goalPct}%` }}
                  />
                )}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#B8CCE0] tabular-nums">
                {hud.playMode === 'zen' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestartMode();
                    }}
                    className="pointer-events-auto flex items-center gap-0.5 text-[#A6E1FA] hover:text-white font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t(lang, 'refreshSnow')}</span>
                  </button>
                ) : (
                  <span>{t(lang, 'goal')} {goalPct}%</span>
                )}
                <span>{t(lang, 'best')} {hud.bestCombo}x</span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-medium text-[#9FC0DC]">
                <span className="truncate max-w-[144px]">
                  {hud.biomeLabel} · {hud.mapArchetypeLabel}
                </span>
                <span className="text-[#FFD452] font-bold shrink-0">{diffLabel}</span>
              </div>
              {hud.activeRescues > 0 && (
                <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#38BDF8] tabular-nums">
                  <span>{t(lang, 'drivewayHelp')}</span>
                  <span>{hud.activeRescues} {t(lang, 'remaining')}</span>
                </div>
              )}
              {hud.obstaclesRemaining > 0 && (
                <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#FDBA74] tabular-nums">
                  <span>{t(lang, 'obstacleLabel')}</span>
                  <span>{hud.obstaclesRemaining} {t(lang, 'remaining')}</span>
                </div>
              )}
              {hud.activeJob && (
                <div
                  className={`mt-1 flex items-center justify-between text-[10px] font-bold tabular-nums ${
                    hud.activeJob.kind.startsWith('tow') ? 'text-[#FF8A38]' : 'text-[#68D391]'
                  }`}
                >
                  <span>{hud.activeJob.label}</span>
                  {hud.activeJob.timeLeftSec !== undefined ? (
                    <span>{hud.activeJob.timeLeftSec}s</span>
                  ) : (
                    <span>{t(lang, 'active')}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Persistent always-visible objective tracker strip (main missions, deliveries & specific locations only) */}
          {hud.guideArrows.some((a) => a.kind !== 'snow') && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 max-w-[190px] sm:max-w-[235px]">
              {hud.guideArrows
                .filter((a) => a.kind !== 'snow')
                .map((arrow) => {
                const dotColor =
                  arrow.kind === 'rescue'
                    ? '#38BDF8'
                    : arrow.kind === 'sidewalk'
                      ? '#A6E1FA'
                      : arrow.kind === 'tow'
                        ? '#FF8A38'
                        : arrow.kind === 'delivery'
                          ? '#68D391'
                          : arrow.kind === 'truck'
                            ? '#FFE4A8'
                            : arrow.kind === 'obstacle'
                              ? '#F97316'
                              : '#FFD452';
                return (
                  <div
                    key={`badge-${arrow.kind}-${arrow.label}`}
                    className="flex items-center gap-1 rounded-md sm:rounded-lg bg-[rgba(18,28,40,0.88)] border px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tabular-nums whitespace-nowrap"
                    style={{ borderColor: `${dotColor}66`, color: dotColor }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{arrow.label}</span>
                    <span className="text-[#F5EFE4]/90">{arrow.distanceM}m</span>
                  </div>
                );
              })}
            </div>
          )}

          {(hud.weather.onIce || hud.weather.windActive || hud.weather.squallActive || hud.weather.weatherType !== 'clear') && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 max-w-[200px] sm:max-w-[260px]">
              {hud.weather.weatherType === 'blizzard' && (
                <span className="flex items-center gap-1 rounded-md sm:rounded-lg bg-[rgba(30,42,58,0.95)] border border-[#38BDF8] px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#E0F2FE] shadow-sm">
                  <CloudSnow className="w-3 h-3 text-[#38BDF8]" />
                  <span>{t(lang, 'weatherBlizzard')}</span>
                </span>
              )}
              {hud.weather.weatherType === 'gale' && (
                <span className="flex items-center gap-1 rounded-md sm:rounded-lg bg-[rgba(22,34,48,0.95)] border border-[#C8E6FF]/70 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#C8E6FF] shadow-sm">
                  <Wind className="w-3 h-3 text-[#A6E1FA]" />
                  <span>{t(lang, 'weatherGale')} · {hud.weather.windDirLabel}</span>
                </span>
              )}
              {hud.weather.weatherType === 'iceStorm' && (
                <span className="flex items-center gap-1 rounded-md sm:rounded-lg bg-[rgba(16,44,64,0.95)] border border-[#A6E1FA] px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#A6E1FA] shadow-sm">
                  <AlertTriangle className="w-3 h-3 text-[#FFD452]" />
                  <span>{t(lang, 'weatherIceStorm')}</span>
                </span>
              )}
              {hud.weather.onIce && hud.weather.weatherType !== 'iceStorm' && (
                <span className="rounded-md sm:rounded-lg bg-[rgba(16,44,64,0.9)] border border-[#A6E1FA]/60 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#A6E1FA]">
                  {t(lang, 'iceSlick')}
                </span>
              )}
              {hud.weather.windActive && hud.weather.weatherType !== 'gale' && (
                <span className="rounded-md sm:rounded-lg bg-[rgba(22,34,48,0.9)] border border-[#9FC0DC]/60 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#C8E6FF]">
                  {t(lang, 'wind')} {hud.weather.windDirLabel}
                </span>
              )}
              {hud.weather.squallActive && hud.weather.weatherType !== 'blizzard' && (
                <span className="rounded-md sm:rounded-lg bg-[rgba(22,34,48,0.9)] border border-white/30 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#F5EFE4]">
                  {t(lang, 'squall')}
                </span>
              )}
            </div>
          )}

          {touchActive ? (
            <div className="flex items-start gap-1.5">
              {showMinimapCanvas && (
                <div
                  onClick={hud.minimapMode === 'auto' ? () => setMinimapExpanded(false) : undefined}
                  className={`rounded-lg bg-[rgba(22,34,48,0.86)] p-1 border border-white/15 shrink-0 ${
                    hud.minimapMode === 'auto' ? 'pointer-events-auto cursor-pointer' : ''
                  }`}
                >
                  <canvas
                    ref={minimapCallbackRef}
                    width={104}
                    height={104}
                    aria-label={t(lang, 'minimapLabel')}
                    className="block w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] md:w-[88px] md:h-[88px] rounded-md"
                  />
                </div>
              )}
              <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-1.5 rounded-lg bg-[rgba(22,34,48,0.86)] border border-white/15 px-2 py-1 min-w-[120px] text-[#F5EFE4]">
                  <div className="flex items-baseline gap-0.5 min-w-[34px]">
                    <span className="font-display font-bold text-xs sm:text-sm tabular-nums leading-none">
                      {hud.speedKmh}
                    </span>
                    <span className="text-[8px] sm:text-[9px] text-[#B8CCE0]">km/h</span>
                  </div>
                  <div className="h-3 w-px bg-white/15" />
                  <div className="flex items-center gap-1 flex-1">
                    <span className="text-[8px] sm:text-[9px] font-semibold text-[#C8DDF0] whitespace-nowrap">
                      {hud.onFoot ? t(lang, 'sprintLabel') : 'Turbo'}
                    </span>
                    <div className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full origin-left transition-transform duration-75"
                        style={{
                          width: '100%',
                          transform: `scaleX(${hud.turbo / 100})`,
                          backgroundColor: hud.isTurboActive ? '#FF8A38' : hud.onFoot ? '#38BDF8' : '#4FA8E8',
                        }}
                      />
                    </div>
                  </div>
                  <div className="h-3 w-px bg-white/15" />
                  <div
                    className="flex items-center gap-0.5 text-[9px] font-display font-bold tabular-nums whitespace-nowrap"
                    style={{ color: conditionColor }}
                    title={t(lang, 'conditionLabel')}
                  >
                    <Wrench className="w-2.5 h-2.5" />
                    <span>{hud.truckCondition}%</span>
                  </div>
                  <div className="h-3 w-px bg-white/15" />
                  <div
                    className="flex items-center gap-0.5 text-[9px] font-display font-bold tabular-nums whitespace-nowrap"
                    style={{ color: fuelColor }}
                    title={t(lang, 'fuelLabel')}
                  >
                    <Fuel className="w-2.5 h-2.5" />
                    <span>{hud.truckFuel}%</span>
                  </div>
                </div>
                <RadioWidget variant="hud" {...radioProps} />
              </div>
            </div>
          ) : (
            showMinimapCanvas && (
              <div
                onClick={hud.minimapMode === 'auto' ? () => setMinimapExpanded(false) : undefined}
                className={`rounded-xl bg-[rgba(22,34,48,0.86)] p-1 border border-white/15 ${
                  hud.minimapMode === 'auto' ? 'pointer-events-auto cursor-pointer' : ''
                }`}
              >
                <canvas
                  ref={minimapCallbackRef}
                  width={104}
                  height={104}
                  aria-label={t(lang, 'minimapLabel')}
                  className="block w-[64px] h-[64px] md:w-[104px] md:h-[104px] rounded-lg"
                />
              </div>
            )
          )}
        </div>

        {/* Top-right simplified cluster: Coins, Garage, Menu popover, Pause */}
        <div className="relative flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <div
              className="flex items-center gap-1.5 bg-[rgba(22,34,48,0.86)] font-display font-bold text-xs sm:text-base tabular-nums rounded-lg sm:rounded-xl px-2 sm:px-3.5 py-1 sm:py-2 border border-white/15 whitespace-nowrap"
              title={hud.pendingShiftCoins > 0 ? t(lang, 'payoutOnFinishHint') : undefined}
            >
              <span className="text-[#FFD452]">${hud.coins}</span>
              {hud.pendingShiftCoins > 0 && (
                <>
                  <span aria-hidden="true" className="text-white/25 text-[10px] sm:text-xs">
                    ·
                  </span>
                  <span className="text-[#E6A93B] text-[10px] sm:text-xs font-semibold">
                    +${hud.pendingShiftCoins}
                  </span>
                </>
              )}
            </div>

            {coopRoomCode && (
              <button
                type="button"
                onClick={onOpenCoop}
                className="flex items-center gap-1 bg-[rgba(18,44,68,0.9)] hover:bg-[rgba(24,58,88,0.96)] text-[#A6E1FA] font-display font-bold text-[10px] sm:text-xs px-2 sm:px-2.5 h-7 sm:h-9 rounded-lg sm:rounded-xl border border-[#38BDF8]/45 transition-colors whitespace-nowrap shrink-0 tabular-nums"
                title={t(lang, 'coopTitle')}
              >
                <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{coopRoomCode}</span>
                <span className="text-[#FFD452]">{coopPlayerCount}/{coopMaxPlayers}</span>
              </button>
            )}

            {goalReached && (hud.playMode === 'shift' || hud.playMode === 'season') && (
              <button
                type="button"
                onClick={onNextStorm}
                className="bg-[#2B6E4E] hover:bg-[#245C41] text-[#F5EFE4] font-display font-bold text-[10px] sm:text-xs px-2 sm:px-3 py-1 sm:py-2 rounded-lg sm:rounded-xl border border-white/20 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {t(lang, 'nextStorm')}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleShop}
              className="relative flex items-center gap-1 bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] font-display font-bold text-xs px-2 sm:px-3 h-7 sm:h-9 rounded-lg sm:rounded-xl border border-[#162230]/40 transition-colors duration-150 whitespace-nowrap shrink-0"
              title={`${t(lang, 'garage')} (B)`}
            >
              <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">{t(lang, 'garage')}</span>
              {hud.affordableUpgrade && (
                <span
                  className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#FFD452] border border-[#162230]"
                  aria-label="Upgrade available"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? t(lang, 'closeMenu') : t(lang, 'moreMenu')}
              title={menuOpen ? t(lang, 'closeMenu') : t(lang, 'moreMenu')}
              className={`relative flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border transition-colors duration-150 shrink-0 ${
                menuOpen
                  ? 'bg-[#2B6CB0] text-[#F5EFE4] border-[#A6E1FA]/60'
                  : 'bg-[rgba(22,34,48,0.86)] hover:bg-[rgba(32,48,66,0.94)] text-[#F5EFE4] border-white/15'
              }`}
            >
              {menuOpen ? <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C8DDF0]" />}
              {!menuOpen && hud.unclaimedQuests > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#FFD452] text-[#162230] text-[9px] font-extrabold tabular-nums leading-none">
                  {hud.unclaimedQuests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              aria-label="Pause game"
              title="Pause (Esc)"
              className="flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 bg-[rgba(22,34,48,0.86)] hover:bg-[rgba(32,48,66,0.94)] text-[#F5EFE4] rounded-lg sm:rounded-xl border border-white/15 transition-colors duration-150 shrink-0"
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {menuOpen && (
            <div className="grid grid-cols-2 gap-1.5 w-[210px] sm:w-[236px] p-2 rounded-xl bg-[rgba(18,28,40,0.94)] border border-white/15 shadow-2xl">
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleQuests(); }}
                className="relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F5EFE4] text-[11px] font-display font-bold transition-colors"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-[#FFD452]" />
                <span>{t(lang, 'quests')}</span>
                {hud.unclaimedQuests > 0 && (
                  <span className="ml-auto px-1 rounded bg-[#FFD452] text-[#162230] text-[9px] font-extrabold">
                    {hud.unclaimedQuests}
                  </span>
                )}
              </button>
              {!isNativeApp && (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onToggleLeaderboard(); }}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F5EFE4] text-[11px] font-display font-bold transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#FFD452]" />
                  <span>{t(lang, 'leaderboard')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleAchievements(); }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F5EFE4] text-[11px] font-display font-bold transition-colors"
              >
                <Award className="w-3.5 h-3.5 text-[#FFD452]" />
                <span>{hud.achievementsUnlocked}/{hud.achievementsTotal}</span>
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onOpenCharacter(); }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F5EFE4] text-[11px] font-display font-bold transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#FFD452]" />
                <span className="truncate">{t(lang, 'characterBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onOpenCoop(); }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#A6E1FA] text-[11px] font-display font-bold transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span className="truncate">
                  {coopRoomCode ? `${coopRoomCode} (${coopPlayerCount}/${coopMaxPlayers})` : t(lang, 'coopBtn')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleSettings(); }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F5EFE4] text-[11px] font-display font-bold transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-[#E6A93B]" />
                <span>{t(lang, 'settings')}</span>
              </button>
              <button
                type="button"
                onClick={onToggleCameraView}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-display font-bold transition-colors ${
                  isFpv ? 'bg-[#2B6E4E] text-[#F5EFE4]' : 'bg-white/5 hover:bg-white/15 text-[#C8DDF0]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isFpv ? 'FPV' : hud.onFoot ? '3P Orbit' : 'Iso'}</span>
              </button>
              {!isFpv ? (
                <button
                  type="button"
                  onClick={onCycleCamera}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#C8DDF0] text-[11px] font-display font-bold transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="capitalize">{hud.cameraZoom}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#C8DDF0] text-[11px] font-display font-bold transition-colors"
                >
                  {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{hud.muted ? 'Off' : 'Audio'}</span>
                </button>
              )}
              {!isFpv && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="col-span-2 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#C8DDF0] text-[11px] font-display font-bold transition-colors"
                >
                  {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{hud.muted ? 'Unmute (M)' : 'Mute (M)'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stalled Truck Roadside Alert Banner */}
      {hud.stallReason !== 'none' && !hud.onFoot && !hud.nearGarage && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2 rounded-xl bg-[rgba(38,16,14,0.94)] border border-[#FF6B4A]/85 px-3 py-2 shadow-xl max-w-[92vw] ${
            touchActive ? 'bottom-32 sm:bottom-28' : 'bottom-24'
          }`}
        >
          {hud.stallReason === 'broken_down' ? (
            <Wrench className="w-4 h-4 text-[#FF6B4A] shrink-0" />
          ) : (
            <Fuel className="w-4 h-4 text-[#FF6B4A] shrink-0" />
          )}
          <div className="flex flex-col min-w-0">
            <span className="font-display font-extrabold text-[11px] sm:text-xs text-[#FFD452] leading-tight whitespace-nowrap">
              {hud.stallReason === 'broken_down'
                ? t(lang, 'stalledDamageTitle')
                : t(lang, 'stalledFuelTitle')}
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#F5EFE4]/90 leading-tight truncate">
              {hud.stallReason === 'broken_down'
                ? t(lang, 'stalledDamageDesc')
                : t(lang, 'stalledFuelDesc')}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleOnFoot}
            className="flex items-center gap-1 bg-[#E6A93B] hover:bg-[#D99B2E] active:scale-95 text-[#162230] font-display font-extrabold text-[11px] sm:text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all"
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>{t(lang, 'exitTruck')}</span>
          </button>
        </div>
      )}

      {/* Contextual Garage Bay & Enter Truck prompts (raised above thumb buttons on phones) */}
      {hud.nearGarage && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 max-w-[94vw] ${
            touchActive ? 'bottom-32 sm:bottom-28' : 'bottom-24'
          }`}
        >
          <div className="bg-[rgba(22,34,48,0.9)] text-[#F5EFE4] font-semibold text-[11px] sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg border border-[#E6A93B]/60 whitespace-nowrap">
            {hud.stallReason === 'out_of_fuel'
              ? t(lang, 'stalledInGarageFuelDesc')
              : hud.stallReason === 'broken_down'
                ? t(lang, 'stalledInGarageDamageDesc')
                : t(lang, 'pressBGarage')}
          </div>
          {hud.onFoot && !hud.carryingFuelCan && hud.nearFuelPump ? (
            <button
              type="button"
              onClick={onFuelCanAction}
              className="flex items-center gap-1.5 bg-[#C0392B] hover:bg-[#A93226] active:scale-95 text-[#FBF7F0] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#FFD452]/70 whitespace-nowrap transition-all"
            >
              <Fuel className="w-3.5 h-3.5" />
              <span>{t(lang, 'pickFuelCan')}</span>
              <span className="text-[#FFD452] tabular-nums">· {fuelCanPriceText}</span>
            </button>
          ) : hud.truckFuel < 100 && (
            <button
              type="button"
              onClick={onRefuel}
              className="flex items-center gap-1.5 bg-[#2B6E4E] hover:bg-[#245C41] active:scale-95 text-[#F5EFE4] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#68D391]/70 whitespace-nowrap transition-all"
            >
              <Fuel className="w-3.5 h-3.5" />
              <span>{t(lang, 'refuelLabel')}</span>
              <span className="text-[#FFD452] tabular-nums">· {refuelPriceText}</span>
            </button>
          )}
          {hud.truckCondition < 100 && (
            <button
              type="button"
              onClick={onRepairTruck}
              className="flex items-center gap-1.5 bg-[#2B6CB0] hover:bg-[#245A94] active:scale-95 text-[#F5EFE4] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#A6E1FA]/70 whitespace-nowrap transition-all"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t(lang, 'garageRepairLabel')}</span>
              <span className="text-[#FFD452] tabular-nums">· {repairPriceText}</span>
            </button>
          )}
        </div>
      )}
      {hud.onFoot && hud.carryingFuelCan && !hud.nearTruck && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 ${
            touchActive ? 'bottom-32 sm:bottom-28' : 'bottom-24'
          }`}
        >
          <div className="flex items-center gap-1.5 bg-[#8E2A22]/92 text-[#FFE4A8] font-display font-bold text-[11px] sm:text-xs px-3 py-1.5 rounded-lg border border-[#FFD452]/65 whitespace-nowrap">
            <Fuel className="w-3.5 h-3.5" />
            <span>{t(lang, 'fuelCanLabel')}</span>
          </div>
        </div>
      )}
      {hud.onFoot && hud.nearTruck && !hud.nearGarage && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-1.5 ${
            touchActive ? 'bottom-32 sm:bottom-28' : 'bottom-24'
          }`}
        >
          {hud.carryingFuelCan && hud.truckFuel < 100 && (
            <button
              type="button"
              onClick={onFuelCanAction}
              className="flex items-center gap-1 bg-[#C0392B] hover:bg-[#A93226] active:scale-95 text-[#FBF7F0] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#FFD452]/75 whitespace-nowrap transition-all"
            >
              <Fuel className="w-3.5 h-3.5" />
              <span>{t(lang, 'pourFuelCan')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOnFoot}
            className="flex items-center gap-1.5 bg-[rgba(22,34,48,0.92)] hover:bg-[rgba(32,48,66,0.96)] text-[#FFE4A8] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#E6A93B]/70 whitespace-nowrap transition-colors"
          >
            <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{t(lang, 'pressFEnter')}</span>
          </button>

          <div
            className="flex items-center gap-1 bg-[rgba(22,34,48,0.92)] px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-[11px] sm:text-xs font-display font-bold tabular-nums whitespace-nowrap"
            style={{ borderColor: `${conditionColor}88`, color: conditionColor }}
            title={t(lang, 'conditionLabel')}
          >
            <Wrench className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>{hud.truckCondition}%</span>
          </div>

          {hud.truckCondition < 100 && (
            <button
              type="button"
              onClick={onRepairTruck}
              className="flex items-center gap-1.5 bg-[#2B6E4E] hover:bg-[#245C41] active:scale-95 text-[#F5EFE4] font-display font-bold text-[11px] sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-[#68D391]/70 whitespace-nowrap transition-all"
            >
              <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{t(lang, 'pressRRepair')}</span>
              <span className="text-[#FFD452] tabular-nums">· {repairPriceText}</span>
            </button>
          )}
        </div>
      )}

      {hud.nearObstacleKind && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-1.5 ${
            touchActive ? 'bottom-28 sm:bottom-24' : 'bottom-24'
          }`}
        >
          {hud.onFoot ? (
            <button
              type="button"
              onClick={onShovel}
              className="flex items-center gap-1.5 bg-[#D95F2B] hover:bg-[#C65222] active:scale-95 text-[#FBF7F0] font-display font-bold text-[11px] sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg border border-[#FFD452]/80 whitespace-nowrap shadow-lg transition-all"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#FFD452]" />
              <span>{t(lang, 'pushObstacleBtn')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-[rgba(36,20,12,0.92)] text-[#FDBA74] font-semibold text-[11px] sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg border border-[#F97316]/75 whitespace-nowrap shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-[#F97316]" />
              <span>{t(lang, 'clearObstacleHint')}</span>
            </div>
          )}
        </div>
      )}

      {/* Bottom-center compact driving cluster: Speed · Turbo · Active Drift Combo */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        style={{
          bottom: 'max(16px, env(safe-area-inset-bottom))',
        }}
      >
        {/* Live Drift Combo banner (appears cleanly when combo > 1 or actively drifting) */}
        {(hud.driftCombo > 1 || hud.driftPendingCoins >= 2) && (
          <div
            key={hud.driftCombo}
            className="combo-pop bg-[rgba(22,34,48,0.9)] rounded-lg sm:rounded-xl px-2.5 sm:px-4 py-1 sm:py-2 border border-[#E6A93B]/70 min-w-[136px] sm:min-w-[190px]"
          >
            <div className="flex items-baseline justify-between gap-3 sm:gap-4">
              <span className="font-display font-extrabold text-sm sm:text-lg text-[#FFD452] tabular-nums">
                {hud.driftCombo}x Drift
              </span>
              <span className="font-display font-bold text-xs sm:text-sm text-[#F5EFE4] tabular-nums">
                +${hud.driftPendingCoins}
              </span>
            </div>
            <div className="mt-1 sm:mt-1.5 h-1 sm:h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#E6A93B] origin-left transition-transform duration-75"
                style={{ width: '100%', transform: `scaleX(${hud.driftTimerPct})` }}
              />
            </div>
          </div>
        )}

        {/* Desktop speedometer/turbo/walk bar (on touch phones it lives cleanly in top-left stack!) */}
        {!touchActive && (
          <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 bg-[rgba(22,34,48,0.86)] text-[#F5EFE4] rounded-xl px-3 sm:px-3.5 py-1.5 sm:py-2 border border-white/15">
            <div className="flex items-baseline gap-1 min-w-[54px] sm:min-w-[62px]">
              <span className="font-display font-bold text-lg sm:text-xl tabular-nums leading-none">
                {hud.speedKmh}
              </span>
              <span className="text-[10px] sm:text-[11px] text-[#B8CCE0]">km/h</span>
            </div>

            <div className="h-5 w-px bg-white/15" />

            <div className="flex items-center gap-2 min-w-[82px] sm:min-w-[116px]">
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#C8DDF0] whitespace-nowrap">
                {hud.onFoot ? t(lang, 'sprintLabel') : 'Turbo'}
              </span>
              <div className="h-2 flex-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full origin-left transition-transform duration-75"
                  style={{
                    width: '100%',
                    transform: `scaleX(${hud.turbo / 100})`,
                    backgroundColor: hud.isTurboActive ? '#FF8A38' : hud.onFoot ? '#38BDF8' : '#4FA8E8',
                  }}
                />
              </div>
            </div>

            <div className="h-5 w-px bg-white/15" />
            <div
              className="flex items-center gap-1 text-[11px] font-display font-bold tabular-nums whitespace-nowrap"
              style={{ color: fuelColor }}
              title={t(lang, 'fuelLabel')}
            >
              <Fuel className="w-3.5 h-3.5" />
              <span>{hud.truckFuel}%</span>
            </div>

            <div className="h-5 w-px bg-white/15" />
            <div
              className="flex items-center gap-1 text-[11px] font-display font-bold tabular-nums whitespace-nowrap"
              style={{ color: conditionColor }}
              title={t(lang, 'conditionLabel')}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{hud.truckCondition}%</span>
            </div>

            <div className="h-5 w-px bg-white/15" />

            <button
              type="button"
              onClick={onToggleOnFoot}
              aria-label={hud.onFoot ? t(lang, 'enterTruck') : t(lang, 'exitTruck')}
              title={hud.onFoot ? t(lang, 'enterTruck') : t(lang, 'exitTruck')}
              className={`flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-display font-bold transition-all active:scale-95 shrink-0 ${
                hud.onFoot
                  ? 'bg-[#E6A93B] hover:bg-[#D99B2E] text-[#162230]'
                  : 'bg-white/10 hover:bg-white/20 text-[#A6E1FA]'
              }`}
            >
              {hud.onFoot ? <Truck className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{hud.onFoot ? t(lang, 'parkedTruck') : t(lang, 'onFootLabel')}</span>
            </button>

            {hud.onFoot && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  onShovelHold(true);
                  onShovel();
                }}
                onPointerUp={() => onShovelHold(false)}
                onPointerCancel={() => onShovelHold(false)}
                onLostPointerCapture={() => onShovelHold(false)}
                aria-label={t(lang, 'pressEShovel')}
                title={t(lang, 'pressEShovel')}
                className="flex items-center gap-1 px-2 h-7 rounded-lg bg-[#2B6CB0] hover:bg-[#245A94] active:scale-95 text-[#F5EFE4] text-[11px] font-display font-bold transition-all shrink-0"
              >
                <Snowflake className="w-3.5 h-3.5 text-[#A6E1FA]" />
                <span className="hidden sm:inline">{t(lang, 'pressEShovel')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onHorn}
              aria-label={hud.onFoot ? t(lang, 'waveTitle') : t(lang, 'hornTitle')}
              title={hud.onFoot ? t(lang, 'waveTitle') : t(lang, 'hornTitle')}
              className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-[#FFD452] transition-all shrink-0"
            >
              <Megaphone className="w-3.5 h-3.5" />
            </button>

            <div className="hidden lg:block h-5 w-px bg-white/15" />
            <span className="hidden lg:inline text-[11px] text-[#B8CCE0] whitespace-nowrap">
              {hud.onFoot ? t(lang, 'hintHudOnFoot') : t(lang, 'hintHud')}
            </span>
          </div>
        )}
      </div>

      {/* Bottom-left Cozy Alpine Radio mini-widget (desktop / non-touch) */}
      {!touchActive && (
        <div
          className="fixed left-4 bottom-4"
          style={{
            left: 'max(16px, env(safe-area-inset-left))',
            bottom: 'max(16px, env(safe-area-inset-bottom))',
          }}
        >
          <RadioWidget variant="hud" {...radioProps} />
        </div>
      )}
    </div>
  );
}
