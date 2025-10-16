export const calculate_streaks = <T extends { edition: string }>(
  scores: Array<T>,
  predicate: (score: NoInfer<T>) => boolean
): { current_streak: number; highest_streak: number } => {
  if (scores.length === 0) {
    return { current_streak: 0, highest_streak: 0 };
  }

  // Filter scores based on the inclusion criteria
  const filtered = scores.filter(predicate);

  if (filtered.length === 0) {
    return { current_streak: 0, highest_streak: 0 };
  }

  // Sort by edition in descending order
  filtered.sort((a, b) => parseInt(b.edition) - parseInt(a.edition));

  let current_streak = 0;
  let highest_streak = 0;
  let temp_streak = 0;
  let expected_edition = parseInt(filtered[0].edition);

  for (const { edition } of filtered) {
    if (parseInt(edition) === expected_edition) {
      temp_streak++;
      expected_edition--; // Move to the next expected edition
    } else {
      highest_streak = Math.max(highest_streak, temp_streak);
      temp_streak = 1; // Reset streak and include current score
      expected_edition = parseInt(edition) - 1;
    }
  }

  // Final update for highest streak
  highest_streak = Math.max(highest_streak, temp_streak);
  current_streak = temp_streak;

  return { current_streak, highest_streak };
};
