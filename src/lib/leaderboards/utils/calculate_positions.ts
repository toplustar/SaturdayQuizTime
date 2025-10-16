import type { LeaderboardScore } from "../usecases/get_user_leaderboard";

export interface ScoreWithPosition extends LeaderboardScore {
  position: number | null;
}

/**
 * Calculate positions with proper tie handling (1224 ranking)
 * Users with the same score share the same position
 * The next position comes after all tied users
 * Null scores get no position
 */
export const calculate_positions = (
  scores: Array<LeaderboardScore>
): Array<ScoreWithPosition> => {
  // Sort scores by score (descending), with null scores at the end
  const sorted_scores = [...scores].sort((a, b) => {
    if (a.score === null && b.score === null) return 0;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return b.score - a.score;
  });

  // Calculate positions with tie handling
  const scores_with_positions: Array<ScoreWithPosition> = [];
  let current_position = 1;
  let current_score = null;
  let same_score_count = 0;

  for (const score of sorted_scores) {
    if (score.score === null) {
      // Null scores get no position
      scores_with_positions.push({ ...score, position: null });
    } else if (score.score === current_score) {
      // Same score as previous, share the same position
      same_score_count++;
      scores_with_positions.push({ ...score, position: current_position });
    } else {
      // New score, calculate new position
      current_position += same_score_count;
      current_score = score.score;
      same_score_count = 1;
      scores_with_positions.push({ ...score, position: current_position });
    }
  }

  return scores_with_positions;
};
