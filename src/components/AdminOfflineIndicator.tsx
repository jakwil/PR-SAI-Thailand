import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const AdminOfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[110] flex items-center gap-2 rounded-[8px] bg-[#B45309] px-3.5 py-2 text-[13px] font-medium text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>ออฟไลน์อยู่ — กำลังแสดงข้อมูลที่บันทึกไว้ในเครื่อง</span>
    </div>
  );
};
