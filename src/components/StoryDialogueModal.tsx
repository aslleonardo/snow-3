import { Coffee, Flame, Home, Mail } from 'lucide-react';
import { StoryDialogueCard } from '../game/storyLife';
import { LanguageMode } from '../game/types';

interface StoryDialogueModalProps {
  dialogue: StoryDialogueCard;
  warmth: number;
  language: LanguageMode;
  onChoose: (choiceId: string) => void;
}

export function StoryDialogueModal({
  dialogue,
  warmth,
  language,
  onChoose,
}: StoryDialogueModalProps) {
  const isId = language !== 'en';
  const Icon =
    dialogue.spot === 'coffee'
      ? Coffee
      : dialogue.spot === 'mail'
        ? Mail
        : dialogue.spot === 'hearth'
          ? Flame
          : Home;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B121B]/60 backdrop-blur-[3px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-dialogue-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#FFD452]/30 bg-[rgba(18,28,40,0.95)] p-4 sm:p-5 text-[#F5EFE4] shadow-[0_18px_48px_rgba(0,0,0,0.55)]">
        {/* Header: speaker badge + warmth bond */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex items-center justify-center w-9 h-9 rounded-xl border border-white/15 shrink-0"
              style={{ backgroundColor: `${dialogue.accent}26`, color: dialogue.accent }}
            >
              <Icon className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-sm leading-tight truncate">
                  {dialogue.speaker}
                </span>
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dialogue.accent }}
                />
              </div>
              <p className="text-[11px] text-[#9FC0DC] leading-tight truncate">
                {dialogue.role}
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-lg bg-[#E6A93B]/15 border border-[#E6A93B]/30 text-[10px] font-bold text-[#FFD452] tabular-nums shrink-0">
            {isId ? `Hangat ${warmth}` : `Bond ${warmth}`}
          </span>
        </div>

        {/* Title & short atmospheric story body */}
        <h3
          id="story-dialogue-title"
          className="mt-3 font-display font-extrabold text-base sm:text-lg text-[#F5EFE4] leading-snug"
        >
          {dialogue.title}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-[#DCE8F2] leading-relaxed">
          {dialogue.body}
        </p>

        {/* Two crisp side-by-side choices (fits 1 landscape phone screen without scroll) */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {dialogue.choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice.id)}
              className={`group flex flex-col items-start justify-between gap-1 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                idx === 0
                  ? 'bg-[#E6A93B]/20 hover:bg-[#E6A93B]/30 border-[#FFD452]/50 text-[#FFF8E6]'
                  : 'bg-[#223447]/85 hover:bg-[#2B4158] border-white/15 text-[#F5EFE4]'
              }`}
            >
              <span className="font-display font-bold text-xs sm:text-sm leading-tight">
                {choice.label}
              </span>
              <span
                className={`text-[10px] font-semibold leading-tight ${
                  idx === 0 ? 'text-[#FFD452]' : 'text-[#7DD3A2]'
                }`}
              >
                {choice.badge}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
