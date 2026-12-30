import type { StoryDialogueCard, StoryHomeSpotInfo, StoryPerkId, StoryPhase } from './storyLife';

export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'shop'
  | 'quests'
  | 'achievements'
  | 'leaderboard'
  | 'settings'
  | 'shiftComplete';

export type PlayMode = 'shift' | 'zen' | 'timeAttack' | 'season';
export type ModeCategory = 'adventure' | 'challenge';
export type TimeAttackMedal = 'none' | 'bronze' | 'silver' | 'gold';

export interface PlayModeConfig {
  id: PlayMode;
  category: ModeCategory;
  label: string;
  icon: 'truck' | 'sparkles' | 'timer' | 'calendar';
  badge: string;
  shortDesc: string;
  goal: string;
  rules: string;
}

export const PLAY_MODE_CONFIGS: PlayModeConfig[] = [
  {
    id: 'shift',
    category: 'adventure',
    label: 'Shift Badai',
    icon: 'truck',
    badge: 'Progresi Kota',
    shortDesc: 'Bersihkan jalanan desa, selesaikan misi warga, dan naikkan level badai alpine.',
    goal: 'Bersihkan target salju kota (60%+) & bantu jalan rumah warga.',
    rules: 'Waktu santai · Hadiah standar · Peta berganti tiap level',
  },
  {
    id: 'zen',
    category: 'adventure',
    label: 'Zen Santai',
    icon: 'sparkles',
    badge: 'Bebas Hambatan',
    shortDesc: 'Nikmati suasana tenang alpine tanpa target, batas waktu, atau kondisi gagal.',
    goal: 'Jelajahi desa & bersihkan salju sepuasnya tanpa tekanan.',
    rules: 'Tanpa batas waktu · Fitur refresh salju instan · Bebas target',
  },
  {
    id: 'timeAttack',
    category: 'challenge',
    label: 'Time Attack',
    icon: 'timer',
    badge: 'Balap Waktu',
    shortDesc: 'Uji kecepatan dan kelincahan bajak salju untuk merebut medali Emas.',
    goal: 'Capai target salju secepat mungkin sebelum waktu habis.',
    rules: 'Batas waktu ketat · Medali Emas/Perak/Perunggu · Bonus koin besar',
  },
  {
    id: 'season',
    category: 'challenge',
    label: 'Kampanye Musim',
    icon: 'calendar',
    badge: '7 Hari Badai',
    shortDesc: 'Hadapi rangkaian 7 hari badai salju musim dingin dengan tantangan cuaca ekstrem.',
    goal: 'Selesaikan ke-7 hari badai berturut-turut untuk menaklukkan musim.',
    rules: 'Variasi cuaca harian (es tebal, angin squall) · Tantangan bertahap',
  },
];

export type CameraZoomMode = 'close' | 'normal' | 'far';
export type CameraViewMode = 'iso' | 'fpv';
export type HatStyle = 'beanie' | 'ushanka' | 'helmet' | 'festive';

export interface PlayerAppearance {
  name: string;
  jacketColor: string;
  hatStyle: HatStyle;
  hatColor: string;
  scarfColor: string;
  skinColor: string;
}

export const DEFAULT_PLAYER_APPEARANCE: PlayerAppearance = {
  name: 'Ranger',
  jacketColor: '#E07A22',
  hatStyle: 'beanie',
  hatColor: '#FFD452',
  scarfColor: '#F5EFE4',
  skinColor: '#F2CCB0',
};

export const CHARACTER_PRESETS: Array<{ id: string; labelId: string; labelEn: string; appearance: Omit<PlayerAppearance, 'name'> }> = [
  {
    id: 'alpine_ranger',
    labelId: 'Penjaga Pinus',
    labelEn: 'Pine Ranger',
    appearance: { jacketColor: '#E07A22', hatStyle: 'beanie', hatColor: '#FFD452', scarfColor: '#F5EFE4', skinColor: '#F2CCB0' },
  },
  {
    id: 'arctic_captain',
    labelId: 'Kapten Arktik',
    labelEn: 'Arctic Captain',
    appearance: { jacketColor: '#2B6CB0', hatStyle: 'ushanka', hatColor: '#243242', scarfColor: '#A6E1FA', skinColor: '#D9A077' },
  },
  {
    id: 'pine_engineer',
    labelId: 'Teknisi Desa',
    labelEn: 'Village Engineer',
    appearance: { jacketColor: '#2B6E4E', hatStyle: 'helmet', hatColor: '#FACC15', scarfColor: '#E6A93B', skinColor: '#8D583B' },
  },
  {
    id: 'winter_spirit',
    labelId: 'Semangat Salju',
    labelEn: 'Holiday Spirit',
    appearance: { jacketColor: '#C0392B', hatStyle: 'festive', hatColor: '#C0392B', scarfColor: '#FFFFFF', skinColor: '#F6DFCE' },
  },
];

