export function stepSongId(
  songs: readonly { id: string }[],
  selectedSongId: string | null,
  step: -1 | 1,
): string | null {
  if (songs.length === 0) {
    return null;
  }
  if (!selectedSongId) {
    return step === 1 ? songs[0].id : songs[songs.length - 1].id;
  }

  const index = songs.findIndex((song) => song.id === selectedSongId);
  if (index < 0) {
    return step === 1 ? songs[0].id : songs[songs.length - 1].id;
  }

  return songs[index + step]?.id ?? selectedSongId;
}
