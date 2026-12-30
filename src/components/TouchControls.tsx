import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Fuel,
  Megaphone,
  Shovel,
  Truck,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { LanguageMode, TruckStallReason } from '../game/types';

interface TouchInputState {
  throttle: number;
  steer: number;
  drift: boolean;
  turbo: boolean;
}

interface TouchControlsProps {
  visible: boolean;
  turboActive: boolean;
  driftActive: boolean;
  onFoot: boolean;
  nearTruck: boolean;
  nearGarage: boolean;
  nearFuelPump: boolean;
  nearObstacleKind?: 'fallen_tree' | 'stalled_car' | null;
  carryingFuelCan: boolean;
  truckCondition: number;
  truckFuel: number;
  stallReason: TruckStallReason;
  refuelCost: number;
  fuelCanCost: number;
  repairCost: number;
  touchScale: number;
  touchOpacity: number;
  language: LanguageMode;
  onChange: (state: Partial<TouchInputState>) => void;
  onClear: () => void;
  onToggleOnFoot: () => void;
  onHorn: () => void;
  onShovel: () => void;
  onShovelHold: (held: boolean) => void;
  onRepairTruck: () => void;
  onRefuel: () => void;
  onFuelCanAction: () => void;
}

const DEADZONE = 0.12;
const MAX_OFFSET_PX = 30;