export const SKIN_SWATCHES = ['#F6DFCE', '#F2CCB0', '#D9A077', '#B57B52', '#8D583B', '#5A3623'];
export const JACKET_SWATCHES = ['#E07A22', '#2B6CB0', '#2B6E4E', '#C0392B', '#6B46C1', '#334155', '#D97706', '#0D9488'];
export const HAT_SWATCHES = ['#FFD452', '#C0392B', '#2B6CB0', '#2B6E4E', '#243242', '#F5EFE4', '#FF8A38', '#9333EA'];
export const SCARF_SWATCHES = ['#F5EFE4', '#A6E1FA', '#FFD452', '#C0392B', '#68D391', '#F472B6', '#FB923C', '#1E293B'];

const CHARACTER_STORAGE_KEY = 'pinecrest_plow_character_v1';

export function loadPlayerAppearance(): PlayerAppearance {
  try {
    const raw = localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYER_APPEARANCE };
    const p = JSON.parse(raw) as Partial<PlayerAppearance>;
    const validHex = (v: unknown, fb: string) =>
      typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : fb;
    const hatStyle: HatStyle =
      p.hatStyle === 'ushanka' || p.hatStyle === 'helmet' || p.hatStyle === 'festive' ? p.hatStyle : 'beanie';
    return {
      name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 18) : DEFAULT_PLAYER_APPEARANCE.name,
      jacketColor: validHex(p.jacketColor, DEFAULT_PLAYER_APPEARANCE.jacketColor),
      hatStyle,
      hatColor: validHex(p.hatColor, DEFAULT_PLAYER_APPEARANCE.hatColor),
      scarfColor: validHex(p.scarfColor, DEFAULT_PLAYER_APPEARANCE.scarfColor),
      skinColor: validHex(p.skinColor, DEFAULT_PLAYER_APPEARANCE.skinColor),
    };
  } catch {
    return { ...DEFAULT_PLAYER_APPEARANCE };
  }
}

export function savePlayerAppearance(app: PlayerAppearance): void {
  try {
    localStorage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify(app));
  } catch {
    // Ignore storage quota issues
  }
}

export type DifficultyMode = 'easy' | 'normal' | 'hard';
export type QualityMode = 'auto' | 'low' | 'high';
export type SnowIntensityMode = 'light' | 'normal' | 'heavy';
export type TouchMode = 'auto' | 'on' | 'off';
export type LanguageMode = 'id' | 'en';
export type MapPresetId =
  | 'auto'
  | 'alpine_village'
  | 'frozen_lake'
  | 'arctic_harbor'
  | 'alpine_canyon'
  | 'glacier_summit';
export type HudPanelMode = 'always' | 'auto' | 'hidden';

export interface MapPresetConfig {
  id: MapPresetId;
  accentHex: string;
}

export const MAP_PRESET_CONFIGS: MapPresetConfig[] = [
  { id: 'auto', accentHex: '#E6A93B' },
  { id: 'alpine_village', accentHex: '#2B6E4E' },
  { id: 'frozen_lake', accentHex: '#38BDF8' },
  { id: 'arctic_harbor', accentHex: '#D95F2B' },
  { id: 'alpine_canyon', accentHex: '#B8734A' },
  { id: 'glacier_summit', accentHex: '#7DD3FC' },
];

export interface DifficultyConfig {
  id: DifficultyMode;
  label: string;
  shortDesc: string;
  targetOffsetPct: number;
  depthMult: number;
  coinMult: number;
  driftTimerMult: number;
  driftSlipMult: number;
  snowfallMult: number;
  driftCountMult: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyMode, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Santai',
    shortDesc: 'Salju lebih tipis, target lebih ringan, waktu combo drift panjang.',
    targetOffsetPct: -8,
    depthMult: 0.78,
    coinMult: 0.9,
    driftTimerMult: 0.76,
    driftSlipMult: 1.08,
    snowfallMult: 0.72,
    driftCountMult: 0.75,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortDesc: 'Pengalaman seimbang antara santai dan tantangan badai.',
    targetOffsetPct: 0,
    depthMult: 1.0,
    coinMult: 1.0,
    driftTimerMult: 1.0,
    driftSlipMult: 1.0,
    snowfallMult: 1.0,
    driftCountMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Ekstrem',
    shortDesc: 'Salju tebal, jalan lebih licin, target tinggi, bayaran koin +40%!',
    targetOffsetPct: 6,
    depthMult: 1.24,
    coinMult: 1.4,
    driftTimerMult: 1.28,
    driftSlipMult: 0.8,
    snowfallMult: 1.45,
    driftCountMult: 1.35,
  },
};

