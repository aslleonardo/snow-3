import { useRef, useState } from 'react';
import {
  Check,
  Megaphone,
  Pause,
  Play,
  RotateCw,
  Sparkles,
  Truck,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { t } from '../game/i18n';
import {
  ACCESSORY_DEFS,
  AccessoryId,
  GarageCameraAngle,
  getNextUpgradeCost,
  HudSnapshot,
  PAINT_JOBS,
  UPGRADE_DEFS,
  UpgradeKey,
  VEHICLE_DEFS,
  VehicleId,
} from '../game/types';

interface ShopModalProps {
  hud: HudSnapshot;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectPaint: (paintId: string) => void;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onSelectAccessory: (accessoryId: AccessoryId) => void;
  onSpinDelta: (deltaRad: number) => void;
  onCameraControl: (opts: {
    angle?: GarageCameraAngle;
    zoomDelta?: number;
    zoomReset?: boolean;
    toggleSpin?: boolean;
  }) => void;
  onPreviewItem: (opts: {
    vehicleId?: VehicleId | null;
    paintId?: string | null;
    accessoryId?: AccessoryId | null;
  }) => void;
  onTestHorn: () => void;
  onClose: () => void;
}

type ShopTab = 'upgrades' | 'fleet' | 'accessories';

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-[10px] text-[#B8CCE0]">
      <span className="w-11 shrink-0">{label}</span>
      <div className="flex-1 flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < value ? 'bg-[#E6A93B]' : 'bg-white/15'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function ShopModal({
  hud,
  onBuyUpgrade,
  onSelectPaint,
  onSelectVehicle,
  onSelectAccessory,
  onSpinDelta,
  onCameraControl,
  onPreviewItem,
  onTestHorn,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('upgrades');
  const [focusAngle, setFocusAngle] = useState<GarageCameraAngle>('auto');
  const [autoSpin, setAutoSpin] = useState(true);
  const [previewVehId, setPreviewVehId] = useState<VehicleId | null>(null);
  const [previewPaintId, setPreviewPaintId] = useState<string | null>(null);
  const [previewAccId, setPreviewAccId] = useState<AccessoryId | null>(null);
  const dragXRef = useRef<number | null>(null);
  const lang = hud.language;

  const shownVehicleId = previewVehId ?? hud.vehicleId;
  const shownAccId = previewAccId ?? hud.accessoryId;
  const isPreviewingLocked =
    (previewVehId !== null && !hud.unlockedVehicles.includes(previewVehId)) ||
    (previewPaintId !== null && !hud.unlockedPaints.includes(previewPaintId)) ||
    (previewAccId !== null && !hud.unlockedAccessories.includes(previewAccId));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragXRef.current = e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setFocusAngle('auto');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragXRef.current === null) return;
    const dx = e.clientX - dragXRef.current;
    dragXRef.current = e.clientX;
    onSpinDelta(-dx * 0.012);
  };

  const handlePointerUp = () => {
    dragXRef.current = null;
  };

  const selectAngle = (angle: GarageCameraAngle) => {
    setFocusAngle(angle);
    if (angle === 'auto') setAutoSpin(true);
    onCameraControl({ angle });
  };

  const focusUpgradePart = (key: UpgradeKey) => {
    const angle: GarageCameraAngle =
      key === 'blade' || key === 'ram'
        ? 'front'
        : key === 'tires'
          ? 'wheels'
          : 'rear';
    setFocusAngle(angle);
    onCameraControl({ angle });
  };

  const angleOptions: { id: GarageCameraAngle; label: string }[] = [
    { id: 'auto', label: t(lang, 'garageCamAuto') },
    { id: 'front', label: t(lang, 'garageCamFront') },
    { id: 'side', label: t(lang, 'garageCamSide') },
    { id: 'rear', label: t(lang, 'garageCamRear') },
  ];

  return (
    <div className="fixed inset-0 z-30 flex flex-col sm:flex-row pointer-events-none">
      {/* Live 3D Spinning Truck Showroom Viewport (drag horizontally to orbit!) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto relative flex-1 min-h-[38vh] sm:min-h-0 flex flex-col justify-between p-3 sm:p-6 cursor-grab active:cursor-grabbing select-none touch-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="rounded-xl bg-[rgba(22,34,48,0.84)] border border-white/15 px-3 py-1.5 sm:px-3.5 sm:py-2 text-[#F5EFE4]">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-sm sm:text-base tracking-tight">
                {VEHICLE_DEFS.find((v) => v.id === shownVehicleId)?.name ?? 'Pinecrest Utility'}
              </span>
              {isPreviewingLocked && (
                <span className="px-1.5 py-0.5 rounded bg-[#E6A93B] text-[#162230] text-[9px] font-display font-extrabold uppercase tracking-wide">
                  {t(lang, 'garagePreviewBadge')}
                </span>
              )}
            </div>
            <div className="text-[10px] text-[#C8DDF0] flex items-center gap-1.5 mt-0.5">
              <RotateCw className="w-3 h-3 text-[#E6A93B]" />
              <span>{t(lang, 'dragSpinHint')}</span>
            </div>
          </div>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onTestHorn}
            title={t(lang, 'garageHornTest')}
            className="flex items-center gap-1.5 rounded-xl bg-[rgba(22,34,48,0.86)] hover:bg-[rgba(34,52,72,0.95)] border border-[#E6A93B]/45 px-2.5 py-2 text-[11px] font-display font-bold text-[#FFD452] active:scale-95 transition-transform"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(lang, 'garageHornTest')}</span>
          </button>
        </div>

        {/* Bottom Showroom Camera Toolbar */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1 rounded-xl bg-[rgba(22,34,48,0.86)] border border-white/15 p-1">
            {angleOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAngle(opt.id)}
                className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-display font-bold transition-colors ${
                  focusAngle === opt.id
                    ? 'bg-[#D95F2B] text-[#FBF7F0]'
                    : 'text-[#C8DDF0] hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[rgba(22,34,48,0.86)] border border-white/15 p-1">
            <button
              type="button"
              aria-label="Zoom In"
              onClick={() => onCameraControl({ zoomDelta: -0.14 })}
              className="flex items-center justify-center w-7 h-7 rounded-lg text-[#C8DDF0] hover:bg-white/10 active:scale-95"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom Out"
              onClick={() => onCameraControl({ zoomDelta: 0.14 })}
              className="flex items-center justify-center w-7 h-7 rounded-lg text-[#C8DDF0] hover:bg-white/10 active:scale-95"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={t(lang, 'garagePauseSpin')}
              title={t(lang, 'garagePauseSpin')}
              onClick={() => {
                setAutoSpin((v) => !v);
                setFocusAngle('auto');
                onCameraControl({ toggleSpin: true });
              }}
              className="flex items-center justify-center w-7 h-7 rounded-lg text-[#FFD452] hover:bg-white/10 active:scale-95"
            >
              {autoSpin && focusAngle === 'auto' ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <span className="hidden md:inline-flex rounded-lg bg-[rgba(22,34,48,0.78)] border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-[#C8DDF0]">
            {t(lang, 'accessoryLabel')}:{' '}
            <strong className="ml-1 text-[#FFD452]">
              {ACCESSORY_DEFS.find((a) => a.id === shownAccId)?.name ?? 'Standar'}
            </strong>
          </span>
        </div>
      </div>

      {/* Right / Bottom Docked Garage Control Drawer */}
      <div className="pointer-events-auto w-full sm:w-[400px] md:w-[440px] max-h-[62vh] sm:max-h-full overflow-y-auto bg-[#192432]/95 text-[#F5EFE4] border-t sm:border-t-0 sm:border-l border-white/15 shadow-2xl p-4 sm:p-5 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display font-extrabold text-xl tracking-tight text-[#F5EFE4]">
              {t(lang, 'garageTitle')}
            </h2>
            <p className="text-[11px] text-[#B8CCE0]">
              Storm {hud.stormLevel} · {hud.stormName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="font-display font-bold text-base text-[#FFD452] tabular-nums bg-[#121B26] px-3 py-1.5 rounded-lg border border-[#E6A93B]/40">
              ${hud.coins}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean Tab Bar */}
        <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl bg-[#121B26] p-1 border border-white/10">
          {[
            { id: 'upgrades' as ShopTab, label: t(lang, 'tabUpgrades'), icon: Wrench },
            { id: 'fleet' as ShopTab, label: t(lang, 'tabFleet'), icon: Truck },
            { id: 'accessories' as ShopTab, label: t(lang, 'tabAccessories'), icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-1.5 rounded-lg text-[11px] font-display font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D95F2B] text-[#FBF7F0]'
                    : 'text-[#B8CCE0] hover:text-[#F5EFE4] hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Mechanical Upgrades */}
        {tab === 'upgrades' && (
          <div className="space-y-2.5 mt-3.5 flex-1">
            {UPGRADE_DEFS.map((def) => {
              const level = hud.upgrades[def.key] ?? 0;
              const isMax = level >= def.maxLevel;
              const cost = getNextUpgradeCost(def.key, level);
              const canAfford = cost !== null && hud.coins >= cost;
              const statIdx = Math.min(def.statValues.length - 1, level);
              const nextStatIdx = Math.min(def.statValues.length - 1, level + 1);

              return (
                <div
                  key={def.key}
                  onClick={() => focusUpgradePart(def.key)}
                  className="rounded-xl bg-[#223042] hover:bg-[#27374B] p-3.5 border border-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#F5EFE4]">
                      {def.label}
                    </h3>
                    <span className="text-[11px] font-semibold text-[#C8DDF0] tabular-nums">
                      Lv {level}/{def.maxLevel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B8CCE0] mt-0.5 leading-snug">
                    {def.shortDesc}
                  </p>
                  <div className="flex items-center gap-1 mt-2.5">
                    {Array.from({ length: def.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < level ? 'bg-[#E6A93B]' : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#C8DDF0] tabular-nums">
                      {def.statLabel}:{' '}
                      <strong className="text-[#F5EFE4]">{def.statValues[statIdx]}</strong>
                      {!isMax && (
                        <span className="text-[#E6A93B]"> → {def.statValues[nextStatIdx]}</span>
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        focusUpgradePart(def.key);
                        onBuyUpgrade(def.key);
                      }}
                      className={`min-h-[36px] py-1.5 px-3.5 rounded-lg font-display font-bold text-xs tabular-nums transition-colors shrink-0 ${
                        isMax
                          ? 'bg-white/10 text-[#9FB3C8] cursor-default'
                          : canAfford
                            ? 'bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0]'
                            : 'bg-white/10 text-[#8FA4BA] cursor-not-allowed'
                      }`}
                    >
                      {isMax ? t(lang, 'max') : `$${cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: Unlockable Vehicles & Paint Jobs */}
        {tab === 'fleet' && (
          <div className="mt-3.5 space-y-4 flex-1">
            <p className="text-[10px] text-[#9FC0DC]">{t(lang, 'garagePreviewHint')}</p>
            <div className="space-y-2.5">
              {VEHICLE_DEFS.map((veh) => {
                const unlocked = hud.unlockedVehicles.includes(veh.id);
                const active = hud.vehicleId === veh.id;
                const previewed = previewVehId === veh.id && !active;
                const canAfford = hud.coins >= veh.cost;

                return (
                  <div
                    key={veh.id}
                    onClick={() => {
                      setPreviewVehId(active ? null : veh.id);
                      onPreviewItem({ vehicleId: active ? null : veh.id });
                    }}
                    className={`rounded-xl p-3.5 border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2B3D52] border-[#E6A93B]'
                        : previewed
                          ? 'bg-[#26384C] border-[#38BDF8]/75'
                          : 'bg-[#223042] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display font-bold text-sm text-[#F5EFE4]">
                            {veh.name}
                          </h3>
                          {active && <Check className="w-3.5 h-3.5 text-[#FFD452]" />}
                          {previewed && (
                            <span className="px-1.5 py-0.5 rounded bg-[#38BDF8]/20 text-[#A6E1FA] text-[9px] font-bold">
                              {t(lang, 'garagePreviewBadge')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#B8CCE0] mt-0.5 leading-snug">
                          {veh.tagline}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={active || (!unlocked && !canAfford)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewVehId(null);
                          onSelectVehicle(veh.id);
                        }}
                        className={`shrink-0 min-h-[36px] py-1.5 px-3 rounded-lg font-display font-bold text-xs tabular-nums transition-colors ${
                          active
                            ? 'bg-[#2B6E4E]/80 text-[#F5EFE4] cursor-default'
                            : unlocked
                              ? 'bg-[#354B63] hover:bg-[#415C7A] text-[#F5EFE4]'
                              : canAfford
                                ? 'bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0]'
                                : 'bg-white/10 text-[#8FA4BA] cursor-not-allowed'
                        }`}
                      >
                        {active ? t(lang, 'equipped') : unlocked ? t(lang, 'select') : `$${veh.cost}`}
                      </button>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      <StatBar label={t(lang, 'statSpeed')} value={veh.stats.speed} />
                      <StatBar label={t(lang, 'statAgility')} value={veh.stats.agility} />
                      <StatBar label={t(lang, 'statPower')} value={veh.stats.power} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-white/10">
              <h3 className="font-display font-bold text-xs text-[#C8DDF0] mb-2.5">
                {t(lang, 'paintColors')}
              </h3>
              <div className="grid grid-cols-5 gap-2">
                {PAINT_JOBS.map((paint) => {
                  const unlocked = hud.unlockedPaints.includes(paint.id);
                  const active = hud.paintId === paint.id;
                  const previewed = previewPaintId === paint.id && !active;
                  const canAfford = hud.coins >= paint.cost;

                  return (
                    <button
                      key={paint.id}
                      type="button"
                      onClick={() => {
                        if (unlocked || canAfford) {
                          setPreviewPaintId(null);
                          onSelectPaint(paint.id);
                        } else {
                          setPreviewPaintId(paint.id);
                          onPreviewItem({ paintId: paint.id });
                        }
                      }}
                      title={`${paint.name}${unlocked ? '' : ` ($${paint.cost})`}`}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#2B3D52] border-[#E6A93B]'
                          : previewed
                            ? 'bg-[#26384C] border-[#38BDF8]'
                            : unlocked || canAfford
                              ? 'bg-[#223042] border-white/10 hover:border-white/30'
                              : 'bg-[#1D2837] border-white/10 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="relative flex items-center justify-center w-8 h-8 rounded-md border border-[#162230] overflow-hidden">
                        <span
                          className="w-full h-full"
                          style={{
                            background: `linear-gradient(135deg, ${paint.primary} 62%, ${paint.accent} 62%)`,
                          }}
                        />
                        {active && (
                          <Check className="absolute w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                        )}
                      </div>
                      <span className="text-[9px] tabular-nums text-[#B8CCE0]">
                        {active ? t(lang, 'active') : unlocked ? t(lang, 'owned') : `$${paint.cost}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Cosmetic Accessories */}
        {tab === 'accessories' && (
          <div className="mt-3.5 space-y-2.5 flex-1">
            {ACCESSORY_DEFS.map((acc) => {
              const unlocked = hud.unlockedAccessories.includes(acc.id);
              const active = hud.accessoryId === acc.id;
              const previewed = previewAccId === acc.id && !active;
              const canAfford = hud.coins >= acc.cost;

              return (
                <div
                  key={acc.id}
                  onClick={() => {
                    setPreviewAccId(active ? null : acc.id);
                    onPreviewItem({ accessoryId: active ? null : acc.id });
                    const angle: GarageCameraAngle = acc.id === 'flag' ? 'rear' : 'front';
                    setFocusAngle(angle);
                    onCameraControl({ angle });
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl p-3.5 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2B3D52] border-[#E6A93B]'
                      : previewed
                        ? 'bg-[#26384C] border-[#38BDF8]/75'
                        : 'bg-[#223042] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-sm text-[#F5EFE4]">
                        {acc.name}
                      </span>
                      {previewed && (
                        <span className="px-1.5 py-0.5 rounded bg-[#38BDF8]/20 text-[#A6E1FA] text-[9px] font-bold">
                          {t(lang, 'garagePreviewBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#B8CCE0] mt-0.5 leading-snug">
                      {acc.shortDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={active || (!unlocked && !canAfford)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewAccId(null);
                      onSelectAccessory(acc.id);
                    }}
                    className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-lg font-display font-bold text-xs tabular-nums transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#2B6E4E]/80 text-[#F5EFE4] cursor-default'
                        : unlocked
                          ? 'bg-[#354B63] hover:bg-[#415C7A] text-[#F5EFE4]'
                          : canAfford
                            ? 'bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0]'
                            : 'bg-white/10 text-[#8FA4BA] cursor-not-allowed'
                    }`}
                  >
                    {active ? t(lang, 'equipped') : unlocked ? t(lang, 'equip') : `$${acc.cost}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom action */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="w-full font-display font-bold text-sm py-3 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] text-[#F5EFE4] transition-colors"
          >
            {t(lang, 'backToPlowing')}
          </button>
        </div>
      </div>
    </div>
  );
}
