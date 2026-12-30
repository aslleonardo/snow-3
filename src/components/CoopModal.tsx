import { useEffect, useState } from 'react';
import { Check, Copy, Crown, Link2, LogOut, Play, Users, X } from 'lucide-react';
import type { CoopRoomInfo } from '../game/coopClient';
import { t } from '../game/i18n';
import {
  DifficultyMode,
  LanguageMode,
  MAP_PRESET_CONFIGS,
  MapPresetId,
  PlayMode,
} from '../game/types';

interface CoopModalProps {
  open: boolean;
  language: LanguageMode;
  room: CoopRoomInfo | null;
  localPlayerId: string | null;
  busy: boolean;
  errorMsg: string | null;
  initialJoinCode?: string;
  defaultPlayMode: PlayMode;
  defaultMapPreset: MapPresetId;
  defaultDifficulty: DifficultyMode;
  onCreateRoom: (opts: { playMode: 'shift' | 'zen'; mapPreset: MapPresetId; difficulty: DifficultyMode }) => void;
  onJoinRoom: (code: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export function CoopModal({
  open,
  language,
  room,
  localPlayerId,
  busy,
  errorMsg,
  initialJoinCode = '',
  defaultPlayMode,
  defaultMapPreset,
  defaultDifficulty,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onLeaveRoom,
  onClose,
}: CoopModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [playMode, setPlayMode] = useState<'shift' | 'zen'>(defaultPlayMode === 'zen' ? 'zen' : 'shift');
  const [mapPreset, setMapPreset] = useState<MapPresetId>(defaultMapPreset);
  const [difficulty, setDifficulty] = useState<DifficultyMode>(defaultDifficulty);
  const [copiedKind, setCopiedKind] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode.toUpperCase());
      setTab('join');
    }
  }, [initialJoinCode]);

  if (!open) return null;

  const isHost = Boolean(room && localPlayerId && room.hostId === localPlayerId);

  const mapLabel = (id: string): string => {
    if (id === 'alpine_village') return t(language, 'mapAlpineVillage');
    if (id === 'frozen_lake') return t(language, 'mapFrozenLake');
    if (id === 'arctic_harbor') return t(language, 'mapArcticHarbor');
    if (id === 'alpine_canyon') return t(language, 'mapAlpineCanyon');
    if (id === 'glacier_summit') return t(language, 'mapGlacierSummit');
    return t(language, 'mapAuto');
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!room) return;
    const text =
      kind === 'code'
        ? room.code
        : `${window.location.origin}/?room=${encodeURIComponent(room.code)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 1800);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#0E1822]/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'coopTitle')}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="font-display font-extrabold text-base sm:text-lg leading-tight">
                {t(language, 'coopTitle')}
              </h2>
              <p className="text-[11px] text-[#B8CCE0]">{t(language, 'coopSubtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'close')}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#223042] hover:bg-[#2B3D52] text-[#C8DDF0] border border-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-[#7F1D1D]/70 border border-[#F87171]/50 px-3 py-2 text-xs text-[#FEE2E2]">
            {errorMsg}
          </div>
        )}

        {!room ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#14202D] p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setTab('create')}
                className={`py-2 rounded-lg text-xs font-display font-bold transition-colors ${
                  tab === 'create'
                    ? 'bg-[#2B6E4E] text-[#FBF7F0]'
                    : 'text-[#B8CCE0] hover:text-[#F5EFE4]'
                }`}
              >
                {t(language, 'coopCreateTab')}
              </button>
              <button
                type="button"
                onClick={() => setTab('join')}
                className={`py-2 rounded-lg text-xs font-display font-bold transition-colors ${
                  tab === 'join'
                    ? 'bg-[#2B6CB0] text-[#FBF7F0]'
                    : 'text-[#B8CCE0] hover:text-[#F5EFE4]'
                }`}
              >
                {t(language, 'coopJoinTab')}
              </button>
            </div>

            {tab === 'create' ? (
              <div className="space-y-3 rounded-xl bg-[#223042] p-3.5 border border-white/10">
                <div>
                  <div className="text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                    {t(language, 'modeCategoryAdventure')}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['shift', 'zen'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPlayMode(m)}
                        className={`py-1.5 px-2.5 rounded-lg text-xs font-display font-bold border transition-colors ${
                          playMode === m
                            ? 'bg-[#D95F2B] border-[#FFD452] text-[#FBF7F0]'
                            : 'bg-[#192432] border-white/10 text-[#C8DDF0]'
                        }`}
                      >
                        {m === 'shift' ? t(language, 'modeShift') : t(language, 'modeZen')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                    {t(language, 'difficultySection')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['easy', 'normal', 'hard'] as DifficultyMode[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`py-1.5 rounded-lg text-xs font-display font-bold border transition-colors ${
                          difficulty === d
                            ? 'bg-[#2B6CB0] border-[#A6E1FA] text-[#FBF7F0]'
                            : 'bg-[#192432] border-white/10 text-[#C8DDF0]'
                        }`}
                      >
                        {d === 'easy'
                          ? t(language, 'diffEasy')
                          : d === 'hard'
                            ? t(language, 'diffHard')
                            : t(language, 'diffNormal')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                    {t(language, 'mapSection')}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {MAP_PRESET_CONFIGS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMapPreset(m.id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-display font-bold border truncate transition-colors ${
                          mapPreset === m.id
                            ? 'bg-[#2B6E4E] border-[#68D391] text-[#FBF7F0]'
                            : 'bg-[#192432] border-white/10 text-[#C8DDF0]'
                        }`}
                      >
                        {mapLabel(m.id)}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCreateRoom({ playMode, mapPreset, difficulty })}
                  className="w-full py-2.5 rounded-xl bg-[#D95F2B] hover:bg-[#C65222] disabled:opacity-50 font-display font-bold text-sm text-[#FBF7F0] border-2 border-[#162230] shadow-[0_3px_0_#162230]"
                >
                  {busy ? t(language, 'coopConnecting') : t(language, 'coopCreateBtn')}
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl bg-[#223042] p-3.5 border border-white/10">
                <div>
                  <label className="block text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                    {t(language, 'coopCodeLabel')}
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder={t(language, 'coopEnterCode')}
                    className="w-full rounded-xl bg-[#14202D] border border-white/20 px-3 py-2.5 text-center font-display font-extrabold tracking-[0.25em] text-lg text-[#FFD452] uppercase focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || joinCode.trim().length < 4}
                  onClick={() => onJoinRoom(joinCode.trim().toUpperCase())}
                  className="w-full py-2.5 rounded-xl bg-[#2B6CB0] hover:bg-[#235994] disabled:opacity-50 font-display font-bold text-sm text-[#FBF7F0] border-2 border-[#162230] shadow-[0_3px_0_#162230]"
                >
                  {busy ? t(language, 'coopConnecting') : t(language, 'coopJoinBtn')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Invite Code Card */}
            <div className="rounded-xl bg-[#14202D] border border-[#38BDF8]/35 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-[11px] text-[#B8CCE0]">{t(language, 'coopCodeLabel')}</div>
                <div className="font-display font-extrabold text-2xl tracking-[0.22em] text-[#FFD452]">
                  {room.code}
                </div>
                <div className="text-[11px] text-[#9FC0DC] mt-0.5">
                  {mapLabel(room.mapPreset)} · {room.playMode === 'zen' ? t(language, 'modeZen') : t(language, 'modeShift')}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy('code')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#223042] hover:bg-[#2B3D52] border border-white/15 text-xs font-display font-bold text-[#F5EFE4]"
                >
                  {copiedKind === 'code' ? <Check className="w-3.5 h-3.5 text-[#68D391]" /> : <Copy className="w-3.5 h-3.5 text-[#FFD452]" />}
                  <span>{copiedKind === 'code' ? t(language, 'coopCopied') : t(language, 'coopCopyCode')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('link')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#223042] hover:bg-[#2B3D52] border border-white/15 text-xs font-display font-bold text-[#A6E1FA]"
                >
                  {copiedKind === 'link' ? <Check className="w-3.5 h-3.5 text-[#68D391]" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedKind === 'link' ? t(language, 'coopCopied') : t(language, 'coopCopyLink')}</span>
                </button>
              </div>
            </div>

            {/* Players List (1-4) */}
            <div className="rounded-xl bg-[#223042] border border-white/10 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-display font-bold text-[#F5EFE4]">
                  {t(language, 'coopPlayersTitle')}
                </span>
                <span className="text-xs font-display font-bold text-[#38BDF8] tabular-nums">
                  {room.players.length}/{room.maxPlayers}
                </span>
              </div>
              <div className="space-y-1.5">
                {room.players.map((p) => {
                  const isPlayerHost = p.id === room.hostId;
                  const isMe = p.id === localPlayerId;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-[#192432] border border-white/10 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full border-2 shrink-0"
                          style={{
                            backgroundColor: p.appearance.jacketColor,
                            borderColor: p.appearance.hatColor,
                          }}
                        />
                        <span className="font-display font-bold text-xs sm:text-sm text-[#F5EFE4] truncate">
                          {p.name} {isMe ? t(language, 'lbYou') : ''}
                        </span>
                      </div>
                      {isPlayerHost && (
                        <span className="flex items-center gap-1 rounded-md bg-[#E6A93B]/20 border border-[#FFD452]/40 px-2 py-0.5 text-[10px] font-display font-bold text-[#FFD452]">
                          <Crown className="w-3 h-3" />
                          <span>{t(language, 'coopHostBadge')}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#223042] hover:bg-[#3A2328] text-xs font-display font-bold text-[#FCA5A5] border border-white/10"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t(language, 'coopLeaveRoom')}</span>
              </button>

              {isHost || room.started ? (
                <button
                  type="button"
                  onClick={onStartMatch}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] text-sm font-display font-bold text-[#FBF7F0] border-2 border-[#162230] shadow-[0_3px_0_#162230]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{room.started ? t(language, 'coopEnterRunning') : t(language, 'coopStartMatch')}</span>
                </button>
              ) : (
                <div className="text-xs font-semibold text-[#A6E1FA]">
                  {t(language, 'coopWaitHost')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
