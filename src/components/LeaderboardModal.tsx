import { useEffect, useState } from 'react';
import { Award, Flame, RefreshCw, Timer, Trophy, X } from 'lucide-react';
import { fetchLeaderboardEntries, LeaderboardEntry } from '../game/leaderboard';
import { t } from '../game/i18n';
import { LanguageMode, VEHICLE_DEFS } from '../game/types';

interface LeaderboardModalProps {
  currentUserId: string | null;
  language: LanguageMode;
  onClose: () => void;
}

type LeaderboardTab = 'timeAttack' | 'combo';

export function LeaderboardModal({ currentUserId, language, onClose }: LeaderboardModalProps) {
  const [tab, setTab] = useState<LeaderboardTab>('timeAttack');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLeaderboardEntries(30);
      setEntries(data);
    } catch {
      setError(t(language, 'lbError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const sortedRows =
    tab === 'timeAttack'
      ? [...entries]
          .filter((e) => e.bestTimeAttackSec > 0)
          .sort((a, b) => a.bestTimeAttackSec - b.bestTimeAttackSec)
          .slice(0, 15)
      : [...entries]
          .sort((a, b) => b.bestComboCash - a.bestComboCash || b.bestCombo - a.bestCombo)
          .slice(0, 15);

  const getVehicleLabel = (id: string) =>
    VEHICLE_DEFS.find((v) => v.id === id)?.name ?? 'Utility';

  const formatTime = (sec: number) =>
    `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[rgba(12,20,30,0.68)]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'leaderboardGlobal')}
        className="w-full max-w-xl max-h-[88vh] overflow-hidden flex flex-col rounded-2xl bg-[#1A2634] text-[#F5EFE4] border border-white/15 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#FFD452]" />
            <div>
              <h2 className="font-display font-bold text-lg leading-tight">{t(language, 'leaderboardGlobal')}</h2>
              <p className="text-xs text-[#9FC0DC]">{t(language, 'lbSubtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Refresh"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#C8DDF0] transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(language, 'close')}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="px-5 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('timeAttack')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm transition-colors ${
              tab === 'timeAttack'
                ? 'bg-[#D95F2B] text-[#FBF7F0]'
                : 'bg-white/5 text-[#C8DDF0] hover:bg-white/10'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{t(language, 'lbTabTime')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('combo')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm transition-colors ${
              tab === 'combo'
                ? 'bg-[#D95F2B] text-[#FBF7F0]'
                : 'bg-white/5 text-[#C8DDF0] hover:bg-white/10'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>{t(language, 'lbTabCombo')}</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-2">
          {loading ? (
            <div className="py-10 text-center text-sm text-[#9FC0DC]">{t(language, 'lbLoading')}</div>
          ) : error ? (
            <div className="py-8 text-center text-sm text-[#FF9F80]">{error}</div>
          ) : sortedRows.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-semibold text-[#F5EFE4]">{t(language, 'lbEmptyTitle')}</p>
              <p className="text-xs text-[#9FC0DC]">
                {t(language, 'lbEmptyDesc')}
              </p>
            </div>
          ) : (
            sortedRows.map((row, idx) => {
              const isMe = currentUserId !== null && row.ownerId === currentUserId;
              const rankColor =
                idx === 0
                  ? 'text-[#FFD452]'
                  : idx === 1
                    ? 'text-[#DCE5EE]'
                    : idx === 2
                      ? 'text-[#E09A6A]'
                      : 'text-[#8DA4BA]';
              return (
                <div
                  key={row.ownerId}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border ${
                    isMe
                      ? 'bg-[#253B52] border-[#FFD452]/60'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`font-display font-extrabold text-sm w-6 tabular-nums ${rankColor}`}>
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate text-[#F5EFE4]">
                        {row.displayName} {isMe ? t(language, 'lbYou') : ''}
                      </p>
                      <p className="text-[11px] text-[#9FC0DC] truncate">
                        {getVehicleLabel(row.vehicleId)} · Storm {row.bestStormLevel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {tab === 'timeAttack' ? (
                      <>
                        <div className="font-display font-extrabold text-sm tabular-nums text-[#FFD452]">
                          {formatTime(row.bestTimeAttackSec)}
                        </div>
                        <div className="flex items-center justify-end gap-1 text-[10px] font-semibold uppercase text-[#C8DDF0]">
                          <Award className="w-3 h-3 text-[#FFD452]" />
                          <span>{row.bestTimeAttackMedal}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-display font-extrabold text-sm tabular-nums text-[#FFD452]">
                          ${row.bestComboCash}
                        </div>
                        <div className="text-[11px] font-semibold text-[#C8DDF0] tabular-nums">
                          {row.bestCombo}x Max
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer note */}
        <div className="px-5 py-3 border-t border-white/10 text-[11px] text-[#9FC0DC] text-center">
          {t(language, 'lbFooter')}
        </div>
      </div>
    </div>
  );
}
