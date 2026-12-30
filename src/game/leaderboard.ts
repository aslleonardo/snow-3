import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { TimeAttackMedal, VehicleId } from './types';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_VEHICLES = ['utility', 'atv', 'titan', 'blower'] as const;
const ALLOWED_MEDALS = ['none', 'bronze', 'silver', 'gold'] as const;

export interface LeaderboardEntry {
  ownerId: string;
  displayName: string;
  vehicleId: VehicleId;
  bestCombo: number;
  bestComboCash: number;
  bestTimeAttackSec: number; // 0 = no Time Attack finish yet
  bestTimeAttackMedal: TimeAttackMedal;
  bestStormLevel: number;
}

const MEDAL_RANK: Record<TimeAttackMedal, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const clean = (raw ?? 'Pemain').trim().slice(0, 40);
  return clean.length > 0 ? clean : 'Pemain';
}

function sanitizeVehicle(raw: unknown): VehicleId {
  return typeof raw === 'string' && (ALLOWED_VEHICLES as readonly string[]).includes(raw)
    ? (raw as VehicleId)
    : 'utility';
}

function sanitizeMedal(raw: unknown): TimeAttackMedal {
  return typeof raw === 'string' && (ALLOWED_MEDALS as readonly string[]).includes(raw)
    ? (raw as TimeAttackMedal)
    : 'none';
}

export async function fetchLeaderboardEntries(maxRows = 25): Promise<LeaderboardEntry[]> {
  const path = 'leaderboards';
  try {
    const q = query(
      collection(db, 'leaderboards'),
      where('isPublic', '==', true),
      limit(Math.max(1, Math.min(50, maxRows))),
    );
    const snap = await getDocs(q);
    const rows: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      rows.push({
        ownerId: typeof d.ownerId === 'string' ? d.ownerId : docSnap.id,
        displayName: sanitizeDisplayName(typeof d.displayName === 'string' ? d.displayName : 'Pemain'),
        vehicleId: sanitizeVehicle(d.vehicleId),
        bestCombo: clampInt(Number(d.bestCombo ?? 1), 1, 8),
        bestComboCash: clampInt(Number(d.bestComboCash ?? 0), 0, 100_000_000),
        bestTimeAttackSec: clampInt(Number(d.bestTimeAttackSec ?? 0), 0, 600),
        bestTimeAttackMedal: sanitizeMedal(d.bestTimeAttackMedal),
        bestStormLevel: clampInt(Number(d.bestStormLevel ?? 1), 1, 10_000),
      });
    });
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SubmitLeaderboardInput {
  displayName: string | null | undefined;
  vehicleId: VehicleId;
  bestCombo: number;
  bestComboCash: number;
  timeAttackSec: number | null;
  medal: TimeAttackMedal | null;
  stormLevel: number;
}

export async function submitLeaderboardRecord(input: SubmitLeaderboardInput): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !ID_PATTERN.test(user.uid)) {
    return;
  }
  const uid = user.uid;
  const path = `leaderboards/${uid}`;
  try {
    const ref = doc(db, 'leaderboards', uid);
    const existingSnap = await getDoc(ref);
    const incomingCombo = clampInt(input.bestCombo, 1, 8);
    const incomingComboCash = clampInt(input.bestComboCash, 0, 100_000_000);
    const incomingStorm = clampInt(input.stormLevel, 1, 10_000);
    const incomingTime = input.timeAttackSec !== null ? clampInt(input.timeAttackSec, 1, 600) : 0;
    const incomingMedal = sanitizeMedal(input.medal ?? 'none');
    const displayName = sanitizeDisplayName(input.displayName ?? user.displayName);
    const vehicleId = sanitizeVehicle(input.vehicleId);

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        displayName,
        vehicleId,
        bestCombo: incomingCombo,
        bestComboCash: incomingComboCash,
        bestTimeAttackSec: incomingTime,
        bestTimeAttackMedal: incomingTime > 0 ? incomingMedal : 'none',
        bestStormLevel: incomingStorm,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const prev = existingSnap.data() as Record<string, unknown>;
    const prevCombo = clampInt(Number(prev.bestCombo ?? 1), 1, 8);
    const prevComboCash = clampInt(Number(prev.bestComboCash ?? 0), 0, 100_000_000);
    const prevStorm = clampInt(Number(prev.bestStormLevel ?? 1), 1, 10_000);
    const prevTime = clampInt(Number(prev.bestTimeAttackSec ?? 0), 0, 600);
    const prevMedal = sanitizeMedal(prev.bestTimeAttackMedal);

    const nextCombo = Math.max(prevCombo, incomingCombo);
    const nextComboCash = Math.max(prevComboCash, incomingComboCash);
    const nextStorm = Math.max(prevStorm, incomingStorm);
    const nextTime =
      incomingTime > 0 && (prevTime === 0 || incomingTime < prevTime) ? incomingTime : prevTime;
    const nextMedal =
      MEDAL_RANK[incomingMedal] > MEDAL_RANK[prevMedal] ? incomingMedal : prevMedal;

    // Skip no-op writes for quota efficiency
    if (
      nextCombo === prevCombo &&
      nextComboCash === prevComboCash &&
      nextStorm === prevStorm &&
      nextTime === prevTime &&
      nextMedal === prevMedal &&
      displayName === prev.displayName
    ) {
      return;
    }

    await updateDoc(ref, {
      displayName,
      vehicleId,
      bestCombo: nextCombo,
      bestComboCash: nextComboCash,
      bestTimeAttackSec: nextTime,
      bestTimeAttackMedal: nextMedal,
      bestStormLevel: nextStorm,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
