import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface NewGameModalProps {
  stormLevel: number;
  coins: number;
  onConfirm: (resetDaily: boolean) => void;
  onCancel: () => void;
}

export function NewGameModal({
  stormLevel,
  coins,
  onConfirm,
  onCancel,
}: NewGameModalProps) {
  const [resetDaily, setResetDaily] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0E1822]/68">
      <div className="w-full max-w-sm rounded-2xl bg-[#192432] text-[#F5EFE4] border border-[#D95F2B]/50 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#4A2525] text-[#FFD0C4]">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="font-display font-extrabold text-xl">Permainan Baru?</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batal"
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#C8DDF0] leading-relaxed">
          Memulai permainan baru akan mereset progres saat ini (
          <strong className="text-[#F5EFE4] tabular-nums">Storm {stormLevel}</strong>,{' '}
          <strong className="text-[#FFD452] tabular-nums">${coins}</strong>, upgrade, dan cat truk)
          lalu membuat peta desa acak yang baru.
        </p>

        <label className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#223042] px-3.5 py-2.5 border border-white/10 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={resetDaily}
            onChange={(e) => setResetDaily(e.target.checked)}
            className="w-4 h-4 accent-[#E6A93B]"
          />
          <span className="text-xs text-[#C8DDF0]">
            Reset progres Daily Quests hari ini juga
          </span>
        </label>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] font-display font-bold text-sm border border-white/10 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirm(resetDaily)}
            className="py-2.5 rounded-xl bg-[#C0392B] hover:bg-[#A93226] text-[#FBF7F0] font-display font-bold text-sm transition-colors"
          >
            Mulai Baru
          </button>
        </div>
      </div>
    </div>
  );
}
