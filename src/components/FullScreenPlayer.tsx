import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  FileText,
  Heart,
  Info,
  ListMusic,
  ListPlus,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
  type Variants,
} from 'motion/react';
import { useEchoPlay } from '../context/EchoPlayContext';
import { useLongPress } from '../hooks/useLongPress';
import { getPaletteForKey } from '../utils/artwork';
import { formatDuration } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptics';
import { AlbumArtwork } from './AlbumArtwork';
import { SpotifyLyricsPanel } from './SpotifyLyricsPanel';

export const FullScreenPlayer: React.FC = () => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    settings,
    isVolumeReadOnly,
    sleepTimer,
    isFullPlayerOpen,
    setFullPlayerOpen,
    setQueueOpen,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    toggleFavorite,
    setVolume,
    setPlaybackRate,
    setPlaylistTargetForSong,
    setInfoTargetSong,
    updateSongLyrics,
  } = useEchoPlay();

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubValue, setScrubValue] = useState(0);
  const [showLyrics, setShowLyrics] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const lastNonZeroVolumeRef = useRef<number>(settings.volume > 0 ? settings.volume : 0.8);

  if (settings.volume > 0.02) {
    lastNonZeroVolumeRef.current = settings.volume;
  }

  const didDragRef = useRef(false);
  const thresholdCrossedRef = useRef(false);
  const dragX = useMotionValue(0);

  // Dynamic visual HUD cues during drag
  const nextIndicatorOpacity = useTransform(dragX, [-90, -35, -5], [1, 0.75, 0]);
  const nextIndicatorScale = useTransform(dragX, [-90, -35, -5], [1, 0.9, 0.7]);
  const prevIndicatorOpacity = useTransform(dragX, [5, 35, 90], [0, 0.75, 1]);
  const prevIndicatorScale = useTransform(dragX, [5, 35, 90], [0.7, 0.9, 1]);

  const handleDragStart = () => {
    didDragRef.current = true;
    thresholdCrossedRef.current = false;
  };

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    dragX.set(info.offset.x);
    const crossed = Math.abs(info.offset.x) > 55 || Math.abs(info.velocity.x) > 350;
    if (crossed && !thresholdCrossedRef.current) {
      thresholdCrossedRef.current = true;
      triggerHaptic('selection');
    } else if (!crossed && thresholdCrossedRef.current) {
      thresholdCrossedRef.current = false;
    }
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    dragX.set(0);
    window.setTimeout(() => {
      didDragRef.current = false;
    }, 150);

    // Swipe left -> Next track
    if (info.offset.x < -55 || info.velocity.x < -350) {
      setSlideDirection(1);
      triggerHaptic('skip');
      void nextTrack();
      return;
    }

    // Swipe right -> Previous track
    if (info.offset.x > 55 || info.velocity.x > 350) {
      setSlideDirection(-1);
      triggerHaptic('skip');
      void prevTrack();
      return;
    }
  };

  const artworkLongPress = useLongPress({
    onLongPress: () => {
      if (didDragRef.current) return;
      setShowMoreMenu(true);
    },
  });

  const artworkVariants: Variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 160 : dir < 0 ? -160 : 0,
      opacity: 0,
      scale: 0.9,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 360, damping: 28, mass: 0.8 },
        opacity: { duration: 0.22 },
        scale: { duration: 0.22 },
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -160 : dir < 0 ? 160 : 0,
      opacity: 0,
      scale: 0.9,
      transition: {
        x: { type: 'spring' as const, stiffness: 360, damping: 28, mass: 0.8 },
        opacity: { duration: 0.2 },
        scale: { duration: 0.2 },
      },
    }),
  };

  const titleVariants: Variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 30 : dir < 0 ? -30 : 0,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.2 },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -30 : dir < 0 ? 30 : 0,
      opacity: 0,
      transition: { duration: 0.2 },
    }),
  };

  const displayedTime = isScrubbing ? scrubValue : currentTime;
  const effectiveDuration = duration > 0 ? duration : currentSong?.duration || 0;
  const progressPct =
    effectiveDuration > 0
      ? Math.min(100, Math.max(0, (displayedTime / effectiveDuration) * 100))
      : 0;

  const palette = getPaletteForKey(
    currentSong ? `${currentSong.album}-${currentSong.artist}` : 'echoplay'
  );
  const isDark = settings.theme === 'dark';

  const handleHeaderDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 55 || info.velocity.y > 350) {
      triggerHaptic('tap');
      setFullPlayerOpen(false);
    }
  };

  const handleVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    if (clamped > 0.02) {
      lastNonZeroVolumeRef.current = clamped;
    }
    setVolume(clamped);
  };

  const toggleMute = () => {
    triggerHaptic('tap');
    if (settings.volume > 0.01) {
      lastNonZeroVolumeRef.current = settings.volume;
      setVolume(0);
    } else {
      setVolume(lastNonZeroVolumeRef.current || 0.8);
    }
  };

  const rates = [0.75, 1, 1.25, 1.5];
  const volumePct = Math.round(settings.volume * 100);
  const sliderActiveColor = isDark ? 'rgba(255,255,255,0.95)' : '#121318';
  const sliderTrackColor = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(18,19,24,0.16)';

  return (
    <AnimatePresence>
      {isFullPlayerOpen && currentSong && (
        <motion.div
          key="fullscreen-player"
          initial={{ y: '100%', opacity: 0.92, scale: 0.985 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: '100%', opacity: 0.92, scale: 0.985 }}
          transition={{
            type: 'spring' as const,
            stiffness: 350,
            damping: 33,
            mass: 0.85,
          }}
          className="fixed inset-0 z-50 flex flex-col bg-[#F5F5F7] dark:bg-[#090A0E] text-zinc-900 dark:text-white overflow-hidden transition-colors"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Ambient multi-stop radial artwork wash */}
          <div
            className={`pointer-events-none absolute inset-0 ${isDark ? 'opacity-75' : 'opacity-100'}`}
            style={{
              background: isDark
                ? `radial-gradient(ellipse 90% 55% at 50% 20%, ${palette.bg2} 0%, ${palette.bg1} 42%, #090A0E 92%)`
                : `radial-gradient(ellipse 90% 55% at 50% 20%, ${palette.bg2}40 0%, ${palette.bg1}1F 45%, #F5F5F7 92%)`,
            }}
          />

          {/* Top Bar with iOS Sheet Grab Handle & Drag-to-Dismiss */}
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.3}
            onDragEnd={handleHeaderDragEnd}
            style={{ touchAction: 'pan-x' }}
            className="relative z-10 flex flex-col px-4 pt-[calc(8px+env(safe-area-inset-top,0px))] pb-1"
          >
            {/* Grab Handle */}
            <div
              onClick={() => {
                triggerHaptic('tap');
                setFullPlayerOpen(false);
              }}
              className="w-full flex justify-center py-1.5 cursor-pointer select-none"
              aria-label="Dismiss full player"
            >
              <div className="w-10 h-1.5 rounded-full bg-zinc-900/20 hover:bg-zinc-900/35 dark:bg-white/25 dark:hover:bg-white/40 dark:active:bg-white/50 transition-colors" />
            </div>

            <header className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setFullPlayerOpen(false);
                }}
                aria-label="Minimize player"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/[0.06] hover:bg-black/[0.11] text-zinc-800 dark:bg-white/8 dark:hover:bg-white/15 dark:text-white transition-colors"
              >
                <ChevronDown className="w-6 h-6" />
              </button>

              <div className="text-center min-w-0 px-3">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-zinc-500 dark:text-white/60">
                  Now Playing
                </p>
                <p className="text-xs text-zinc-700 dark:text-white/85 truncate max-w-[200px] sm:max-w-xs">
                  {currentSong.album}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setShowMoreMenu(true);
                }}
                aria-label="More playback options"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/[0.06] hover:bg-black/[0.11] text-zinc-800 dark:bg-white/8 dark:hover:bg-white/15 dark:text-white transition-colors"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </header>
          </motion.div>

          {/* Main Content with subtle entrance cascade */}
          <motion.div
            initial={{ y: 22, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.06, duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 flex flex-col justify-between max-w-xl w-full mx-auto px-6 pb-[calc(22px+env(safe-area-inset-bottom,0px))] pt-1 overflow-y-auto"
          >
            {/* Artwork / Lyrics Toggle View with Gesture Carousel */}
            <div className="flex-1 flex flex-col items-center justify-center py-2 sm:py-3 min-h-[300px]">
              <AnimatePresence mode="wait" initial={false}>
                {showLyrics ? (
                  <SpotifyLyricsPanel
                    key={`lyrics-${currentSong.id}`}
                    songId={currentSong.id}
                    lyrics={currentSong.lyrics}
                    currentTime={displayedTime}
                    duration={effectiveDuration}
                    isPlaying={isPlaying}
                    isDark={isDark}
                    palette={palette}
                    onSeek={(sec) => seekTo(sec)}
                    onSaveLyrics={async (text) => {
                      await updateSongLyrics(currentSong.id, text);
                    }}
                    onClose={() => setShowLyrics(false)}
                  />
                ) : (
                  <motion.div
                    key="artwork-stage"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="relative w-full max-w-[304px] sm:max-w-[356px] aspect-square flex items-center justify-center"
                  >
                    {/* Next Track HUD */}
                    <motion.div
                      style={{ opacity: nextIndicatorOpacity, scale: nextIndicatorScale }}
                      className="pointer-events-none absolute right-2 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/85 dark:bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-2xl"
                    >
                      <span>Next</span>
                      <SkipForward className="w-3.5 h-3.5 text-[var(--accent)]" />
                    </motion.div>

                    {/* Previous Track HUD */}
                    <motion.div
                      style={{ opacity: prevIndicatorOpacity, scale: prevIndicatorScale }}
                      className="pointer-events-none absolute left-2 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/85 dark:bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-2xl"
                    >
                      <SkipBack className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Previous</span>
                    </motion.div>

                    {/* Animated & Draggable Artwork Carousel Item */}
                    <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
                      <motion.div
                        key={currentSong.id}
                        custom={slideDirection}
                        variants={artworkVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        drag="x"
                        dragDirectionLock
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.45}
                        dragSnapToOrigin
                        onDragStart={handleDragStart}
                        onDrag={handleDrag}
                        onDragEnd={handleDragEnd}
                        {...artworkLongPress}
                        style={{ touchAction: 'pan-y' }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Swipe left for next track, swipe right for previous track. Currently playing: ${currentSong.title}`}
                        className={`w-full h-full select-none cursor-grab active:cursor-grabbing will-change-transform transition-all duration-300 ease-out focus:outline-none ${
                          isPlaying ? 'scale-100 opacity-100' : 'scale-[0.94] opacity-90'
                        }`}
                      >
                        <AlbumArtwork
                          artworkId={currentSong.artworkId}
                          fallbackKey={`${currentSong.album}-${currentSong.artist}`}
                          alt={`${currentSong.title} cover art`}
                          sizeClass="w-full h-full"
                          radiusClass="rounded-3xl"
                          className={`pointer-events-none ring-1 ring-black/[0.08] dark:ring-white/12 transition-shadow duration-300 ${
                            isPlaying
                              ? 'shadow-[0_24px_55px_rgba(0,0,0,0.22)] dark:shadow-[0_28px_65px_rgba(0,0,0,0.65)]'
                              : 'shadow-[0_12px_30px_rgba(0,0,0,0.14)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
                          }`}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Subtle gesture hint */}
              {!showLyrics && (
                <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-zinc-500/80 dark:text-white/40 font-medium select-none">
                  <span>Swipe artwork to skip track</span>
                </div>
              )}
            </div>

            {/* Track Meta & Controls */}
            <div className="space-y-4 pt-1">
              {/* Title, Artist, Favorite */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 overflow-hidden">
                  <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
                    <motion.div
                      key={currentSong.id}
                      custom={slideDirection}
                      variants={titleVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white truncate">
                        {currentSong.title}
                      </h2>
                      <p className="text-sm sm:text-base text-zinc-600 dark:text-white/70 truncate mt-0.5">
                        {currentSong.artist}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleFavorite(currentSong.id)}
                  aria-label={
                    currentSong.isFavorite ? 'Remove from favorites' : 'Add to favorites'
                  }
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
                    currentSong.isFavorite
                      ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/12'
                      : 'text-zinc-500 hover:text-zinc-900 bg-black/[0.05] dark:text-white/70 dark:hover:text-white dark:bg-white/6'
                  }`}
                >
                  <Heart
                    className="w-5 h-5"
                    fill={currentSong.isFavorite ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              {/* Scrubber */}
              <div>
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration || 100}
                  step={0.25}
                  value={Math.min(displayedTime, effectiveDuration || 100)}
                  aria-label="Seek audio position"
                  onPointerDown={() => {
                    triggerHaptic('selection');
                    setIsScrubbing(true);
                    setScrubValue(currentTime);
                  }}
                  onInput={(e) => {
                    const val = Number((e.target as HTMLInputElement).value);
                    setScrubValue(val);
                  }}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setScrubValue(val);
                    if (!isScrubbing) seekTo(val);
                  }}
                  onPointerUp={() => {
                    triggerHaptic('selection');
                    seekTo(scrubValue);
                    setIsScrubbing(false);
                  }}
                  onTouchEnd={() => {
                    seekTo(scrubValue);
                    setIsScrubbing(false);
                  }}
                  className="echo-slider w-full h-8"
                  style={{
                    touchAction: 'none',
                    backgroundImage: `linear-gradient(to right, ${sliderActiveColor} ${progressPct}%, ${sliderTrackColor} ${progressPct}%)`,
                    backgroundSize: '100% 5px',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'center',
                  }}
                />
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-white/60 tabular-nums -mt-1">
                  <span>{formatDuration(displayedTime)}</span>
                  <span>{formatDuration(effectiveDuration)}</span>
                </div>
              </div>

              {/* Primary Transport Controls */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                  aria-pressed={shuffle}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    shuffle
                      ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/12'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-white/65 dark:hover:text-white'
                  }`}
                >
                  <Shuffle className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSlideDirection(-1);
                    void prevTrack();
                  }}
                  aria-label="Previous track"
                  className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full text-zinc-900 hover:bg-black/[0.06] dark:text-white dark:hover:bg-white/10 active:scale-95 transition-all"
                >
                  <SkipBack className="w-7 h-7 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-[68px] h-[68px] flex items-center justify-center rounded-full bg-zinc-900 text-white dark:bg-white dark:text-[#090A0E] shadow-xl hover:scale-[1.03] active:scale-95 transition-transform"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSlideDirection(1);
                    void nextTrack();
                  }}
                  aria-label="Next track"
                  className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full text-zinc-900 hover:bg-black/[0.06] dark:text-white dark:hover:bg-white/10 active:scale-95 transition-all"
                >
                  <SkipForward className="w-7 h-7 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeatMode}`}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    repeatMode !== 'off'
                      ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/12'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-white/65 dark:hover:text-white'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-5 h-5" />
                  ) : (
                    <Repeat className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* Volume Control */}
              {isVolumeReadOnly ? (
                <div className="flex items-center gap-2.5 px-1 py-1.5 text-zinc-600 dark:text-white/60">
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <p className="text-xs leading-snug">
                    Use your iPhone side volume buttons to control playback volume.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-0.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={settings.volume === 0 ? 'Unmute volume' : 'Mute volume'}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-zinc-600 hover:text-zinc-900 hover:bg-black/[0.06] dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
                  >
                    {settings.volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : settings.volume < 0.45 ? (
                      <Volume1 className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={settings.volume}
                    aria-label="Volume"
                    onInput={(e) => handleVolumeChange(Number((e.target as HTMLInputElement).value))}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="echo-slider flex-1 h-8"
                    style={{
                      touchAction: 'none',
                      backgroundImage: `linear-gradient(to right, ${sliderActiveColor} ${volumePct}%, ${sliderTrackColor} ${volumePct}%)`,
                      backgroundSize: '100% 5px',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      handleVolumeChange(Math.min(1, settings.volume + 0.1));
                    }}
                    aria-label="Increase volume"
                    className="min-w-[42px] min-h-[40px] px-1.5 flex items-center justify-end rounded-lg text-[11px] font-semibold text-zinc-600 hover:text-zinc-900 dark:text-white/70 dark:hover:text-white tabular-nums transition-colors shrink-0"
                  >
                    {volumePct}%
                  </button>
                </div>
              )}

              {/* Bottom Utility Bar: Lyrics, Speed, Sleep Timer (when active), Queue */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setShowLyrics((v) => !v);
                  }}
                  className={`min-h-[44px] px-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold transition-colors ${
                    showLyrics
                      ? 'bg-zinc-900 text-white dark:bg-white/18 dark:text-white'
                      : 'bg-black/[0.06] text-zinc-700 hover:bg-black/[0.11] hover:text-zinc-900 dark:bg-white/7 dark:text-white/75 dark:hover:bg-white/12 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Lyrics
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    const idx = rates.indexOf(settings.playbackRate);
                    const nextRate = rates[(idx + 1) % rates.length];
                    setPlaybackRate(nextRate);
                  }}
                  aria-label="Change playback speed"
                  className="min-h-[44px] px-3.5 rounded-xl bg-black/[0.06] hover:bg-black/[0.11] text-zinc-700 hover:text-zinc-900 dark:bg-white/7 dark:hover:bg-white/12 text-xs font-semibold dark:text-white/75 dark:hover:text-white tabular-nums transition-colors inline-flex items-center gap-1.5"
                >
                  <span>{settings.playbackRate}x Speed</span>
                  {sleepTimer !== null && (
                    <span className="inline-flex items-center gap-1 text-[var(--accent)] pl-1 border-l border-black/15 dark:border-white/15">
                      <Moon className="w-3 h-3" />
                      {typeof sleepTimer === 'number'
                        ? `${Math.ceil(sleepTimer / 60)}m`
                        : '1T'}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setQueueOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-black/[0.06] hover:bg-black/[0.11] text-zinc-700 hover:text-zinc-900 dark:bg-white/7 dark:hover:bg-white/12 text-xs font-semibold dark:text-white/75 dark:hover:text-white flex items-center gap-2 transition-colors"
                >
                  <ListMusic className="w-4 h-4" />
                  Queue
                </button>
              </div>
            </div>
          </motion.div>

          {/* More Options Sheet inside Full Player */}
          {showMoreMenu && (
            <div
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
              onClick={() => setShowMoreMenu(false)}
            >
              <div
                className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[var(--surface-card)] border-t sm:border border-[var(--surface-hairline)] p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] text-zinc-900 dark:text-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-white/20 mx-auto mb-4 sm:hidden" />
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setPlaylistTargetForSong(currentSong);
                    setShowMoreMenu(false);
                  }}
                  className="w-full min-h-[48px] px-3 flex items-center gap-3 rounded-xl text-sm font-medium hover:bg-black/5 dark:hover:bg-white/8 transition-colors text-left"
                >
                  <ListPlus className="w-4 h-4 text-zinc-500 dark:text-white/70" />
                  Add to Playlist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setInfoTargetSong(currentSong);
                    setShowMoreMenu(false);
                  }}
                  className="w-full min-h-[48px] px-3 flex items-center gap-3 rounded-xl text-sm font-medium hover:bg-black/5 dark:hover:bg-white/8 transition-colors text-left"
                >
                  <Info className="w-4 h-4 text-zinc-500 dark:text-white/70" />
                  Track Info
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setShowLyrics((v) => !v);
                    setShowMoreMenu(false);
                  }}
                  className="w-full min-h-[48px] px-3 flex items-center gap-3 rounded-xl text-sm font-medium hover:bg-black/5 dark:hover:bg-white/8 transition-colors text-left"
                >
                  <FileText className="w-4 h-4 text-zinc-500 dark:text-white/70" />
                  {showLyrics ? 'Show Album Art' : 'View Lyrics'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setShowMoreMenu(false);
                  }}
                  className="mt-2 w-full min-h-[44px] rounded-xl bg-black/[0.07] hover:bg-black/[0.12] dark:bg-white/10 dark:hover:bg-white/15 text-sm font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