export type TimeOfDayMode = 'dynamic' | 'morning' | 'sunset' | 'night' | 'aurora';

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  radioVolume: number; // 0..1
  radioEnabled: boolean;
  radioStationId: string;
  difficulty: DifficultyMode;
  cameraView: CameraViewMode;
  cameraZoom: CameraZoomMode;
  quality: QualityMode;
  snowIntensity: SnowIntensityMode;
  touchMode: TouchMode;
  mapPreset: MapPresetId;
  timeOfDayMode: TimeOfDayMode;
  showMinimap: boolean;
  minimapMode: HudPanelMode;
  progressBarMode: HudPanelMode;
  screenShake: boolean;
  hapticsEnabled: boolean;
  autoThrottle: boolean;
  steerSensitivity: number; // 0.7..1.4
  touchScale: number; // 0.8..1.25
  touchOpacity: number; // 0.55..1.0
  language: LanguageMode;
}

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.9,
  sfxVolume: 1.0,
  radioVolume: 0.65,
  radioEnabled: true,
  radioStationId: 'lofi-pine',
  difficulty: 'normal',
  cameraView: 'iso',
  cameraZoom: 'normal',
  quality: 'auto',
  snowIntensity: 'normal',
  touchMode: 'auto',
  mapPreset: 'auto',
  timeOfDayMode: 'dynamic',
  showMinimap: true,
  minimapMode: 'auto',
  progressBarMode: 'always',
  screenShake: true,
  hapticsEnabled: true,
  autoThrottle: false,
  steerSensitivity: 1.0,
  touchScale: 1.0,
  touchOpacity: 0.9,
  language: 'id',
};

const SETTINGS_KEY = 'pinecrest_plow_settings_v1';
const HUD_AUTO_MINIMAP_MIGRATED_KEY = 'pinecrest_plow_minimap_auto_v1';
const MAP_SEED_KEY = 'pinecrest_plow_mapseed_v1';
const FLEET_KEY = 'pinecrest_plow_fleet_v1';

export type VehicleId = 'utility' | 'atv' | 'titan' | 'blower' | 'bulldozer';
export type AccessoryId = 'none' | 'wreath' | 'antlers' | 'beacon_bar' | 'flag';
export type GarageCameraAngle = 'auto' | 'front' | 'side' | 'rear' | 'wheels';

export interface VehicleDef {
  id: VehicleId;
  name: string;
  tagline: string;
  cost: number;
  speedMult: number;
  accelMult: number;
  gripMult: number;
  bladeMult: number;
  turboRechargeMult: number;
  coinMult: number;
  stats: { speed: number; agility: number; power: number }; // 1..5 pips
}

export const VEHICLE_DEFS: VehicleDef[] = [
  {
    id: 'utility',
    name: 'Pinecrest Utility',
    tagline: 'Truk bajak klasik yang seimbang dan nyaman di semua jalur.',
    cost: 0,
    speedMult: 1.0,
    accelMult: 1.0,
    gripMult: 1.0,
    bladeMult: 1.0,
    turboRechargeMult: 1.0,
    coinMult: 1.0,
    stats: { speed: 3, agility: 3, power: 3 },
  },
  {
    id: 'atv',
    name: 'Alpine Scout ATV',
    tagline: 'Lincah, belok super tajam, dan turbo terisi jauh lebih cepat!',
    cost: 680,
    speedMult: 1.14,
    accelMult: 1.24,
    gripMult: 0.92,
    bladeMult: 0.92,
    turboRechargeMult: 1.38,
    coinMult: 1.08,
    stats: { speed: 5, agility: 5, power: 2 },
  },
  {
    id: 'titan',
    name: 'Summit Titan Rig',
    tagline: 'Raksasa pemecah salju tebal dengan sekop lebar & bonus koin +20%.',
    cost: 1450,
    speedMult: 0.95,
    accelMult: 0.96,
    gripMult: 1.16,
    bladeMult: 1.24,
    turboRechargeMult: 1.08,
    coinMult: 1.2,
    stats: { speed: 3, agility: 2, power: 5 },
  },
  {
    id: 'blower',
    name: 'Alpine Snow-Blower',
    tagline: 'Drum auger berputar & cerobong salju ekstra lebar. Bonus koin +25%!',
    cost: 2350,
    speedMult: 0.92,
    accelMult: 0.94,
    gripMult: 1.22,
    bladeMult: 1.42,
    turboRechargeMult: 1.15,
    coinMult: 1.25,
    stats: { speed: 3, agility: 3, power: 5 },
  },
  {
    id: 'bulldozer',
    name: 'Glacier Crawler',
    tagline: 'Buldoser rantai berat penghancur pohon tumbang & rintangan. Bonus koin +30%!',
    cost: 3100,
    speedMult: 0.94,
    accelMult: 1.06,
    gripMult: 1.34,
    bladeMult: 1.38,
    turboRechargeMult: 1.18,
    coinMult: 1.3,
    stats: { speed: 3, agility: 3, power: 5 },
  },
];

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  shortDesc: string;
  cost: number;
}

