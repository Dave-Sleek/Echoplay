import React from 'react';
import { Disc3, Home, Library, ListMusic, Plus, Settings } from 'lucide-react';
import { useEchoPlay } from '../context/EchoPlayContext';
import type { AppTab } from '../types/music';
import { triggerHaptic } from '../utils/haptics';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, setImportModalOpen, songs, playlists } = useEchoPlay();

  return (
    <>
      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-dock border-x-0 border-b-0 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 transition-all focus-visible:outline-none ${
                  isActive
                    ? 'text-[var(--accent)] font-semibold scale-[1.04]'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.25 : 1.75} />
                <span
                  className={`text-[11px] tracking-tight leading-none whitespace-nowrap ${
                    isActive ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 w-1 h-1 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Left Sidebar Rail */}
      <aside
        aria-label="Desktop navigation"
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 z-30 glass-dock border-y-0 border-l-0 p-5"
      >
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent)] flex items-center justify-center text-white shadow-md shadow-[var(--accent)]/30">
            <Disc3 className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap">
            EchoPlay
          </span>
        </div>

        <nav className="mt-8 space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm transition-all ${
                  isActive
                    ? 'glass-pill text-[var(--accent)] font-semibold shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 font-medium hover:bg-white/40 dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.07] space-y-3">
          <div className="px-2 text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-between tabular-nums">
            <span>
              {songs.length} {songs.length === 1 ? 'track' : 'tracks'}
            </span>
            <span>
              {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setImportModalOpen(true);
            }}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Import Music
          </button>
        </div>
      </aside>
    </>
  );
};
