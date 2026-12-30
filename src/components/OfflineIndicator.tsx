import { WifiOff } from 'lucide-react';
import { isNativeApp } from '../game/platform';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isNativeApp() || isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-lg bg-[#192432] text-[#FFD452] px-3.5 py-1.5 text-xs font-semibold border border-[#E6A93B]/50">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Mode Offline · Progres tersimpan di perangkat</span>
    </div>
  );
}
