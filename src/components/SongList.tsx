import React from 'react';
import type { Song } from '../types/music';
import { SongRow } from './SongRow';

interface SongListProps {
  songs: Song[];
  contextQueue?: Song[];
  showAlbum?: boolean;
  numbered?: boolean;
}

export const SongList: React.FC<SongListProps> = ({
  songs,
  contextQueue,
  showAlbum = true,
  numbered = false,
}) => {
  const queue = contextQueue ?? songs;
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
};