export function TouchControls({
  visible,
  turboActive,
  driftActive,
  onFoot,
  nearTruck,
  nearGarage,
  nearFuelPump,
  nearObstacleKind = null,
  carryingFuelCan,
  truckCondition,
  truckFuel,
  stallReason,
  refuelCost,
  fuelCanCost,
  repairCost,
  touchScale,
  touchOpacity,
  language,
  onChange,
  onClear,
  onToggleOnFoot,
  onHorn,
  onShovel,
  onShovelHold,
  onRepairTruck,
  onRefuel,
  onFuelCanAction,
}: TouchControlsProps) {
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  const [gas, setGas] = useState(false);
  const [rev, setRev] = useState(false);
  const [drift, setDrift] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [shovelPressed, setShovelPressed] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const stickVecRef = useRef({ x: 0, y: 0 });
  const steerTrackRef = useRef<HTMLDivElement | null>(null);
  const steerPointerIdRef = useRef<number | null>(null);

  const activeRef = useRef({
    left: false,
    right: false,
    gas: false,
    rev: false,
    drift: false,
    turbo: false,
  });

  const pushState = () => {
    const s = activeRef.current;
    const sv = stickVecRef.current;
    const dpadSteer = (s.left ? 1 : 0) - (s.right ? 1 : 0);
    const btnThrottle = (s.gas ? 1 : 0) - (s.rev ? 1 : 0);
    // Driving: responsive slide-across horizontal steering rocker + dedicated Gas/Rem pedals.
    // Walking (onFoot): full 360° analog thumbstick movement.
    const steer = onFoot ? -sv.x : dpadSteer;
    const throttle = onFoot ? -sv.y : btnThrottle;
    onChange({
      steer,
      throttle,
      drift: s.drift,
      turbo: s.turbo,
    });
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    stickVecRef.current = { x: 0, y: 0 };
    setKnobOffset({ x: 0, y: 0 });
    setStickActive(false);
  };

  const resetAll = () => {
    resetStick();
    steerPointerIdRef.current = null;
    activeRef.current = {
      left: false,
      right: false,
      gas: false,
      rev: false,
      drift: false,
      turbo: false,
    };
    setLeft(false);
    setRight(false);
    setGas(false);
    setRev(false);
    setDrift(false);
    setTurbo(false);
    setShovelPressed(false);
    onShovelHold(false);
    onClear();
  };

  useEffect(() => {
    resetAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, onFoot]);

  useEffect(() => {
    const clearAll = () => resetAll();
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', clearAll);
    return () => {
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', clearAll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClear]);

  if (!visible) return null;

  const isEn = language === 'en';

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(24, Math.min(MAX_OFFSET_PX, rect.width * 0.34));

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    const rawMag = Math.min(1, dist / maxRadius);
    let nx = 0;
    let ny = 0;
    if (rawMag > DEADZONE) {
      const scaledMag = (rawMag - DEADZONE) / (1 - DEADZONE);
      const dirX = dist > 0.001 ? dx / Math.min(dist, maxRadius) : 0;
      const dirY = dist > 0.001 ? dy / Math.min(dist, maxRadius) : 0;
      nx = Math.max(-1, Math.min(1, dirX * scaledMag));
      ny = Math.max(-1, Math.min(1, dirY * scaledMag));
    }

    setKnobOffset({ x: dx, y: dy });
    stickVecRef.current = { x: nx, y: ny };
    pushState();
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== null) return;
    e.preventDefault();
    stickPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore unsupported capture
    }
    setStickActive(true);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
    pushState();
  };

  const updateSteerFromClient = (clientX: number) => {
    const el = steerTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const normX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const nextLeft = normX < -0.14;
    const nextRight = normX > 0.14;
    if (activeRef.current.left !== nextLeft || activeRef.current.right !== nextRight) {
      activeRef.current.left = nextLeft;
      activeRef.current.right = nextRight;
      setLeft(nextLeft);
      setRight(nextRight);
      pushState();
    }
  };

  const handleSteerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerIdRef.current !== null) return;
    e.preventDefault();
    steerPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore unsupported capture
    }
    updateSteerFromClient(e.clientX);
  };

  const handleSteerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateSteerFromClient(e.clientX);
  };

  const handleSteerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    steerPointerIdRef.current = null;
    activeRef.current.left = false;
    activeRef.current.right = false;
    setLeft(false);
    setRight(false);
    pushState();
  };

  const makeHandlers = (
    key: keyof typeof activeRef.current,
    setVis: (v: boolean) => void,
  ) => {
    const release = () => {
      if (!activeRef.current[key]) return;
      activeRef.current[key] = false;
      setVis(false);
      pushState();
    };
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore unsupported capture
        }
        activeRef.current[key] = true;
        setVis(true);
        pushState();
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        release();
      },
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  };

  const miniActionClass =
    'touch-none select-none flex items-center justify-center gap-1 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border bg-[rgba(22,34,48,0.82)] active:scale-95 text-[10px] font-display font-bold transition-transform';

  const canPourFuel = onFoot && carryingFuelCan && nearTruck && truckFuel < 100;
  const canGrabFuel = onFoot && !carryingFuelCan && nearFuelPump;
  const canRepair = onFoot && nearTruck && truckCondition < 100;
  const canClearObstacle = onFoot && nearObstacleKind !== null;
  const isStalled = stallReason !== 'none';
  const scaleSafe = Math.max(0.8, Math.min(1.2, touchScale));
  const opacitySafe = Math.max(0.55, Math.min(1, touchOpacity));

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-2 pb-2 sm:px-5 sm:pb-4"
      style={{
        paddingLeft: 'max(8px, env(safe-area-inset-left))',
        paddingRight: 'max(8px, env(safe-area-inset-right))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
        opacity: opacitySafe,
      }}
    >
      {/* Left thumb zone: crisp D-pad Left/Right while driving, 360° analog stick while walking */}
      <div
        className="pointer-events-auto flex flex-col items-start gap-1.5 origin-bottom-left"
        style={{ transform: `scale(${scaleSafe})` }}
      >
        {!onFoot && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleOnFoot}
              aria-label={isEn ? 'Exit Truck' : 'Keluar Truk'}
              className={`${miniActionClass} ${
                isStalled
                  ? 'bg-[#E6A93B] border-[#162230] text-[#162230] shadow-md'
                  : 'text-[#A6E1FA] border-[#38BDF8]/45'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>{isEn ? 'Walk' : 'Jalan'}</span>
            </button>
            <button
              type="button"
              onClick={onHorn}
              aria-label={isEn ? 'Horn' : 'Klakson'}
              className={`${miniActionClass} text-[#FFD452] border-[#E6A93B]/45 px-2`}
            >
              <Megaphone className="w-3.5 h-3.5" />
            </button>
            {nearGarage && truckFuel < 100 && (
              <button
                type="button"
                onClick={onRefuel}
                aria-label={isEn ? 'Refuel' : 'Isi BBM'}
                className={`${miniActionClass} bg-[#2B6E4E]/92 text-[#F5EFE4] border-[#68D391]/70 tabular-nums`}
              >
                <Fuel className="w-3.5 h-3.5" />
                <span>{refuelCost === 0 ? '$0' : `$${refuelCost}`}</span>
              </button>
            )}
            {nearGarage && truckCondition < 100 && (
              <button
                type="button"
                onClick={onRepairTruck}
                aria-label={isEn ? 'Repair' : 'Servis'}
                className={`${miniActionClass} bg-[#2B6CB0]/92 text-[#F5EFE4] border-[#A6E1FA]/70 tabular-nums`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{repairCost === 0 ? '$0' : `$${repairCost}`}</span>
              </button>
            )}
          </div>
        )}

        {onFoot ? (
          <div
            ref={stickBaseRef}
            role="application"
            aria-label={isEn ? 'Walk Analog Joystick' : 'Analog Jalan'}
            onPointerDown={handleStickDown}
            onPointerMove={handleStickMove}
            onPointerUp={handleStickUp}
            onPointerCancel={handleStickUp}
            onLostPointerCapture={handleStickUp}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative touch-none select-none w-24 h-24 sm:w-[104px] sm:h-[104px] rounded-full border-2 flex items-center justify-center transition-colors ${
              stickActive
                ? 'bg-[rgba(18,52,78,0.7)] border-[#38BDF8]/80'
                : 'bg-[rgba(22,34,48,0.58)] border-white/25'
            }`}
          >
            <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute top-1.5 w-1 h-1.5 rounded-full bg-white/30" />
            <div className="pointer-events-none absolute bottom-1.5 w-1 h-1.5 rounded-full bg-white/30" />
            <div className="pointer-events-none absolute left-1.5 h-1 w-1.5 rounded-full bg-white/30" />
            <div className="pointer-events-none absolute right-1.5 h-1 w-1.5 rounded-full bg-white/30" />

            <div
              className={`pointer-events-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 shadow-lg transition-colors duration-75 ${
                stickActive
                  ? 'bg-[#38BDF8] border-[#162230]'
                  : 'bg-[rgba(245,239,228,0.92)] border-[#162230]/60'
              }`}
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
          </div>
        ) : (
          <div
            ref={steerTrackRef}
            role="group"
            aria-label={isEn ? 'Steer Left or Right' : 'Kemudi Kiri atau Kanan'}
            onPointerDown={handleSteerDown}
            onPointerMove={handleSteerMove}
            onPointerUp={handleSteerUp}
            onPointerCancel={handleSteerUp}
            onLostPointerCapture={handleSteerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="touch-none select-none flex items-center gap-1.5 sm:gap-2 p-1 rounded-2xl bg-[rgba(14,22,34,0.48)] border border-white/15"
          >
            <div
              className={`pointer-events-none flex items-center justify-center w-13 h-13 sm:w-16 sm:h-16 rounded-xl border-2 transition-transform duration-75 ${
                left
                  ? 'bg-[#E6A93B] border-[#162230] text-[#162230] scale-95'
                  : 'bg-[rgba(22,34,48,0.78)] border-white/30 text-[#F5EFE4]'
              }`}
            >
              <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div
              className={`pointer-events-none flex items-center justify-center w-13 h-13 sm:w-16 sm:h-16 rounded-xl border-2 transition-transform duration-75 ${
                right
                  ? 'bg-[#E6A93B] border-[#162230] text-[#162230] scale-95'
                  : 'bg-[rgba(22,34,48,0.78)] border-white/30 text-[#F5EFE4]'
              }`}
            >
              <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
          </div>
        )}
      </div>

      {/* Right thumb zone: compact action buttons */}
      <div
        className="pointer-events-auto flex items-end gap-1.5 sm:gap-2 origin-bottom-right"
        style={{ transform: `scale(${scaleSafe})` }}
      >
        {onFoot ? (
          <>
            <div className="flex flex-col gap-1.5">
              {canPourFuel || canGrabFuel ? (
                <button
                  type="button"
                  onClick={onFuelCanAction}
                  aria-label={canPourFuel ? (isEn ? 'Pour Fuel' : 'Tuang BBM') : (isEn ? 'Grab Fuel Can' : 'Ambil Jerigen')}
                  className="touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 bg-[#C0392B]/92 border-[#FFD452]/80 text-[#FBF7F0] active:scale-95 transition-transform"
                >
                  <Fuel className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-[9px] font-display font-bold leading-none mt-0.5 tabular-nums">
                    {canPourFuel
                      ? isEn
                        ? 'Pour'
                        : 'Tuang'
                      : `${isEn ? 'Can' : 'BBM'} $${fuelCanCost}`}
                  </span>
                </button>
              ) : canRepair ? (
                <button
                  type="button"
                  onClick={onRepairTruck}
                  aria-label={isEn ? 'Repair Truck' : 'Servis Truk'}
                  className="touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 bg-[#2B6E4E]/90 border-[#68D391]/80 text-[#F5EFE4] active:scale-95 transition-transform"
                >
                  <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-[9px] font-display font-bold leading-none mt-0.5 tabular-nums">
                    {isEn ? 'Fix' : 'Servis'} ${repairCost}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onHorn}
                  aria-label={isEn ? 'Wave' : 'Sapa'}
                  className="touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 bg-[rgba(22,34,48,0.78)] border-[#E6A93B]/55 text-[#FFD452] active:scale-95 transition-transform"
                >
                  <Megaphone className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-[9px] font-display font-bold leading-none mt-0.5">
                    {isEn ? 'Wave' : 'Sapa'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleOnFoot}
                aria-label={isEn ? 'Enter Truck' : 'Naik Truk'}
                className={`touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 active:scale-95 transition-transform ${
                  nearTruck
                    ? 'bg-[#E6A93B] border-[#162230] text-[#162230]'
                    : 'bg-[rgba(22,34,48,0.82)] border-[#E6A93B]/75 text-[#FFE4A8]'
                }`}
              >
                <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] font-display font-bold leading-none mt-0.5">
                  {isEn ? 'Truck' : 'Truk'}
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore unsupported capture
                  }
                  setShovelPressed(true);
                  onShovelHold(true);
                  onShovel();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setShovelPressed(false);
                  onShovelHold(false);
                }}
                onPointerCancel={() => {
                  setShovelPressed(false);
                  onShovelHold(false);
                }}
                onLostPointerCapture={() => {
                  setShovelPressed(false);
                  onShovelHold(false);
                }}
                onContextMenu={(e) => e.preventDefault()}
                aria-label={
                  canClearObstacle
                    ? isEn
                      ? 'Clear Road Obstacle'
                      : 'Singkirkan Rintangan'
                    : isEn
                      ? 'Shovel Snow'
                      : 'Sekop Salju'
                }
                className={`touch-none select-none flex flex-col items-center justify-center w-12 h-11 sm:w-16 sm:h-14 rounded-xl border-2 transition-transform ${
                  shovelPressed ? 'scale-95 brightness-110' : ''
                } ${
                  canClearObstacle
                    ? 'bg-[#E6A93B] border-[#162230] text-[#162230] shadow-lg'
                    : 'bg-[#D95F2B]/90 border-[#FFD452]/70 text-[#FBF7F0]'
                }`}
              >
                <Shovel className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] font-display font-bold leading-none mt-0.5">
                  {canClearObstacle ? (isEn ? 'Clear' : 'Singkir') : isEn ? 'Shovel' : 'Sekop'}
                </span>
              </button>
              <button
                type="button"
                aria-label={isEn ? 'Sprint' : 'Lari'}
                {...makeHandlers('turbo', setTurbo)}
                className={`touch-none select-none flex flex-col items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-xl border-2 transition-transform duration-75 ${
                  turbo || turboActive
                    ? 'bg-[#FF7B25] border-[#162230] text-[#162230] scale-95'
                    : 'bg-[rgba(18,52,78,0.84)] border-[#38BDF8]/70 text-[#A6E1FA]'
                }`}
              >
                <Zap className="w-5 h-5" />
                <span className="text-[10px] font-display font-bold leading-none mt-0.5">
                  {isEn ? 'Sprint' : 'Lari'}
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className={`flex flex-col gap-1.5 ${isStalled ? 'opacity-45' : ''}`}>
              <button
                type="button"
                aria-label="Turbo Boost"
                {...makeHandlers('turbo', setTurbo)}
                className={`touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 transition-transform duration-75 ${
                  turbo || turboActive
                    ? 'bg-[#FF7B25] border-[#162230] text-[#162230] scale-95'
                    : 'bg-[rgba(22,34,48,0.72)] border-[#4FA8E8]/60 text-[#7BC4F8]'
                }`}
              >
                <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] font-display font-bold leading-none mt-0.5">Turbo</span>
              </button>

              <button
                type="button"
                aria-label={isEn ? 'Brake / Reverse' : 'Rem / Mundur'}
                {...makeHandlers('rev', setRev)}
                className={`touch-none select-none flex flex-col items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 transition-transform duration-75 ${
                  rev
                    ? 'bg-[#C0392B] border-[#162230] text-white scale-95'
                    : 'bg-[rgba(22,34,48,0.72)] border-white/25 text-[#F5EFE4]'
                }`}
              >
                <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] font-display font-bold leading-none mt-0.5">
                  {isEn ? 'Rev' : 'Rem'}
                </span>
              </button>
            </div>

            <div className={`flex flex-col gap-1.5 ${isStalled ? 'opacity-45' : ''}`}>
              <button
                type="button"
                aria-label="Drift"
                {...makeHandlers('drift', setDrift)}
                className={`touch-none select-none flex flex-col items-center justify-center w-12 h-11 sm:w-16 sm:h-14 rounded-xl border-2 transition-transform duration-75 ${
                  drift || driftActive
                    ? 'bg-[#FFD452] border-[#162230] text-[#162230] scale-95'
                    : 'bg-[rgba(22,34,48,0.72)] border-[#E6A93B]/65 text-[#FFD452]'
                }`}
              >
                <Wind className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[9px] font-display font-bold leading-none mt-0.5">Drift</span>
              </button>

              <button
                type="button"
                aria-label={isEn ? 'Gas Forward' : 'Gas Maju'}
                {...makeHandlers('gas', setGas)}
                className={`touch-none select-none flex flex-col items-center justify-center w-12 h-14 sm:w-16 sm:h-20 rounded-xl border-2 transition-transform duration-75 ${
                  gas
                    ? 'bg-[#2B8A56] border-[#162230] text-white scale-95'
                    : 'bg-[rgba(43,110,78,0.88)] border-[#F5EFE4]/40 text-[#F5EFE4]'
                }`}
              >
                <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="text-[10px] font-display font-bold leading-none mt-0.5">
                  {isStalled ? (isEn ? 'Dead' : 'Mogok') : 'Gas'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
