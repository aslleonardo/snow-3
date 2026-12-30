import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Sparkles, User, X } from 'lucide-react';
import { createPlayerCharacter, PlayerRig } from '../game/models';
import { t } from '../game/i18n';
import {
  CHARACTER_PRESETS,
  HAT_SWATCHES,
  HatStyle,
  JACKET_SWATCHES,
  LanguageMode,
  PlayerAppearance,
  SCARF_SWATCHES,
  SKIN_SWATCHES,
} from '../game/types';

interface CharacterModalProps {
  open: boolean;
  appearance: PlayerAppearance;
  language: LanguageMode;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}

export function CharacterModal({
  open,
  appearance,
  language,
  onChange,
  onClose,
}: CharacterModalProps) {
  const previewHostRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<PlayerRig | null>(null);
  const yawRef = useRef(0.45);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    if (!open || !previewHostRef.current) return;
    const container = previewHostRef.current;
    const w = container.clientWidth || 220;
    const h = container.clientHeight || 220;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / Math.max(1, h), 0.1, 30);
    camera.position.set(0, 1.35, 3.1);
    camera.lookAt(0, 0.92, 0);

    const hemi = new THREE.HemisphereLight('#DCEEFF', '#384B61', 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF6E5', 1.75);
    key.position.set(2.5, 4.2, 3.2);
    scene.add(key);

    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.82, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: '#2B3E52', roughness: 0.7 }),
    );
    baseDisc.position.y = -0.04;
    scene.add(baseDisc);

    const rig = createPlayerCharacter(appearance);
    rig.root.rotation.y = yawRef.current;
    scene.add(rig.root);
    rigRef.current = rig;

    let rafId = 0;
    let last = performance.now();
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active) {
        yawRef.current += dt * 0.55;
      }
      rig.root.rotation.y = yawRef.current;
      rig.bodyPivot.position.y = Math.sin(now * 0.003) * 0.02;
      renderer?.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!renderer || !previewHostRef.current) return;
      const nw = previewHostRef.current.clientWidth || 220;
      const nh = previewHostRef.current.clientHeight || 220;
      camera.aspect = nw / Math.max(1, nh);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      rigRef.current = null;
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [open]);

  useEffect(() => {
    rigRef.current?.applyAppearance(appearance);
  }, [appearance]);

  if (!open) return null;

  const hatOptions: Array<{ id: HatStyle; label: string }> = [
    { id: 'beanie', label: t(language, 'hatBeanie') },
    { id: 'ushanka', label: t(language, 'hatUshanka') },
    { id: 'helmet', label: t(language, 'hatHelmet') },
    { id: 'festive', label: t(language, 'hatFestive') },
  ];

  const renderSwatches = (
    label: string,
    swatches: string[],
    activeColor: string,
    onPick: (hex: string) => void,
  ) => (
    <div>
      <div className="text-[11px] font-semibold text-[#B8CCE0] mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {swatches.map((hex) => {
          const active = activeColor.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              aria-label={`${label} ${hex}`}
              onClick={() => onPick(hex)}
              className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                active ? 'border-[#FFD452] scale-110 shadow-md' : 'border-white/20 hover:scale-105'
              }`}
              style={{ backgroundColor: hex }}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#0E1822]/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'charTitle')}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#FFD452]" />
            <div>
              <h2 className="font-display font-extrabold text-base sm:text-lg leading-tight">
                {t(language, 'charTitle')}
              </h2>
              <p className="text-[11px] text-[#B8CCE0]">{t(language, 'charSubtitle')}</p>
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

        <div className="mt-4 grid grid-cols-1 md:grid-cols-[210px_1fr] gap-4">
          {/* Live 3D Character Preview */}
          <div className="flex flex-col items-center rounded-xl bg-gradient-to-b from-[#223347] to-[#162230] border border-white/10 p-3">
            <div
              ref={previewHostRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.lastX;
                dragRef.current.lastX = e.clientX;
                yawRef.current += dx * 0.014;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
              className="w-full h-[210px] cursor-grab active:cursor-grabbing touch-none select-none"
            />
            <div className="mt-2 w-full">
              <label className="block text-[11px] font-semibold text-[#B8CCE0] mb-1">
                {t(language, 'charNameLabel')}
              </label>
              <input
                type="text"
                maxLength={18}
                value={appearance.name}
                onChange={(e) => onChange({ ...appearance, name: e.target.value })}
                placeholder="Ranger"
                className="w-full rounded-lg bg-[#14202D] border border-white/15 px-2.5 py-1.5 text-xs font-display font-bold text-[#F5EFE4] focus:outline-none focus:border-[#FFD452]"
              />
            </div>
          </div>

          {/* Customization Controls */}
          <div className="space-y-3.5">
            {/* Quick Presets */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD452]" />
                <span>{t(language, 'charPresets')}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CHARACTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...appearance,
                        ...preset.appearance,
                      })
                    }
                    className="flex items-center gap-2 rounded-lg bg-[#223042] hover:bg-[#2B3D52] border border-white/10 px-2.5 py-1.5 text-left text-[11px] font-display font-bold text-[#F5EFE4] transition-colors"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: preset.appearance.jacketColor }}
                    />
                    <span className="truncate">
                      {language === 'en' ? preset.labelEn : preset.labelId}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Hat Style */}
            <div>
              <div className="text-[11px] font-semibold text-[#B8CCE0] mb-1.5">
                {t(language, 'charHatStyle')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {hatOptions.map((opt) => {
                  const active = appearance.hatStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...appearance, hatStyle: opt.id })}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-display font-bold border transition-colors ${
                        active
                          ? 'bg-[#D95F2B] border-[#FFD452] text-[#FBF7F0]'
                          : 'bg-[#223042] border-white/10 text-[#C8DDF0] hover:bg-[#2B3D52]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {renderSwatches(t(language, 'charJacket'), JACKET_SWATCHES, appearance.jacketColor, (jacketColor) =>
              onChange({ ...appearance, jacketColor }),
            )}
            {renderSwatches(t(language, 'charHatColor'), HAT_SWATCHES, appearance.hatColor, (hatColor) =>
              onChange({ ...appearance, hatColor }),
            )}
            {renderSwatches(t(language, 'charScarf'), SCARF_SWATCHES, appearance.scarfColor, (scarfColor) =>
              onChange({ ...appearance, scarfColor }),
            )}
            {renderSwatches(t(language, 'charSkin'), SKIN_SWATCHES, appearance.skinColor, (skinColor) =>
              onChange({ ...appearance, skinColor }),
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display font-bold text-xs sm:text-sm bg-[#2B6E4E] hover:bg-[#245C41] text-[#FBF7F0] px-5 py-2 rounded-xl border border-[#68D391]/40 transition-colors"
          >
            {t(language, 'done')}
          </button>
        </div>
      </div>
    </div>
  );
}
