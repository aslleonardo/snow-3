import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import { ACHIEVEMENT_DEFS, AchievementState } from '../game/achievements';

import { t } from '../game/i18n';
import { LanguageMode } from '../game/types';

interface AchievementsModalProps {
  state: AchievementState;
  coins: number;
  language: LanguageMode;
  onClose: () => void;
}

export function AchievementsModal({ state, coins, language, onClose }: AchievementsModalProps) {
  const unlockedCount = state.unlockedIds.length;
  const totalCount = ACHIEVEMENT_DEFS.length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0E1822]/60">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#223042] border border-[#E6A93B]/45">
              <Award className="w-6 h-6 text-[#FFD452]" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-2xl tracking-tight">
                {t(language, 'achievements')}
              </h2>
              <p className="text-xs text-[#B8CCE0] mt-0.5 tabular-nums">
                {unlockedCount} / {totalCount} {t(language, 'achUnlockedSub')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="font-display font-bold text-base text-[#FFD452] tabular-nums bg-[#121B26] px-3 py-1.5 rounded-lg border border-[#E6A93B]/40">
              ${coins}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(language, 'close')}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary bar */}
        <div className="mt-4">
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E6A93B] origin-left transition-transform duration-300"
              style={{
                width: '100%',
                transform: `scaleX(${Math.min(1, unlockedCount / Math.max(1, totalCount))})`,
              }}
            />
          </div>
        </div>

        {/* Badge grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENT_DEFS.map((def) => {
            const current = Math.min(def.target, state.metrics[def.metric] ?? 0);
            const unlocked = state.unlockedIds.includes(def.id);
            const pct = Math.min(1, current / Math.max(1, def.target));

            return (
              <div
                key={def.id}
                className={`rounded-xl p-3.5 border ${
                  unlocked
                    ? 'bg-[#223548] border-[#E6A93B]/60'
                    : 'bg-[#1D2837] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="flex items-center justify-center w-9 h-9 rounded-lg shrink-0 border"
                      style={{
                        backgroundColor: unlocked ? `${def.color}22` : 'rgba(255,255,255,0.05)',
                        borderColor: unlocked ? `${def.color}88` : 'rgba(255,255,255,0.12)',
                        color: unlocked ? def.color : '#8FA4BA',
                      }}
                    >
                      {unlocked ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#F5EFE4] truncate">
                        {def.title}
                      </div>
                      <p className="text-[11px] text-[#B8CCE0] mt-0.5 leading-snug">
                        {def.desc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-display font-bold tabular-nums shrink-0 ${
                      unlocked ? 'text-[#68D391]' : 'text-[#FFD452]'
                    }`}
                  >
                    {unlocked ? t(language, 'done') : `+$${def.reward}`}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2.5">
                  <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full origin-left transition-transform duration-200"
                      style={{
                        width: '100%',
                        transform: `scaleX(${pct})`,
                        backgroundColor: unlocked ? def.color : '#6B8299',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-[#C8DDF0] tabular-nums shrink-0">
                    {current}/{def.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display font-bold text-sm px-6 py-2.5 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] text-[#F5EFE4] transition-colors"
          >
            {t(language, 'close')}
          </button>
        </div>
      </div>
    </div>
  );
}
