import React, { useEffect, useRef, useState } from 'react';
import type { Song } from '../types/music';
import { SongRow } from './SongRow';

interface SongListProps {
  songs: Song[];
  contextQueue?: Song[];
  showAlbum?: boolean;
  numbered?: boolean;
}

const ROW_HEIGHT = 68;
const OVERSCAN = 8;
const VIRTUALIZE_THRESHOLD = 60;

export const SongList: React.FC<SongListProps> = ({
  songs,
  contextQueue,
  showAlbum = true,
  numbered = false,
}) => {
  const queue = contextQueue ?? songs;
  const shouldVirtualize = songs.length > VIRTUALIZE_THRESHOLD;
  const containerRef = useRef<HTMLDivElement>(null);

  const [range, setRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: Math.min(songs.length, 32),
  });

  useEffect(() => {
    if (!shouldVirtualize) return;

    let rafId = 0;

    const computeRange = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;

      const visibleTop = Math.max(0, -rect.top);
      const visibleBottom = Math.max(0, viewportHeight - rect.top);

      const nextStart = Math.max(0, Math.floor(visibleTop / ROW_HEIGHT) - OVERSCAN);
      const nextEnd = Math.min(songs.length, Math.ceil(visibleBottom / ROW_HEIGHT) + OVERSCAN);

      setRange((prev) =>
        prev.start === nextStart && prev.end === nextEnd
          ? prev
          : { start: nextStart, end: nextEnd }
      );
    };

    const scheduleCompute = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(computeRange);
    };

    computeRange();
    window.addEventListener('scroll', scheduleCompute, { passive: true });
    window.addEventListener('resize', scheduleCompute, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleCompute);
      window.removeEventListener('resize', scheduleCompute);
    };
  }, [shouldVirtualize, songs.length]);

  if (!shouldVirtualize) {
    return (
      <div className="divide-y divide-[var(--surface-hairline)] overflow-hidden rounded-3xl">
        {songs.map((song, idx) => (
          <SongRow
            key={song.id}
            song={song}
            contextQueue={queue}
            showAlbum={showAlbum}
            indexLabel={numbered ? idx + 1 : undefined}
          />
        ))}
      </div>
    );
  }

  const safeStart = Math.min(range.start, songs.length);
  const safeEnd = Math.min(Math.max(range.end, safeStart), songs.length);
  const topHeight = safeStart * ROW_HEIGHT;
  const bottomHeight = Math.max(0, (songs.length - safeEnd) * ROW_HEIGHT);
  const visibleSongs = songs.slice(safeStart, safeEnd);

  return (
    <div ref={containerRef} className="overflow-hidden rounded-3xl">
      {topHeight > 0 && <div style={{ height: topHeight }} aria-hidden="true" />}
      {visibleSongs.map((song, offset) => {
        const idx = safeStart + offset;
        return (
          <div
            key={song.id}
            className="h-[68px] border-b border-[var(--surface-hairline)] last:border-b-0 overflow-hidden"
          >
            <SongRow
              song={song}
              contextQueue={queue}
              showAlbum={showAlbum}
              indexLabel={numbered ? idx + 1 : undefined}
            />
          </div>
        );
      })}
      {bottomHeight > 0 && <div style={{ height: bottomHeight }} aria-hidden="true" />}
    </div>
  );
};
