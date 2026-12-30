import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DailyQuestState } from './dailyQuests';
import { AccessoryId, SaveData, VehicleId } from './types';

const ALLOWED_PAINTS = ['amber', 'cranberry', 'spruce', 'glacier', 'cream'] as const;
const ALLOWED_VEHICLES = ['utility', 'atv', 'titan', 'blower', 'bulldozer'] as const;
const FIRESTORE_VEHICLES = ['utility', 'atv', 'titan', 'blower'] as const;
const ALLOWED_ACCESSORIES = ['none', 'wreath', 'antlers', 'beacon_bar', 'flag'] as const;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw ?? 'Pemain').trim().slice(0, 60);
  return trimmed.length > 0 ? trimmed : 'Pemain';
}

function sanitizePaintId(raw: string): string {
  return (ALLOWED_PAINTS as readonly string[]).includes(raw) ? raw : 'amber';
}

function sanitizeUnlockedPaints(raw: string[]): string[] {
  const set = new Set<string>(['amber']);
  if (Array.isArray(raw)) {
    for (const p of raw) {
      if ((ALLOWED_PAINTS as readonly string[]).includes(p)) {
        set.add(p);
      }
      if (set.size >= 10) break;
    }
  }
  return Array.from(set);
}

function sanitizeVehicleId(raw: unknown): VehicleId {
  return typeof raw === 'string' && (ALLOWED_VEHICLES as readonly string[]).includes(raw)
    ? (raw as VehicleId)
    : 'utility';
}

function sanitizeUnlockedVehicles(raw: unknown): VehicleId[] {
  const set = new Set<VehicleId>(['utility']);
  if (Array.isArray(raw)) {
    for (const v of raw) {
      if (typeof v === 'string' && (ALLOWED_VEHICLES as readonly string[]).includes(v)) {
        set.add(v as VehicleId);
      }
      if (set.size >= 10) break;
    }
  }
  return Array.from(set);
}

function sanitizeAccessoryId(raw: unknown): AccessoryId {
  return typeof raw === 'string' && (ALLOWED_ACCESSORIES as readonly string[]).includes(raw)
    ? (raw as AccessoryId)
    : 'none';
}

function sanitizeUnlockedAccessories(raw: unknown): AccessoryId[] {
  const set = new Set<AccessoryId>(['none']);
  if (Array.isArray(raw)) {
    for (const a of raw) {
      if (typeof a === 'string' && (ALLOWED_ACCESSORIES as readonly string[]).includes(a)) {
        set.add(a as AccessoryId);
      }
      if (set.size >= 10) break;
    }
  }
  return Array.from(set);
}

export interface SanitizedCloudPayload {
  displayName: string;
  coins: number;
  totalCoinsEarned: number;
  stormLevel: number;
  bestCombo: number;
  bestComboCash: number;
  bladeLevel: number;
  engineLevel: number;
  tiresLevel: number;
  salterLevel: number;
  paintId: string;
  unlockedPaints: string[];
  muted: boolean;
  vehicleId: VehicleId;
  unlockedVehicles: VehicleId[];
  accessoryId: AccessoryId;
  unlockedAccessories: AccessoryId[];
}

export function buildCloudPayload(save: SaveData, displayName: string | null | undefined): SanitizedCloudPayload {
  const rawUnlockedVehicles = sanitizeUnlockedVehicles(save.unlockedVehicles).filter((v): v is (typeof FIRESTORE_VEHICLES)[number] =>
    (FIRESTORE_VEHICLES as readonly string[]).includes(v),
  );
  const unlockedVehicles: VehicleId[] = rawUnlockedVehicles.length > 0 ? rawUnlockedVehicles : ['utility'];
  const vehCandidate = sanitizeVehicleId(save.vehicleId);
  const firestoreVehicle: VehicleId =
    vehCandidate === 'bulldozer'
      ? 'titan'
      : unlockedVehicles.includes(vehCandidate)
        ? vehCandidate
        : 'utility';
  const unlockedAccessories = sanitizeUnlockedAccessories(save.unlockedAccessories);
  const accCandidate = sanitizeAccessoryId(save.accessoryId);
  return {
    displayName: sanitizeDisplayName(displayName),
    coins: clampInt(save.coins, 0, 100_000_000),
    totalCoinsEarned: clampInt(save.totalCoinsEarned, 0, 1_000_000_000),
    stormLevel: clampInt(save.stormLevel, 1, 10_000),
    bestCombo: clampInt(save.bestCombo, 1, 8),
    bestComboCash: clampInt(save.bestComboCash, 0, 100_000_000),
    bladeLevel: clampInt(save.upgrades.blade, 1, 5),
    engineLevel: clampInt(save.upgrades.engine, 1, 5),
    tiresLevel: clampInt(save.upgrades.tires, 1, 5),
    salterLevel: clampInt(save.upgrades.salter, 0, 5),
    paintId: sanitizePaintId(save.paintId),
    unlockedPaints: sanitizeUnlockedPaints(save.unlockedPaints),
    muted: Boolean(save.muted),
    vehicleId: firestoreVehicle,
    unlockedVehicles,
    accessoryId: unlockedAccessories.includes(accCandidate) ? accCandidate : 'none',
    unlockedAccessories,
  };
}

