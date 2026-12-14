import React, { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { BottomNav } from './components/BottomNav';
import { FullScreenPlayer } from './components/FullScreenPlayer';
import { HomeView } from './components/HomeView';
import { ImportModal } from './components/ImportModal';
import { LibraryView } from './components/LibraryView';
import { LoadingScreen } from './components/LoadingScreen';
import { MiniPlayer } from './components/MiniPlayer';
import { PlaylistsView } from './components/PlaylistsView';
import { QueuePanel } from './components/QueuePanel';
import { SettingsView } from './components/SettingsView';
import { SongActionSheet } from './components/SongActionSheet';
import { SongInfoModal } from './components/SongInfoModal';
import { ToastContainer } from './components/ToastContainer';
import { EchoPlayProvider, useEchoPlay } from './context/EchoPlayContext';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type { AppTab } from './types/music';

const TAB_ORDER: Record<AppTab, number> = {
  home: 0,
  library: 1,
  playlists: 2,
  settings: 3,
};

const tabViewVariants: Variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 32 : -32,
    opacity: 0,
    scale: 0.995,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.8 },
      opacity: { duration: 0.18, ease: 'easeOut' },
      scale: { duration: 0.18 },
    },
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -32 : 32,
    opacity: 0,
    scale: 0.995,
    transition: {
      duration: 0.13,
      ease: 'easeIn',
    },
  }),
};

const EchoPlayShell: React.FC = () => {
  const { isHydrated, activeTab, setActiveTab, currentSong } = useEchoPlay();
  const isOnline = useOnlineStatus();
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const prevTabRef = useRef<AppTab>(activeTab);
  const [tabDirection, setTabDirection] = useState<number>(1);

  useEffect(() => {
    if (activeTab !== prevTabRef.current) {
      const prevIdx = TAB_ORDER[prevTabRef.current] ?? 0;
      const currentIdx = TAB_ORDER[activeTab] ?? 0;
      setTabDirection(currentIdx >= prevIdx ? 1 : -1);
      prevTabRef.current = activeTab;
    }
  }, [activeTab]);

  if (!isHydrated) {
    return <LoadingScreen />;
  }

  return (
    <div className="relative min-h-dvh bg-[var(--surface-canvas)] text-[#121318] dark:text-[#F4F5F7] transition-colors overflow-x-hidden">
      {/* Ambient background refraction orbs (iPhone glassmorphic lighting) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div
          className="absolute -top-[12%] -left-[10%] w-[520px] h-[520px] rounded-full blur-[110px] animate-aurora-1 opacity-25 dark:opacity-20"
          style={{ background: 'var(--accent)' }}
        />
        <div
          className="absolute top-[35%] -right-[15%] w-[480px] h-[480px] rounded-full blur-[120px] animate-aurora-2 opacity-20 dark:opacity-16"
          style={{ background: 'var(--accent)' }}
        />
        <div
          className="absolute -bottom-[15%] left-[25%] w-[560px] h-[560px] rounded-full blur-[130px] animate-aurora-3 opacity-18 dark:opacity-14 bg-indigo-500/80"
        />
      </div>

      <BottomNav />

      <main
        className={`relative z-10 lg:pl-64 pt-[calc(16px+env(safe-area-inset-top,0px))] transition-[padding] duration-200 ${
          currentSong
            ? 'pb-[calc(154px+env(safe-area-inset-bottom,0px))] lg:pb-28'
            : 'pb-[calc(88px+env(safe-area-inset-bottom,0px))] lg:pb-12'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-2 overflow-x-hidden">
          {!isOnline && (
            <div className="mb-5 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-medium flex items-center gap-2">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Offline mode — Playing directly from local device storage.</span>
            </div>
          )}

          <AnimatePresence mode="wait" custom={tabDirection} initial={false}>
            <motion.div
              key={activeTab}
              custom={tabDirection}
              variants={tabViewVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="w-full will-change-transform"
            >
              {activeTab === 'home' && (
                <HomeView
                  onOpenPlaylist={(pl) => {
                    setSelectedPlaylistId(pl.id);
                    setActiveTab('playlists');
                  }}
                />
              )}

              {activeTab === 'library' && <LibraryView />}

              {activeTab === 'playlists' && (
                <PlaylistsView
                  selectedPlaylistId={selectedPlaylistId}
                  onSelectPlaylistId={setSelectedPlaylistId}
                />
              )}

              {activeTab === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <MiniPlayer />
      <FullScreenPlayer />
      <QueuePanel />
      <ImportModal />
      <AddToPlaylistModal />
      <SongInfoModal />
      <SongActionSheet />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <EchoPlayProvider>
      <EchoPlayShell />
    </EchoPlayProvider>
  );
}
