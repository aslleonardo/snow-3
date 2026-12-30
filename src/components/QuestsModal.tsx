import { Check, Gift, Trophy, X } from 'lucide-react';
import {
  DAILY_BONUS_REWARD,
  DailyQuestDef,
  DailyQuestState,
  getTimeUntilResetLabel,
} from '../game/dailyQuests';

import { t } from '../game/i18n';
import { LanguageMode } from '../game/types';

interface QuestsModalProps {
  defs: [DailyQuestDef, DailyQuestDef, DailyQuestDef];
  state: DailyQuestState;
  coins: number;
  language: LanguageMode;
  onClaimQuest: (index: number) => void;
  onClaimBonus: () => void;
  onClose: () => void;
}

export function QuestsModal({
  defs,
  state,
  coins,
  language,
  onClaimQuest,
  onClaimBonus,
  onClose,
}: QuestsModalProps) {
  const claimedCount = state.claimed.filter(Boolean).length;
  const bonusReady = claimedCount === 3 && !state.bonusClaimed;
  const resetLabel = getTimeUntilResetLabel();

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0E1822]/58">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-extrabold text-2xl tracking-tight">
              {t(language, 'dailyQuests')}
            </h2>
            <p className="text-xs text-[#B8CCE0] mt-0.5 tabular-nums">
              {state.dateKey} · {t(language, 'questsResetIn')} {resetLabel}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="font-display font-bold text-lg text-[#FFD452] tabular-nums bg-[#121B26] px-3 py-1 rounded-lg border border-[#E6A93B]/40">
              ${coins}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close daily quests"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5EFE4] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quest cards */}
        <div className="mt-4 space-y-3">
          {defs.map((quest, idx) => {
            const rawProg = state.progress[idx];
            const clamped = Math.min(quest.target, rawProg);
            const pct = Math.min(100, Math.round((clamped / quest.target) * 100));
            const complete = rawProg >= quest.target;
            const claimed = state.claimed[idx];

            const progressText =
              quest.unit === '$'
                ? `$${clamped} / $${quest.target}`
                : `${clamped} / ${quest.target} ${quest.unit}`;

            return (
              <div
                key={quest.id}
                className={`rounded-xl p-4 border transition-colors ${
                  claimed
                    ? 'bg-[#1D2B38] border-white/5 opacity-80'
                    : complete
                      ? 'bg-[#223544] border-[#E6A93B]/70'
                      : 'bg-[#223042] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-bold text-base text-[#F5EFE4]">
                      {quest.title}
                    </h3>
                    <p className="text-xs text-[#B8CCE0] mt-0.5 leading-relaxed">
                      {quest.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-display font-bold text-sm text-[#FFD452] tabular-nums">
                      +${quest.reward}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1">
                    <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full origin-left transition-transform duration-150"
                        style={{
                          width: '100%',
                          transform: `scaleX(${pct / 100})`,
                          backgroundColor: claimed ? '#4EA876' : complete ? '#FFD452' : '#4FA8E8',
                        }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#B8CCE0] tabular-nums">
                      <span>{progressText}</span>
                      <span>{pct}%</span>
                    </div>
                  </div>

                  {claimed ? (
                    <div className="flex items-center gap-1 rounded-lg bg-[#2B5B45]/50 px-3 py-1.5 text-xs font-bold text-[#9BE0B8] shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>{t(language, 'claimed')}</span>
                    </div>
                  ) : complete ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(idx)}
                      className="rounded-lg bg-[#D95F2B] hover:bg-[#C65222] px-4 py-2 font-display font-bold text-xs text-[#FBF7F0] transition-colors whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {t(language, 'claim')} +${quest.reward}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#8FA4BA] shrink-0">
                      {t(language, 'inProgress')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily All-Clear Bonus */}
        <div
          className={`mt-4 rounded-xl p-4 border flex items-center justify-between gap-4 ${
            state.bonusClaimed
              ? 'bg-[#1D2B38] border-white/5 opacity-80'
              : bonusReady
                ? 'bg-[#283B33] border-[#4EA876]'
                : 'bg-[#1E2A38] border-white/10'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                bonusReady || state.bonusClaimed ? 'bg-[#2B6E4E] text-[#FFD452]' : 'bg-white/10 text-[#C8DDF0]'
              }`}
            >
              {state.bonusClaimed ? <Trophy className="w-5 h-5" /> : <Gift className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[#F5EFE4]">
                {t(language, 'dailyBonus')}
              </div>
              <div className="text-xs text-[#B8CCE0] tabular-nums">
                {claimedCount} / 3 {t(language, 'questsClaimed')} · +${DAILY_BONUS_REWARD}
              </div>
            </div>
          </div>

          {state.bonusClaimed ? (
            <span className="text-xs font-bold text-[#9BE0B8] shrink-0">{t(language, 'done')}</span>
          ) : bonusReady ? (
            <button
              type="button"
              onClick={onClaimBonus}
              className="rounded-lg bg-[#2B6E4E] hover:bg-[#245C41] px-4 py-2 font-display font-bold text-xs text-[#F5EFE4] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              {t(language, 'claim')} +${DAILY_BONUS_REWARD}
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#8FA4BA] tabular-nums shrink-0">
              {3 - claimedCount} {t(language, 'left')}
            </span>
          )}
        </div>

        {/* Footer button */}
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display font-bold text-sm px-6 py-2.5 rounded-xl bg-[#223042] hover:bg-[#2B3D52] text-[#F5EFE4] border border-white/10 transition-colors"
          >
            {t(language, 'backToPlowing')}
          </button>
        </div>
      </div>
    </div>
  );
}
