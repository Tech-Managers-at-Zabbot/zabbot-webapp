import type { QueryClient } from "@tanstack/react-query";

/** Refresh scores only after the server confirms a new, committed award. */
export async function refreshFlashcardAwardQueries(
  queryClient: Pick<QueryClient, "cancelQueries" | "invalidateQueries">,
  result: { accepted?: boolean; awarded?: boolean } | undefined,
): Promise<void> {
  if (result?.accepted !== true || result.awarded !== true) return;

  const keys = [["leaderboard"], ["getUserLeaderboard"], ["my-points"]];
  // Discard any reads started before the award was committed. Invalidate all
  // periods, including inactive cached tabs, and refetch active observers.
  await Promise.all(keys.map(queryKey => queryClient.cancelQueries({ queryKey })));
  await Promise.all(keys.map(queryKey => queryClient.invalidateQueries({ queryKey })));
}
