export type AchievementMetric =
  | 'areaSqM'
  | 'maxCombo'
  | 'towsCompleted'
  | 'deliveriesCompleted'
  | 'rescuesCompleted'
  | 'iceSlides'
  | 'shiftsCleared'
  | 'timeAttackMedals'
  | 'vehiclesOwned'
  | 'accessoriesOwned';

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  metric: AchievementMetric;
  target: number;
  reward: number;
  color: string;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first_snow',
    title: 'Penjelajah Salju',
    desc: 'Bersihkan total 600 m² jalan desa bersalju.',
    metric: 'areaSqM',
    target: 600,
    reward: 50,
    color: '#63B3ED',
  },
  {
    id: 'drift_king',
    title: 'Raja Drift',
    desc: 'Capai kombo drift minimal 5x.',
    metric: 'maxCombo',
    target: 5,
    reward: 70,
    color: '#FFD452',
  },
  {
    id: 'ice_surfer',
    title: 'Peseluncur Es',
    desc: 'Meluncur seru di atas 5 petak es licin.',
    metric: 'iceSlides',
    target: 5,
    reward: 45,
    color: '#A6E1FA',
  },
  {
    id: 'tow_hero',
    title: 'Pahlawan Derek',
    desc: 'Derek 2 mobil mogok kembali ke Garasi.',
    metric: 'towsCompleted',
    target: 2,
    reward: 80,
    color: '#FF8A38',
  },
  {
    id: 'express_courier',
    title: 'Kurir Kilat',
    desc: 'Selesaikan 2 pengiriman paket desa.',
    metric: 'deliveriesCompleted',
    target: 2,
    reward: 70,
    color: '#68D391',
  },
  {
    id: 'neighbor_friend',
    title: 'Tetangga Baik',
    desc: 'Bantu bersihkan 3 jalan rumah warga.',
    metric: 'rescuesCompleted',
    target: 3,
    reward: 60,
    color: '#38BDF8',
  },
  {
    id: 'storm_veteran',
    title: 'Veteran Badai',
    desc: 'Selesaikan 3 shift badai salju.',
    metric: 'shiftsCleared',
    target: 3,
    reward: 100,
    color: '#F6AD55',
  },
  {
    id: 'chrono_racer',
    title: 'Juara Waktu',
    desc: 'Raih medali di mode Time Attack.',
    metric: 'timeAttackMedals',
    target: 1,
    reward: 90,
    color: '#FBBF24',
  },
  {
    id: 'fleet_collector',
    title: 'Kolektor Armada',
    desc: 'Miliki 2 atau lebih kendaraan bajak.',
    metric: 'vehiclesOwned',
    target: 2,
    reward: 85,
    color: '#D95F2B',
  },
  {
    id: 'style_icon',
    title: 'Gaya Alpine',
    desc: 'Miliki 2 atau lebih aksesoris truk.',
    metric: 'accessoriesOwned',
    target: 2,
    reward: 55,
    color: '#E879F9',
  },
];

export interface AchievementState {
  metrics: Record<AchievementMetric, number>;
  unlockedIds: string[];
}

const ACHIEVEMENTS_KEY = 'pinecrest_plow_achievements_v1';

export function createEmptyAchievementState(): AchievementState {
  return {
    metrics: {
      areaSqM: 0,
      maxCombo: 1,
      towsCompleted: 0,
      deliveriesCompleted: 0,
      rescuesCompleted: 0,
      iceSlides: 0,
      shiftsCleared: 0,
      timeAttackMedals: 0,
      vehiclesOwned: 1,
      accessoriesOwned: 1,
    },
    unlockedIds: [],
  };
}

export function loadAchievementState(): AchievementState {
  const base = createEmptyAchievementState();
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<AchievementState>;
    const metrics = { ...base.metrics };
    if (p.metrics && typeof p.metrics === 'object') {
      for (const k of Object.keys(base.metrics) as AchievementMetric[]) {
        const val = Number(p.metrics[k]);
        if (Number.isFinite(val)) {
          metrics[k] = Math.max(base.metrics[k], Math.floor(val));
        }
      }
    }
    const validIds = new Set(ACHIEVEMENT_DEFS.map((d) => d.id));
    const unlockedIds = Array.isArray(p.unlockedIds)
      ? Array.from(new Set(p.unlockedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))))
      : [];
    return { metrics, unlockedIds };
  } catch {
    return base;
  }
}

export function writeAchievementState(state: AchievementState): void {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
