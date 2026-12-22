import React, { useMemo } from 'react';
import {
  ChevronRight,
  Clock,
  Disc3,
  Heart,
  ListMusic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { useEchoPlay, usePlaybackTime } from '../context/EchoPlayContext';
import { useLongPress } from '../hooks/useLongPress';
import type { Playlist, Song } from '../types/music';
import { getPaletteForKey } from '../utils/artwork';
import { formatDuration, getTimeOfDayGreeting } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptics';
import { AlbumArtwork } from './AlbumArtwork';
import { EmptyState } from './EmptyState';
import { PlaylistCard } from './PlaylistCard';
import { PWAInstallButton } from './PWAInstallButton';
import { SongList } from './SongList';

const RecentPlayedCard: React.FC<{
  song: Song;
  savedPosition?: number;
  isCurrent?: boolean;
  isPlaying?: boolean;
  onPlay: () => void;
  onLongPress: () => void;
}> = ({ song, savedPosition, isCurrent, isPlaying, onPlay, onLongPress }) => {
  const handlers = useLongPress({
    onLongPress,
    onClick: () => {
      triggerHaptic('tap');
      onPlay();
    },
  });

  const progressPct =
    savedPosition && savedPosition >= 3 && song.duration > 0
      ? Math.min(100, Math.max(4, (savedPosition / song.duration) * 100))
      : 0;

  return (
    <button
      type="button"
      {...handlers}
      className="group w-36 sm:w-44 shrink-0 text-left select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-2xl"
    >
      <div className="relative aspect-square rounded-2xl overflow-hidden shadow-md ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
        <AlbumArtwork
          artworkId={song.artworkId}
          fallbackKey={`${song.album}-${song.artist}`}
          alt={song.title}
          sizeClass="w-full h-full"
          radiusClass="rounded-2xl"
          showEqualizer={Boolean(isCurrent)}
          isPlaying={Boolean(isPlaying)}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-end justify-end p-2.5"
        >
          <span className="w-9 h-9 rounded-full bg-white/95 text-zinc-900 shadow-lg flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </div>
        {progressPct > 0 && (
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-[3px] bg-black/35">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>
      <p
        className={`mt-2.5 text-sm font-semibold truncate ${
          isCurrent ? 'text-[var(--accent)]' : 'text-zinc-900 dark:text-white'
        }`}
      >
        {song.title}
      </p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
        {song.artist}
      </p>
    </button>
  );
};

const RecentAddedRow: React.FC<{
  song: Song;
  onPlay: () => void;
  onLongPress: () => void;
}> = ({ song, onPlay, onLongPress }) => {
  const handlers = useLongPress({
    onLongPress,
    onClick: () => {
      triggerHaptic('tap');
      onPlay();
    },
  });

  return (
    <button
      type="button"
      {...handlers}
      className="group flex items-center gap-3 p-3 rounded-2xl glass-surface-interactive text-left transition-all min-h-[68px] select-none"
    >
      <AlbumArtwork
        artworkId={song.artworkId}
        fallbackKey={`${song.album}-${song.artist}`}
        alt={song.title}
        sizeClass="w-12 h-12"
        radiusClass="rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate group-hover:text-[var(--accent)] transition-colors">
          {song.title}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5 tabular-nums">
          {song.artist} · {formatDuration(song.duration)}
        </p>
      </div>
    </button>
  );
};

const HeroPlaybackCard: React.FC<{
  heroSong: Song;
  heroIsActiveSession: boolean;
  isPlaying: boolean;
  autoResumeOn: boolean;
  recentlyPlayed: Song[];
  allSongs: Song[];
  onOpenFullPlayer: () => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onTogglePlayPause: () => void;
}> = React.memo(({
  heroSong,
  heroIsActiveSession,
  isPlaying,
  autoResumeOn,
  recentlyPlayed,
  allSongs,
  onOpenFullPlayer,
  onPlaySong,
  onTogglePlayPause,
}) => {
  const { currentTime, duration } = usePlaybackTime();
  const heroPosition = heroIsActiveSession
    ? currentTime
    : autoResumeOn
      ? heroSong.lastPosition ?? 0
      : 0;
  const heroDuration = heroIsActiveSession
    ? duration > 0
      ? duration
      : heroSong.duration || 0
    : heroSong.duration || 0;
  const heroProgressPct =
    heroDuration > 0
      ? Math.min(100, Math.max(0, (heroPosition / heroDuration) * 100))
      : 0;
  const heroPalette = useMemo(
    () => getPaletteForKey(`${heroSong.album}-${heroSong.artist}`),
    [heroSong.album, heroSong.artist]
  );

  return (
    <div className="lg:col-span-7 relative overflow-hidden rounded-3xl glass-surface p-4 sm:p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25 dark:opacity-35"
        style={{
          background: `radial-gradient(circle at 12% 20%, ${heroPalette.bg2} 0%, transparent 65%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/80 dark:via-white/20 to-transparent"
      />
      <div className="relative flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              if (heroIsActiveSession) {
                onOpenFullPlayer();
              } else {
                onPlaySong(heroSong, recentlyPlayed.length > 0 ? recentlyPlayed : allSongs);
              }
            }}
            className="shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label={`Open ${heroSong.title}`}
          >
            <AlbumArtwork
              artworkId={heroSong.artworkId}
              fallbackKey={`${heroSong.album}-${heroSong.artist}`}
              alt={heroSong.title}
              sizeClass="w-16 h-16 sm:w-20 sm:h-20"
              radiusClass="rounded-2xl"
              className="shadow-lg shadow-black/15"
              showEqualizer={heroIsActiveSession}
              isPlaying={isPlaying}
              eager
            />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              {isPlaying && heroIsActiveSession
                ? 'Now Playing'
                : heroPosition >= 3
                  ? `Resume · ${formatDuration(heroPosition)}`
                  : 'Ready to Play'}
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                if (heroIsActiveSession) {
                  onOpenFullPlayer();
                } else {
                  onPlaySong(heroSong, recentlyPlayed.length > 0 ? recentlyPlayed : allSongs);
                }
              }}
              className="block w-full text-left mt-0.5 focus-visible:outline-none"
            >
              <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white truncate">
                {heroSong.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 truncate">
                {heroSong.artist}
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('playPause');
              if (heroIsActiveSession) {
                onTogglePlayPause();
              } else {
                onPlaySong(heroSong, recentlyPlayed.length > 0 ? recentlyPlayed : allSongs);
              }
            }}
            aria-label={
              heroIsActiveSession && isPlaying
                ? `Pause ${heroSong.title}`
                : `Resume ${heroSong.title}`
            }
            className="min-h-[48px] min-w-[48px] sm:px-5 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-[var(--accent)]/30 transition-transform active:scale-95 shrink-0"
          >
            {heroIsActiveSession && isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current ml-0.5" />
                <span className="hidden sm:inline">
                  {heroPosition >= 3 ? 'Resume' : 'Play'}
                </span>
              </>
            )}
          </button>
        </div>

        {heroDuration > 0 && (
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-black/[0.07] dark:bg-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200 shadow-[0_0_8px_var(--accent)]"
                style={{ width: `${heroProgressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>{formatDuration(heroPosition)}</span>
              <span>{formatDuration(heroDuration)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

const HOME_ALL_SONGS_LIMIT = 25;

interface HomeViewProps {
  onOpenPlaylist: (playlist: Playlist) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onOpenPlaylist }) => {
  const {
    songs,
    songMap,
    playlists,
    currentSong,
    isPlaying,
    settings,
    setImportModalOpen,
    setActiveTab,
    setFullPlayerOpen,
    playSong,
    playList,
    togglePlayPause,
    setActionSheetTarget,
  } = useEchoPlay();

  const recentlyPlayed = useMemo(
    () =>
      songs
        .filter((s) => s.lastPlayedAt !== undefined)
        .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0))
        .slice(0, 10),
    [songs]
  );

  const favorites = useMemo(
    () => songs.filter((s) => s.isFavorite),
    [songs]
  );

  const recentlyAdded = useMemo(
    () => [...songs].sort((a, b) => b.addedAt - a.addedAt).slice(0, 8),
    [songs]
  );

  const greeting = getTimeOfDayGreeting();

  // Determine active session / resume hero song
  const heroSong = currentSong ?? recentlyPlayed[0] ?? null;
  const heroIsActiveSession = Boolean(currentSong && heroSong?.id === currentSong.id);
  const autoResumeOn = settings.autoResumeEnabled ?? true;
  const previewSongs = useMemo(() => songs.slice(0, HOME_ALL_SONGS_LIMIT), [songs]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--accent)] tracking-wide">
            {greeting}
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white text-balance">
            Your music, your moment.
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setImportModalOpen(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Import Music
          </button>
        </div>
      </header>

      {/* Empty Library Welcome */}
      {songs.length === 0 ? (
        <div className="space-y-6">
          <EmptyState
            icon={Disc3}
            title="Your offline library is ready"
            description="Scan your Android phone, select a Music folder, or import audio files from your device. Everything stays saved locally in your offline library."
            actionLabel="Scan & Import Music"
            onAction={() => {
              triggerHaptic('tap');
              setImportModalOpen(true);
            }}
            secondaryNote="Zero accounts. Zero uploads. Works completely offline after installation."
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl glass-surface">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                iPhone Files & iCloud
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Select multiple audio tracks at once using the native iOS file browser.
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-surface">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Lock Screen Controls
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Integrated Media Session artwork and controls for iPhone lock screen & AirPods.
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-surface">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Private Local Storage
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Stored permanently in IndexedDB so your music stays ready even in Airplane Mode.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Continue Listening / Quick Play Top Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {heroSong && (
              <HeroPlaybackCard
                heroSong={heroSong}
                heroIsActiveSession={heroIsActiveSession}
                isPlaying={isPlaying}
                autoResumeOn={autoResumeOn}
                recentlyPlayed={recentlyPlayed}
                allSongs={songs}
                onOpenFullPlayer={() => setFullPlayerOpen(true)}
                onPlaySong={(song, q) => void playSong(song, q)}
                onTogglePlayPause={() => void togglePlayPause()}
              />
            )}

            <div
              className={`${
                heroSong ? 'lg:col-span-5' : 'lg:col-span-12'
              } flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-3xl glass-surface`}
            >
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  Local Library
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
                  {songs.length} {songs.length === 1 ? 'track' : 'tracks'} ·{' '}
                  {favorites.length} {favorites.length === 1 ? 'favorite' : 'favorites'} ·{' '}
                  {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('playPause');
                    void playList(songs, 0, false);
                  }}
                  className="flex-1 min-h-[46px] px-4 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shadow-sm"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('playPause');
                    void playList(songs, 0, true);
                  }}
                  className="flex-1 min-h-[46px] px-4 rounded-2xl glass-pill text-zinc-900 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/70 dark:hover:bg-white/12 transition-all whitespace-nowrap"
                >
                  <Shuffle className="w-4 h-4" />
                  Shuffle
                </button>
              </div>
            </div>
          </div>

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <section aria-labelledby="recent-played-heading" className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2
                  id="recent-played-heading"
                  className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  Recently Played
                </h2>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
                {recentlyPlayed.map((song) => {
                  const isCurr = currentSong?.id === song.id;
                  const savedPos = autoResumeOn ? song.lastPosition : 0;
                  return (
                    <RecentPlayedCard
                      key={song.id}
                      song={song}
                      savedPosition={savedPos}
                      isCurrent={isCurr}
                      isPlaying={isPlaying}
                      onPlay={() => void playSong(song, recentlyPlayed)}
                      onLongPress={() => setActionSheetTarget({ song })}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Favorites */}
          <section aria-labelledby="favorites-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="favorites-heading"
                className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2"
              >
                <Heart className="w-4 h-4 text-[var(--accent)]" />
                Favorites
              </h2>
              {favorites.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('playPause');
                    void playList(favorites, 0, true);
                  }}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors inline-flex items-center gap-1.5"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Shuffle Favorites
                </button>
              )}
            </div>

            {favorites.length === 0 ? (
              <div className="p-5 rounded-3xl glass-surface text-sm text-zinc-500 dark:text-zinc-400">
                Tap the heart icon on any song to save your favorites here.
              </div>
            ) : (
              <div className="rounded-3xl glass-surface overflow-hidden">
                <SongList songs={favorites.slice(0, 5)} contextQueue={favorites} />
              </div>
            )}
          </section>

          {/* Recently Added */}
          <section aria-labelledby="recently-added-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="recently-added-heading"
                className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-[var(--accent)]" />
                Recently Added
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-0.5 transition-colors"
              >
                Library
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recentlyAdded.slice(0, 6).map((song) => (
                <RecentAddedRow
                  key={song.id}
                  song={song}
                  onPlay={() => void playSong(song, recentlyAdded)}
                  onLongPress={() => setActionSheetTarget({ song })}
                />
              ))}
            </div>
          </section>

          {/* Playlists */}
          <section aria-labelledby="home-playlists-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="home-playlists-heading"
                className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2"
              >
                <ListMusic className="w-4 h-4 text-[var(--accent)]" />
                Playlists
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('playlists')}
                className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-0.5 transition-colors"
              >
                See All
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {playlists.length === 0 ? (
              <div className="p-5 rounded-3xl glass-surface flex items-center justify-between gap-3">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Organize your tracks into offline playlists.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('playlists')}
                  className="min-h-[44px] px-4 rounded-xl glass-pill text-xs font-semibold text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
                >
                  Create Playlist
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {playlists.slice(0, 4).map((pl) => (
                  <PlaylistCard
                    key={pl.id}
                    playlist={pl}
                    songMap={songMap}
                    onSelect={onOpenPlaylist}
                  />
                ))}
              </div>
            )}
          </section>

          {/* All Songs Preview */}
          <section aria-labelledby="home-allsongs-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="home-allsongs-heading"
                className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white"
              >
                All Songs
              </h2>
              {songs.length > HOME_ALL_SONGS_LIMIT ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] inline-flex items-center gap-0.5 transition-colors tabular-nums"
                >
                  View all {songs.length}
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {songs.length} total
                </span>
              )}
            </div>

            <div className="rounded-3xl glass-surface overflow-hidden">
              <SongList songs={previewSongs} contextQueue={songs} />
            </div>

            {songs.length > HOME_ALL_SONGS_LIMIT && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="min-h-[44px] px-5 rounded-2xl glass-pill text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity tabular-nums"
                >
                  View all {songs.length} songs in Library
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
