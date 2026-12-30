import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { RADIO_STATIONS } from '../game/radio';

interface RadioWidgetProps {
  variant: 'hud' | 'settings';
  stationId: string;
  playing: boolean;
  enabled: boolean;
  muted: boolean;
  volume: number; // 0..1
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectStation: (id: string) => void;
  onVolumeChange: (volume: number) => void;
}

export function RadioWidget({
  variant,
  stationId,
  playing,
  enabled,
  muted,
  volume,
  onTogglePlay,
  onPrev,
  onNext,
  onSelectStation,
  onVolumeChange,
}: RadioWidgetProps) {
  const [expanded, setExpanded] = useState(false);
  const station = RADIO_STATIONS.find((s) => s.id === stationId) ?? RADIO_STATIONS[0];

  if (variant === 'settings') {
    return (
      <div className="mt-3 space-y-3 rounded-xl bg-[#223042] p-4 border border-white/10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Radio className="w-4 h-4 shrink-0" style={{ color: station.accent }} />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[#F5EFE4] leading-tight">
                Cozy Alpine Radio
              </div>
              <div className="text-[11px] text-[#B8CCE0] truncate">
                {station.genre} · {muted ? 'Audio utama bisu' : enabled ? 'Diputar' : 'Dijeda'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Stasiun sebelumnya"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#121B26] hover:bg-white/10 text-[#C8DDF0] border border-white/10 transition-colors"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={enabled ? 'Jeda radio' : 'Putar radio'}
              className="flex items-center justify-center w-9 h-8 rounded-lg bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] transition-colors"
            >
              {enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Stasiun berikutnya"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#121B26] hover:bg-white/10 text-[#C8DDF0] border border-white/10 transition-colors"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {RADIO_STATIONS.map((st) => {
            const active = st.id === station.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStation(st.id)}
                className={`text-left rounded-lg px-3 py-2 border transition-colors ${
                  active
                    ? 'bg-[#152230] border-[#E6A93B]/70 text-[#F5EFE4]'
                    : 'bg-[#121B26]/80 border-white/10 text-[#B8CCE0] hover:bg-white/5 hover:text-[#F5EFE4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-xs truncate">{st.name}</span>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: st.accent, opacity: active ? 1 : 0.45 }}
                  />
                </div>
                <div className="text-[10px] text-[#9FC0DC] mt-0.5 truncate">{st.genre}</div>
              </button>
            );
          })}
        </div>

        <label className="block">
          <div className="flex justify-between text-xs text-[#B8CCE0] mb-1 tabular-nums">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#E6A93B]" />
              Volume Radio
            </span>
            <span>{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            className="w-full accent-[#E6A93B] cursor-pointer"
          />
        </label>
      </div>
    );
  }

  // Compact collapsible HUD mini-widget
  return (
    <div className="pointer-events-auto w-[152px] sm:w-[228px] rounded-lg sm:rounded-xl bg-[rgba(22,34,48,0.88)] text-[#F5EFE4] border border-white/15 overflow-hidden">
      <div className="flex items-center justify-between gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-left"
          title="Buka/Tutup Cozy Alpine Radio"
        >
          <Radio
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
            style={{ color: playing ? station.accent : '#8FA6BD' }}
          />
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-[10px] sm:text-xs leading-tight truncate text-[#F5EFE4]">
              {station.name}
            </div>
            <div className="text-[8px] sm:text-[10px] leading-tight text-[#9FC0DC] truncate">
              {station.genre}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={enabled ? 'Jeda radio' : 'Putar radio'}
          title={enabled ? 'Jeda radio' : 'Putar radio'}
          className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-[#D95F2B] hover:bg-[#C65222] text-[#FBF7F0] transition-colors shrink-0"
        >
          {enabled ? <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? 'Ciutkan radio' : 'Perluas radio'}
          className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-white/10 hover:bg-white/20 text-[#C8DDF0] transition-colors shrink-0"
        >
          {expanded ? <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <ChevronUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-white/10 px-2.5 py-2.5 space-y-2 bg-[#14202D]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#223042] hover:bg-[#2B3D52] text-[11px] font-semibold text-[#C8DDF0] border border-white/10 transition-colors"
            >
              <SkipBack className="w-3 h-3" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#223042] hover:bg-[#2B3D52] text-[11px] font-semibold text-[#C8DDF0] border border-white/10 transition-colors"
            >
              <span>Next</span>
              <SkipForward className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1">
            {RADIO_STATIONS.map((st) => {
              const active = st.id === station.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectStation(st.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-[11px] transition-colors ${
                    active
                      ? 'bg-[#223042] text-[#FFD452] font-bold border border-[#E6A93B]/50'
                      : 'text-[#B8CCE0] hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span className="truncate">{st.name}</span>
                  <span className="text-[9px] text-[#8FA6BD] shrink-0">
                    {st.genre === 'Chill Lo-Fi' ? 'Lo-Fi' : 'Acoustic'}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="block pt-0.5">
            <div className="flex justify-between text-[10px] text-[#9FC0DC] mb-0.5 tabular-nums">
              <span>Volume Radio</span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              className="w-full accent-[#E6A93B] cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  );
}
