import React from 'react';
import { Disc3 } from 'lucide-react';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F5F5F7] dark:bg-[#090A0E] text-zinc-900 dark:text-white px-6 echo-canvas-wash">
      <div className="w-16 h-16 rounded-2xl bg-[var(--accent)] flex items-center justify-center shadow-2xl shadow-black/25">
        <Disc3 className="w-8 h-8 text-white animate-spin" style={{ animationDuration: '3s' }} />
      </div>
      <p className="mt-5 font-display text-xl font-bold tracking-tight">EchoPlay</p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        Restoring your offline library...
      </p>
    </div>
  );
};
