import { Cloud, CloudOff, LogOut, RefreshCw, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { HudSnapshot } from '../game/types';

export type SyncStatus = 'idle' | 'syncing' | 'saved' | 'error';

interface AccountModalProps {
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  syncStatus: SyncStatus;
  lastSyncedLabel: string | null;
  hud: HudSnapshot;
  onSignIn: () => void;
  onSignOut: () => void;
  onManualSync: () => void;
  onClose: () => void;
}

export function AccountModal({
  user,
  authBusy,
  authError,
  syncStatus,
  lastSyncedLabel,
  hud,
  onSignIn,
  onSignOut,
  onManualSync,
  onClose,
}: AccountModalProps) {
  const initial = (user?.displayName || user?.email || 'P').charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0E1822]/60">
      <div className="w-full max-w-md rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-extrabold text-2xl">Akun & Simpan Cloud</h2>
            <p className="text-xs text-[#B8CCE0] mt-0.5">
              Simpan progres bajak salju Anda agar aman lintas perangkat.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="mt-5">
            <p className="text-sm text-[#D8E5F2] leading-relaxed">
              Masuk dengan akun Google untuk menyimpan koin, level badai, upgrade garasi, armada truk, warna, dan aksesoris ke cloud secara otomatis. Progres yang sudah ada di perangkat ini akan digabungkan otomatis.
            </p>

            {authError && (
              <div className="mt-3 rounded-lg bg-[#6B2B25] border border-[#E57373]/40 px-3.5 py-2.5 text-xs text-[#FFE5E5]">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="mt-5 w-full flex items-center justify-center gap-3 rounded-xl bg-[#F5EFE4] hover:bg-white disabled:opacity-60 text-[#162230] font-display font-bold text-sm py-3 px-4 border-2 border-[#162230] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.51 5.51 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.84Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54V6.62H1.27a12 12 0 0 0 0 10.76l4-3.11Z" />
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.11c.95-2.85 3.6-4.96 6.73-4.96Z" />
              </svg>
              <span>{authBusy ? 'Menghubungkan...' : 'Masuk / Daftar dengan Google'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {/* Signed-in profile summary */}
            <div className="flex items-center gap-3.5 rounded-xl bg-[#223042] p-3.5 border border-white/10">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Avatar'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#D95F2B] flex items-center justify-center font-display font-extrabold text-lg text-[#FBF7F0] shrink-0">
                  {initial}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-base truncate">
                  {user.displayName || 'Pemain Pinecrest'}
                </div>
                <div className="text-xs text-[#B8CCE0] truncate">{user.email}</div>
              </div>
            </div>

            {/* Cloud sync state */}
            <div className="flex items-center justify-between gap-2 text-xs px-1">
              <div className="flex items-center gap-1.5 text-[#C8DDF0]">
                {syncStatus === 'error' ? (
                  <CloudOff className="w-4 h-4 text-[#F28B82]" />
                ) : (
                  <Cloud className="w-4 h-4 text-[#4EA876]" />
                )}
                <span>
                  {syncStatus === 'syncing'
                    ? 'Menyimpan ke cloud...'
                    : syncStatus === 'error'
                      ? 'Gagal sinkronisasi'
                      : lastSyncedLabel
                        ? `Tersimpan ${lastSyncedLabel}`
                        : 'Terhubung ke cloud'}
                </span>
              </div>
              <span className="tabular-nums text-[#FFD452] font-semibold">
                Storm {hud.stormLevel} · ${hud.coins}
              </span>
            </div>

            {authError && (
              <div className="rounded-lg bg-[#6B2B25] border border-[#E57373]/40 px-3.5 py-2 text-xs text-[#FFE5E5]">
                {authError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={onManualSync}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] disabled:opacity-60 text-[#F5EFE4] font-display font-bold text-sm transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>Simpan</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-semibold text-sm border border-white/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
