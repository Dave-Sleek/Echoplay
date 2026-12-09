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

  // Dynamic visual HUD cues & parallax offset during drag
  const artworkParallaxX = useTransform(dragX, (val) => val * 0.35);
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
      x: dir > 0 ? '32%' : dir < 0 ? '-32%' : 0,
      opacity: 0,
      scale: 1.04,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 320, damping: 32, mass: 0.9 },
        opacity: { duration: 0.34, ease: [0.16, 1, 0.3, 1] },
        scale: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? '-28%' : dir < 0 ? '28%' : 0,
      opacity: 0,
      scale: 0.97,
      transition: {
        x: { type: 'spring' as const, stiffness: 320, damping: 32, mass: 0.9 },
        opacity: { duration: 0.28, ease: 'easeOut' },
        scale: { duration: 0.28, ease: 'easeOut' },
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
  const sliderTrackColor = isDark ? 'rgba(255,255,255,0.24)' : 'rgba(18,19,24,0.18)';

  const controlsBlurMask =
    'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.42) 24%, rgba(0,0,0,0.88) 46%, #000 66%)';
  const headerBlurMask =
    'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.72) 55%, transparent 100%)';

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
          {/* Full-Bleed Edge-to-Edge Animated Artwork Backdrop */}
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
              <motion.div
                key={currentSong.id}
                custom={slideDirection}
                variants={artworkVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0 overflow-hidden"
              >
                <motion.div
                  style={showLyrics ? undefined : { x: artworkParallaxX }}
                  className="w-full h-full will-change-transform"
                >
                  <div
                    className={`w-full h-full transition-transform duration-700 ease-out will-change-transform ${
                      isPlaying ? 'scale-[1.03]' : 'scale-100'
                    }`}
                  >
                    <div
                      className="w-full h-full animate-artwork-breathe"
                      style={{
                        animationPlayState: isPlaying ? 'running' : 'paused',
                      }}
                    >
                      <AlbumArtwork
                        artworkId={currentSong.artworkId}
                        fallbackKey={`${currentSong.album}-${currentSong.artist}`}
                        alt={`${currentSong.title} cover art`}
                        sizeClass="w-full h-full"
                        radiusClass="rounded-none"
                        fallbackContentClassName="pb-56 sm:pb-64"
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>

            {/* Subtle drifting ambient light bloom (like iOS animated cover art) */}
            <div
              className="pointer-events-none absolute -inset-12 animate-ambient-drift mix-blend-soft-light"
              style={{
                animationPlayState: isPlaying ? 'running' : 'paused',
                background: isDark
                  ? `radial-gradient(circle at 28% 24%, ${palette.bg2}CC 0%, transparent 52%), radial-gradient(circle at 75% 42%, ${palette.bg1}AA 0%, transparent 55%)`
                  : `radial-gradient(circle at 28% 24%, #ffffffB3 0%, transparent 50%), radial-gradient(circle at 75% 42%, ${palette.bg2}77 0%, transparent 55%)`,
              }}
            />

            {/* Soft overall contrast veil when reading synchronized lyrics */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                showLyrics ? 'opacity-100 backdrop-blur-2xl' : 'opacity-0'
              }`}
              style={{
                background: isDark ? 'rgba(9,10,14,0.72)' : 'rgba(245,245,247,0.82)',
              }}
            />
          </div>

          {/* Top Bar with iOS Sheet Grab Handle, Frosted Scrim & Drag-to-Dismiss */}
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.3}
            onDragEnd={handleHeaderDragEnd}
            style={{ touchAction: 'pan-x' }}
            className="relative z-20 flex flex-col px-4 pt-[calc(8px+env(safe-area-inset-top,0px))] pb-3"
          >
            {/* Progressive Top Scrim + Soft Blur */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 -bottom-8 -z-10 backdrop-blur-md"
              style={{
                maskImage: headerBlurMask,
                WebkitMaskImage: headerBlurMask,
                background: isDark
                  ? 'linear-gradient(to bottom, rgba(9,10,14,0.62) 0%, rgba(9,10,14,0.28) 55%, rgba(9,10,14,0) 100%)'
                  : 'linear-gradient(to bottom, rgba(245,245,247,0.78) 0%, rgba(245,245,247,0.38) 55%, rgba(245,245,247,0) 100%)',
              }}
            />

            {/* Grab Handle */}
            <div
              onClick={() => {
                triggerHaptic('tap');
                setFullPlayerOpen(false);
              }}
              className="w-full flex justify-center py-1.5 cursor-pointer select-none"
              aria-label="Dismiss full player"
            >
              <div className="w-10 h-1.5 rounded-full bg-zinc-900/25 hover:bg-zinc-900/40 dark:bg-white/35 dark:hover:bg-white/50 transition-colors" />
            </div>

            <header className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setFullPlayerOpen(false);
                }}
                aria-label="Minimize player"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/65 hover:bg-white/85 border border-black/[0.08] text-zinc-900 dark:bg-black/30 dark:hover:bg-black/45 dark:border-white/15 dark:text-white backdrop-blur-md transition-colors shadow-sm"
              >
                <ChevronDown className="w-6 h-6" />
              </button>

              <div className="text-center min-w-0 px-3">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-zinc-700 dark:text-white/75 drop-shadow-[0_1px_2px_rgba(255,255,255,0.45)] dark:drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                  Now Playing
                </p>
                <p className="text-xs font-medium text-zinc-900 dark:text-white/95 truncate max-w-[200px] sm:max-w-xs drop-shadow-[0_1px_2px_rgba(255,255,255,0.45)] dark:drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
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
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/65 hover:bg-white/85 border border-black/[0.08] text-zinc-900 dark:bg-black/30 dark:hover:bg-black/45 dark:border-white/15 dark:text-white backdrop-blur-md transition-colors shadow-sm"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </header>
          </motion.div>

          {/* Main Foreground Container */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.05, duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 flex flex-col justify-between min-h-0 overflow-y-auto"
          >
            {/* Upper Interactive Stage (Swipe across artwork OR Lyrics View) */}
            <div className="flex-1 flex flex-col items-center justify-center min-h-[200px] w-full">
              <AnimatePresence mode="wait" initial={false}>
                {showLyrics ? (
                  <div
                    key={`lyrics-stage-${currentSong.id}`}
                    className="w-full max-w-xl mx-auto px-5 py-2 flex-1 flex items-center justify-center"
                  >
                    <SpotifyLyricsPanel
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
                  </div>
                ) : (
                  <motion.div
                    key="artwork-gesture-stage"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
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
                    className="relative flex-1 w-full h-full flex items-center justify-center select-none cursor-grab active:cursor-grabbing focus:outline-none"
                  >
                    {/* Next Track HUD */}
                    <motion.div
                      style={{ opacity: nextIndicatorOpacity, scale: nextIndicatorScale }}
                      className="pointer-events-none absolute right-5 z-30 flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-zinc-900/85 dark:bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-2xl"
                    >
                      <span>Next</span>
                      <SkipForward className="w-3.5 h-3.5 text-[var(--accent)]" />
                    </motion.div>

                    {/* Previous Track HUD */}
                    <motion.div
                      style={{ opacity: prevIndicatorOpacity, scale: prevIndicatorScale }}
                      className="pointer-events-none absolute left-5 z-30 flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-zinc-900/85 dark:bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-2xl"
                    >
                      <SkipBack className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Previous</span>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Controls Dock with Seamless Progressive Blur-Transparent Zone */}
            <div className="relative z-20 w-full mt-auto">
              {/* Progressive Frosted Blur Layer fading cleanly between artwork and controls */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 sm:-top-36 inset-x-0 bottom-0 -z-10 backdrop-blur-2xl backdrop-saturate-150"
                style={{
                  maskImage: controlsBlurMask,
                  WebkitMaskImage: controlsBlurMask,
                }}
              />

              {/* Theme-Aware Translucent Gradient Veil Over the Blur */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 sm:-top-36 inset-x-0 bottom-0 -z-10 transition-colors duration-300"
                style={{
                  background: isDark
                    ? 'linear-gradient(to bottom, rgba(9,10,14,0) 0%, rgba(9,10,14,0.34) 24%, rgba(9,10,14,0.68) 50%, rgba(9,10,14,0.86) 100%)'
                    : 'linear-gradient(to bottom, rgba(245,245,247,0) 0%, rgba(245,245,247,0.46) 22%, rgba(245,245,247,0.78) 48%, rgba(245,245,247,0.92) 100%)',
                }}
              />

              {/* Centered Controls Content */}
              <div className="max-w-xl w-full mx-auto px-6 pt-3 pb-[calc(22px+env(safe-area-inset-bottom,0px))] space-y-4">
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
                        <p className="text-sm sm:text-base text-zinc-700 dark:text-white/75 truncate mt-0.5">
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
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors shrink-0 ${
                      currentSong.isFavorite
                        ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/15'
                        : 'text-zinc-600 hover:text-zinc-900 bg-black/[0.06] dark:text-white/75 dark:hover:text-white dark:bg-white/10'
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
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-white/65 tabular-nums -mt-1">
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
                        ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/15 backdrop-blur-md'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-white/70 dark:hover:text-white'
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
                    className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full text-zinc-900 hover:bg-black/[0.07] dark:text-white dark:hover:bg-white/12 active:scale-95 transition-all"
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
                    className="min-w-[52px] min-h-[52px] flex items-center justify-center rounded-full text-zinc-900 hover:bg-black/[0.07] dark:text-white dark:hover:bg-white/12 active:scale-95 transition-all"
                  >
                    <SkipForward className="w-7 h-7 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleRepeat}
                    aria-label={`Repeat mode: ${repeatMode}`}
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                      repeatMode !== 'off'
                        ? 'text-[var(--accent)] bg-[var(--accent-soft)] dark:bg-white/15 backdrop-blur-md'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-white/70 dark:hover:text-white'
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
                  <div className="flex items-center gap-2.5 px-1 py-1.5 text-zinc-700 dark:text-white/65">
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
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-900 hover:bg-black/[0.07] dark:text-white/75 dark:hover:text-white dark:hover:bg-white/12 transition-colors shrink-0"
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
                      className="min-w-[42px] min-h-[40px] px-1.5 flex items-center justify-end rounded-lg text-[11px] font-semibold text-zinc-700 hover:text-zinc-900 dark:text-white/75 dark:hover:text-white tabular-nums transition-colors shrink-0"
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
                    className={`min-h-[44px] px-3.5 rounded-xl backdrop-blur-md flex items-center gap-2 text-xs font-semibold transition-colors ${
                      showLyrics
                        ? 'bg-zinc-900 text-white dark:bg-white/25 dark:text-white'
                        : 'bg-black/[0.07] text-zinc-800 hover:bg-black/[0.12] hover:text-zinc-900 dark:bg-white/12 dark:text-white/85 dark:hover:bg-white/18 dark:hover:text-white'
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
                    className="min-h-[44px] px-3.5 rounded-xl backdrop-blur-md bg-black/[0.07] hover:bg-black/[0.12] text-zinc-800 hover:text-zinc-900 dark:bg-white/12 dark:hover:bg-white/18 text-xs font-semibold dark:text-white/85 dark:hover:text-white tabular-nums transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>{settings.playbackRate}x Speed</span>
                    {sleepTimer !== null && (
                      <span className="inline-flex items-center gap-1 text-[var(--accent)] pl-1 border-l border-black/15 dark:border-white/20">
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
                    className="min-h-[44px] px-3.5 rounded-xl backdrop-blur-md bg-black/[0.07] hover:bg-black/[0.12] text-zinc-800 hover:text-zinc-900 dark:bg-white/12 dark:hover:bg-white/18 text-xs font-semibold dark:text-white/85 dark:hover:text-white flex items-center gap-2 transition-colors"
                  >
                    <ListMusic className="w-4 h-4" />
                    Queue
                  </button>
                </div>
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
