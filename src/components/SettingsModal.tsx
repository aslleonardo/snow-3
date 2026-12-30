import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import {
  CameraViewMode,
  CameraZoomMode,
  DIFFICULTY_CONFIGS,
  DifficultyMode,
  GameSettings,
  HudPanelMode,
  HudSnapshot,
  LanguageMode,
  MAP_PRESET_CONFIGS,
  MapPresetId,
  QualityMode,
  SnowIntensityMode,
  TimeOfDayMode,
  TouchMode,
} from '../game/types';
import { t } from '../game/i18n';
import { RadioWidget } from './RadioWidget';

interface SettingsModalProps {
  settings: GameSettings;
  hud: HudSnapshot;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onRadioToggle: () => void;
  onRadioPrev: () => void;
  onRadioNext: () => void;
  onRadioSelect: (id: string) => void;
  onRadioVolume: (vol: number) => void;
  onTestAudio: () => void;
  onRegenerateMap: () => void;
  onOpenNewGame: () => void;
  onClose: () => void;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-[#121B26] p-1 border border-white/10">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-2 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#D95F2B] text-[#FBF7F0]'
                : 'text-[#B8CCE0] hover:text-[#F5EFE4] hover:bg-white/5'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsModal({
  settings,
  hud,
  onUpdate,
  onToggleMute,
  onRadioToggle,
  onRadioPrev,
  onRadioNext,
  onRadioSelect,
  onRadioVolume,
  onTestAudio,
  onRegenerateMap,
  onOpenNewGame,
  onClose,
}: SettingsModalProps) {
  const diffInfo = DIFFICULTY_CONFIGS[settings.difficulty];
  const lang = settings.language;
  const mapName = (id: MapPresetId) =>
    id === 'alpine_village'
      ? t(lang, 'mapAlpineVillage')
      : id === 'frozen_lake'
        ? t(lang, 'mapFrozenLake')
        : id === 'arctic_harbor'
          ? t(lang, 'mapArcticHarbor')
          : id === 'alpine_canyon'
            ? t(lang, 'mapAlpineCanyon')
            : id === 'glacier_summit'
              ? t(lang, 'mapGlacierSummit')
              : t(lang, 'mapAuto');
  const mapDesc = (id: MapPresetId) =>
    id === 'alpine_village'
      ? t(lang, 'mapAlpineVillageDesc')
      : id === 'frozen_lake'
        ? t(lang, 'mapFrozenLakeDesc')
        : id === 'arctic_harbor'
          ? t(lang, 'mapArcticHarborDesc')
          : id === 'alpine_canyon'
            ? t(lang, 'mapAlpineCanyonDesc')
            : id === 'glacier_summit'
              ? t(lang, 'mapGlacierSummitDesc')
              : t(lang, 'mapAutoDesc');
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0E1822]/58">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-extrabold text-2xl tracking-tight">
              {t(lang, 'settings')}
            </h2>
            <p className="text-xs text-[#B8CCE0] mt-0.5 tabular-nums">
              Storm {hud.stormLevel} · {hud.mapArchetypeLabel}
            </p>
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

        {/* Language Section */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#223042] px-4 py-3 border border-white/10">
          <span className="font-display font-bold text-sm text-[#F5EFE4]">
            {t(lang, 'language')}
          </span>
          <div className="w-44">
            <Segmented<LanguageMode>
              value={settings.language}
              options={[
                { id: 'id', label: 'Indonesia' },
                { id: 'en', label: 'English' },
              ]}
              onChange={(language) => onUpdate({ language })}
            />
          </div>
        </div>

        {/* Graphics Quality Section */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#223042] px-4 py-3 border border-white/10">
          <div>
            <span className="font-display font-bold text-sm text-[#F5EFE4] block">
              {t(lang, 'graphicsQuality')}
            </span>
            <span className="text-[11px] text-[#9FC0DC]">
              {settings.quality === 'high' ? 'Detail 3D maksimal & bayangan halus' : settings.quality === 'low' ? 'Performa ringan di HP' : 'Otomatis sesuai perangkat'}
            </span>
          </div>
          <div className="w-44">
            <Segmented<QualityMode>
              value={settings.quality}
              options={[
                { id: 'auto', label: t(lang, 'auto') },
                { id: 'low', label: t(lang, 'qualLow') },
                { id: 'high', label: t(lang, 'qualHigh') },
              ]}
              onChange={(quality) => onUpdate({ quality })}
            />
          </div>
        </div>

        {/* Audio Section */}
        <div className="mt-4 space-y-3 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-[#F5EFE4]">Audio</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTestAudio}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[#121B26] border border-white/10 text-[#FFD452] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'testAudio')}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors whitespace-nowrap ${
                  hud.muted
                    ? 'bg-[#3D2525] border-[#D95F2B]/50 text-[#FFB4A0]'
                    : 'bg-[#121B26] border-white/10 text-[#F5EFE4] hover:bg-white/10'
                }`}
              >
                {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#FFD452]" />}
                <span>{hud.muted ? t(lang, 'muted') : t(lang, 'active')}</span>
              </button>
            </div>
          </div>

          <label className="block">
            <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
              <span>{t(lang, 'masterVol')}</span>
              <span>{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) => {
                onUpdate({ masterVolume: Number(e.target.value) / 100 });
                onTestAudio();
              }}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
              <span>{t(lang, 'sfxVol')}</span>
              <span>{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => {
                onUpdate({ sfxVolume: Number(e.target.value) / 100 });
                onTestAudio();
              }}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>
        </div>

        {/* Cozy Alpine Radio Section */}
        <RadioWidget
          variant="settings"
          stationId={settings.radioStationId}
          playing={hud.radioPlaying}
          enabled={settings.radioEnabled}
          muted={hud.muted}
          volume={settings.radioVolume}
          onTogglePlay={onRadioToggle}
          onPrev={onRadioPrev}
          onNext={onRadioNext}
          onSelectStation={onRadioSelect}
          onVolumeChange={onRadioVolume}
        />

        {/* Difficulty Section */}
        <div className="mt-3 space-y-2.5 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display font-bold text-sm text-[#F5EFE4]">
              {t(lang, 'difficulty')}
            </span>
            <span className="text-[11px] font-bold text-[#FFD452] tabular-nums">
              {t(lang, 'coinsMult')} {Math.round(diffInfo.coinMult * 100)}%
            </span>
          </div>
          <Segmented<DifficultyMode>
            value={settings.difficulty}
            options={[
              { id: 'easy', label: t(lang, 'diffEasy') },
              { id: 'normal', label: t(lang, 'diffNormal') },
              { id: 'hard', label: t(lang, 'diffHard') },
            ]}
            onChange={(difficulty) => onUpdate({ difficulty })}
          />
          <p className="text-[11px] text-[#9FC0DC] leading-snug">{diffInfo.shortDesc}</p>
        </div>

        {/* City Map & Landscape Section */}
        <div className="mt-3 space-y-2.5 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="font-display font-bold text-sm text-[#F5EFE4]">
            {t(lang, 'cityMap')}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {MAP_PRESET_CONFIGS.map((m) => {
              const active = settings.mapPreset === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdate({ mapPreset: m.id })}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#D95F2B] border-[#FFD452]/60 text-[#FBF7F0]'
                      : 'bg-[#121B26] border-white/10 text-[#B8CCE0] hover:bg-white/5 hover:text-[#F5EFE4]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: m.accentHex }}
                  />
                  <span className="truncate">{mapName(m.id)}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#9FC0DC] leading-snug">{mapDesc(settings.mapPreset)}</p>
        </div>

        {/* Time of Day Section */}
        <div className="mt-3 space-y-2.5 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="font-display font-bold text-sm text-[#F5EFE4]">
            {t(lang, 'timeOfDaySystem')}
          </div>
          <Segmented<TimeOfDayMode>
            value={settings.timeOfDayMode}
            options={[
              { id: 'dynamic', label: t(lang, 'todDynamic') },
              { id: 'morning', label: t(lang, 'todMorning') },
              { id: 'sunset', label: t(lang, 'todSunset') },
              { id: 'night', label: t(lang, 'todNight') },
              { id: 'aurora', label: t(lang, 'todAurora') },
            ]}
            onChange={(timeOfDayMode) => onUpdate({ timeOfDayMode })}
          />
        </div>

        {/* Graphics & Camera Section */}
        <div className="mt-3 space-y-3.5 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="font-display font-bold text-sm text-[#F5EFE4]">
            {t(lang, 'cameraDisplay')}
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'viewMode')}</div>
            <Segmented<CameraViewMode>
              value={settings.cameraView}
              options={[
                { id: 'iso', label: t(lang, 'viewIso') },
                { id: 'fpv', label: t(lang, 'viewFpv') },
              ]}
              onChange={(cameraView) => onUpdate({ cameraView })}
            />
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">
              {t(lang, 'camDistance')}
            </div>
            <Segmented<CameraZoomMode>
              value={settings.cameraZoom}
              options={[
                { id: 'close', label: t(lang, 'camClose') },
                { id: 'normal', label: t(lang, 'diffNormal') },
                { id: 'far', label: t(lang, 'camFar') },
              ]}
              onChange={(cameraZoom) => onUpdate({ cameraZoom })}
            />
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'graphicsQuality')}</div>
            <Segmented<QualityMode>
              value={settings.quality}
              options={[
                { id: 'auto', label: t(lang, 'auto') },
                { id: 'low', label: t(lang, 'qualLow') },
                { id: 'high', label: t(lang, 'qualHigh') },
              ]}
              onChange={(quality) => onUpdate({ quality })}
            />
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'snowIntensity')}</div>
            <Segmented<SnowIntensityMode>
              value={settings.snowIntensity}
              options={[
                { id: 'light', label: t(lang, 'snowLight') },
                { id: 'normal', label: t(lang, 'diffNormal') },
                { id: 'heavy', label: t(lang, 'snowHeavy') },
              ]}
              onChange={(snowIntensity) => onUpdate({ snowIntensity })}
            />
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'minimap')}</div>
            <Segmented<HudPanelMode>
              value={settings.minimapMode}
              options={[
                { id: 'always', label: t(lang, 'modeAlways') },
                { id: 'auto', label: t(lang, 'modeAutoHide') },
                { id: 'hidden', label: t(lang, 'modeHidden') },
              ]}
              onChange={(minimapMode) =>
                onUpdate({ minimapMode, showMinimap: minimapMode !== 'hidden' })
              }
            />
          </div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'progressBar')}</div>
            <Segmented<HudPanelMode>
              value={settings.progressBarMode}
              options={[
                { id: 'always', label: t(lang, 'modeAlways') },
                { id: 'auto', label: t(lang, 'modeAutoHide') },
                { id: 'hidden', label: t(lang, 'modeHidden') },
              ]}
              onChange={(progressBarMode) => onUpdate({ progressBarMode })}
            />
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onUpdate({ screenShake: !settings.screenShake })}
              className={`w-full rounded-lg py-2 px-3 text-xs font-bold border transition-colors ${
                settings.screenShake
                  ? 'bg-[#2B6E4E]/70 border-[#4EA876]/60 text-[#F5EFE4]'
                  : 'bg-[#121B26] border-white/10 text-[#9FB3C8]'
              }`}
            >
              {t(lang, 'shake')}: {settings.screenShake ? t(lang, 'active') : t(lang, 'inactive')}
            </button>
          </div>
        </div>

        {/* Controls Section */}
        <div className="mt-3 space-y-3 rounded-xl bg-[#223042] p-4 border border-white/10">
          <div className="font-display font-bold text-sm text-[#F5EFE4]">{t(lang, 'controls')}</div>

          <div>
            <div className="text-xs text-[#B8CCE0] mb-1.5">{t(lang, 'touchControls')}</div>
            <Segmented<TouchMode>
              value={settings.touchMode}
              options={[
                { id: 'auto', label: t(lang, 'auto') },
                { id: 'on', label: t(lang, 'active') },
                { id: 'off', label: t(lang, 'inactive') },
              ]}
              onChange={(touchMode) => onUpdate({ touchMode })}
            />
          </div>

          <label className="block">
            <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
              <span>{t(lang, 'steerSens')}</span>
              <span>{Math.round(settings.steerSensitivity * 100)}%</span>
            </div>
            <input
              type="range"
              min={70}
              max={140}
              step={5}
              value={Math.round(settings.steerSensitivity * 100)}
              onChange={(e) => onUpdate({ steerSensitivity: Number(e.target.value) / 100 })}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
              <span>{t(lang, 'touchSize')}</span>
              <span>{Math.round(settings.touchScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={80}
              max={125}
              step={5}
              value={Math.round(settings.touchScale * 100)}
              onChange={(e) => onUpdate({ touchScale: Number(e.target.value) / 100 })}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
              <span>{t(lang, 'touchOpacity')}</span>
              <span>{Math.round(settings.touchOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={100}
              step={5}
              value={Math.round(settings.touchOpacity * 100)}
              onChange={(e) => onUpdate({ touchOpacity: Number(e.target.value) / 100 })}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onUpdate({ autoThrottle: !settings.autoThrottle })}
              className={`rounded-lg py-2 px-3 text-xs font-bold border transition-colors ${
                settings.autoThrottle
                  ? 'bg-[#2B6E4E]/70 border-[#4EA876]/60 text-[#F5EFE4]'
                  : 'bg-[#121B26] border-white/10 text-[#9FB3C8]'
              }`}
            >
              {t(lang, 'autoThrottle')}: {settings.autoThrottle ? t(lang, 'active') : t(lang, 'inactive')}
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ hapticsEnabled: !settings.hapticsEnabled })}
              className={`rounded-lg py-2 px-3 text-xs font-bold border transition-colors ${
                settings.hapticsEnabled
                  ? 'bg-[#2B6E4E]/70 border-[#4EA876]/60 text-[#F5EFE4]'
                  : 'bg-[#121B26] border-white/10 text-[#9FB3C8]'
              }`}
            >
              {t(lang, 'haptics')}: {settings.hapticsEnabled ? t(lang, 'active') : t(lang, 'inactive')}
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#121B26] p-2.5 border border-white/10">
            <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'totalCoins')}</div>
            <div className="font-display font-bold text-sm text-[#FFD452] tabular-nums">
              ${hud.totalCoinsEarned}
            </div>
          </div>
          <div className="rounded-xl bg-[#121B26] p-2.5 border border-white/10">
            <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'bestDrift')}</div>
            <div className="font-display font-bold text-sm text-[#F5EFE4] tabular-nums">
              {hud.bestCombo}x
            </div>
          </div>
          <div className="rounded-xl bg-[#121B26] p-2.5 border border-white/10">
            <div className="text-[10px] text-[#B8CCE0]">{t(lang, 'maxCombo')}</div>
            <div className="font-display font-bold text-sm text-[#F5EFE4] tabular-nums">
              ${hud.bestComboCash}
            </div>
          </div>
        </div>

        {/* Map & Game Actions */}
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onRegenerateMap}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#2B3D52] hover:bg-[#354B63] text-[#F5EFE4] font-display font-bold text-xs border border-white/15 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#E6A93B]" />
            <span>{t(lang, 'shuffleMap')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewGame}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#4A2525] hover:bg-[#5E2D2D] text-[#FFD0C4] font-display font-bold text-xs border border-[#D95F2B]/40 transition-colors"
          >
            {t(lang, 'newGame')}
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display font-bold text-sm px-6 py-2.5 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] transition-colors"
          >
            {t(lang, 'done')}
          </button>
        </div>
      </div>
    </div>
  );
}
