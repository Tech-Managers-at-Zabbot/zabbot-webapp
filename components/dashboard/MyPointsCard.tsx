"use client";

import React from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import axiosInstance from "@/services/axiosInstance";

type Activity = "word_of_the_day" | "flashcards" | "para" | "ore" | "owe" | "quiz";
type Award = { activityType: Activity; points: number; activityReference: string; awardedAt: string };
type MyPointsData = {
  today: number;
  week: number;
  learnerTimeZone: string;
  allTime: number;
  breakdown: { activity: Activity; points: number }[];
  history: Award[];
  totalHistory: number;
  nextOffset: number | null;
  historicalPointsNote: string | null;
};
const historyLabels: Record<Activity, string> = {
  word_of_the_day: "Word of the Day completed",
  flashcards: "Flashcards completed",
  para: "Pàrà pronunciation",
  ore: "Ọ̀rẹ́ conversations",
  owe: "Òwe listening completed",
  quiz: "Quiz — first attempt correct",
};
const formatActivityTime = (timestamp: string, zone: string | undefined): string => {
  try {
    return new Date(timestamp).toLocaleString("en-US", {
      dateStyle: "medium", timeStyle: "short", timeZone: zone || "UTC",
    });
  } catch {
    return new Date(timestamp).toLocaleString("en-US", {
      dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
    });
  }
};
const labels: { key: Activity; label: string; symbol: string }[] = [
  { key: "word_of_the_day", label: "Word of the Day", symbol: "◖" },
  { key: "flashcards", label: "Flashcards", symbol: "▤" },
  { key: "para", label: "Pàrà pronunciation", symbol: "♩" },
  { key: "ore", label: "Ọ̀rẹ́ conversations", symbol: "◧" },
  { key: "owe", label: "Òwe listening", symbol: "♫" },
  { key: "quiz", label: "Quiz answers", symbol: "▧" },
];

export default function MyPointsCard() {
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["my-points", "v1"],
      initialPageParam: 0,
      queryFn: async ({ pageParam }): Promise<MyPointsData> => {
        const response = await axiosInstance.get(
          `/lessons/leaderboard/my-points?limit=20&offset=${pageParam}`
        );
        return response.data.data;
      },
      getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
      staleTime: 60_000,
      refetchInterval: 60_000,
      retry: 1,
    });
  const summary = data?.pages[0];
  const events = data?.pages.flatMap(page => page.history) ?? [];

  return (
    <section aria-label="My learning points" className="rounded-3xl border border-gray-200 bg-white p-5 shadow-md sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-600">My Learning Points</h2>
          <p className="mt-2 text-3xl font-bold text-[#162B6E]" aria-live="polite">
            {isLoading ? "…" : (summary?.allTime ?? 0).toLocaleString()}
            <span className="ml-2 text-sm font-normal text-gray-600">pts</span>
          </p>
          <p className="mt-1 text-xs text-gray-600">All-time earned points</p>
        </div>
        <span aria-hidden="true" className="text-3xl">🏆</span>
      </div>
      <div className="my-5 border-t border-gray-100" />
      {isError ? (
        <div role="alert" className="text-sm text-gray-700">
          Points could not be loaded.{" "}
          <button className="font-semibold text-teal-700 underline" type="button" onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 pb-6">
            <div>
              <p className="text-xs text-gray-600">Today</p>
              <strong className="text-base text-[#162B6E]">{isLoading ? "…" : summary?.today ?? 0} pts</strong>
            </div>
            <div>
              <p className="text-xs text-gray-600">This Week</p>
              <strong className="text-base text-[#162B6E]">{isLoading ? "…" : summary?.week ?? 0} pts</strong>
            </div>
          </div>
          <h3 className="mb-3 text-sm font-semibold text-gray-950">Where your points came from</h3>
          <div className="space-y-3">
            {labels.map(({ key, label, symbol }) => {
              const amount = summary?.breakdown.find(b => b.activity === key)?.points ?? 0;
              const max = Math.max(1, ...(summary?.breakdown.map(b => b.points) ?? []));
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 text-gray-800"><span aria-hidden="true">{symbol} </span>{label}</span>
                    <span className="shrink-0 font-medium text-gray-900">{amount} pts</span>
                  </div>
                  <div className="h-[5px] overflow-hidden rounded-full bg-gray-100"
                    role="progressbar" aria-label={label + " points compared with highest category"}
                    aria-valuemin={0} aria-valuemax={max} aria-valuenow={amount}>
                    <div className="h-full rounded-full bg-[#4096D7]" style={{ width: `${(100 * amount) / max}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          {summary?.historicalPointsNote && (
            <p className="mt-4 text-xs leading-relaxed text-gray-500">{summary.historicalPointsNote}</p>
          )}
          <div className="mb-3 mt-6 border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-950">Recent activity</h3>
            <p className="mt-1 text-xs text-gray-500">Latest awards</p>
          </div>
          <ol className="space-y-3">
            {events.map((event, index) => (
              <li key={event.activityReference + "-" + event.awardedAt + "-" + index}
                className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-gray-950">
                    {historyLabels[event.activityType] ?? "Learning activity"}
                  </p>
                  <time className="mt-1 block text-gray-500" dateTime={event.awardedAt}>
                    {formatActivityTime(event.awardedAt, summary?.learnerTimeZone)}
                  </time>
                </div>
                <span className="shrink-0 font-semibold text-green-700">+{event.points}</span>
              </li>
            ))}
            {!isLoading && !events.length && (
              <li className="text-xs text-gray-500">No itemized awards yet. Your next qualifying activity will appear here.</li>
            )}
          </ol>
          {hasNextPage && (
            <button
              type="button"
              disabled={isFetchingNextPage}
              className="mt-4 rounded-full border border-teal-700 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50"
              onClick={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? "Loading activity…" : "Show more activity"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
