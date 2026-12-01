export type ReactionClipId =
  | 'correct'
  | 'wrong'
  | 'combo'
  | 'lesson_complete'
  | 'chess_move'
  | 'chess_capture'
  | 'chess_check';

/**
 * Zero-latency audio stinger player for pre-rendered .opus/.m4a clips in assets/ai/tts/clips/.
 * Respects user sfxEnabled preference cleanly.
 */
export async function playReactionClip(
  _clipId: ReactionClipId,
  sfxEnabled: boolean
): Promise<void> {
  if (!sfxEnabled) return;
  // TODO(Milestone 3): Wire expo-audio player to bundled assets/ai/tts/clips/*.m4a
}
