import { useEffect, useState } from 'react';
import { t, TranslationKey } from '../game/i18n';
import { LanguageMode, LoadingStageKey, LoadingState } from '../game/types';

interface LoadingScreenProps {
  loading: LoadingState;
  language: LanguageMode;
}

const TIP_KEYS: TranslationKey[] = [
  'loadingTip1',
  'loadingTip2',
  'loadingTip3',
  'loadingTip4',
  'loadingTip5',
  'loadingTip6',
];

const SNOWFLAKES_LAYER_A = [
  { left: '8%', top: '10%', size: 4, opacity: 0.7 },
  { left: '21%', top: '34%', size: 5, opacity: 0.55 },
  { left: '36%', top: '18%', size: 3, opacity: 0.65 },
  { left: '52%', top: '42%', size: 5, opacity: 0.6 },
  { left: '68%', top: '14%', size: 4, opacity: 0.75 },
  { left: '84%', top: '30%', size: 6, opacity: 0.5 },
  { left: '92%', top: '55%', size: 4, opacity: 0.65 },
];

const SNOWFLAKES_LAYER_B = [
  { left: '14%', top: '22%', size: 3, opacity: 0.55 },
  { left: '29%', top: '62%', size: 5, opacity: 0.65 },
  { left: '45%', top: '8%', size: 4, opacity: 0.5 },
  { left: '61%', top: '52%', size: 3, opacity: 0.7 },
  { left: '76%', top: '26%', size: 5, opacity: 0.55 },
  { left: '88%', top: '70%', size: 4, opacity: 0.6 },
];

function getStageTranslationKey(stage: LoadingStageKey): TranslationKey {
  switch (stage) {
    case 'initEngine':
      return 'loadingStageInit';
    case 'buildLayout':
      return 'loadingStageLayout';
    case 'buildVillage':
      return 'loadingStageVillage';
    case 'spreadSnow':
      return 'loadingStageSnow';
    case 'spawnObstacles':
      return 'loadingStageObstacles';
    case 'ready':
      return 'loadingStageReady';
  }
}

