import type { QueryClient } from "@tanstack/react-query";

/** Refresh server-authoritative scores after verified processing, never award points locally. */
export async function refreshParaPointsQueries(
  queryClient: Pick<QueryClient, "cancelQueries" | "invalidateQueries">,
  status: unknown,
): Promise<void> {
  if (status !== "processed") return;
  const keys = [["leaderboard"], ["getUserLeaderboard"], ["my-points"]];
  await Promise.allSettled(keys.map(queryKey => queryClient.cancelQueries({ queryKey })));
  await Promise.allSettled(keys.map(queryKey => queryClient.invalidateQueries({ queryKey })));
}