export function payloadHash(p: SanitizedCloudPayload): string {
  return JSON.stringify(p);
}

export function cloudDocToSaveData(data: Record<string, unknown>): SaveData {
  const unlockedRaw = Array.isArray(data.unlockedPaints)
    ? data.unlockedPaints.filter((v): v is string => typeof v === 'string')
    : ['amber'];
  const unlockedVehicles = sanitizeUnlockedVehicles(data.unlockedVehicles);
  const vehicleId = sanitizeVehicleId(data.vehicleId);
  const unlockedAccessories = sanitizeUnlockedAccessories(data.unlockedAccessories);
  const accessoryId = sanitizeAccessoryId(data.accessoryId);
  return {
    coins: clampInt(Number(data.coins ?? 0), 0, 100_000_000),
    totalCoinsEarned: clampInt(Number(data.totalCoinsEarned ?? 0), 0, 1_000_000_000),
    stormLevel: clampInt(Number(data.stormLevel ?? 1), 1, 10_000),
    bestCombo: clampInt(Number(data.bestCombo ?? 1), 1, 8),
    bestComboCash: clampInt(Number(data.bestComboCash ?? 0), 0, 100_000_000),
    upgrades: {
      blade: clampInt(Number(data.bladeLevel ?? 1), 1, 5),
      engine: clampInt(Number(data.engineLevel ?? 1), 1, 5),
      tires: clampInt(Number(data.tiresLevel ?? 1), 1, 5),
      salter: clampInt(Number(data.salterLevel ?? 0), 0, 5),
      ram: clampInt(Number(data.ramLevel ?? 0), 0, 5),
    },
    paintId: sanitizePaintId(typeof data.paintId === 'string' ? data.paintId : 'amber'),
    unlockedPaints: sanitizeUnlockedPaints(unlockedRaw),
    muted: Boolean(data.muted),
    vehicleId: unlockedVehicles.includes(vehicleId) ? vehicleId : 'utility',
    unlockedVehicles,
    accessoryId: unlockedAccessories.includes(accessoryId) ? accessoryId : 'none',
    unlockedAccessories,
  };
}

/**
 * Safely merges local and cloud progress so players never lose upgrades, paints, vehicles, accessories, or higher storm level.
 */
export function mergeSaves(local: SaveData, cloud: SaveData): SaveData {
  const preferCloud =
    cloud.stormLevel > local.stormLevel ||
    (cloud.stormLevel === local.stormLevel && cloud.totalCoinsEarned >= local.totalCoinsEarned);
  const primary = preferCloud ? cloud : local;

  const unlockedPaints = sanitizeUnlockedPaints([
    ...local.unlockedPaints,
    ...cloud.unlockedPaints,
  ]);
  const unlockedVehicles = sanitizeUnlockedVehicles([
    ...(local.unlockedVehicles ?? ['utility']),
    ...(cloud.unlockedVehicles ?? ['utility']),
  ]);
  const unlockedAccessories = sanitizeUnlockedAccessories([
    ...(local.unlockedAccessories ?? ['none']),
    ...(cloud.unlockedAccessories ?? ['none']),
  ]);

  const primaryVehicle = sanitizeVehicleId(primary.vehicleId);
  const primaryAccessory = sanitizeAccessoryId(primary.accessoryId);

  return {
    coins: Math.max(local.coins, cloud.coins),
    totalCoinsEarned: Math.max(local.totalCoinsEarned, cloud.totalCoinsEarned),
    stormLevel: Math.max(local.stormLevel, cloud.stormLevel),
    bestCombo: Math.max(local.bestCombo, cloud.bestCombo),
    bestComboCash: Math.max(local.bestComboCash, cloud.bestComboCash),
    upgrades: {
      blade: Math.max(local.upgrades.blade, cloud.upgrades.blade),
      engine: Math.max(local.upgrades.engine, cloud.upgrades.engine),
      tires: Math.max(local.upgrades.tires, cloud.upgrades.tires),
      salter: Math.max(local.upgrades.salter, cloud.upgrades.salter),
      ram: Math.max(local.upgrades.ram ?? 0, cloud.upgrades.ram ?? 0),
    },
    paintId: unlockedPaints.includes(primary.paintId) ? primary.paintId : 'amber',
    unlockedPaints,
    muted: primary.muted,
    vehicleId: unlockedVehicles.includes(primaryVehicle) ? primaryVehicle : 'utility',
    unlockedVehicles,
    accessoryId: unlockedAccessories.includes(primaryAccessory) ? primaryAccessory : 'none',
    unlockedAccessories,
  };
}