export function LoadingScreen({ loading, language }: LoadingScreenProps) {
  const [mounted, setMounted] = useState(loading.active);
  const [fadingOut, setFadingOut] = useState(false);
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * TIP_KEYS.length));

  useEffect(() => {
    if (loading.active) {
      setMounted(true);
      setFadingOut(false);
      return;
    }
    if (!mounted) return;
    setFadingOut(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setFadingOut(false);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [loading.active, mounted]);

  useEffect(() => {
    if (!loading.active) return;
    setTipIndex((prev) => (prev + 1) % TIP_KEYS.length);
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % TIP_KEYS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [loading.active]);

  if (!mounted) return null;

  const pct = Math.max(0, Math.min(100, loading.progress));
  const titleText =
    loading.kind === 'boot' ? t(language, 'loadingBootTitle') : t(language, 'loadingMapTitle');
  const stageText = t(language, getStageTranslationKey(loading.stage));
  const tipText = t(language, TIP_KEYS[tipIndex]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={titleText}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#131E2B] via-[#1B2D40] to-[#162230] text-[#F5EFE4] px-5 py-6 transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
      style={{
        paddingTop: 'max(20px, env(safe-area-inset-top))',
        paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(20px, env(safe-area-inset-left))',
        paddingRight: 'max(20px, env(safe-area-inset-right))',
      }}
    >
      {/* Ambient diagonal snowfall layer A */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="loading-snow-a absolute inset-0">
          {SNOWFLAKES_LAYER_A.map((flake, i) => (
            <span
              key={`a-${i}`}
              className="absolute rounded-full bg-[#F5EFE4]"
              style={{
                left: flake.left,
                top: flake.top,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
              }}
            />
          ))}
        </div>
        <div className="loading-snow-b absolute inset-0">
          {SNOWFLAKES_LAYER_B.map((flake, i) => (
            <span
              key={`b-${i}`}
              className="absolute rounded-full bg-[#C8DDF0]"
              style={{
                left: flake.left,
                top: flake.top,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
              }}
            />
          ))}
        </div>
      </div>

      {/* Subtle distant mountain silhouette */}
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-28 sm:h-40 opacity-35"
      >
        <path
          d="M0 180 L0 118 L140 62 L270 122 L430 44 L590 112 L760 36 L930 104 L1080 58 L1200 108 L1200 180 Z"
          fill="#0E1722"
        />
        <path
          d="M0 180 L0 142 L190 96 L350 140 L520 88 L710 138 L890 82 L1060 132 L1200 116 L1200 180 Z"
          fill="#101B27"
        />
      </svg>

      {/* Main centered loading showcase */}
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center text-center">
        {/* Clean unboxed heading & target map metadata */}
        <p className="text-xs sm:text-sm font-medium text-[#A6E1FA] tracking-wide">
          <span>Pinecrest Plow</span>
          <span aria-hidden="true" className="mx-2 text-white/35">·</span>
          <span className="tabular-nums">Storm {loading.stormLevel}</span>
          {loading.targetLabel ? (
            <>
              <span aria-hidden="true" className="mx-2 text-white/35">·</span>
              <span className="text-[#FFD452]">{loading.targetLabel}</span>
            </>
          ) : null}
        </p>

        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#F5EFE4] mt-1.5 tracking-tight">
          {titleText}
        </h1>

        {/* Animated Snowplow Road Track */}
        <div className="w-full mt-6 sm:mt-8">
          <div className="relative h-14 sm:h-16 w-full flex items-end">
            {/* Moving Snowplow Truck SVG (0%..100% across available track width via pure transform) */}
            <div className="pointer-events-none absolute inset-y-0 left-0 right-20 sm:right-24">
              <div
                className="relative h-full w-full transition-transform duration-300 ease-out"
                style={{ transform: `translate3d(${pct}%, 0, 0)` }}
              >
                <div className="loading-truck-bob absolute bottom-3 left-0 w-20 sm:w-24">
                {/* Flying snow spray puffs in front of blade */}
                <span
                  aria-hidden="true"
                  className="loading-spray-puff absolute -right-2 bottom-2 w-2.5 h-2.5 rounded-full bg-[#F5EFE4]"
                />
                <span
                  aria-hidden="true"
                  className="loading-spray-puff absolute -right-3 bottom-4 w-2 h-2 rounded-full bg-[#C8DDF0]"
                  style={{ animationDelay: '180ms' }}
                />

                <svg
                  viewBox="0 0 112 58"
                  className="w-full h-auto drop-shadow-[0_6px_12px_rgba(10,16,24,0.55)]"
                  aria-hidden="true"
                >
                  {/* Roof amber beacon */}
                  <rect x="47" y="5" width="11" height="5" rx="2" fill="#FFD452" stroke="#162230" strokeWidth="2" />
                  {/* Rear salt spreader hopper */}
                  <rect x="10" y="21" width="32" height="19" rx="3" fill="#2A3E54" stroke="#162230" strokeWidth="2.5" />
                  <path d="M12 24 H40" stroke="#E6A93B" strokeWidth="2.5" />
                  {/* Cab body */}
                  <path
                    d="M38 11 H66 L76 23 V40 H38 Z"
                    fill="#D95F2B"
                    stroke="#162230"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {/* Cab windshield & side window */}
                  <path d="M44 15 H63 L70 23 H44 Z" fill="#A6E1FA" stroke="#162230" strokeWidth="2" strokeLinejoin="round" />
                  {/* Headlight */}
                  <rect x="73" y="29" width="4" height="5" rx="1" fill="#FFD452" />
                  {/* Front plow arm & curved steel blade */}
                  <path d="M76 34 H87" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
                  <path
                    d="M86 24 Q96 34 89 45 L97 45 Q104 34 93 22 Z"
                    fill="#E6A93B"
                    stroke="#162230"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Snow drift mound ahead of blade */}
                  <path d="M92 45 Q100 35 108 45 Z" fill="#F5EFE4" />
                  {/* Chassis & wheels */}
                  <rect x="8" y="39" width="70" height="5" rx="2" fill="#162230" />
                  <circle cx="24" cy="45" r="7.5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
                  <circle cx="24" cy="45" r="3" fill="#CBD5E1" />
                  <circle cx="62" cy="45" r="7.5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
                  <circle cx="62" cy="45" r="3" fill="#CBD5E1" />
                </svg>
                </div>
              </div>
            </div>

            {/* Snow-covered road track & cleared asphalt progress fill */}
            <div className="relative h-3.5 w-full rounded-full bg-[#DCE9F5] border border-white/25 overflow-hidden shadow-inner">
              <div
                className="h-full w-full origin-left bg-gradient-to-r from-[#2A3B4D] via-[#34495E] to-[#D95F2B] transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
              {/* Subtle dashed center road stripe over cleared section */}
              <div
                aria-hidden="true"
                className="absolute inset-y-1 left-2 right-2 border-b border-dashed border-[#FFD452]/55 origin-left transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
          </div>

          {/* Stage description + tabular percentage */}
          <div className="mt-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-[#C8DDF0] font-medium truncate">{stageText}</span>
            <span className="font-display font-bold text-[#FFD452] tabular-nums shrink-0">
              {pct}%
            </span>
          </div>
        </div>

        {/* Single-elevation Gameplay Tip Card */}
        <div className="w-full mt-5 sm:mt-6 rounded-xl bg-[#101B27]/75 border border-white/12 px-4 py-3 text-left">
          <div className="text-[11px] font-semibold text-[#E6A93B]">
            {t(language, 'loadingTipLabel')}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#DCE9F5] leading-relaxed">
            {tipText}
          </p>
        </div>
      </div>
    </div>
  );
}
