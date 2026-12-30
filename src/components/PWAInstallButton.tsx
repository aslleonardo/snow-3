import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { isNativeApp } from '../game/platform';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'modal';
}

export function PWAInstallButton({ variant = 'title' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide automatically when running inside native APK or already launched as an installed PWA
  if (isNativeApp() || isInstalled) {
    return null;
  }

  const baseClass =
    variant === 'title'
      ? 'title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-[#F5EFE4]/25 transition-colors whitespace-nowrap shrink-0'
      : 'w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2B6E4E] hover:bg-[#245C41] text-[#F5EFE4] font-display font-bold text-sm transition-colors whitespace-nowrap';

  // Direct native Android Chrome / Edge install prompt
  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={baseClass}>
        <Download className="w-4 h-4" />
        <span>Install di Android</span>
      </button>
    );
  }

  // Helpful fallback guide modal for Android (when Chrome hasn't fired prompt yet) or iOS Safari
  if (isAndroid || isIOS || variant === 'modal') {
    return (
      <>
        <button type="button" onClick={() => setShowGuide(true)} className={baseClass}>
          <Smartphone className="w-4 h-4" />
          <span>{isIOS ? 'Pasang di iPhone' : 'Pasang di Android'}</span>
        </button>

        {showGuide && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0E1822]/65 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#192432] text-[#F5EFE4] border border-white/15 shadow-2xl p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display font-bold text-xl">
                  {isIOS ? 'Pasang di iPhone / iPad' : 'Pasang sebagai Aplikasi Android'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Tutup panduan"
                  className="p-1 rounded-lg text-[#B8CCE0] hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-2 text-sm text-[#D8E5F2] list-decimal list-inside leading-relaxed">
                  <li>Buka game ini di <strong>Safari</strong>.</li>
                  <li>Ketuk tombol <strong>Bagikan (Share)</strong>.</li>
                  <li>Pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2 text-sm text-[#D8E5F2] list-decimal list-inside leading-relaxed">
                  <li>Buka tautan game ini di <strong>Google Chrome</strong> Android.</li>
                  <li>Ketuk menu <strong>⋮ (tiga titik)</strong> di pojok kanan atas.</li>
                  <li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
                  <li>Game akan muncul seperti aplikasi Android layar penuh dan bisa dimainkan offline.</li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#D95F2B] hover:bg-[#C65222] py-2.5 font-display font-bold text-sm text-[#FBF7F0] transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