export async function loadCloudSave(uid: string): Promise<{ exists: boolean; data: SaveData | null }> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !ID_PATTERN.test(uid)) {
    return { exists: false, data: null };
  }
  const path = `saves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'saves', uid));
    if (!snap.exists()) {
      return { exists: false, data: null };
    }
    return { exists: true, data: cloudDocToSaveData(snap.data() as Record<string, unknown>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  uid: string,
  displayName: string | null | undefined,
  save: SaveData,
  existsInCloud: boolean,
): Promise<SanitizedCloudPayload> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !ID_PATTERN.test(uid)) {
    throw new Error('User not authenticated');
  }
  const path = `saves/${uid}`;
  const payload = buildCloudPayload(save, displayName);

  try {
    if (!existsInCloud) {
      await setDoc(doc(db, 'saves', uid), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'saves', uid), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export interface SanitizedDailyPayload {
  q0Progress: number;
  q1Progress: number;
  q2Progress: number;
  q0Claimed: boolean;
  q1Claimed: boolean;
  q2Claimed: boolean;
  bonusClaimed: boolean;
}

export function buildDailyPayload(state: DailyQuestState): SanitizedDailyPayload {
  return {
    q0Progress: clampInt(state.progress[0], 0, 100_000),
    q1Progress: clampInt(state.progress[1], 0, 100_000),
    q2Progress: clampInt(state.progress[2], 0, 100_000),
    q0Claimed: Boolean(state.claimed[0]),
    q1Claimed: Boolean(state.claimed[1]),
    q2Claimed: Boolean(state.claimed[2]),
    bonusClaimed: Boolean(state.bonusClaimed),
  };
}

export function dailyPayloadHash(dateKey: string, p: SanitizedDailyPayload): string {
  return `${dateKey}:${JSON.stringify(p)}`;
}

export function cloudDocToDailyState(data: Record<string, unknown>, dateKey: string): DailyQuestState {
  return {
    dateKey,
    progress: [
      clampInt(Number(data.q0Progress ?? 0), 0, 100_000),
      clampInt(Number(data.q1Progress ?? 0), 0, 100_000),
      clampInt(Number(data.q2Progress ?? 0), 0, 100_000),
    ],
    claimed: [
      Boolean(data.q0Claimed),
      Boolean(data.q1Claimed),
      Boolean(data.q2Claimed),
    ],
    bonusClaimed: Boolean(data.bonusClaimed),
  };
}

export async function loadCloudDaily(
  uid: string,
  dateKey: string,
): Promise<{ exists: boolean; data: DailyQuestState | null }> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !ID_PATTERN.test(uid) || !DATE_KEY_PATTERN.test(dateKey)) {
    return { exists: false, data: null };
  }
  const path = `saves/${uid}/daily/${dateKey}`;
  try {
    const snap = await getDoc(doc(db, 'saves', uid, 'daily', dateKey));
    if (!snap.exists()) {
      return { exists: false, data: null };
    }
    return { exists: true, data: cloudDocToDailyState(snap.data() as Record<string, unknown>, dateKey) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudDaily(
  uid: string,
  state: DailyQuestState,
  existsInCloud: boolean,
): Promise<SanitizedDailyPayload> {
  if (
    !auth.currentUser ||
    auth.currentUser.uid !== uid ||
    !ID_PATTERN.test(uid) ||
    !DATE_KEY_PATTERN.test(state.dateKey)
  ) {
    throw new Error('User not authenticated or invalid date key');
  }
  const path = `saves/${uid}/daily/${state.dateKey}`;
  const payload = buildDailyPayload(state);

  try {
    if (!existsInCloud) {
      await setDoc(doc(db, 'saves', uid, 'daily', state.dateKey), {
        ownerId: uid,
        dateKey: state.dateKey,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'saves', uid, 'daily', state.dateKey), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

