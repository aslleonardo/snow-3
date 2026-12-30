export type QuestMetric =
  | 'areaSqM'
  | 'maxCombo'
  | 'comboCash'
  | 'driftsSmashed'
  | 'bellsCollected'
  | 'snowmenBumped'
  | 'shiftsCleared'
  | 'turboSeconds';

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
  unit: string;
  reward: number;
}

export interface DailyQuestState {
  dateKey: string;
  progress: [number, number, number];
  claimed: [boolean, boolean, boolean];
  bonusClaimed: boolean;
}

export const DAILY_BONUS_REWARD = 120;

const AREA_POOL: DailyQuestDef[] = [
  {
    id: 'area_500',
    title: 'Fresh Lane Sweep',
    description: 'Clear 500 m² of snow from village roads.',
    metric: 'areaSqM',
    target: 500,
    unit: 'm²',
    reward: 95,
  },
  {
    id: 'area_350',
    title: 'Morning Flurry Patrol',
    description: 'Clear 350 m² of snow around Pinecrest.',
    metric: 'areaSqM',
    target: 350,
    unit: 'm²',
    reward: 65,
  },
  {
    id: 'area_750',
    title: 'Alpine Highway Crew',
    description: 'Clear 750 m² of snow in a single day.',
    metric: 'areaSqM',
    target: 750,
    unit: 'm²',
    reward: 135,
  },
];

const DRIFT_POOL: DailyQuestDef[] = [
  {
    id: 'combo_5x',
    title: 'Plaza Donut Master',
    description: 'Reach and hold a 5x drift combo.',
    metric: 'maxCombo',
    target: 5,
    unit: 'x',
    reward: 105,
  },
  {
    id: 'combo_4x',
    title: 'Snow Slide Specialist',
    description: 'Reach a 4x drift combo while plowing.',
    metric: 'maxCombo',
    target: 4,
    unit: 'x',
    reward: 75,
  },
  {
    id: 'combo_cash_120',
    title: 'Big Drift Payday',
    description: 'Bank $80 in a single drift combo.',
    metric: 'comboCash',
    target: 80,
    unit: '$',
    reward: 115,
  },
];

const ACTIVITY_POOL: DailyQuestDef[] = [
  {
    id: 'drifts_5',
    title: 'Drift Buster',
    description: 'Smash through 5 deep snow drifts.',
    metric: 'driftsSmashed',
    target: 5,
    unit: 'drifts',
    reward: 85,
  },
  {
    id: 'bells_8',
    title: 'Sleigh Bell Run',
    description: 'Collect 8 golden bells around town.',
    metric: 'bellsCollected',
    target: 8,
    unit: 'bells',
    reward: 80,
  },
  {
    id: 'snowmen_4',
    title: 'Frosty Prankster',
    description: 'Playfully boop 4 cheeky snowmen.',
    metric: 'snowmenBumped',
    target: 4,
    unit: 'boops',
    reward: 65,
  },
  {
    id: 'shift_1',
    title: 'Storm Clearer',
    description: 'Finish 1 full winter storm shift.',
    metric: 'shiftsCleared',
    target: 1,
    unit: 'shift',
    reward: 120,
  },
  {
    id: 'turbo_6',
    title: 'Full Throttle Plow',
    description: 'Boost with Turbo for 6 seconds total.',
    metric: 'turboSeconds',
    target: 6,
    unit: 's',
    reward: 85,
  },
];

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeUntilResetLabel(now = new Date()): string {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const totalMin = Math.floor(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function hashDate(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Generates 3 deterministic daily quests for the given dateKey.
 * Guarantees 1 area challenge, 1 drift combo challenge, and 1 activity challenge.
 */
export function getDailyQuestsForDate(dateKey: string): [DailyQuestDef, DailyQuestDef, DailyQuestDef] {
  const h = hashDate(dateKey);
  const q0 = AREA_POOL[h % AREA_POOL.length];
  const q1 = DRIFT_POOL[(h >>> 4) % DRIFT_POOL.length];
  const q2 = ACTIVITY_POOL[(h >>> 8) % ACTIVITY_POOL.length];
  return [q0, q1, q2];
}

export function createEmptyDailyState(dateKey = getTodayDateKey()): DailyQuestState {
  return {
    dateKey,
    progress: [0, 0, 0],
    claimed: [false, false, false],
    bonusClaimed: false,
  };
}

const DAILY_STORAGE_KEY = 'pinecrest_plow_daily_v1';

export function loadDailyQuestState(today = getTodayDateKey()): DailyQuestState {
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return createEmptyDailyState(today);
    const parsed = JSON.parse(raw) as Partial<DailyQuestState>;
    if (parsed.dateKey !== today) {
      return createEmptyDailyState(today);
    }
    return sanitizeDailyState(parsed, today);
  } catch {
    return createEmptyDailyState(today);
  }
}

export function writeDailyQuestState(state: DailyQuestState): void {
  try {
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function sanitizeDailyState(raw: Partial<DailyQuestState>, dateKey: string): DailyQuestState {
  const clampProg = (v: unknown) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? Math.max(0, Math.min(100_000, Math.floor(n))) : 0;
  };
  return {
    dateKey,
    progress: [
      clampProg(raw.progress?.[0]),
      clampProg(raw.progress?.[1]),
      clampProg(raw.progress?.[2]),
    ],
    claimed: [
      Boolean(raw.claimed?.[0]),
      Boolean(raw.claimed?.[1]),
      Boolean(raw.claimed?.[2]),
    ],
    bonusClaimed: Boolean(raw.bonusClaimed),
  };
}

export function mergeDailyStates(local: DailyQuestState, cloud: DailyQuestState): DailyQuestState {
  if (local.dateKey !== cloud.dateKey) {
    return local.dateKey > cloud.dateKey ? local : cloud;
  }
  return {
    dateKey: local.dateKey,
    progress: [
      Math.max(local.progress[0], cloud.progress[0]),
      Math.max(local.progress[1], cloud.progress[1]),
      Math.max(local.progress[2], cloud.progress[2]),
    ],
    claimed: [
      local.claimed[0] || cloud.claimed[0],
      local.claimed[1] || cloud.claimed[1],
      local.claimed[2] || cloud.claimed[2],
    ],
    bonusClaimed: local.bonusClaimed || cloud.bonusClaimed,
  };
}

export function countUnclaimedRewards(defs: [DailyQuestDef, DailyQuestDef, DailyQuestDef], state: DailyQuestState): number {
  let count = 0;
  for (let i = 0; i < 3; i++) {
    if (state.progress[i] >= defs[i].target && !state.claimed[i]) {
      count++;
    }
  }
  const allClaimed = state.claimed[0] && state.claimed[1] && state.claimed[2];
  if (allClaimed && !state.bonusClaimed) {
    count++;
  }
  return count;
}
