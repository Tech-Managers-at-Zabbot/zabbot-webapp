

"use client";
import React from "react";
import { useGetSingleUserData } from "@/services/generalApi/users/mutation";

import {
  FaWalking,
  FaFire,
  FaBook,
  FaBullhorn,
  FaLanguage,
  // FaStar,
  FaCrown,
} from "react-icons/fa";

export const achievementsData = [
  {
    key: "first_steps",
    title: "First Steps",
    description: "Completed your very first learning activity.",
    icon: FaWalking,
    isVisible: true,
    expectedPoint: 1,
  },
  {
    key: "7_day_streak",
    title: "7-Day Streak",
    description: "Practiced consistently for 7 consecutive days.",
    icon: FaFire,
    isVisible: true,
    expectedPoint: 7,
  },
  {
    key: "14_day_streak",
    title: "14-Day Streak",
    description: "Maintained learning momentum for 14 straight days.",
    icon: FaFire,
    isVisible: true,
    expectedPoint: 14,
  },
  {
    key: "30_day_streak",
    title: "30-Day Streak",
    description: "A full month of uninterrupted learning. Outstanding!",
    icon: FaFire,
    isVisible: true,
    expectedPoint: 30,
  },
  {
    key: "vocab_master",
    title: "Vocabulary Master",
    description: "Learned and mastered a wide range of new words.",
    icon: FaBook,
    isVisible: false,
    expectedPoint: 50,
  },
  {
    key: "grammar_pro",
    title: "Grammar Pro",
    description: "Demonstrated strong grammar understanding.",
    icon: FaLanguage,
    isVisible: false,
    expectedPoint: 100
  },
  {
    key: "tone_boss",
    title: "Tone Boss",
    description: "Mastered conversational tone and expressions.",
    icon: FaBullhorn,
    isVisible: false,
    expectedPoint: 150
  },
  {
    key: "culture_keeper",
    title: "Culture Keeper",
    description: "Explored and understood cultural nuances.",
    icon: FaCrown,
    isVisible: false,
    expectedPoint: 200
  },
];

const AchievementsPage = () => {
  // Read fresh server-side streak evidence, not a stale login cookie.
  const { data: profile, isFetching, isError } = useGetSingleUserData();
  const verifiedFirstActivity = Boolean(profile?.data?.firstVerifiedActivityAt);
  const longestStreak = Math.max(0, Number(profile?.data?.longestStreak) || 0);
  const visible = achievementsData.filter(a => a.isVisible);
  const isUnlocked = (achievement: (typeof achievementsData)[number]) =>
    achievement.key === "first_steps"
      ? verifiedFirstActivity
      : longestStreak >= achievement.expectedPoint;
  const completedCount = visible.filter(isUnlocked).length;
  const visibleCount = visible.length;



  return (
    <div
      className={`w-full rounded-2xl p-6 sm:p-8 
        // theme === "dark" ? "bg-[#1E375A]" : "bg-white"
      shadow-md`}
      style={{ fontFamily: "Lexend" }}
    >
      {/* HEADER */}
      <div className="mb-8">
        <h2 className="text-xl sm:text-2xl font-[500] text-[#101828]">
          Your Achievements
        </h2>
        <p className="text-sm text-[#4A5565] mt-1">
          Track your progress and unlock new milestones.
        </p>

        <div className="mt-4 text-sm font-medium text-[#1671D9]">
          {isFetching || !profile?.data
            ? "Checking your achievements..."
            : `${completedCount} / ${visibleCount} achievements unlocked`}
        </div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {isError && (
          <p role="alert" className="text-red-700">Unable to load your achievements. Please refresh.</p>
        )}
        {visible.map((achievement, index) => {
          const Icon = achievement.icon;
          const unlocked = Boolean(profile?.data && !isFetching && isUnlocked(achievement));

          return (
            <div
              key={index}
              className={`border rounded-xl p-5 transition-all
                ${unlocked
                  ? "border-[#1671D9] bg-[#F0F7FF]"
                  : "border-[#E4E7EC] bg-[#FAFAFA]"
                }
              `}
            >
              <div className="flex items-start gap-4">
                {/* ICON */}
                <div
                  className={`flex items-center justify-center rounded-full w-12 h-12
                    ${unlocked
                      ? "bg-[#1671D9] text-white"
                      : "bg-[#E4E4E4] text-[#98A2B3]"
                    }
                  `}
                >
                  <Icon size={20} />
                </div>

                {/* TEXT */}
                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-[500] text-[#101828]">
                    {achievement.title}
                  </h3>
                  <p className="text-sm text-[#667085] leading-relaxed">
                    {achievement.description}
                  </p>

                  <span
                    className={`mt-2 inline-block text-xs font-medium px-3 py-1 rounded-full w-fit
                      ${unlocked
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                      }
                    `}
                  >
                    {unlocked ? "Unlocked" : "Locked"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AchievementsPage;