export const ACCESSORY_DEFS: AccessoryDef[] = [
  { id: 'none', name: 'Standar', shortDesc: 'Tampilan bersih bawaan pabrik.', cost: 0 },
  { id: 'wreath', name: 'Karangan Natal', shortDesc: 'Hiasan cemara & pita merah di gril depan.', cost: 140 },
  { id: 'antlers', name: 'Tanduk Rusa', shortDesc: 'Tanduk rusa lucu di atap kabin.', cost: 210 },
  { id: 'beacon_bar', name: 'Lampu Bar Pro', shortDesc: 'Bar LED amber lebar di atas kabin.', cost: 340 },
  { id: 'flag', name: 'Bendera Alpine', shortDesc: 'Panji puncak gunung berkibar di belakang.', cost: 240 },
];

export interface FleetState {
  vehicleId: VehicleId;
  unlockedVehicles: VehicleId[];
  accessoryId: AccessoryId;
  unlockedAccessories: AccessoryId[];
}

export const DEFAULT_FLEET: FleetState = {
  vehicleId: 'utility',
  unlockedVehicles: ['utility'],
  accessoryId: 'none',
  unlockedAccessories: ['none'],
};

export function loadFleetState(): FleetState {
  try {
    const raw = window.localStorage.getItem(FLEET_KEY);
    if (!raw) {
      return {
        ...DEFAULT_FLEET,
        unlockedVehicles: [...DEFAULT_FLEET.unlockedVehicles],
        unlockedAccessories: [...DEFAULT_FLEET.unlockedAccessories],
      };
    }
    const p = JSON.parse(raw) as Partial<FleetState>;
    const validVehicles = new Set<VehicleId>(['utility', 'atv', 'titan', 'blower', 'bulldozer']);
    const validAcc = new Set<AccessoryId>(['none', 'wreath', 'antlers', 'beacon_bar', 'flag']);
    const unlockedV = Array.isArray(p.unlockedVehicles)
      ? Array.from(new Set<VehicleId>(['utility', ...p.unlockedVehicles.filter((v): v is VehicleId => validVehicles.has(v as VehicleId))]))
      : (['utility'] as VehicleId[]);
    const unlockedA = Array.isArray(p.unlockedAccessories)
      ? Array.from(new Set<AccessoryId>(['none', ...p.unlockedAccessories.filter((a): a is AccessoryId => validAcc.has(a as AccessoryId))]))
      : (['none'] as AccessoryId[]);
    return {
      vehicleId: p.vehicleId && unlockedV.includes(p.vehicleId) ? p.vehicleId : 'utility',
      unlockedVehicles: unlockedV,
      accessoryId: p.accessoryId && unlockedA.includes(p.accessoryId) ? p.accessoryId : 'none',
      unlockedAccessories: unlockedA,
    };
  } catch {
    return {
      ...DEFAULT_FLEET,
      unlockedVehicles: [...DEFAULT_FLEET.unlockedVehicles],
      unlockedAccessories: [...DEFAULT_FLEET.unlockedAccessories],
    };
  }
}

export function writeFleetState(f: FleetState): void {
  try {
    window.localStorage.setItem(FLEET_KEY, JSON.stringify(f));
  } catch {
    // ignore storage errors
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw) as Partial<GameSettings>;
    let resolvedMinimapMode: HudPanelMode =
      p.minimapMode === 'auto' || p.minimapMode === 'hidden' || p.minimapMode === 'always'
        ? p.minimapMode
        : p.showMinimap === false
          ? 'hidden'
          : 'auto';
    // One-time upgrade so returning players receive the new auto-hide minimap default
    try {
      if (!window.localStorage.getItem(HUD_AUTO_MINIMAP_MIGRATED_KEY)) {
        if (resolvedMinimapMode === 'always') {
          resolvedMinimapMode = 'auto';
        }
        window.localStorage.setItem(HUD_AUTO_MINIMAP_MIGRATED_KEY, '1');
      }
    } catch {
      // ignore
    }
    return {
      masterVolume: clampFloat(p.masterVolume ?? DEFAULT_SETTINGS.masterVolume, 0, 1),
      sfxVolume: clampFloat(p.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume, 0, 1),
      radioVolume: clampFloat(p.radioVolume ?? DEFAULT_SETTINGS.radioVolume, 0, 1),
      radioEnabled: typeof p.radioEnabled === 'boolean' ? p.radioEnabled : DEFAULT_SETTINGS.radioEnabled,
      radioStationId:
        typeof p.radioStationId === 'string' && p.radioStationId.length > 0
          ? p.radioStationId
          : DEFAULT_SETTINGS.radioStationId,
      difficulty: p.difficulty === 'easy' || p.difficulty === 'hard' ? p.difficulty : 'normal',
      cameraView: p.cameraView === 'fpv' ? 'fpv' : 'iso',
      cameraZoom: p.cameraZoom === 'close' || p.cameraZoom === 'far' ? p.cameraZoom : 'normal',
      quality: p.quality === 'low' || p.quality === 'high' ? p.quality : 'auto',
      snowIntensity: p.snowIntensity === 'light' || p.snowIntensity === 'heavy' ? p.snowIntensity : 'normal',
      touchMode: p.touchMode === 'on' || p.touchMode === 'off' ? p.touchMode : 'auto',
      mapPreset:
        p.mapPreset === 'alpine_village' ||
        p.mapPreset === 'frozen_lake' ||
        p.mapPreset === 'arctic_harbor' ||
        p.mapPreset === 'alpine_canyon' ||
        p.mapPreset === 'glacier_summit'
          ? p.mapPreset
          : 'auto',
      timeOfDayMode:
        p.timeOfDayMode === 'morning' ||
        p.timeOfDayMode === 'sunset' ||
        p.timeOfDayMode === 'night' ||
        p.timeOfDayMode === 'aurora'
          ? p.timeOfDayMode
          : 'dynamic',
      minimapMode: resolvedMinimapMode,
      progressBarMode:
        p.progressBarMode === 'auto' || p.progressBarMode === 'hidden' || p.progressBarMode === 'always'
          ? p.progressBarMode
          : 'always',
      showMinimap: resolvedMinimapMode !== 'hidden',
      screenShake: typeof p.screenShake === 'boolean' ? p.screenShake : true,
      hapticsEnabled: typeof p.hapticsEnabled === 'boolean' ? p.hapticsEnabled : true,
      autoThrottle: typeof p.autoThrottle === 'boolean' ? p.autoThrottle : false,
      steerSensitivity: clampFloat(p.steerSensitivity ?? DEFAULT_SETTINGS.steerSensitivity, 0.7, 1.4),
      touchScale: clampFloat(p.touchScale ?? DEFAULT_SETTINGS.touchScale, 0.8, 1.25),
      touchOpacity: clampFloat(p.touchOpacity ?? DEFAULT_SETTINGS.touchOpacity, 0.55, 1.0),
      language: p.language === 'en' ? 'en' : 'id',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(s: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMapSeedOffset(): number {
  try {
    const raw = window.localStorage.getItem(MAP_SEED_KEY);
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

export function writeMapSeedOffset(seed: number): void {
  try {
    window.localStorage.setItem(MAP_SEED_KEY, String(Math.max(0, Math.floor(seed))));
  } catch {
    // ignore
  }
}

function clampFloat(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export type UpgradeKey = 'blade' | 'engine' | 'tires' | 'salter' | 'ram';

export interface UpgradeLevels {
  blade: number; // 1..5
  engine: number; // 1..5
  tires: number; // 1..5
  salter: number; // 0..5 (0 = not yet installed, unlocks heated salt spreader!)
  ram: number; // 0..5 (0 = standard bumper, unlocks steel bullbar & obstacle smash!)
}

export interface PaintJob {
  id: string;
  name: string;
  primary: string;
  accent: string;
  cost: number;
}

export const PAINT_JOBS: PaintJob[] = [
  { id: 'amber', name: 'Alpine Amber', primary: '#E07A22', accent: '#233242', cost: 0 },
  { id: 'cranberry', name: 'Lodge Red', primary: '#C0392B', accent: '#F4EFE6', cost: 260 },
  { id: 'spruce', name: 'Pine Ranger', primary: '#2B6E4E', accent: '#E8B84B', cost: 360 },
  { id: 'glacier', name: 'Glacier Blue', primary: '#2B6CB0', accent: '#E8F1F8', cost: 480 },
  { id: 'cream', name: 'Swiss Cream', primary: '#EDE2CE', accent: '#B84A27', cost: 680 },
];

export interface UpgradeDef {
  key: UpgradeKey;
  label: string;
  shortDesc: string;
  statLabel: string;
  minLevel: number;
  maxLevel: number;
  costs: number[]; // cost to go from index -> index+1
  statValues: string[];
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'blade',
    label: 'Plow Blade',
    shortDesc: 'Wider curved steel blade clears bigger lanes and crushes deep drifts.',
    statLabel: 'Width',
    minLevel: 1,
    maxLevel: 5,
    costs: [0, 180, 390, 720, 1180],
    statValues: ['2.6 m', '3.3 m', '4.0 m', '4.7 m', '5.5 m'],
  },
  {
    key: 'engine',
    label: 'Engine & Turbo',
    shortDesc: 'More torque, faster top speed, twin exhausts, and punchier turbo boost.',
    statLabel: 'Power',
    minLevel: 1,
    maxLevel: 5,
    costs: [0, 210, 440, 780, 1260],
    statValues: ['160 hp', '210 hp', '275 hp', '350 hp', '440 hp'],
  },
  {
    key: 'tires',
    label: 'Chains & Drift',
    shortDesc: 'Deeper snow bite, snappier drift carving, and longer combo window.',
    statLabel: 'Grip',
    minLevel: 1,
    maxLevel: 5,
    costs: [0, 165, 360, 660, 1080],
    statValues: ['Base', 'Chained', 'Studded', 'Alpine Pro', 'Rally'],
  },
  {
    key: 'salter',
    label: 'Salt Spreader',
    shortDesc: 'Rear heated spinner melts trailing slush and boosts payout per meter.',
    statLabel: 'Bonus',
    minLevel: 0,
    maxLevel: 5,
    costs: [240, 360, 560, 860, 1320],
    statValues: ['None', '+20%', '+40%', '+65%', '+90%', '+125%'],
  },
  {
    key: 'ram',
    label: 'Bumper & Ram Baja',
    shortDesc: 'Pelindung baja depan untuk menabrak pohon tumbang & mengurangi kerusakan.',
    statLabel: 'Armor',
    minLevel: 0,
    maxLevel: 5,
    costs: [220, 340, 520, 800, 1220],
    statValues: ['Standar', '+25%', '+50%', '+75%', '+90%', 'Maks'],
  },
];

export function getNextUpgradeCost(key: UpgradeKey, currentLevel: number): number | null {
  const def = UPGRADE_DEFS.find((d) => d.key === key);
  if (!def || currentLevel >= def.maxLevel) return null;
  if (key === 'salter') {
    return def.costs[currentLevel] ?? null;
  }
  return def.costs[currentLevel] ?? null;
}

export interface SaveData {
  coins: number;
  totalCoinsEarned: number;
  stormLevel: number;
  bestCombo: number;
  bestComboCash: number;
  upgrades: UpgradeLevels;
  paintId: string;
  unlockedPaints: string[];
  muted: boolean;
  bestStars?: Record<number, number>;
  vehicleId?: VehicleId;
  unlockedVehicles?: VehicleId[];
  accessoryId?: AccessoryId;
  unlockedAccessories?: AccessoryId[];
  storyDay?: number;
  storyWarmth?: number;
  pendingMorningPerk?: StoryPerkId;
  lastStoryNote?: string;
}

export const DEFAULT_SAVE: SaveData = {
  coins: 80,
  totalCoinsEarned: 0,
  stormLevel: 1,
  bestCombo: 1,
  bestComboCash: 0,
  upgrades: {
    blade: 1,
    engine: 1,
    tires: 1,
    salter: 0,
    ram: 0,
  },
  paintId: 'amber',
  unlockedPaints: ['amber'],
  muted: false,
  bestStars: {},
};

const SAVE_KEY = 'pinecrest_plow_save_v1';

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        upgrades: { ...DEFAULT_SAVE.upgrades },
        unlockedPaints: [...DEFAULT_SAVE.unlockedPaints],
        bestStars: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const bestStars: Record<number, number> = {};
    if (parsed.bestStars && typeof parsed.bestStars === 'object') {
      for (const [k, v] of Object.entries(parsed.bestStars)) {
        const lvl = Number(k);
        if (Number.isFinite(lvl) && lvl >= 1 && typeof v === 'number' && Number.isFinite(v)) {
          bestStars[Math.floor(lvl)] = clampInt(v, 1, 3);
        }
      }
    }
    return {
      coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins!)) : 0,
      totalCoinsEarned: Number.isFinite(parsed.totalCoinsEarned) ? Math.max(0, Math.floor(parsed.totalCoinsEarned!)) : 0,
      stormLevel: Number.isFinite(parsed.stormLevel) ? Math.max(1, Math.floor(parsed.stormLevel!)) : 1,
      bestCombo: Number.isFinite(parsed.bestCombo) ? Math.max(1, Math.floor(parsed.bestCombo!)) : 1,
      bestComboCash: Number.isFinite(parsed.bestComboCash) ? Math.max(0, Math.floor(parsed.bestComboCash!)) : 0,
      upgrades: {
        blade: clampInt(parsed.upgrades?.blade ?? 1, 1, 5),
        engine: clampInt(parsed.upgrades?.engine ?? 1, 1, 5),
        tires: clampInt(parsed.upgrades?.tires ?? 1, 1, 5),
        salter: clampInt(parsed.upgrades?.salter ?? 0, 0, 5),
        ram: clampInt(parsed.upgrades?.ram ?? 0, 0, 5),
      },
      paintId: typeof parsed.paintId === 'string' && PAINT_JOBS.some((p) => p.id === parsed.paintId) ? parsed.paintId : 'amber',
      unlockedPaints: Array.isArray(parsed.unlockedPaints)
        ? Array.from(new Set(['amber', ...parsed.unlockedPaints.filter((id) => PAINT_JOBS.some((p) => p.id === id))]))
        : ['amber'],
      muted: Boolean(parsed.muted),
      bestStars,
      storyDay: Number.isFinite(parsed.storyDay) ? Math.max(1, Math.floor(parsed.storyDay!)) : 1,
      storyWarmth: Number.isFinite(parsed.storyWarmth) ? Math.max(0, Math.floor(parsed.storyWarmth!)) : 0,
      pendingMorningPerk:
        parsed.pendingMorningPerk === 'turbo_boost' ||
        parsed.pendingMorningPerk === 'tip_jar' ||
        parsed.pendingMorningPerk === 'warm_engine' ||
        parsed.pendingMorningPerk === 'neighbor_heart'
          ? parsed.pendingMorningPerk
          : 'none',
      lastStoryNote: typeof parsed.lastStoryNote === 'string' ? parsed.lastStoryNote.slice(0, 180) : undefined,
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedPaints: [...DEFAULT_SAVE.unlockedPaints],
      bestStars: {},
    };
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

export interface StormConfig {
  level: number;
  name: string;
  targetPct: number;
  snowBaseDepth: number;
  driftCount: number;
  coinMultiplier: number;
  snowfallCount: number;
}

const STORM_NAMES = [
  'Light Flurry',
  'Crisp Powder',
  'Pine Squall',
  'Alpine Gust',
  'Blizzard Rush',
  'Summit Whiteout',
];

export function getStormConfig(level: number, difficulty: DifficultyMode = 'normal'): StormConfig {
  const diff = DIFFICULTY_CONFIGS[difficulty] ?? DIFFICULTY_CONFIGS.normal;
  const name =
    STORM_NAMES[(level - 1) % STORM_NAMES.length] +
    (level > STORM_NAMES.length ? ` ${Math.ceil(level / STORM_NAMES.length)}` : '');
  const baseTarget = Math.min(92, 82 + (level - 1) * 2);
  const baseDepth = Math.min(1.0, 0.72 + (level - 1) * 0.08);
  const baseDrifts = Math.min(24, 10 + (level - 1) * 3);
  const baseCoins = 1 + (level - 1) * 0.18;
  const baseSnowfall = Math.min(1400, 540 + (level - 1) * 160);

  return {
    level,
    name,
    targetPct: Math.max(66, Math.min(96, baseTarget + diff.targetOffsetPct)),
    snowBaseDepth: Math.max(0.45, Math.min(1.0, baseDepth * diff.depthMult)),
    driftCount: Math.max(6, Math.min(30, Math.round(baseDrifts * diff.driftCountMult))),
    coinMultiplier: Number((baseCoins * diff.coinMult).toFixed(2)),
    snowfallCount: Math.min(1600, Math.round(baseSnowfall * diff.snowfallMult)),
  };
}

export interface FloatingPopup {
  id: number;
  text: string;
  x: number; // viewport % (0..100)
  y: number; // viewport % (0..100)
  color: string;
  size: 'sm' | 'md' | 'lg';
}

export interface NextStormPreview {
  level: number;
  name: string;
  biomeLabel: string;
  archetypeLabel: string;
  targetPct: number;
  coinMultiplier: number;
}

export interface ShiftSummary {
  playMode?: PlayMode;
  stormLevel: number;
  stormName: string;
  clearedPct: number;
  shiftBonus: number;
  starBonus: number;
  stars: 0 | 1 | 2 | 3;
  bestStarsForLevel: number;
  parTimeSec: number;
  truckConditionPct: number;
  missionsDone: number;
  missionsTarget: number;
  rescuesCount: number;
  sidewalksCount: number;
  obstaclesCount: number;
  jobsCount: number;
  spotlessBonus: number;
  bestCombo: number;
  timeSeconds: number;
  pendingWorkCoins: number;
  coinsEarnedThisShift: number;
  salvagePct?: number;
  medal?: TimeAttackMedal;
  failed?: boolean;
  storyNote?: string;
  storyWarmth?: number;
  nextStormPreview: NextStormPreview | null;
}

export type GuideArrowKind =
  | 'snow'
  | 'rescue'
  | 'tow'
  | 'delivery'
  | 'truck'
  | 'sidewalk'
  | 'obstacle'
  | 'fuel';

export type TruckStallReason = 'none' | 'out_of_fuel' | 'broken_down';

export interface GuideArrow {
  kind: GuideArrowKind;
  angleDeg: number; // screen angle (0 = right, +90 = up)
  distanceM: number;
  label: string;
  offscreen?: boolean;
}

export type JobKind = 'tow_pickup' | 'tow_dropoff' | 'delivery_pickup' | 'delivery_dropoff';

export interface ActiveJobInfo {
  kind: JobKind;
  label: string;
  timeLeftSec?: number;
}

export type WeatherType = 'clear' | 'blizzard' | 'gale' | 'iceStorm';

export interface WeatherEventState {
  weatherType: WeatherType;
  onIce: boolean;
  windActive: boolean;
  windDirLabel: string;
  squallActive: boolean;
  alertActive: boolean;
  alertTitle: string;
  alertDesc: string;
  intensity: number; // 0..1
  durationLeft: number; // seconds
}

export interface HudSnapshot {
  mode: GameMode;
  playMode: PlayMode;
  timeRemainingSec: number | null;
  achievementsUnlocked: number;
  achievementsTotal: number;
  coins: number;
  pendingShiftCoins: number;
  stormLevel: number;
  stormName: string;
  clearedPct: number;
  targetPct: number;
  speedKmh: number;
  turbo: number; // 0..100
  isTurboActive: boolean;
  isDrifting: boolean;
  driftCombo: number; // 1..8
  driftTimerPct: number; // 0..1
  driftPendingCoins: number;
  nearGarage: boolean;
  affordableUpgrade: boolean;
  upgrades: UpgradeLevels;
  paintId: string;
  unlockedPaints: string[];
  muted: boolean;
  shiftReady: boolean;
  shiftTime: number;
  bestCombo: number;
  pointerAngleDeg: number | null; // legacy single arrow (kept for compatibility)
  guideArrows: GuideArrow[];
  activeJob: ActiveJobInfo | null;
  weather: WeatherEventState;
  jobsCompleted: number;
  unclaimedQuests: number;
  mapPreset: MapPresetId;
  mapArchetypeLabel: string;
  biomeLabel: string;
  timeOfDayLabel: string;
  difficulty: DifficultyMode;
  cameraView: CameraViewMode;
  cameraZoom: CameraZoomMode;
  showMinimap: boolean;
  minimapMode: HudPanelMode;
  progressBarMode: HudPanelMode;
  radioPlaying: boolean;
  radioStationId: string;
  radioStationName: string;
  vehicleId: VehicleId;
  unlockedVehicles: VehicleId[];
  accessoryId: AccessoryId;
  unlockedAccessories: AccessoryId[];
  activeRescues: number;
  cabinActive?: boolean;
  rescuesCompleted: number;
  snowmenBumpedShift: number;
  bonfiresVisitedShift: number;
  autoThrottle: boolean;
  hapticsEnabled: boolean;
  language: LanguageMode;
  onFoot: boolean;
  nearTruck: boolean;
  truckCondition: number;
  truckFuel: number;
  stallReason: TruckStallReason;
  refuelCost: number;
  fuelCanCost: number;
  repairCost: number;
  isEmergencyService: boolean;
  carryingFuelCan: boolean;
  nearFuelPump: boolean;
  sidewalksRemaining: number;
  obstaclesRemaining: number;
  nearObstacleKind: 'fallen_tree' | 'stalled_car' | null;
  totalCoinsEarned: number;
  bestComboCash: number;
  shiftSummary: ShiftSummary | null;
  storyPhase?: StoryPhase;
  storyDay?: number;
  storyWarmth?: number;
  storyDoneCount?: number;
  storyTotalCount?: number;
  storyHomeSpot?: StoryHomeSpotInfo | null;
  storyDialogue?: StoryDialogueCard | null;
  storyReadyToReturn?: boolean;
  remoteMinimapActors?: Array<{ id: string; name: string; x: number; z: number; color: string; onFoot: boolean }>;
  remoteLabels?: Array<{ id: string; name: string; sx: number; sy: number; color: string; onFoot: boolean }>;
  popups: FloatingPopup[];
}

export type LoadingStageKey =
  | 'initEngine'
  | 'buildLayout'
  | 'buildVillage'
  | 'spreadSnow'
  | 'spawnObstacles'
  | 'ready';

export interface LoadingState {
  active: boolean;
  progress: number;
  stage: LoadingStageKey;
  kind: 'boot' | 'map';
  stormLevel: number;
  targetLabel: string;
}

